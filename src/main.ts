import { tokenize } from "./formula/lexer";
//console.table(tokenize("=1+2*(3-4)"));
console.table(tokenize("=001+12345*7"));
console.table(tokenize("1"));
console.table(tokenize("."));
console.table(tokenize(".3"));
console.table(tokenize("4."));
console.table(tokenize("5.6"));
console.table(tokenize("7.8.9"));
console.table(tokenize(".10.11"));
console.table(tokenize("12.13."));
console.table(tokenize(".."));
console.table(tokenize("15..16.."));
console.table(tokenize(".17."));
console.table(tokenize("..19"));
console.table(tokenize("..20."));
console.table(tokenize("..21.."));
console.table(tokenize(".22.."));
console.table(tokenize("23.."));
console.table(tokenize("..."));
console.table(tokenize("a.b"));
console.table(tokenize("a.4"));
console.table(tokenize("+.4"));
console.table(tokenize("20.a"));
console.table(tokenize("13.+"));


import { createFormulaEditor } from "./editor/create-editor";
import "./style.css";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);

  if (element === null) {
    throw new Error(`Required UI element not found: ${selector}`);
  }

  return element;
}

const editorHost = requireElement<HTMLDivElement>("#editor");
const status = requireElement<HTMLSpanElement>("#status");

const editor = createFormulaEditor(editorHost);

function updateStatus(): void {
  const model = editor.getModel();

  if (model === null) {
    status.textContent = "No document";
    return;
  }

  status.textContent =
    model.getValueLength().toLocaleString() + " UTF-16 code units";
}

editor.onDidChangeModelContent(updateStatus);
updateStatus();

window.addEventListener(
  "beforeunload",
  () => editor.dispose(),
  { once: true }
);
