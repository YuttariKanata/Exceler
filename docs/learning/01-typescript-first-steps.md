# 01：TypeScript はじめの一歩

## この回の目標

TypeScript のコードを読んだときに、次のことが分かるようになることを目指します。

- 変数・定数に値を入れる。
- 関数に入力を渡し、結果を受け取る。
- `string` や `number` などの型注釈を読む。
- 配列とオブジェクトを扱う。
- TypeScript の型は、基本的に実行時の値そのものではなく、開発時にコードを検査するための情報だと理解する。

## 1. JavaScript と TypeScript の関係

JavaScript はブラウザーで実行されるプログラミング言語です。TypeScript は JavaScript に型を記述する仕組みなどを加えた言語です。

TypeScript のコードは、ビルド時に JavaScript へ変換されます。型注釈は通常、実行される JavaScript には残りません。

たとえば：

```ts
const formula: string = "=SUM(A1, 2)";
```

- `const` は定数を宣言します。
- `formula` は変数の名前です。
- `: string` は「この値は文字列である」という型注釈です。
- `=` の右側が、最初に入れる値です。

JavaScript と同じく、文字列は引用符で囲みます。

## 2. よく使う基本型

| 型 | 意味 | 値の例 |
|---|---|---|
| `string` | 文字列 | `"SUM"` |
| `number` | 数値 | `12`, `3.5` |
| `boolean` | 真偽値 | `true`, `false` |

JavaScript / TypeScript の `number` は整数専用型ではありません。整数も小数も `number` です。

```ts
const functionName: string = "SUM";
const argumentCount: number = 2;
const isValid: boolean = true;
```

## 3. const と let

値を後から入れ替えない変数には `const` を使います。後から値を変更する必要がある変数には `let` を使います。

```ts
const formula = "=SUM(A1, 2)";
let cursor = 0;

cursor = 5;
```

`const` で宣言した変数そのものには再代入できません。ただし、オブジェクトの中身を変更できるかどうかは別の話です。これは後で扱います。

## 4. 型推論

毎回型を書く必要はありません。TypeScript は右辺の値から型を推測できます。

```ts
const formula = "=SUM(A1, 2)"; // string と推測される
const cursor = 0;              // number と推測される
```

型を明示したい場合は `: 型名` を書きます。推測で十分な場合は、型注釈を省略して構いません。

## 5. 配列

複数の値を順番に並べたものを配列と呼びます。

```ts
const functionNames: string[] = ["SUM", "IF", "LET"];
```

`string[]` は「文字列の配列」という意味です。

要素数は `.length` で取得できます。

```ts
const count = functionNames.length;
console.log(count); // 3
```

## 6. 関数

関数は、入力を受け取り、処理をして、結果を返す仕組みです。

```ts
function countCharacters(text: string): number {
  return text.length;
}

const count = countCharacters("SUM(A1, 2)");
console.log(count);
```

- `text: string` は入力の型です。
- `: number` は戻り値の型です。
- `return` は関数の結果を返します。
- `countCharacters(...)` は関数を呼び出しています。

## 7. オブジェクト

オブジェクトは、複数の名前付きの値をまとめたものです。

```ts
const token = {
  kind: "number",
  text: "123",
  start: 5,
  end: 8
};
```

この例は、将来 Lexer が作る「トークン」に似たデータです。

- `kind` はトークンの種類。
- `text` は元の文字列。
- `start` は元の数式内の開始位置。
- `end` は元の数式内の終了位置。

オブジェクトの値は `token.kind` のように、ドットで取り出します。

## 8. TypeScript の型は実行時の値ではない

次のコードを考えます。

```ts
const name: string = "Exceler";
```

実行時に存在する値は文字列 `"Exceler"` です。`: string` は TypeScript が開発時に型を検査するための情報であり、実行時に値を包むものではありません。

型検査は多くのミスを早期に発見するのに役立ちますが、実行時の入力が必ず正しいと保証するものではありません。外部データの検証は別途必要です。

## 練習問題

まずは次の小さな変更を自分で試してください。

1. `formula` に別の数式を代入するのではなく、新しい `const` を宣言してみる。
2. `functionNames` に `"FILTER"` を追加し、要素数を表示する。
3. `countCharacters` を使い、数式 `"=LET(x, 10, x * 2)"` の長さを表示する。
4. `token` の `kind` を `"identifier"` に変え、`token.kind` を表示する。

## 次に学ぶこと

次は、型のまとまりを名前で表す `type`、複数の候補を表す union 型、`kind` によってデータの種類を判定する方法を学びます。これは Lexer のトークンや AST ノードの設計に直結します。

## 参考資料

- [TypeScript Handbook：Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
- [TypeScript Handbook：Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
