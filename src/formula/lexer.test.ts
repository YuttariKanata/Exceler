import { tokenize } from "./lexer";

const testCases = [
    // 整数
    { input: "7", expected: ['number("7") [0, 1)'] },
    { input: "001", expected: ['number("001") [0, 3)'] },

    // 小数
    { input: "12.34", expected: ['number("12.34") [0, 5)'] },
    { input: "12.", expected: ['number("12.") [0, 3)'] },
    { input: ".5", expected: ['number(".5") [0, 2)'] },
    { input: ".", expected: ['unknown(".") [0, 1)'] },
    { input: "..", expected: ['unknown(".") [0, 1)', 'unknown(".") [1, 2)'] },
    { input: "1.2.3", expected: ['number("1.2") [0, 3)', 'number(".3") [3, 5)'] },
    { input: "1..2", expected: ['number("1.") [0, 2)', 'number(".2") [2, 4)'] },

    // 指数表記
    { input: "1E3", expected: ['number("1E3") [0, 3)'] },
    { input: "1e3", expected: ['number("1e3") [0, 3)'] },
    { input: "1E+3", expected: ['number("1E+3") [0, 4)'] },
    { input: "1E-3", expected: ['number("1E-3") [0, 4)'] },
    { input: "1E+003", expected: ['number("1E+003") [0, 6)'] },
    { input: "1.5E-3", expected: ['number("1.5E-3") [0, 6)'] },
    { input: ".5E+2", expected: ['number(".5E+2") [0, 5)'] },
    { input: "12.E3", expected: ['number("12.E3") [0, 5)'] },
    { input: "1.e3", expected: ['number("1.e3") [0, 4)'] },

    // 数値リテラルの追加境界
    { input: ".0", expected: ['number(".0") [0, 2)'] },
    { input: "0.0", expected: ['number("0.0") [0, 3)'] },
    { input: "000.125", expected: ['number("000.125") [0, 7)'] },
    { input: "1234567890", expected: ['number("1234567890") [0, 10)'] },
    { input: "1E0", expected: ['number("1E0") [0, 3)'] },
    { input: "1e-0", expected: ['number("1e-0") [0, 4)'] },
    { input: "0.1e2", expected: ['number("0.1e2") [0, 5)'] },
    { input: ".1E2", expected: ['number(".1E2") [0, 4)'] },
    { input: "1.E+2", expected: ['number("1.E+2") [0, 5)'] },
    {
        input: "1e++2",
        expected: [
            'number("1") [0, 1)',
            'identifier("e") [1, 2)',
            'operator("+") [2, 3)',
            'operator("+") [3, 4)',
            'number("2") [4, 5)',
        ],
    },
    {
        input: "1e--2",
        expected: [
            'number("1") [0, 1)',
            'identifier("e") [1, 2)',
            'operator("-") [2, 3)',
            'operator("-") [3, 4)',
            'number("2") [4, 5)',
        ],
    },
    {
        input: "12abc",
        expected: [
            'number("12") [0, 2)',
            'identifier("abc") [2, 5)',
        ],
    },
    {
        input: "1e3abc",
        expected: [
            'number("1e3") [0, 3)',
            'identifier("abc") [3, 6)',
        ],
    },
    {
        input: "..5",
        expected: [
            'unknown(".") [0, 1)',
            'number(".5") [1, 3)',
        ],
    },
    {
        input: "1..",
        expected: [
            'number("1.") [0, 2)',
            'unknown(".") [2, 3)',
        ],
    },
    {
        input: "+.5",
        expected: [
            'operator("+") [0, 1)',
            'number(".5") [1, 3)',
        ],
    },

    // 不完全な指数表記
    { input: "1E", expected: ['number("1") [0, 1)', 'identifier("E") [1, 2)'] },
    { input: "1E+", expected: ['number("1") [0, 1)', 'identifier("E") [1, 2)', 'operator("+") [2, 3)'] },
    { input: "1E-", expected: ['number("1") [0, 1)', 'identifier("E") [1, 2)', 'operator("-") [2, 3)'] },
    { input: "1E++3", expected: ['number("1") [0, 1)', 'identifier("E") [1, 2)', 'operator("+") [2, 3)', 'operator("+") [3, 4)', 'number("3") [4, 5)'] },
    { input: "1E+abc", expected: ['number("1") [0, 1)', 'identifier("E") [1, 2)', 'operator("+") [2, 3)', 'identifier("abc") [3, 6)'] },

    // 指数表記と演算子の組み合わせ
    { input: "1E3+2", expected: ['number("1E3") [0, 3)', 'operator("+") [3, 4)', 'number("2") [4, 5)'] },
    { input: "-1E-3", expected: ['operator("-") [0, 1)', 'number("1E-3") [1, 5)'] },
    { input: "1E3*2.5", expected: ['number("1E3") [0, 3)', 'operator("*") [3, 4)', 'number("2.5") [4, 7)'] },
    { input: "1E3 + 2", expected: ['number("1E3") [0, 3)', 'whitespace(" ") [3, 4)', 'operator("+") [4, 5)', 'whitespace(" ") [5, 6)', 'number("2") [6, 7)'] },

    // 指数表記の後に別の文字が続く場合
    { input: "1E3.4", expected: ['number("1E3") [0, 3)', 'number(".4") [3, 5)'] },
    { input: "1E3E4", expected: ['number("1E3") [0, 3)', 'identifier("E4") [3, 5)'] },
    { input: "1.2E3.4", expected: ['number("1.2E3") [0, 5)', 'number(".4") [5, 7)'] },
    { input: "a.4", expected: ['identifier("a.4") [0, 3)'] },

    // Boolean リテラル
    { input: "TRUE", expected: ['boolean("TRUE") [0, 4)'] },
    { input: "FALSE", expected: ['boolean("FALSE") [0, 5)'] },
    { input: "true", expected: ['boolean("true") [0, 4)'] },
    { input: "false", expected: ['boolean("false") [0, 5)'] },
    { input: "True", expected: ['boolean("True") [0, 4)'] },
    { input: "FaLsE", expected: ['boolean("FaLsE") [0, 5)'] },
    { input: "tRuE", expected: ['boolean("tRuE") [0, 4)'] },
    {
        input: "=TRUE",
        expected: [
            'formula-prefix("=") [0, 1)',
            'boolean("TRUE") [1, 5)',
        ],
    },
    {
        input: "=FALSE",
        expected: [
            'formula-prefix("=") [0, 1)',
            'boolean("FALSE") [1, 6)',
        ],
    },
    {
        input: "=tRuE+fAlSe",
        expected: [
            'formula-prefix("=") [0, 1)',
            'boolean("tRuE") [1, 5)',
            'operator("+") [5, 6)',
            'boolean("fAlSe") [6, 11)',
        ],
    },
    {
        input: "TRUE+1",
        expected: [
            'boolean("TRUE") [0, 4)',
            'operator("+") [4, 5)',
            'number("1") [5, 6)',
        ],
    },
    {
        input: "1=FALSE",
        expected: [
            'number("1") [0, 1)',
            'operator("=") [1, 2)',
            'boolean("FALSE") [2, 7)',
        ],
    },
    {
        input: "TRUE()",
        expected: [
            'boolean("TRUE") [0, 4)',
            'punctuation("(") [4, 5)',
            'punctuation(")") [5, 6)',
        ],
    },
    {
        input: "=FALSE()",
        expected: [
            'formula-prefix("=") [0, 1)',
            'boolean("FALSE") [1, 6)',
            'punctuation("(") [6, 7)',
            'punctuation(")") [7, 8)',
        ],
    },
    {
        input: "=TRUE ( )",
        expected: [
            'formula-prefix("=") [0, 1)',
            'boolean("TRUE") [1, 5)',
            'whitespace(" ") [5, 6)',
            'punctuation("(") [6, 7)',
            'whitespace(" ") [7, 8)',
            'punctuation(")") [8, 9)',
        ],
    },
    {
        input: '="TRUE"',
        expected: [
            'formula-prefix("=") [0, 1)',
            'string(""TRUE"") [1, 7)',
        ],
    },

    // Boolean と同じ接頭辞を持つ識別子
    { input: "TRUE_", expected: ['identifier("TRUE_") [0, 5)'] },
    { input: "TRUE\\A", expected: ['identifier("TRUE\\A") [0, 6)'] },
    { input: "TRUE.foo", expected: ['identifier("TRUE.foo") [0, 8)'] },
    { input: "TRUE?", expected: ['identifier("TRUE?") [0, 5)'] },
    { input: "FALSE4", expected: ['identifier("FALSE4") [0, 6)'] },
    { input: "FALSE_", expected: ['identifier("FALSE_") [0, 6)'] },
    { input: "FALSE.x", expected: ['identifier("FALSE.x") [0, 7)'] },
    { input: "FALSE?", expected: ['identifier("FALSE?") [0, 6)'] },
    { input: "XTRUE", expected: ['identifier("XTRUE") [0, 5)'] },
    { input: "NOTTRUE", expected: ['identifier("NOTTRUE") [0, 7)'] },
    { input: "TRUEFALSE", expected: ['identifier("TRUEFALSE") [0, 9)'] },
    { input: "FALSEHOOD", expected: ['identifier("FALSEHOOD") [0, 9)'] },
    {
        input: "TRUE!",
        expected: [
            'boolean("TRUE") [0, 4)',
            'unknown("!") [4, 5)',
        ],
    },

    // 大文字変換で TRUE / FALSE に見える Unicode 文字は Boolean にしない
    {
        input: "falſe",
        expected: [
            'identifier("fal") [0, 3)',
            'unknown("ſ") [3, 4)',
            'identifier("e") [4, 5)',
        ],
    },
    {
        input: "truе",
        expected: [
            'identifier("tru") [0, 3)',
            'unknown("е") [3, 4)',
        ],
    },

    // 識別子（定義名に使える文字の字句的なまとまり）
    { input: "ExcelerTest", expected: ['identifier("ExcelerTest") [0, 11)'] },
    { input: "_?.9", expected: ['identifier("_?.9") [0, 4)'] },
    { input: "\\A\\A.A", expected: ['identifier("\\A\\A.A") [0, 6)'] },
    { input: "R1C1", expected: ['identifier("R1C1") [0, 4)'] },
    { input: "TRUE4", expected: ['identifier("TRUE4") [0, 5)'] },

    // 識別子の先頭・継続文字
    { input: "A", expected: ['identifier("A") [0, 1)'] },
    { input: "z", expected: ['identifier("z") [0, 1)'] },
    { input: "_", expected: ['identifier("_") [0, 1)'] },
    { input: "\\", expected: ['identifier("\\") [0, 1)'] },
    { input: "Az09_\\.?", expected: ['identifier("Az09_\\.?") [0, 8)'] },
    { input: "?A", expected: ['unknown("?") [0, 1)', 'identifier("A") [1, 2)'] },
    { input: ".A", expected: ['unknown(".") [0, 1)', 'identifier("A") [1, 2)'] },
    { input: "$A", expected: ['unknown("$") [0, 1)', 'identifier("A") [1, 2)'] },
    {
        input: "A$B",
        expected: [
            'identifier("A") [0, 1)',
            'unknown("$") [1, 2)',
            'identifier("B") [2, 3)',
        ],
    },
    { input: "é", expected: ['unknown("é") [0, 1)'] },
    {
        input: "AéB",
        expected: [
            'identifier("A") [0, 1)',
            'unknown("é") [1, 2)',
            'identifier("B") [2, 3)',
        ],
    },

    // セル参照に見える文字列も、Lexerではidentifierとして扱う
    { input: "XFD1048576", expected: ['identifier("XFD1048576") [0, 10)'] },

    // 識別子の先頭に使えない文字と、数字から始まる場合
    { input: "?_03", expected: ['unknown("?") [0, 1)', 'identifier("_03") [1, 4)'] },
    { input: "1ABC", expected: ['number("1") [0, 1)', 'identifier("ABC") [1, 4)'] },

    // 識別子は許可されない文字の直前で終了する
    {
        input: "Name+Value",
        expected: [
            'identifier("Name") [0, 4)',
            'operator("+") [4, 5)',
            'identifier("Value") [5, 10)',
        ],
    },
    {
        input: "Name Value",
        expected: [
            'identifier("Name") [0, 4)',
            'whitespace(" ") [4, 5)',
            'identifier("Value") [5, 10)',
        ],
    },
    {
        input: "Name(Arg1)",
        expected: [
            'identifier("Name") [0, 4)',
            'punctuation("(") [4, 5)',
            'identifier("Arg1") [5, 9)',
            'punctuation(")") [9, 10)',
        ],
    },


    // 比較演算子
    {
        input: "=A1=B1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'identifier("A1") [1, 3)',
            'operator("=") [3, 4)',
            'identifier("B1") [4, 6)',
        ],
    },
    {
        input: "=A1<B1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'identifier("A1") [1, 3)',
            'operator("<") [3, 4)',
            'identifier("B1") [4, 6)',
        ],
    },
    {
        input: "=A1>B1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'identifier("A1") [1, 3)',
            'operator(">") [3, 4)',
            'identifier("B1") [4, 6)',
        ],
    },
    {
        input: "=A1<=B1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'identifier("A1") [1, 3)',
            'operator("<=") [3, 5)',
            'identifier("B1") [5, 7)',
        ],
    },
    {
        input: "=A1>=B1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'identifier("A1") [1, 3)',
            'operator(">=") [3, 5)',
            'identifier("B1") [5, 7)',
        ],
    },
    {
        input: "=A1<>B1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'identifier("A1") [1, 3)',
            'operator("<>") [3, 5)',
            'identifier("B1") [5, 7)',
        ],
    },
    {
        input: "=1+2-3*4/5^6%7&8",
        expected: [
            'formula-prefix("=") [0, 1)',
            'number("1") [1, 2)',
            'operator("+") [2, 3)',
            'number("2") [3, 4)',
            'operator("-") [4, 5)',
            'number("3") [5, 6)',
            'operator("*") [6, 7)',
            'number("4") [7, 8)',
            'operator("/") [8, 9)',
            'number("5") [9, 10)',
            'operator("^") [10, 11)',
            'number("6") [11, 12)',
            'operator("%") [12, 13)',
            'number("7") [13, 14)',
            'operator("&") [14, 15)',
            'number("8") [15, 16)',
        ],
    },
    
    // エラーリテラル
    { input: "#NULL!", expected: ['error-literal("#NULL!") [0, 6)'] },
    { input: "#DIV/0!", expected: ['error-literal("#DIV/0!") [0, 7)'] },
    { input: "#VALUE!", expected: ['error-literal("#VALUE!") [0, 7)'] },
    { input: "#REF!", expected: ['error-literal("#REF!") [0, 5)'] },
    { input: "#NAME?", expected: ['error-literal("#NAME?") [0, 6)'] },
    { input: "#N/A", expected: ['error-literal("#N/A") [0, 4)'] },
    { input: "#SPILL!", expected: ['error-literal("#SPILL!") [0, 7)'] },
    { input: "#CALC!", expected: ['error-literal("#CALC!") [0, 6)'] },
    { input: "#FIELD!", expected: ['error-literal("#FIELD!") [0, 7)'] },
    { input: "#BLOCKED!", expected: ['error-literal("#BLOCKED!") [0, 9)'] },
    { input: "#CONNECT!", expected: ['error-literal("#CONNECT!") [0, 9)'] },
    { input: "#BUSY!", expected: ['error-literal("#BUSY!") [0, 6)'] },
    { input: "#", expected: ['operator("#") [0, 1)'] },
    {
        input: "#N/Ax",
        expected: [
            'error-literal("#N/A") [0, 4)',
            'identifier("x") [4, 5)',
        ],
    },
    {
        input: "#NULL!!",
        expected: [
            'error-literal("#NULL!") [0, 6)',
            'unknown("!") [6, 7)',
        ],
    },
    {
        input: "#UNKNOWN!",
        expected: [
            'operator("#") [0, 1)',
            'identifier("UNKNOWN") [1, 8)',
            'unknown("!") [8, 9)',
        ],
    },

    // 演算子の最長一致
    {
        input: "<<=",
        expected: [
            'operator("<") [0, 1)',
            'operator("<=") [1, 3)',
        ],
    },
    {
        input: ">>=",
        expected: [
            'operator(">") [0, 1)',
            'operator(">=") [1, 3)',
        ],
    },
    {
        input: "<<>",
        expected: [
            'operator("<") [0, 1)',
            'operator("<>") [1, 3)',
        ],
    },

    // 括弧・カンマ
    {
        input: "(1,2)",
        expected: [
            'punctuation("(") [0, 1)',
            'number("1") [1, 2)',
            'punctuation(",") [2, 3)',
            'number("2") [3, 4)',
            'punctuation(")") [4, 5)',
        ],
    },

    // 数式先頭の formula-prefix
    { input: "", expected: [] },
    { input: "=", expected: ['formula-prefix("=") [0, 1)'] },
    {
        input: "==1",
        expected: [
            'formula-prefix("=") [0, 1)',
            'operator("=") [1, 2)',
            'number("1") [2, 3)',
        ],
    },
    {
        input: " =1",
        expected: [
            'whitespace(" ") [0, 1)',
            'operator("=") [1, 2)',
            'number("1") [2, 3)',
        ],
    },
    {
        input: " =TRUE",
        expected: [
            'whitespace(" ") [0, 1)',
            'operator("=") [1, 2)',
            'boolean("TRUE") [2, 6)',
        ],
    },

    // 空白は半角スペース単位で認識
    {
        input: "  ",
        expected: [
            'whitespace(" ") [0, 1)',
            'whitespace(" ") [1, 2)',
        ],
    },
    {
        input: "A\tB",
        expected: [
            'identifier("A") [0, 1)',
            'unknown("\t") [1, 2)',
            'identifier("B") [2, 3)',
        ],
    },
    {
        input: "\t",
        expected: ['unknown("\t") [0, 1)'],
    },

    // 現時点で未対応の記号は unknown として消費
    {
        input: "@$:;",
        expected: [
            'unknown("@") [0, 1)',
            'unknown("$") [1, 2)',
            'unknown(":") [2, 3)',
            'unknown(";") [3, 4)',
        ],
    },

    // 文字列リテラル
    {
        input: '="Hello"',
        expected: [
            'formula-prefix("=") [0, 1)',
            'string(""Hello"") [1, 8)',
        ],
    },
    {
        input: '=""',
        expected: [
            'formula-prefix("=") [0, 1)',
            'string("""") [1, 3)',
        ],
    },
    {
        input: '="Hello ""Excel"""',
        expected: [
            'formula-prefix("=") [0, 1)',
            'string(""Hello ""Excel"""") [1, 18)',
        ],
    },
    {
        input: '="Hello',
        expected: [
            'formula-prefix("=") [0, 1)',
            'string(""Hello") [1, 7)',
        ],
    },
    {
        input: '="A"&"B"',
        expected: [
            'formula-prefix("=") [0, 1)',
            'string(""A"") [1, 4)',
            'operator("&") [4, 5)',
            'string(""B"") [5, 8)',
        ],
    },
    {
        input: '""""',
        expected: ['string("""""") [0, 4)'],
    },
    {
        input: '"A""B"',
        expected: ['string(""A""B"") [0, 6)'],
    },
    {
        input: '"A""B""C"',
        expected: ['string(""A""B""C"") [0, 9)'],
    },
    {
        input: '"A" "B"',
        expected: [
            'string(""A"") [0, 3)',
            'whitespace(" ") [3, 4)',
            'string(""B"") [4, 7)',
        ],
    },
    {
        input: '"',
        expected: ['string(""") [0, 1)'],
    },

];

const results = testCases.map((test) => {
    const tokens = tokenize(test.input);
    const actual = tokens.map((token) =>
        `${token.kind}("${token.text}") [${token.start}, ${token.end})`
    );

    const positionsAreValid =
        tokens.every((token, index) => {
            const previousEnd = index === 0 ? 0 : tokens[index - 1].end;
            return (
                token.start === previousEnd &&
                token.end > token.start &&
                test.input.slice(token.start, token.end) === token.text
            );
        }) &&
        (tokens.length === 0 ? test.input.length === 0 : tokens[tokens.length - 1].end === test.input.length);

    const passed =
        positionsAreValid &&
        actual.length === test.expected.length &&
        actual.every((token, index) => token === test.expected[index]);

    return {
        input: test.input,
        status: passed ? "PASS" : "FAIL",
        positions: positionsAreValid ? "PASS" : "FAIL",
        actual: actual.join(" / "),
        expected: test.expected.join(" / "),
    };
});

console.table(results);

const failedCases = results.filter((test) => test.status === "FAIL");

console.log(`${results.length - failedCases.length}/${results.length} tests passed`);

if (failedCases.length > 0) {
    console.error("Failed tests:", failedCases);
    throw new Error(`${failedCases.length} lexer test(s) failed.`);
}
