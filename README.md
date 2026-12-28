# Exceler

An editor and language toolkit for Excel formulas, with a focus on complex Excel one-liners.

> **Project status: planning.** The repository currently contains design documents only. No implementation or compatibility claims are made yet.

## Vision

Excel formulas can be much more than short calculations. With functions such as `LET`, `LAMBDA`, `REDUCE`, `SCAN`, and dynamic-array functions, a single cell can contain a substantial program.

Exceler aims to make those formulas easier to write, inspect, understand, and eventually analyze.

The initial focus is the **formula language**, not reimplementing the Excel spreadsheet application.

## Initial scope

The first milestones are intended to cover:

- Tokenizing Excel formula text.
- Parsing formulas into an abstract syntax tree (AST).
- Preserving source locations for diagnostics and editor features.
- Supporting nested function calls, operators, references, arrays, `LET`, and `LAMBDA`.
- Providing an editor experience with syntax highlighting and useful diagnostics.

Formula evaluation and workbook recalculation are explicitly out of scope for the initial milestones.

## Proposed technology direction

See [ADR 0001: Language and application platform](docs/decisions/0001-language-and-platform.md).

The current proposal is:

- **TypeScript** for application and formula-language code.
- **Vite** for local development and production builds.
- **CodeMirror 6** as the text-editing component.
- **Browser-first application**, with PWA support considered after the basic editor works.

The Exceler lexer, parser, AST, and diagnostics are intended to be project-owned code. CodeMirror is an editor component, not a substitute for Exceler's formula parser.

This direction is a proposal, not a claim that the implementation has started.

## Documentation

- [Architecture](docs/architecture.md)
- [Formula language scope](docs/formula-language-scope.md)
- [References and research sources](docs/references.md)
- [Contributing](CONTRIBUTING.md)

## Non-goals for the initial project

- Recreating the Excel grid, workbook UI, or full spreadsheet application.
- Reimplementing the complete Excel calculation engine.
- Supporting VBA or macro execution.
- Claiming compatibility with every Excel version, locale, or formula feature before it has been tested.

## License

No license has been selected yet. Until one is added, do not assume that the repository grants permission to reuse or redistribute its contents.
