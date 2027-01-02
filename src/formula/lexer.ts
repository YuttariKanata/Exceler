import type { Token, TokenKind } from "./tokens"

interface MatchedToken {
    readonly kind: TokenKind;
    readonly text: string;
}

const operators = ["<=", "<>", ">=", "+", "-", "*", "/", "^", "%", "&", "=", "<", ">"];
const punctuations = ["(", ")", ","];
const error_literals = ["#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#N/A", "#SPILL!", "#CALC!", "#FIELD!", "#BLOCKED!", "#CONNECT!", "#BUSY!"];
const stringQuotes = ["\"\"", "\""];
const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const numberStarts = [...digits, "."];
const exponentSigns = ["e", "E"];
const signs = ["+", "-"];

function readDigits(source: string, position: number): number {
    let end = position;
    while (matchAny(source, end, digits) !== undefined) {
        end++;
    }
    return end;
}

export function matchToken(source: string, position: number): MatchedToken | undefined {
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
        const matched2 = matchAny(source, start, error_literals);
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
            // const nextChar = source.slice(end, end+1);
            // // 読んだ文字が " だった時
            // if (nextChar === "\"") {
            //     const nextChar2 = source.slice(end+1, end+2);
            //     if (nextChar2 === "\"") {
            //         // 次の文字も " なら二つ進める
            //         end+=2;
            //     } else {
            //         // 次の文字が " でなければ、最後の " を含めて終了
            //         end++;
            //         break;
            //     }
            // } else {
            //     end++;
            // }
        }
        return {kind: "string", text: source.slice(start, end)};
    }

    matched = matchAny(source, start, numberStarts);
    if (matched !== undefined) {        
        // 小数点一つだけ (先頭が小数点で、かつ次の文字が数字ではない) なら unknown
        if ((matched === ".") && (matchAny(source, end, digits) === undefined)) {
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

            // その後に数字があれば end を更新し、なければそのまま
            if (matchAny(source, exponentEnd, digits) !== undefined) {
                end = readDigits(source, exponentEnd);
            }
        }
        return {kind: "number", text: source.slice(start, end)};

        // let hasDecimalPoint = (matched === ".");
        // while (end < source.length) {
        //     // end ~ end+1 を先読み。 numberやDecimalPointでなければそこで止める
        //     const nextChar2 = source.slice(end, end+1);
            
        //     if (nextChar2 === ".") {
        //         if (hasDecimalPoint) {
        //             break;
        //         }
        //         // 初の小数点なら hasDecimalPoint を true にして続行
        //         hasDecimalPoint = true;
        //     } else if (nextChar2 === "e" || nextChar2 === "E") {
        //         // 指数表記である可能性
        //         let exponentEnd = end;  // exponentEnd に引き継ぐ
        //         exponentEnd++;

        //         // 次の文字が + か - なら飛ばす
        //         let nextChar3 = source.slice(exponentEnd, exponentEnd+1);
        //         if (nextChar3 === "+" || nextChar3 === "-") {
        //             exponentEnd++;
        //         }

        //         nextChar3 = source.slice(exponentEnd, exponentEnd+1);
        //         if ("0" <= nextChar3 && nextChar3 <="9") {
        //             // 次が数字であれば指数表記
        //             while (exponentEnd < source.length) {
        //                 const nextChar4 = source.slice(exponentEnd, exponentEnd+1);

        //                 if (!("0" <= nextChar4 && nextChar4 <= "9")) {
        //                     break;
        //                 }

        //                 exponentEnd++;
        //             }

        //             end = exponentEnd;
        //         }   // 指数表記でないなら end を変えずに終える
        //         break;
        //     } else if (!("0" <= nextChar2 && nextChar2 <= "9")) {
        //         break;
        //     }
        //     end++;
        // }
        // return {kind: "number", text: source.slice(start, end)};
    }
    return undefined;
}

function ismatch(source: string, pos: number, target_string: string): boolean {
    const target_len = target_string.length;
    if (source.slice(pos, pos+target_len) === target_string) {
        return true;
    }
    return false;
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
        let matched: string | undefined;

        // if (char === "+" ||
        //     char === "-" ||
        //     char === "*" ||
        //     char === "/" ||
        //     char === "^" ||
        //     char === "%" ||
        //     char === "&" ||
        //     char === "=" ||
        //     char === "<" ||
        //     char === ">" ) {
        matched = matchAny(source, start, ["+", "-", "*", "/", "^", "%", "&", "=", "<", ">"]);
        if (matched !== undefined) {
            kind = "operator";
            if (matched === "<") {
                // const nextChar = source.slice(end, end+1);
                // if (nextChar === "=" || nextChar === ">") {
                //     end++;
                // }
                if (matchAny(source, end, ["=", ">"]) !== undefined) {
                    end++;
                }
            } else if (matched === ">") {
                // const nextChar = source.slice(end, end+1);
                // if (nextChar === "=") {
                //     end++;
                // }
                if (matchAny(source, end, ["="]) !== undefined) {
                    end++;
                }
            }
        } else {

            matched = matchAny(source, start, ["(", ")", ","]);
            if (matched !== undefined) {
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
            } else if (char === "#") {
                kind = "error-literal";
                if (ismatch(source, end, "#NULL!")) {
                    end += "#NULL!".length;
                } else if (ismatch(source, end, "#DIV/0!")) {
                    end += "#DIV/0!".length;
                } else if (ismatch(source, end, "#VALUE!")) {
                    end += "#VALUE!".length;
                } else if (ismatch(source, end, "#REF!")) {
                    end += "#REF!".length;
                } else if (ismatch(source, end, "#NAME?")) {
                    end += "#NAME?".length;
                } else if (ismatch(source, end, "#NUM!")) {
                    end += "#NUM!".length;
                } else if (ismatch(source, end, "#N/A")) {
                    end += "#N/A".length;
                } else if (ismatch(source, end, "#SPILL!")) {
                    end += "#SPILL!".length;
                } else if (ismatch(source, end, "#CALC!")) {
                    end += "#CALC!".length;
                } else if (ismatch(source, end, "#FIELD!")) {
                    end += "#FIELD!".length;
                } else if (ismatch(source, end, "#BLOCKED!")) {
                    end += "#BLOCKED!".length;
                } else if (ismatch(source, end, "#CONNECT!")) {
                    end += "#CONNECT!".length;
                } else if (ismatch(source, end, "#BUSY!")) {
                    end += "#BUSY!".length;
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
        }

        const text = source.slice(start, end);
        tokens.push({kind, text, start, end});

        position = end;
    }

    return tokens;
}
