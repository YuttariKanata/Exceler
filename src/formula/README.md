# Formula Core

ここに Excel 数式の言語処理系を実装します。

予定している責務：

- `tokens.ts`：トークンの型・種類
- `lexer.ts`：数式文字列からトークン列を作る
- `ast.ts`：抽象構文木の型
- `parser.ts`：トークン列から AST を作る
- `diagnostics.ts`：構文・意味上の問題を表す診断型

このディレクトリでは Monaco、DOM、ブラウザー API を import しません。Formula Core は文字列を入力として受け取り、トークン・AST・診断などのデータを返す、独立してテストできる TypeScript モジュールにします。
