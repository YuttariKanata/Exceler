/**
 * A range in the original formula source.
 *
 * Offsets are zero-based UTF-16 code-unit positions.
 * The range is half-open: start is included and end is excluded.
 */
export interface SourceSpan {
  readonly start: number;
  readonly end: number;
}

/**
 * The lexical categories used by the Formula Core.
 *
 * A function name is initially an identifier. Whether it names a built-in
 * Excel function is a separate semantic question.
 */
export type TokenKind =
  | "formula-prefix"
  | "number"
  | "string"
  | "boolean"
  | "error-literal"
  | "identifier"
  | "reference"
  | "operator"
  | "punctuation"
  | "whitespace"
  | "unknown";

/**
 * One lexical unit from the original formula source.
 *
 * `text` is the exact source substring; it is not normalized or rewritten.
 */
export interface Token extends SourceSpan {
  readonly kind: TokenKind;
  readonly text: string;
}
