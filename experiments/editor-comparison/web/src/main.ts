import "./style.css";

type CodeMirrorModules = {
  setup: typeof import("codemirror");
  autocomplete: typeof import("@codemirror/autocomplete");
  language: typeof import("@codemirror/language");
  lint: typeof import("@codemirror/lint");
  state: typeof import("@codemirror/state");
};
type MonacoApi = typeof import("monaco-editor/editor");

let codeMirrorModules: CodeMirrorModules | null = null;
let monacoApi: MonacoApi | null = null;
let monacoWorkerFactory: (() => Worker) | null = null;
let mountGeneration = 0;
let rememberedText: string | null = null;
let rememberedCursor = 0;
let initializationDurationMs = 0;

async function loadCodeMirror(): Promise<void> {
  if (codeMirrorModules) return;
  const [setup, autocomplete, language, lint, state] = await Promise.all([
    import("codemirror"),
    import("@codemirror/autocomplete"),
    import("@codemirror/language"),
    import("@codemirror/lint"),
    import("@codemirror/state")
  ]);
  codeMirrorModules = { setup, autocomplete, language, lint, state };
}

async function loadMonaco(): Promise<void> {
  if (monacoApi && monacoWorkerFactory) return;
  // Monaco 0.58 moved its ESM entry points from esm/vs/... to editor/... .
  // Load the Japanese UI strings before the editor module reads its localization data.
  await import("monaco-editor/nls/lang/ja");
  const [api, _features, worker] = await Promise.all([
    import("monaco-editor/editor"),
    import("monaco-editor/features/register.all"),
    import("monaco-editor/editor/editor.worker?worker")
  ]);
  monacoApi = api;
  monacoWorkerFactory = () => new worker.default();
}

type Engine = "codemirror" | "monaco";
type Diagnostic = { from: number; to: number; message: string } | null;
type Context = { functionName: string; argumentIndex: number } | null;

type Adapter = {
  getText(): string;
  getCursor(): number;
  getSelection(): { from: number; to: number };
  setText(text: string): void;
  setCursor(position: number): void;
  setWrap(enabled: boolean): void;
  setDiagnostic(diagnostic: Diagnostic): void;
  showCompletion(): void;
  focus(): void;
  destroy(): void;
};

const completions = [
  ["LET", "LET(name1, value1, calculation)", "名前と値を定義します。"],
  ["LAMBDA", "LAMBDA(parameter, calculation)", "再利用可能な関数を定義します。"],
  ["IF", "IF(logical_test, value_if_true, value_if_false)", "条件によって結果を切り替えます。"],
  ["FILTER", "FILTER(array, include, [if_empty])", "条件に一致する要素を返します。"],
  ["MAP", "MAP(array, LAMBDA(...))", "配列の各要素に関数を適用します。"],
  ["REDUCE", "REDUCE(initial_value, array, LAMBDA(...))", "配列を累積計算します。"],
  ["SCAN", "SCAN(initial_value, array, LAMBDA(...))", "累積過程を配列として返します。"],
  ["SUM", "SUM(number1, [number2], ...)", "数値を合計します。"],
  ["SEQUENCE", "SEQUENCE(rows, [columns], [start], [step])", "連続した数値の配列を生成します。"],
  ["XLOOKUP", "XLOOKUP(lookup_value, lookup_array, return_array)", "値を検索します。"],
  ["AVERAGE", "AVERAGE(number1, [number2], ...)", "平均値を返します。"]
] as const;

const atoms = [
  "IF(MOD(A1,2)=0,SUM(B2:C20),AVERAGE(D1:D20))",
  "IFERROR(XLOOKUP(A1,$B$2:$B$50,$C$2:$C$50),0)",
  "LET(_v,SEQUENCE(12),REDUCE(0,_v,LAMBDA(a,x,a+x)))"
];

function makeFixture(target: number, broken = false): string {
  const parts: string[] = ["=LET(_seed,1,_result,"];
  let size = parts[0].length + 6;
  let index = 0;
  while (size < target) {
    const part = atoms[index % atoms.length];
    parts.push(part, "+");
    size += part.length + 1;
    index++;
  }
  parts.push("1,_result)");
  if (broken) parts.push("+IF(A1>0");
  return parts.join("");
}

