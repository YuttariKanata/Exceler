import type { Token, TokenKind } from "./tokens"

export function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let position = 0;

    // formula-prefix (先頭の = のこと)
    if (source.slice(0,1) === "=") {
        tokens.push({kind: "formula-prefix", text: "=", start: 0, end: 1});
        position = 1;
    }

    while (position < source.length) {
        const start = position;
        let end = position+1;
        
        const char = source.slice(start, end);
        let kind: TokenKind = "unknown";

        if (char === "+" ||
            char === "-" ||
            char === "*" ||
            char === "/" ||
            char === "^" ||
            char === "%" ||
            char === "&" ||
            char === "=" ||
            char === "<" ||
            char === ">" ) {

            kind = "operator";
            if (char === "<") {
                const nextChar = source.slice(end, end+1);
                if (nextChar === "=" || nextChar === ">") {
                    end++;
                }
            } else if (char === ">") {
                const nextChar = source.slice(end, end+1);
                if (nextChar === "=") {
                    end++;
                }
            }

        } else if (char === "(" || char === ")" || char === ",") {
            kind = "punctuation";
        } else if (char === " ") {
            kind = "whitespace";
        } else if (char === "\"") {
            kind = "string";
            while (end < source.length) {
                const nextChar = source.slice(end, end+1);

                // 読んだ文字が " だった時
                if (nextChar === "\"") {
                    const nextChar2 = source.slice(end+1, end+2);
                    if (nextChar2 === "\"") {
                        // 次の文字も " なら二つ進める
                        end+=2;
                    } else {
                        // 次の文字が " でなければ、最後の " を含めて終了
                        end++;
                        break;
                    }
                } else {
                    end++;
                }
            }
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
                        // 初の小数点なら hasDecimalPoint を true にして続行
                        hasDecimalPoint = true;
                    } else if (nextChar2 === "e" || nextChar2 === "E") {
                        // 指数表記である可能性
                        let exponentEnd = end;  // exponentEnd に引き継ぐ
                        exponentEnd++;

                        // 次の文字が + か - なら飛ばす
                        let nextChar3 = source.slice(exponentEnd, exponentEnd+1);
                        if (nextChar3 === "+" || nextChar3 === "-") {
                            exponentEnd++;
                        }

                        nextChar3 = source.slice(exponentEnd, exponentEnd+1);
                        if ("0" <= nextChar3 && nextChar3 <="9") {
                            // 次が数字であれば指数表記
                            while (exponentEnd < source.length) {
                                const nextChar4 = source.slice(exponentEnd, exponentEnd+1);

                                if (!("0" <= nextChar4 && nextChar4 <= "9")) {
                                    break;
                                }

                                exponentEnd++;
                            }

                            end = exponentEnd;
                        }   // 指数表記でないなら end を変えずに終える
                        break;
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
