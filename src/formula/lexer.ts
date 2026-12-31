import type { Token, TokenKind } from "./tokens"

export function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let position = 0;

    while (position < source.length) {
        const start = position;
        let end = position+1;
        
        const char = source.slice(start, end);
        let kind: TokenKind = "unknown";

        if (char === "+" || char === "-" || char === "*" || char === "/") {
            kind = "operator";
        } else if (char === "(" || char === ")" || char === ",") {
            kind = "punctuation";
        } else if (char === " ") {
            kind = "whitespace";
        } else if (("0" <= char && char <= "9") || char === ".") {
            const nextChar = source.slice(end, end+1);
            const nextIsDigit = ("0" <= nextChar && nextChar <= "9");   
            let hasDecimalPoint = (char === ".");
            
            // 小数点一つだけ (charが小数点で、かつ次の文字が数字ではない) なら unknown
            if (hasDecimalPoint && !nextIsDigit) {
                kind = "unknown";
            } else {
                kind = "number";
                while (end < source.length) {
                    // end ~ end+1 を先読み。 numberやDecimalPointでなければそこで止める
                    const nextChar2 = source.slice(end, end+1);
                    
                    if (nextChar2 === ".") {
                        if (hasDecimalPoint) {
                            break;
                        }
                        hasDecimalPoint = true;
                    } else if (!("0" <= nextChar2 && nextChar2 <= "9")) {
                        break;
                    }
                    end++;
                }
            }
        }

        const text = source.slice(start, end);
        tokens.push({kind, text, start, end});

        position = end;
    }

    return tokens;
}