function findDiagnostic(text: string): Diagnostic {
  const stack: number[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        i++;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (quoted) continue;
    if (ch === "(") stack.push(i);
    if (ch === ")") {
      if (stack.length === 0) {
        return { from: i, to: i + 1, message: "対応する開き括弧がありません。" };
      }
      stack.pop();
    }
  }
  if (stack.length) {
    const from = stack[stack.length - 1];
    return { from, to: from + 1, message: "閉じ括弧が不足しています。" };
  }
  return null;
}

function findContext(text: string, cursor: number): Context {
  const stack: Array<{ open: number; commas: number }> = [];
  let quoted = false;
  for (let i = 0; i < cursor; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') i++;
      else quoted = !quoted;
      continue;
    }
    if (quoted) continue;
    if (ch === "(") stack.push({ open: i, commas: 0 });
    else if (ch === ")" && stack.length) stack.pop();
    else if (ch === "," && stack.length) stack[stack.length - 1].commas++;
  }
  const current = stack[stack.length - 1];
  if (!current) return null;
  const before = text.slice(0, current.open);
  const match = before.match(/([A-Za-z_][A-Za-z0-9_.]*)\s*$/);
  if (!match) return null;
  return { functionName: match[1].toUpperCase(), argumentIndex: current.commas + 1 };
}

function percentile(values: number[], p: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
}

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error("Missing element #" + id);
  return node as T;
}

const editorHost = element<HTMLDivElement>("editor-host");
const engineSelect = element<HTMLSelectElement>("engine");
const fixtureSelect = element<HTMLSelectElement>("fixture");
const metricChars = element<HTMLElement>("metric-chars");
const metricBytes = element<HTMLElement>("metric-bytes");
const metricLatency = element<HTMLElement>("metric-latency");
const metricPercentiles = element<HTMLElement>("metric-percentiles");
const metricLines = element<HTMLElement>("metric-lines");
const metricHeap = element<HTMLElement>("metric-heap");
const metricInit = element<HTMLElement>("metric-init");
const statusCursor = element<HTMLElement>("status-cursor");
const statusContext = element<HTMLElement>("status-context");
const statusDiagnostic = element<HTMLElement>("status-diagnostic");
const contextDetail = element<HTMLElement>("context-detail");
const diagnosticDetail = element<HTMLElement>("diagnostic-detail");

let adapter: Adapter | null = null;
let engine: Engine = "codemirror";
let wrap = false;
let diagnosticsEnabled = false;
let pendingInput = 0;
let lastLatency: number | null = null;
let metricsTimer = 0;
const latencySamples: number[] = [];

function updateReadouts(): void {
  if (!adapter) return;
  const text = adapter.getText();
  const cursor = adapter.getCursor();
  const selection = adapter.getSelection();
  const prefix = text.slice(0, cursor);
  const line = prefix.split("\n").length;
  const column = prefix.length - prefix.lastIndexOf("\n");
  const context = findContext(text, cursor);
  metricChars.textContent = text.length.toLocaleString();
  metricBytes.textContent = new TextEncoder().encode(text).length.toLocaleString();
  metricLines.textContent = text.split("\n").length.toLocaleString();
  metricLatency.textContent = lastLatency === null ? "—" : lastLatency.toFixed(2) + " ms";
  const p50 = percentile(latencySamples, 0.5);
  const p95 = percentile(latencySamples, 0.95);
  metricPercentiles.textContent = p50 === null || p95 === null
    ? "—"
    : p50.toFixed(2) + " / " + p95.toFixed(2) + " ms";
  const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  metricHeap.textContent = memory ? (memory.usedJSHeapSize / 1048576).toFixed(1) + " MiB" : "非対応";
  metricInit.textContent = initializationDurationMs.toFixed(1) + " ms";
  statusCursor.textContent = "Ln " + line + ", Col " + column + " · Sel " + (selection.to - selection.from);
  statusContext.textContent = context
    ? context.functionName + " / 引数 " + context.argumentIndex
    : "関数コンテキスト: —";
  contextDetail.textContent = context
    ? context.functionName + " の第 " + context.argumentIndex + " 引数付近です。"
    : "関数呼び出しの括弧内にカーソルを置いてください。";
}

function scheduleReadouts(): void {
  window.clearTimeout(metricsTimer);
  metricsTimer = window.setTimeout(updateReadouts, 180);
}

