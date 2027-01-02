# 構文木の初期設計方針

## 目的

Exceler の Parser が作る構文木は、数式の意味的な構造だけでなく、エディターに必要な元の表記も保持する。

通常の AST のように括弧・演算子・区切り記号を捨てるのではなく、Rowan / rust-analyzer に近い lossless syntax tree を基礎にする。利用側には、必要に応じて AST 的な型付き API を提供する。

## 初期方針

- 構文木の内部要素は、構文ノードと Token の二種類とする。
- 構文ノードは、子要素をソース上の出現順に保持する。
- 既存の Lexer の `Token` を葉として再利用する。最初から別の `SyntaxToken` 型に複製しない。
- 括弧、演算子、カンマ、空白を含め、Lexer が出力した Token を構文木から失わない。
- 元の Token は構文木内に一度だけ現れる。ノードの便利なプロパティを追加する場合も、Token を別途複製せず、子要素への参照またはアクセサーとする。
- 子要素をソース順に走査して連結すれば、元の数式を復元できることを目標とする。
- Lexer が出力した Token 配列は Parser への入力として利用する。構文木が完成した後に Token 配列を保持するかどうかは、利用機能と実装の必要性を見て決める。

## なぜ Token を葉として保持するのか

Excel では空白が参照演算子になり得る。また、カンマは関数の引数区切りだけでなく、参照の共用演算子にもなり得る。そのため Lexer の段階で空白やカンマを trivia として分類・削除するのは適切でない。

まずはすべての Token を同じように保持し、Parser が文脈に応じて構文上の役割を判断する。意味のない空白だと判断できた場合も、初期設計では Token として構文木に残す。

## 構文ノードと型付き API

内部の構文木は、子要素の順序を失わない汎用的な構造を基本とする。将来、`FunctionCall` や `BinaryExpression` などの型付き API を追加し、引数や左右のオペランドを扱いやすくする。

型付き API は内部の子要素を参照するものであり、別の AST を複製して二重管理するものではない。最初からすべての型付き API を実装せず、実際の Parser の構文に合わせて段階的に追加する。

## 範囲と位置

既存 Token の `start` / `end` は UTF-16 コード単位の半開区間 `[start, end)` である。構文ノードの範囲も同じ規則に統一する。

ノード範囲を子要素から導出できる場合は、重複した位置情報を無条件に保存しない。空のノードや Missing 要素を導入する段階で、ゼロ幅の位置をどのように保持するかを改めて設計する。

## 不完全な入力とエラー

エディターでは入力途中の数式も解析するため、将来的に不足している構文を表す Missing 要素と、予期しない入力を保持する Error 要素を導入する。

Missing 要素はソースに存在する Token ではなく、Parser が構文上必要な位置を示すために作るゼロ幅の要素である。実際の Token と区別し、ソース復元時には文字列を追加しない。

最初の型定義では、エラー回復の詳細を先取りしない。基本的な構文木を作った後、具体的な不完全入力の例に合わせて拡張する。

## 実装順序

1. 既存の `Token` を構文木の葉として再利用できることを確認する。
2. 構文ノードとその子要素を表す最小の型を定義する。
3. ルートノードと簡単な式ノードを作り、ソース順と復元性をテストする。
4. BinaryExpression、FunctionCall、ParenthesizedExpression などの型付き API を必要に応じて追加する。
5. Missing / Error 要素とエラー回復を追加する。
6. 参照演算子・配列定数・構造化参照など、Excel 固有の構文を段階的に拡張する。

## 参考資料

- [rust-analyzer: Syntax Tree Design](https://github.com/rust-lang/rust-analyzer/blob/master/docs/dev/syntax.md)
- [Rowan](https://github.com/rust-analyzer/rowan)
- [Roslyn: Work with Syntax](https://learn.microsoft.com/en-us/dotnet/csharp/roslyn-sdk/work-with-syntax)
- [Tree-sitter: Basic Parsing](https://tree-sitter.github.io/tree-sitter/using-parsers/2-basic-parsing.html)
- [MS-XLSX: Formulas](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-xlsx/3d025add-118d-4413-9856-ab65712ec1b0)
