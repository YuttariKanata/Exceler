# Architecture

> This document describes a proposed architecture. It is intentionally implementation-independent while the project is still being planned.

## Guiding principle

Keep the **Excel formula language core** independent from the **editor UI**.

The parser should be usable in tests without starting a browser or creating an editor instance. The UI should consume parser results rather than reimplementing formula syntax.

## Conceptual components

```text
┌─────────────────────────────────────────────────────┐
│                    Exceler UI                        │
│                                                     │
│  ┌─────────────────────┐  ┌──────────────────────┐  │
│  │ CodeMirror 6        │  │ AST / diagnostics    │  │
│  │ formula text editor │  │ inspector            │  │
│  └──────────┬──────────┘  └──────────▲───────────┘  │
│             │ formula text            │ parse result │
│             ▼                         │             │
│  ┌────────────────────────────────────┴───────────┐  │
│  │              Exceler formula core              │  │
│  │                                                 │  │
│  │  Lexer → Parser → AST → Diagnostics             │  │
│  │                         └→ Semantic analysis    │  │
│  └─────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

This is a logical diagram, not a prescribed directory layout.

## Formula core

The formula core should eventually contain the following concepts:

### Source text and spans

Every token, AST node, and diagnostic should be able to refer to its source range. A source span should use a documented offset convention (for example, zero-based UTF-16 offsets if it is passed directly to browser editor APIs).

Source positions make it possible to highlight errors, select syntax nodes, show tooltips, and navigate between declarations and references.

### Lexer

The lexer converts source text into tokens. It should preserve enough information to distinguish:

- Numbers and text literals.
- Identifiers and function names.
- Cell and range references.
- Sheet and workbook qualifiers.
- Operators and punctuation.
- Array constants.
- Structured-reference syntax.
- Whitespace when it may have syntactic meaning.

The lexer should not decide whether a function exists in a particular Excel version. Unknown function names can still be valid identifier tokens and function-call syntax.

### Parser and AST

The parser converts tokens into structured syntax nodes. The AST should represent syntax, not the result of evaluating the formula.

Potential node categories include:

- Literal values.
- Names and references.
- Unary and binary expressions.
- Function calls and argument lists.
- Missing arguments.
- Array constants.
- Range and reference operators.
- Parenthesized expressions.
- `LET` and `LAMBDA` expressions.

The exact node model should be decided while implementing the grammar, not over-designed in advance.

### Diagnostics

Parsing should be able to report errors without crashing. A diagnostic should include:

- A stable diagnostic code.
- A human-readable message.
- A source span, when one can be determined.
- A severity such as error or warning.

Editor input is often incomplete while the user is typing. An unfinished formula should produce recoverable diagnostics rather than making the entire editor unusable.

### Semantic analysis

Semantic analysis comes after parsing. It may eventually resolve names, understand `LET` scopes, track `LAMBDA` parameters, detect duplicate or unresolved names, and inspect function arity.

It should not be mixed into the lexer.

## Editor integration

CodeMirror 6 should be treated as an editor component. Exceler's formula core remains the authority for Excel syntax.

The integration layer will need to decide how to expose token or AST information for:

- Syntax highlighting.
- Bracket and selection behavior.
- Diagnostics and error underlines.
- Folding nested expressions.
- Completion and hover information.

A first implementation can reparse the current formula on change. Incremental parsing or worker-based execution should be introduced only after profiling demonstrates a need.

## Evaluation engine

Formula evaluation is a separate future subsystem. Parsing a formula successfully does not imply that Exceler can evaluate it.

An eventual evaluator would need explicit semantics for errors, arrays, references, coercions, omitted arguments, lazy evaluation, and Excel-version-dependent functions. None of those capabilities should be implied by the initial parser.

## Design constraints

- No server is required for the initial feature set.
- Do not use UI components as the storage format for AST nodes.
- Do not couple the parser to CodeMirror-specific classes.
- Do not silently discard whitespace until its role in reference intersection is understood.
- Preserve unknown function names and unfamiliar syntax in a recoverable way where possible.
- Prefer small, independently testable modules over a single large parser implementation.