let diagnosticTimer = 0;
function scheduleDiagnostic(): void {
  window.clearTimeout(diagnosticTimer);
  diagnosticTimer = window.setTimeout(() => {
    if (!adapter || !diagnosticsEnabled) return;
    const diagnostic = findDiagnostic(adapter.getText());
    adapter.setDiagnostic(diagnostic);
    if (!diagnostic) {
      statusDiagnostic.textContent = "診断: OK";
      diagnosticDetail.textContent = "括弧の対応に問題は見つかりませんでした。";
    } else {
      statusDiagnostic.textContent = "診断: ERROR";
      diagnosticDetail.textContent = diagnostic.message + " UTF-16 offset " +
        diagnostic.from + "–" + diagnostic.to;
    }
  }, 160);
}

function recordInput(): void {
  pendingInput = performance.now();
  requestAnimationFrame(() => {
    if (!pendingInput) return;
    lastLatency = performance.now() - pendingInput;
    pendingInput = 0;
    latencySamples.push(lastLatency);
    if (latencySamples.length > 500) latencySamples.shift();
  });
}

function setupInputMeasurements(): void {
  editorHost.addEventListener("beforeinput", recordInput, true);
  editorHost.addEventListener("compositionend", recordInput, true);
}

function makeCodeMirror(): Adapter {
  if (!codeMirrorModules) throw new Error("CodeMirror modules have not been loaded.");
  const { basicSetup, EditorView } = codeMirrorModules.setup;
  const { autocompletion, startCompletion } = codeMirrorModules.autocomplete;
  const { StreamLanguage } = codeMirrorModules.language;
  const { lintGutter, setDiagnostics } = codeMirrorModules.lint;
  const { Compartment, EditorState } = codeMirrorModules.state;
  const tokenLanguage = StreamLanguage.define({
    token(stream) {
      if (stream.eatSpace()) return null;
      if (stream.match(/"(?:[^"]|"")*"/)) return "string";
      if (stream.match(/#(?:N\/A|VALUE!|REF!|NAME\?|DIV\/0!|NUM!|NULL!)/i)) return "atom";
      if (stream.match(/\b(?:LET|LAMBDA|IF|IFERROR|FILTER|MAP|REDUCE|SCAN|SUM|AVERAGE|SEQUENCE|XLOOKUP|MOD)\b/i)) return "keyword";
      if (stream.match(/\$?[A-Z]{1,3}\$?\d+\b/i)) return "variableName";
      if (stream.match(/\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?/)) return "number";
      if (stream.match(/[A-Z_][A-Z0-9_.]*/i)) return "variableName";
      if (stream.match(/[+\-*\/^&=<>%,;:{}()[\]#!@]/)) return "operator";
      stream.next();
      return null;
    }
  });
  const wrapping = new Compartment();
  const completion = autocompletion({
    activateOnTyping: true,
    override: [
      (context) => {
        const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_.]*/);
        if (!word && !context.explicit) return null;
        return {
          from: word ? word.from : context.pos,
          options: completions.map(([label, detail, info]) => ({
            label,
            detail,
            info,
            type: "function"
          }))
        };
      }
    ]
  });

  const view = new EditorView({
    parent: editorHost,
    state: EditorState.create({
      doc: makeFixture(1024),
      extensions: [
        basicSetup,
        tokenLanguage,
        completion,
        lintGutter(),
        wrapping.of(wrap ? EditorView.lineWrapping : []),
        EditorView.updateListener.of((update) => {
          if (update.docChanged || update.selectionSet) scheduleReadouts();
          if (update.docChanged && diagnosticsEnabled) scheduleDiagnostic();
        })
      ]
    })
  });

  return {
    getText: () => view.state.doc.toString(),
    getCursor: () => view.state.selection.main.head,
    getSelection: () => ({
      from: view.state.selection.main.from,
      to: view.state.selection.main.to
    }),
    setText: (text) => {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
      view.focus();
    },
    setCursor: (position) => {
      const target = Math.max(0, Math.min(position, view.state.doc.length));
      view.dispatch({ selection: { anchor: target } });
    },
    setWrap: (enabled) => view.dispatch({
      effects: wrapping.reconfigure(enabled ? EditorView.lineWrapping : [])
    }),
    setDiagnostic: (diagnostic) => view.dispatch(setDiagnostics(view.state, diagnostic ? [{
      from: diagnostic.from,
      to: diagnostic.to,
      severity: "error",
      message: diagnostic.message,
      source: "Exceler Lab"
    }] : [])),
    showCompletion: () => {
      view.focus();
      startCompletion(view);
    },
    focus: () => view.focus(),
    destroy: () => view.destroy()
  };
}

let monacoLanguageReady = false;
function prepareMonaco(monaco: MonacoApi): void {
  if (monacoLanguageReady) return;
  monacoLanguageReady = true;

  monaco.languages.register({ id: "excel-formula-lab" });
  monaco.languages.setMonarchTokensProvider("excel-formula-lab", {
    tokenizer: {
      root: [
        [/\s+/, "white"],
        [/"(?:[^"]|"")*"/, "string"],
        [/#(?:N\/A|VALUE!|REF!|NAME\?|DIV\/0!|NUM!|NULL!)/i, "constant"],
        [/\b(?:LET|LAMBDA|IF|IFERROR|FILTER|MAP|REDUCE|SCAN|SUM|AVERAGE|SEQUENCE|XLOOKUP|MOD)\b/i, "keyword"],
        [/\$?[A-Z]{1,3}\$?\d+\b/i, "type.identifier"],
        [/\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?/, "number"],
        [/[A-Z_][A-Z0-9_.]*/i, "identifier"],
        [/[+\-*\/^&=<>%,;:{}()[\]#!@]/, "delimiter"]
      ]
    }
  });

  monaco.languages.registerCompletionItemProvider("excel-formula-lab", {
    triggerCharacters: ["(", ","],
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: completions.map(([label, detail, info]) => ({
          label,
          kind: monaco.languages.CompletionItemKind.Function,
          detail,
          documentation: info,
          insertText: label,
          range
        }))
      };
    }
  });
}

function makeMonaco(): Adapter {
  if (!monacoApi || !monacoWorkerFactory) throw new Error("Monaco modules have not been loaded.");
  const monaco = monacoApi;
  prepareMonaco(monaco);
  const workerGlobal = self as typeof self & {
    MonacoEnvironment?: { getWorker: (_workerId: string, _label: string) => Worker }
  };
  workerGlobal.MonacoEnvironment = {
    getWorker: () => monacoWorkerFactory!()
  };

  const editor = monaco.editor.create(editorHost, {
    value: makeFixture(1024),
    language: "excel-formula-lab",
    theme: "vs-dark",
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    wordWrap: wrap ? "on" : "off",
    fontFamily: "Cascadia Code, Consolas, monospace",
    fontSize: 14,
    tabSize: 2,
    bracketPairColorization: { enabled: true },
    guides: { bracketPairs: true }
  });

  const model = editor.getModel();
  const disposables = [
    editor.onDidChangeModelContent(() => {
      scheduleReadouts();
      if (diagnosticsEnabled) scheduleDiagnostic();
    }),
    editor.onDidChangeCursorPosition(() => scheduleReadouts())
  ];
  return {
    getText: () => editor.getValue(),
    getCursor: () => {
      const position = editor.getPosition();
      return model && position ? model.getOffsetAt(position) : 0;
    },
    getSelection: () => {
      const selection = editor.getSelection();
      if (!model || !selection) return { from: 0, to: 0 };
      return {
        from: model.getOffsetAt(selection.getStartPosition()),
        to: model.getOffsetAt(selection.getEndPosition())
      };
    },
    setText: (text) => {
      editor.setValue(text);
      editor.focus();
    },
    setCursor: (position) => {
      if (!model) return;
      const target = Math.max(0, Math.min(position, model.getValueLength()));
      editor.setPosition(model.getPositionAt(target));
    },
    setWrap: (enabled) => editor.updateOptions({ wordWrap: enabled ? "on" : "off" }),
    setDiagnostic: (diagnostic) => {
      if (!model) return;
      const start = model.getPositionAt(diagnostic ? diagnostic.from : 0);
      const end = model.getPositionAt(diagnostic ? diagnostic.to : 0);
      monaco.editor.setModelMarkers(model, "exceler-lab", diagnostic ? [{
        severity: monaco.MarkerSeverity.Error,
        message: diagnostic.message,
        startLineNumber: start.lineNumber,
        startColumn: start.column,
        endLineNumber: end.lineNumber,
        endColumn: end.column
      }] : []);
    },
    showCompletion: () => {
      editor.focus();
      editor.trigger("exceler-lab", "editor.action.triggerSuggest", {});
    },
    focus: () => editor.focus(),
    destroy: () => {
      for (const disposable of disposables) disposable.dispose();
      editor.dispose();
    }
  };
}

async function mount(next: Engine): Promise<void> {
  const generation = ++mountGeneration;
  const previousText = adapter?.getText() ?? rememberedText;
  const previousCursor = adapter?.getCursor() ?? rememberedCursor;
  if (adapter) {
    rememberedText = previousText;
    rememberedCursor = previousCursor;
  }
  adapter?.destroy();
  adapter = null;
  editorHost.replaceChildren();
  editorHost.textContent = next === "monaco" ? "Loading Monaco Editor…" : "Loading CodeMirror 6…";
  latencySamples.length = 0;
  lastLatency = null;
  pendingInput = 0;
  engine = next;
  const startedAt = performance.now();

  try {
    if (next === "monaco") {
      await loadMonaco();
    } else {
      await loadCodeMirror();
    }
    if (generation !== mountGeneration) return;

    editorHost.replaceChildren();
    adapter = next === "monaco" ? makeMonaco() : makeCodeMirror();

    if (previousText !== null) {
      adapter.setText(previousText);
      adapter.setCursor(previousCursor);
    }
    rememberedText = adapter.getText();
    rememberedCursor = adapter.getCursor();
    initializationDurationMs = performance.now() - startedAt;
  } catch (error) {
    editorHost.textContent = "エディターの初期化に失敗しました。コンソールを確認してください。";
    statusDiagnostic.textContent = "初期化エラー";
    console.error(error);
    return;
  }

  element<HTMLElement>("engine-name").textContent = next === "monaco" ? "Monaco Editor" : "CodeMirror 6";
  element<HTMLElement>("editor-hint").textContent = "Ctrl+Space: 補完 · Ctrl+F: 検索";
  scheduleReadouts();
  if (diagnosticsEnabled) scheduleDiagnostic();
  else statusDiagnostic.textContent = "診断: OFF";
}

element<HTMLButtonElement>("load").addEventListener("click", () => {
  if (!adapter) return;
  const value = fixtureSelect.value === "broken"
    ? makeFixture(1024, true)
    : makeFixture(Number(fixtureSelect.value));
  adapter.setText(value);
  if (diagnosticsEnabled) scheduleDiagnostic();
  scheduleReadouts();
});

engineSelect.addEventListener("change", () => {
  void mount(engineSelect.value as Engine);
});

element<HTMLButtonElement>("wrap").addEventListener("click", (event) => {
  wrap = !wrap;
  (event.currentTarget as HTMLButtonElement).textContent = "折り返し: " + (wrap ? "ON" : "OFF");
  adapter?.setWrap(wrap);
});

element<HTMLButtonElement>("diagnose").addEventListener("click", (event) => {
  diagnosticsEnabled = !diagnosticsEnabled;
  (event.currentTarget as HTMLButtonElement).textContent = diagnosticsEnabled ? "診断をOFF" : "診断する";
  if (diagnosticsEnabled) scheduleDiagnostic();
  else {
    adapter?.setDiagnostic(null);
    statusDiagnostic.textContent = "診断: OFF";
    diagnosticDetail.textContent = "診断は無効です。";
  }
});

element<HTMLButtonElement>("complete").addEventListener("click", () => adapter?.showCompletion());

element<HTMLButtonElement>("export").addEventListener("click", () => {
  if (!adapter) return;
  const text = adapter.getText();
  const report = {
    timestamp: new Date().toISOString(),
    engine,
    initializationDurationMs,
    userAgent: navigator.userAgent,
    text: {
      utf16CodeUnits: text.length,
      utf8Bytes: new TextEncoder().encode(text).length,
      lines: text.split("\n").length
    },
    inputLatency: {
      definition: "beforeinput/compositionend to next requestAnimationFrame; approximate, not physical display completion",
      samplesMs: [...latencySamples],
      p50Ms: percentile(latencySamples, 0.5),
      p95Ms: percentile(latencySamples, 0.95)
    },
    memory: (performance as Performance & {
      memory?: { usedJSHeapSize: number; totalJSHeapSize: number }
    }).memory ?? null,
    note: "UI experiment only. Record OS, browser version, power mode and build conditions separately."
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json"
  }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "exceler-" + engine + "-" + Date.now() + ".json";
  link.click();
  URL.revokeObjectURL(url);
});

const initialEngine: Engine = new URLSearchParams(window.location.search).get("engine") === "monaco"
  ? "monaco"
  : "codemirror";
engineSelect.value = initialEngine;
setupInputMeasurements();
void mount(initialEngine);
