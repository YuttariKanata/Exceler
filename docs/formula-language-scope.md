# Excel formula language scope

> A working checklist for research and implementation. This is not a complete or normative specification of Excel.

## Version and locale assumptions

The initial target should be documented as a specific Excel formula dialect, rather than vaguely claiming support for "Excel".

Proposed starting point:

- Microsoft 365 desktop Excel.
- English function names and English-style formula separators.
- A single formula entered for one cell, optionally including the leading `=`.

Locale-specific separators, localized function names, and differences among Excel versions should be tracked explicitly instead of being silently guessed.

## Syntax areas to investigate

### Literals

- Integer and decimal numbers.
- Scientific notation.
- Text literals delimited by double quotes.
- Escaped double quotes inside text literals.
- Boolean literals.
- Excel error literals such as `#N/A` and `#VALUE!`.

### Names and calls

- Bare names.
- Function calls.
- Nested function calls.
- Unknown function names.
- Missing arguments, including a missing final argument.
- Names whose spelling overlaps with cell-reference syntax.

### Operators

- Arithmetic operators.
- Comparison operators.
- Text concatenation (`&`).
- Unary plus and minus.
- Percent.
- Parentheses and precedence.

The precedence and associativity rules must be based on observed Excel behavior and official documentation, not assumed from a general-purpose programming language.

### References

- A1-style cell references.
- Absolute and mixed references (such as `$A$1`, `A$1`, and `$A1`).
- Sheet-qualified references.
- Quoted sheet names.
- Workbook-qualified and external references.
- Ranges using `:`.
- Reference intersection using whitespace.
- Reference union using `,`.
- Implicit intersection using `@`.
- Spill-range references using `#`.

Reference syntax is one of the most important areas to get right. In particular, commas and whitespace have context-dependent meanings: they can act as argument separators, reference operators, or ordinary formatting whitespace depending on where they occur.

### Arrays

- Array constants.
- Row and column separators.
- Nested array-producing function calls.
- Dynamic-array results and spill references.

Array separators can be locale-dependent. This must be part of the dialect definition.

### Structured references

- Table names.
- Column specifiers.
- Current-row references.
- Special item specifiers.
- Escaped or nested bracket syntax where applicable.

### Modern formula constructs

- `LET` bindings and scope.
- `LAMBDA` parameters and body.
- Immediate invocation of a LAMBDA expression.
- Recursive LAMBDA calls.
- Dynamic-array functions such as `SEQUENCE`, `FILTER`, `MAP`, `REDUCE`, and `SCAN`.

These functions may initially be parsed as ordinary function calls. Their special binding or semantic rules can be added in the semantic-analysis layer.

## Important distinctions

The parser must not conflate:

- A missing argument with an empty text literal.
- An empty text literal with a blank cell reference.
- A name with a function call.
- A syntactically valid unknown function with an invalid formula.
- A range/reference expression with an ordinary arithmetic expression.
- Parsing with evaluating.

## Initial test-case policy

Every discovered edge case should become a minimal, named test fixture.

A useful fixture should record:

- Formula text.
- Expected parse result or expected diagnostic.
- Excel version and locale used for verification, when known.
- A source link or author attribution if the example came from a public write-up.
- Whether the behavior is officially documented, empirically verified, or still uncertain.

Do not copy large community formulas into the repository without checking their licenses and obtaining permission where needed. Prefer small original examples that isolate one syntax feature.

## Open questions

- Exact operator precedence and associativity.
- Whitespace handling around reference-intersection expressions.
- How to distinguish names from cell references in ambiguous cases.
- External workbook and 3-D reference grammar.
- Structured-reference escaping rules.
- Locale-dependent list and array separators.
- Error-tolerant parsing strategy for incomplete editor input.
- Which compatibility differences between Excel versions matter to the target audience.
