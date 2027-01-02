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

    // 識別子（定義名に使える文字の字句的なまとまり）
    { input: "ExcelerTest", expected: ['identifier("ExcelerTest") [0, 11)'] },
    { input: "_?.9", expected: ['identifier("_?.9") [0, 4)'] },
    { input: "\\A\\A.A", expected: ['identifier("\\A\\A.A") [0, 6)'] },
    { input: "R1C1", expected: ['identifier("R1C1") [0, 4)'] },
    { input: "TRUE4", expected: ['identifier("TRUE4") [0, 5)'] },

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
];

const results = testCases.map((test) => {
    const actual = tokenize(test.input).map((token) =>
        `${token.kind}("${token.text}") [${token.start}, ${token.end})`
    );

    const passed =
        actual.length === test.expected.length &&
        actual.every((token, index) => token === test.expected[index]);

    return {
        input: test.input,
        status: passed ? "PASS" : "FAIL",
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
