import type { Token, TokenKind } from "./tokens"

interface MatchedToken {
    readonly kind: TokenKind;
    readonly text: string;
}

const operators = ["<=", "<>", ">=", "+", "-", "*", "/", "^", "%", "&", "=", "<", ">"];
const punctuations = ["(", ")", ","];
const errorLiterals = ["#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#N/A", "#SPILL!", "#CALC!", "#FIELD!", "#BLOCKED!", "#CONNECT!", "#BUSY!"];
const stringQuotes = ["\"\"", "\""];
const exponentSigns = ["e", "E"];
const signs = ["+", "-"];

function isAsciiLeters(char: string): boolean {
    return ("a" <= char && char <= "z") || ("A" <= char && char <= "Z");
}

function isDigit(char: string) {
    return "0" <= char && char <= "9";
}

function matchAny(source: string, position: number, targets: readonly string[]): string | undefined {
    let match: string | undefined;
    for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        if (source.slice(position, position+target.length) === target) {
            if (match === undefined || target.length > match.length) {
                match = target;
            }
        }
    }
    return match;
}

function readDigits(source: string, position: number): number {
    let end = position;
    while (isDigit(source.slice(end, end+1))) {
        end++;
    }
    return end;
}

function matchToken(source: string, position: number): MatchedToken {
    const start = position;
    let end = position+1;

    const char = source.slice(start, end);
    let matched: string | undefined;
    
    matched = matchAny(source, start, operators);
    if (matched !== undefined) {
        return {kind: "operator", text: matched};
    }

    // 先頭が # は二つの可能性がある。
    if (char === "#") {
        const matched2 = matchAny(source, start, errorLiterals);
        if (matched2 !== undefined) {
            return {kind: "error-literal", text: matched2};
        }
        return {kind: "operator", text: "#"};
    }

    matched = matchAny(source, start, punctuations);
    if (matched !== undefined) {
        return {kind: "punctuation", text: matched};
    }

    if (char === " ") {
        return {kind: "whitespace", text: " "};
    }

    if (char === "\"") {
        while (end < source.length) {
            const matched2 = matchAny(source, end, stringQuotes);
            if (matched2 === "\"\"") {
                end+=2;
            } else if (matched2 === "\"") {
                end++;
                break;
            } else {
                end++;
            }
        }
        return {kind: "string", text: source.slice(start, end)};
    }

    if (isDigit(char) || char === ".") {
        // 小数点一つだけ (先頭が小数点で、かつ次の文字が数字ではない) なら unknown
        if ((char === ".") && !isDigit(source.slice(end, end+1))) {
            return {kind: "unknown", text: source.slice(start, end)};
        }

        // 数字の部分はすべて読み進める ( .6 など、最初が小数点なら進まずそのまま)
        end = readDigits(source, start);

        // 数字を読み終わった次が小数点なら、一つ取り込む (小数点一つのみではないことは確認済み)
        if (source.slice(end, end+1) === ".") {
            end++;
            // 数字の部分はすべて読み進める ( 87. や 1e3 などの時は進まずそのままになる)
            end = readDigits(source, end);
        }

        // 指数表記の可能性があるか判定
        const exponentSign = matchAny(source, end, exponentSigns);
        if (exponentSign !== undefined) {
            // 指数表記の可能性があるのでひとまず取り込み、仮変数に入れる
            let exponentEnd = end + exponentSign.length;

            // "e" "E" の後の "+" "-" は無視
            const sign = matchAny(source, exponentEnd, signs);
            if (sign !== undefined) {
                exponentEnd += sign.length;
            }

            // その後に数字があれば end を更新し、なければ end を更新しない
            if (isDigit(source.slice(exponentEnd, exponentEnd+1))) {
                end = readDigits(source, exponentEnd);
            }
        }
        return {kind: "number", text: source.slice(start, end)};
    }

    if (isAsciiLeters(char) || char === "_" || char === "\\") {
        // identifierとして許される先頭だった場合 (start ~ end)
        while (end < source.length) {
            const char2 = source.slice(end, end+1);
            if (!(isAsciiLeters(char2) || isDigit(char2) || char2 === "_" || char2 === "\\" || char2 === "." || char2 === "?")) {
                break;
            }
            end++;
        }
        
        const text = source.slice(start, end);
        let isAsciiOnly = true;
        for (let i = 0; i < text.length; i++) {
            if (!isAsciiLeters(text[i])) {
                isAsciiOnly = false;
                break;
            }
        }
        if (isAsciiOnly && (text.toUpperCase() === "TRUE" || text.toUpperCase() === "FALSE")) {
            return {kind: "boolean", text: text};
        }
        return {kind: "identifier", text: source.slice(start, end)};
    }

    return {kind: "unknown", text: source.slice(start, start+1)};
}

export function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let position = 0;

    // formula-prefix (先頭の = のこと)
    if (source.slice(0,1) === "=") {
        tokens.push({kind: "formula-prefix", text: "=", start: 0, end: 1});
        position = 1;
    }

    while (position < source.length) {
        let end: number;

        const matchedToken = matchToken(source, position);
        end = position + matchedToken.text.length;
        
        tokens.push({kind: matchedToken.kind, text: matchedToken.text, start: position, end: end});
        position = end;
    }

    return tokens;
}