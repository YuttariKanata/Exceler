type TokenKind =
    | "formula-prefix"
    | "number"
    | "boolean"
    | "operator"
    | "identifier"  // <- セル参照も一旦identifierとする
    | "punctuation"
    | "string"
    | "error-literal"
    | "whitespace"
    | "unknown";

interface Token {
    kind: TokenKind;
    text: string;
    start: number;
    end: number;
}