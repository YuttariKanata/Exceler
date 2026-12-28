# ADR 0001: Language and application platform

- **Status:** Proposed
- **Date:** 2026-12-28
- **Decision owner:** Project maintainer

## Context

Exceler is intended to be an editor for complex Excel formulas. Its early features are expected to be local operations:

- Editing formula text.
- Lexing and parsing formulas.
- Building and inspecting an AST.
- Showing syntax and semantic diagnostics.
- Later, offering formatting, completion, navigation, and static analysis.

These features do not require a server or a separate backend process. The project should also avoid an architecture in which the formula engine and UI are written in different languages and must communicate through a custom bridge.

The editor itself is a significant component. Writing a complete text editor from scratch would distract from the Excel formula language, which is the part Exceler should own.

## Proposed decision

Start as a **browser-first TypeScript application**.

| Concern | Proposal |
| --- | --- |
| Main language | TypeScript |
| Development/build tool | Vite |
| Text editor component | CodeMirror 6 |
| Initial runtime | Browser |
| Backend | None |
| Desktop packaging | Reconsider only when a concrete native requirement exists |
| PWA | Consider after the browser application is useful |

The application, formula parser, AST, and diagnostics should all be TypeScript code in one application. The initial implementation should not introduce a server, Rust backend, or Electron main process.

CodeMirror should provide text-editing infrastructure (selection, undo history, keyboard behavior, line handling, and editor extensions). The Exceler project should own the Excel formula lexer, parser, AST, diagnostics, and semantic analysis.

## Why this fits the project

1. **One language end to end.** Formula parsing and UI logic can call each other directly as TypeScript functions.
2. **No application IPC.** In the initial design there are no main/renderer processes and no frontend/backend bridge.
3. **A mature editor component.** CodeMirror provides editing features that are expensive to reproduce correctly.
4. **A gradual deployment path.** The same browser application can later be made installable as a PWA. A desktop wrapper can be evaluated without rewriting the formula engine.
5. **The interesting work stays in Exceler.** The project can concentrate on Excel's grammar and formula tooling rather than window management.

## Alternatives considered

### Electron

Electron can use TypeScript/JavaScript for both its main and renderer processes, so it does not require two different programming languages. However, it still has a multi-process architecture. Calls from the UI to native functionality commonly cross an IPC boundary.

Electron remains a reasonable later option if Exceler needs desktop-specific capabilities that a browser/PWA cannot provide. It is not needed to start implementing the formula editor.

### Tauri

Tauri combines a web frontend with an application core that is primarily Rust. It can produce compact desktop applications, but it introduces a frontend-to-core message boundary and another language. That is contrary to the current goal of keeping the first version conceptually simple.

### Native C# desktop application

A C# desktop application (for example, using Avalonia or WPF) is a credible alternative if Windows-native desktop distribution becomes a firm requirement. It would avoid a JavaScript/Rust split, but it changes the UI and editor-component choices. This should be reconsidered before, not after, a strong desktop-only requirement emerges.

## Consequences and trade-offs

- Browser APIs and browser security rules define what the first version can do.
- Native OS integration, global shortcuts, and unrestricted filesystem access are not assumed.
- The application should keep its formula-language core independent from browser UI details, so it can be reused in a desktop shell later.
- CodeMirror has its own editor-facing parsing and highlighting APIs. The project must choose deliberately how its parser results are exposed to the editor; it should not create two competing definitions of Excel syntax without a reason.
- Vite transpiles TypeScript, but type-checking should be run separately in development/CI.

## Revisit this decision when

- Exceler must access arbitrary local files or OS facilities beyond supported browser APIs.
- A desktop installer is a hard release requirement.
- The browser runtime becomes a measurable performance or compatibility limitation.
- A maintainer has a concrete reason to prefer a native C# application.

## References

- [Vite: Getting Started](https://vite.dev/guide/)
- [CodeMirror: Extensible Code Editor](https://codemirror.net/)
- [CodeMirror: Writing a Language Package](https://codemirror.net/examples/lang-package/)
- [MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_Installable)
- [Electron: Process Model](https://www.electronjs.org/docs/latest/tutorial/process-model)
- [Electron: Inter-Process Communication](https://www.electronjs.org/docs/latest/tutorial/ipc)
- [Tauri: Architecture](https://v2.tauri.app/concept/architecture/)
