import * as monaco from "monaco-editor";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";

type MonacoGlobal = typeof globalThis & {
  MonacoEnvironment?: {
    getWorker: (workerId: string, label: string) => Worker;
  };
};

const monacoGlobal = globalThis as MonacoGlobal;

monacoGlobal.MonacoEnvironment = {
  getWorker: () => new EditorWorker()
};

export function createFormulaEditor(
  host: HTMLElement
): monaco.editor.IStandaloneCodeEditor {
  return monaco.editor.create(host, {
    value: "=LET(x, 10, x * 2)",
    language: "plaintext",
    theme: "vs-dark",
    automaticLayout: true,
    minimap: {
      enabled: false
    },
    scrollBeyondLastLine: false,
    wordWrap: "off",
    fontSize: 15,
    tabSize: 2,
    roundedSelection: false,
    renderLineHighlight: "none",
    padding: {
      top: 16,
      bottom: 16
    }
  });
}
