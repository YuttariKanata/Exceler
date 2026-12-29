import type { Token } from "./tokens";

/**
 * Operators with two characters must be checked before one-character ones.
 */
const TWO_CHARACTER_OPERATORS = ["<=", ">=", "<>"] as const;

const ONE_CHARACTER_OPERATORS = new Set([
  "+",
  "-",
  "*",
  "/",
  "^",
  "%",
  "&",
  "=",
  "<",
  ">",
  ":",
  "@",
  "#",
]);

const PUNCTUATION = new Set([
  "(",
  ")",
  ",",
  ";",
  "{",
  "}",
  "[",
  "]",
  "!",
  "'",
]);

const ERROR_LITERALS = [
  "#BLOCKED!",
  "#CONNECT!",
  "#UNKNOWN!",
  "#DIV/0!",
  "#VALUE!",
  "#SPILL!",
  "#FIELD!",
  "#NULL!",
  "#CALC!",
  "#NAME?",
  "#REF!",
  "#NUM!",
  "#N/A",
] as const;

const NUMBER_LITERAL = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?/;
const CELL_REFERENCE = /^\$?([A-Za-z]{1,3})\$?([1-9]\d*)/;
const IDENTIFIER_START = /[\p{ID_Start}_\\]/u;
const IDENTIFIER_CONTINUE = /[\p{ID_Continue}.]/u;
const WHITESPACE = /^\s$/u;

const MAX_COLUMN = 16_384; // XFD
const MAX_ROW = 1_048_576;

/** Read one Unicode code point at a UTF-16 offset. */
function codePointAt(source: string, index: number): string {
  const value = source.codePointAt(index);
  return value === undefined ? "" : String.fromCodePoint(value);
}

function isWhitespace(char: string): boolean {
  return WHITESPACE.test(char);
}

function isIdentifierStart(char: string): boolean {
  return IDENTIFIER_START.test(char);
}

function isIdentifierContinue(char: string): boolean {
  return IDENTIFIER_CONTINUE.test(char);
}

function isValidCellReference(text: string): boolean {
  const match = /^\$?([A-Za-z]{1,3})\$?([1-9]\d*)$/.exec(text);

  if (match === null) {
    return false;
  }

  let column = 0;

  for (const char of match[1].toUpperCase()) {
    column = column * 26 + char.charCodeAt(0) - 64;
  }

  const row = Number(match[2]);
  return column <= MAX_COLUMN && row <= MAX_ROW;
}

function scanCellReference(source: string, start: number): number | null {
  const match = CELL_REFERENCE.exec(source.slice(start));

  if (match === null || !isValidCellReference(match[0])) {
    return null;
  }

  const end = start + match[0].length;
  const next = codePointAt(source, end);

  // Do not split a longer name such as A1_Total or A1B2 into a cell and a name.
  if (next !== "" && (isIdentifierContinue(next) || next === "$")) {
    return null;
  }

  return end;
}

function scanIdentifier(source: string, start: number): number {
  let end = start;

  while (end < source.length) {
    const char = codePointAt(source, end);

    if (end === start ? !isIdentifierStart(char) : !isIdentifierContinue(char)) {
      break;
    }

    end += char.length;
  }

  return end;
}

function scanString(source: string, start: number): number {
  let end = start + 1;

  while (end < source.length) {
    if (source[end] !== '"') {
      end++;
      continue;
    }

    // Excel represents a quote inside a string as two consecutive quotes.
    if (source[end + 1] === '"') {
      end += 2;
      continue;
    }

    return end + 1;
  }

  // Keep an unterminated string together. A later parser/diagnostic pass can
  // report that the closing quote is missing.
  return source.length;
}

function scanNumber(source: string, start: number): number | null {
  const match = NUMBER_LITERAL.exec(source.slice(start));
  return match === null ? null : start + match[0].length;
}

function scanErrorLiteral(source: string, start: number): number | null {
  const remaining = source.slice(start).toUpperCase();

  for (const literal of ERROR_LITERALS) {
    if (!remaining.startsWith(literal)) {
      continue;
    }

    const end = start + literal.length;
    const next = codePointAt(source, end);

    if (next === "" || !isIdentifierContinue(next)) {
      return end;
    }
  }

  return null;
}

/**
 * Tokenize the currently supported subset of Excel formulas.
 *
 * Recognized forms include numbers, quoted strings, TRUE/FALSE, identifiers,
 * A1-style cell references, common operators, punctuation, and whitespace.
 * The scanner preserves every source character in a token, including unknown
 * characters, so token spans cover the original source without gaps.
 *
 * This is a lexer only: it does not decide operator precedence, whether an
 * identifier is a known function, or whether punctuation is valid in context.
 */
export function lexFormula(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  function push(kind: Token["kind"], start: number, end: number): void {
    tokens.push({
      kind,
      text: source.slice(start, end),
      start,
      end,
    });
  }

  while (index < source.length) {
    const start = index;
    const char = codePointAt(source, index);

    if (isWhitespace(char)) {
      index += char.length;

      while (index < source.length) {
        const next = codePointAt(source, index);
        if (!isWhitespace(next)) break;
        index += next.length;
      }

      push("whitespace", start, index);
      continue;
    }

    if (char === "=" && index === 0) {
      index++;
      push("formula-prefix", start, index);
      continue;
    }

    if (char === '"') {
      index = scanString(source, index);
      push("string", start, index);
      continue;
    }

    const errorEnd = char === "#" ? scanErrorLiteral(source, index) : null;
    if (errorEnd !== null) {
      index = errorEnd;
      push("error-literal", start, index);
      continue;
    }

    if (char === "$") {
      const referenceEnd = scanCellReference(source, index);
      if (referenceEnd !== null) {
        index = referenceEnd;
        push("reference", start, index);
        continue;
      }
    }

    if (isIdentifierStart(char)) {
      index = scanIdentifier(source, index);
      const text = source.slice(start, index);
      const next = source[index];

      // A name immediately followed by '(' is treated as a call candidate.
      // This matters for names such as LOG10, which also resemble A1 references.
      if (next === "(") {
        push("identifier", start, index);
        continue;
      }

      if (isValidCellReference(text)) {
        push("reference", start, index);
        continue;
      }

      const upper = text.toUpperCase();
      push(upper === "TRUE" || upper === "FALSE" ? "boolean" : "identifier", start, index);
      continue;
    }

    const numberEnd = char === "." || /\d/u.test(char)
      ? scanNumber(source, index)
      : null;

    if (numberEnd !== null) {
      index = numberEnd;
      push("number", start, index);
      continue;
    }

    const twoCharacterOperator = TWO_CHARACTER_OPERATORS.find((operator) =>
      source.startsWith(operator, index),
    );

    if (twoCharacterOperator !== undefined) {
      index += twoCharacterOperator.length;
      push("operator", start, index);
      continue;
    }

    if (ONE_CHARACTER_OPERATORS.has(char)) {
      index += char.length;
      push("operator", start, index);
      continue;
    }

    if (PUNCTUATION.has(char)) {
      index += char.length;
      push("punctuation", start, index);
      continue;
    }

    // Advance by a full Unicode code point while keeping UTF-16 offsets.
    index += char.length;
    push("unknown", start, index);
  }

  return tokens;
}
