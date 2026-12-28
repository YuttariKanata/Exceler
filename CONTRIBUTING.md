# Contributing

Thank you for your interest in Exceler.

The project is currently in the planning stage. Discussion about the formula language, compatibility, and architecture is especially valuable.

## Useful contributions

- Minimal examples of Excel formula syntax that is easy to misinterpret.
- Reproducible observations from a specified Excel version and locale.
- Corrections to the documented grammar or operator behavior.
- Reports of how existing Excel formula parsers handle a particular construct.
- Suggestions for editor behavior and workflows for writing complex one-liners.

## Reporting a syntax edge case

Please include as much of the following as possible:

1. The smallest formula that demonstrates the behavior.
2. The expected behavior or parse structure.
3. The Excel version and locale.
4. Whether you tested it in Excel or inferred it from documentation.
5. A link to the source, if the example or observation came from another project or author.

Avoid posting large formulas without checking whether you have permission to redistribute them.

## Implementation direction

The current platform direction is a proposal documented in [ADR 0001](docs/decisions/0001-language-and-platform.md).

The intended ownership boundary is:

- Exceler owns formula lexing, parsing, AST representation, diagnostics, and semantic analysis.
- CodeMirror is used for text-editing infrastructure.
- The initial application is browser-first and does not require a backend.

Please discuss substantial changes to this direction before building on top of them.

## License status

A project license has not yet been selected. Until a license is added, do not assume that contributions or other repository contents may be reused, redistributed, or relicensed.
