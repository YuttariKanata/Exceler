# References and research sources

This file records primary references for the application platform and formula-language research. It is not an exhaustive bibliography.

## Application platform

- [Vite — Getting Started](https://vite.dev/guide/)
  - Development server, build tool, and TypeScript project templates.
- [CodeMirror 6](https://codemirror.net/)
  - Extensible browser-based text editor.
- [CodeMirror — Writing a Language Package](https://codemirror.net/examples/lang-package/)
  - Describes language integration, Lezer grammars, stream parsers, and custom parsers.
- [MDN — Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_Installable)
  - Installation behavior and requirements for progressive web applications.
- [Electron — Process Model](https://www.electronjs.org/docs/latest/tutorial/process-model)
  - Main and renderer process responsibilities.
- [Electron — Inter-Process Communication](https://www.electronjs.org/docs/latest/tutorial/ipc)
  - Communication between Electron processes.
- [Tauri — Architecture](https://v2.tauri.app/concept/architecture/)
  - WebView frontend and native application core architecture.

## Excel formula language

Primary research should prioritize Microsoft documentation and empirical tests in the target Excel version.

Topics requiring dedicated source notes include:

- Formula operators and precedence.
- A1 and R1C1 references.
- Reference operators, especially intersection and union.
- Dynamic arrays, implicit intersection, and spill references.
- `LET` and `LAMBDA`.
- Structured references.
- Function argument omission and error behavior.
- Locale-dependent formula syntax.

When adding a behavior to the compatibility documentation, record whether the claim is:

1. **Officially documented** — stated in Microsoft documentation.
2. **Empirically verified** — reproduced in a specified Excel version and locale.
3. **Community-observed** — reported in a public implementation or write-up but not yet reproduced.
4. **Hypothesis** — not yet verified.

## Community sources to investigate

These are discovery points for real-world Excel one-liner examples and implementation notes. They should be cited individually when a specific claim or test case is derived from them.

- [vunu on note](https://note.com/vunu)
- [leal_yucca2451 on note](https://note.com/leal_yucca2451)
- [kenji_uema on note](https://note.com/kenji_uema)
- [lambda_chan on note](https://note.com/lambda_chan)

Publicly visible formulas are not automatically licensed for redistribution. Prefer attributing the source and creating small, independent test cases unless reuse is clearly permitted.
