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

    status.textContent = model.getValueLength().toLocaleString() + " UTF-16 code units";
}

editor.onDidChangeModelContent(updateStatus);
updateStatus();

window.addEventListener(
    "beforeunload",
    () => editor.dispose(),
    { once: true }
);
