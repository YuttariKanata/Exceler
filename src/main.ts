import { createFormulaEditor } from "./editor/create-editor";
import "./style.css";

const editorHost = document.querySelector<HTMLDivElement>("#editor");
const status = document.querySelector<HTMLSpanElement>("#status");

if (!editorHost || !status) {
  throw new Error("Exceler UI elements are missing.");
}

const editor = createFormulaEditor(editorHost);

function updateStatus(): void {
  const model = editor.getModel();

  if (!model) {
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
