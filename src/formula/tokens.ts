export type TokenKind =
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

export interface Token {
    readonly kind: TokenKind;
    readonly text: string;
    readonly start: number;
    readonly end: number;
}
