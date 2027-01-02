# AST の初期設計方針

## 目的

AST（Abstract Syntax Tree、抽象構文木）は、Lexer が作った Token 列から、数式の構造を表すデータを作るためのもの。

Token 列が「どの文字がどの Token になったか」を表すのに対し、AST は「どの式がどの式を含み、どの演算子や関数で結び付いているか」を表す。

AST は計算結果ではない。例えば `1+2*3` の AST は、乗算が加算より先にまとまる構造を表す。

## 結論

最初の Parser で扱う基本ノードとして、次の8種類を採用する。

1. `NumberLiteral`
2. `StringLiteral`
3. `BooleanLiteral`
4. `ErrorLiteral`
5. `Identifier`
6. `UnaryExpression`
7. `BinaryExpression`
8. `FunctionCall`

ただし、この8種類を Excel 数式全体の最終的なノード一覧とはみなさない。初期 Parser の中心部分を実装するための最小セットである。

さらに、Exceler は入力途中の数式とソース位置を扱うエディターなので、次のノードも初期設計に含めることを推奨する。

- `ParenthesizedExpression)：括弧による構文上のグルーピングを保持する。
- `MissingExpression)：入力途中などで式が欠けている位置を表す。
- `ErrorExpression)：構文として解釈できない部分を保持する。

これらは通常の数式の意味を表す基本ノードとは役割が異なる。Parser のエラー回復とエディター機能を支えるノードである。

## 1. 共通の Expression 型

基本方針は、すべての式ノードを `Expression` という Union 型にまとめること。

各ノードは少なくとも次の共通情報を持つ。

- `kind`：ノードの種類を識別するタグ
- `start`：元の数式における開始位置
- `end`：元の数式における終了位置

位置は UTF-16 コード単位の半開区間 `[start, end)` とし、Token と同じ規則にする。

`kind` を見ることで、TypeScript は各ノード固有のプロパティを判別できる。例えば `BinaryExpression` には左辺・右辺があり、`NumberLiteral` にはそれらがない。

AST の親ノードの範囲は、原則としてその構文全体を覆う。括弧を保持する場合は括弧も含める。演算子や区切り記号を含む正確な表記と位置は、Token 列も引き続き保持しておく。

## 2. 基本ノード

### リテラル

数式中に直接書かれた値を表す。

- `NumberLiteral)：`123`、`1.5E3`
- `StringLiteral)：`"Hello"`
- `BooleanLiteral)：`TRUE`、`FALSE`
- `ErrorLiteral)：`#N/A`、`#VALUE!`

現段階では、数値を JavaScript の `number` に変換して保持する必要はない。元の表記を保持しておき、数値の意味や Excel 固有の数値範囲は後段で扱えるようにする。

文字列についても、元の表記とエスケープを失わないことを優先する。デコード済みの値を保持するかどうかは、評価器などが必要になった段階で決める。

### Identifier

`A1`、`MyName`、`SUM` など、名前または参照候補を表す。

Lexer の段階では同じ `identifier` Token でも、Parser が周囲の構文を見て関数呼び出しや参照の構造を組み立てる。名前がブックに定義されているか、A1 セル参照として有効かなどの意味判断は Analyzer に残す。

初期段階で Identifier をセル参照・定義名・関数名に細分化しない。参照の構文が実装段階に入ったら、必要な参照ノードを追加する。

### UnaryExpression

一つの式に作用する演算を表す。

例：

- `-A1`：前置の符号反転
- `+A1`：前置の正符号
- `A1%`：後置のパーセント演算子

したがって、単項演算子をすべて「左側に演算子がある」と仮定しない。前置か後置かを区別できる設計にする。将来の暗黙的交差演算子 `@` やスピル参照演算子 `#` も、構文を確認したうえでこの系統または参照専用ノードとして追加する。

### BinaryExpression

二つの式を結び付ける演算を表す。

例：

- `1+2`
- `A1*B1`
- `A1=B1`
- `"A"&"B"`

左辺・演算子・右辺を持つ。演算子の種類と優先順位は Parser が扱う。単項演算との違いは、オペランドが一つか二つかという構造上の違いである。

ただし、Excel の中置演算子をすべて同じ意味の演算として扱ってはいけない。特に参照演算子は、算術・比較・文字列演算子とは別の構文上・意味上のグループとして管理する。

### FunctionCall

関数呼び出しを表す。

例えば `SUM(A1, B1*2)` なら、関数名と引数の式の配列を持つ。第2引数そのものが `BinaryExpression` になるため、関数呼び出しと式を再帰的に組み合わせられる。

関数名を Lexer で既知の関数一覧に照合する必要はない。未知の関数名でも、構文上は関数呼び出しとして解析できるようにする。

現在の Lexer は `TRUE` / `FALSE` を `boolean` Token にする一方、Excel には `TRUE()` / `FALSE()` という関数形式もある。Parser は Boolean Token の直後に呼び出し括弧が続く場合を考慮する。FunctionCall の名前表現は、このケースを無理なく表せるようにする。

## 3. 括弧を保持する理由

数学的な意味だけを表す AST では、括弧は演算子の優先順位を決めた後に不要になることがある。

しかし Exceler はエディターである。利用者が括弧を選択した場合、カーソルが括弧内にある場合、括弧の対応を表示する場合など、入力された括弧の位置が役立つ。

そのため初期設計では、`ParenthesizedExpression` を持ち、括弧で囲まれた式と括弧の範囲を保持する方針を推奨する。これは純粋に抽象化された AST よりも構文情報を残す設計だが、Token 列も保持するため、エディター用途に適する。

括弧の Token 自体も Lexer の出力として残す。AST と Token 列は競合するものではなく、用途が異なる。

## 4. 入力途中・構文エラー

Exceler は完成した数式だけでなく、入力途中の数式も解析する。

例えば `=1+` では右辺の式がまだない。`=SUM(A1,` では次の引数が未入力である。これらを単に Parser 全体の失敗にすると、補完や診断に必要な構造を失う。

そのため、Parser のエラー回復を導入する段階で、少なくとも次の表現を用意する。

- `MissingExpression`：式が必要な位置にまだ入力がない。
- `ErrorExpression`：予期しない Token など、式として解釈できない部分がある。

欠けた式は `start === end` のゼロ幅範囲を取り得る。したがって、通常の実在 Token と同じく `end > start` を必須にしてはいけない。

最初の Parser を段階的に実装する際、これらを一度に完成させる必要はない。ただし、後から追加しにくい前提を基本型に埋め込まないようにする。

## 5. なぜ8種類だけでは Excel 全体を表せないのか

Microsoft の [MS-XLSX「Formulas」](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-xlsx/3d025add-118d-4413-9856-ab65712ec1b0) の ABNF では、値を扱う式だけでなく、参照式・前置演算子・中置演算子・後置演算子・関数呼び出し・配列定数・セル参照・名前参照・構造化参照などが別の構文として定義されている。

Microsoft Support の [演算子と Excel での優先順位](https://support.microsoft.com/ja-jp/excel/calculation-operators-and-precedence-in-excel) も、算術・比較・文字列連結の演算子に加えて、範囲 `:`、共用 `,`、共通部分（空白）などの参照演算子を説明している。動的配列のスピル演算子 `#` と暗黙的交差演算子 `@` も掲載されている。

そのため、将来は少なくとも次の構文を個別に設計・テストする必要がある。

- 参照式：`A1:B5`、`A1 B2`、参照の共用
- シート・外部ブック修飾：`Sheet1!A1` など
- 配列定数：`{1,2;3,4}`
- 構造化参照：`Table1[Price]`
- 動的配列関連：`@A1`、`A1#`
- LET / LAMBDA など、名前の束縛やラムダ式に関係する構文

初期の8種類を用意しても、これらを表現するためにノードを追加することは設計の失敗ではない。Excel の構文を正しく表すための自然な拡張である。

参照演算子の `:`・空白・カンマは、関数引数の区切りなどと文脈が重なる。Lexer で意味を決めず、Parser が構文上の文脈と優先順位を使って解釈する。

## 6. Pratt Parser との関係

Pratt Parser は AST の型そのものではなく、Token 列から式の構造を作るアルゴリズムである。

初期実装では、Pratt Parser が次のような式を扱う。

- リテラルと Identifier
- 前置の単項演算
- 中置の二項演算
- 後置演算（必要な演算子から段階的に追加）
- 括弧によるグルーピング
- FunctionCall

Pratt Parser は演算子ごとに優先順位と結合規則を持つ。Excel の演算子優先順位は一般的なプログラミング言語の慣習から推測せず、Microsoft の資料と実機検証に基づいて決める。特に参照演算子と通常の値演算子は区別する。

関数呼び出し・引数列・括弧などの構造は再帰下降の処理と組み合わせる。これは既存の [数式の字句解析・構文解析方針](formula-parsing-design.md) に沿う。

## 7. 実装順序

1. Expression の共通フィールドと判別用 `kind` を決める。
2. 4種類のリテラルと Identifier を表現する。
3. UnaryExpression と BinaryExpression を表現する。
4. FunctionCall と引数配列を表現する。
5. ParenthesizedExpression を含め、括弧範囲を保持する。
6. 基本式の Parser を実装する。
7. MissingExpression / ErrorExpression とエラー回復を追加する。
8. 参照式・配列定数・構造化参照などを、Lexer と Parser の両方で段階的に拡張する。

初期段階では AST の型を過度に汎用化しない。実際に構文を実装するときに必要な情報を確認し、ノードを追加・分割する。

## 参考資料

- [Microsoft Learn: MS-XLSX 2.2.2 Formulas](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-xlsx/3d025add-118d-4413-9856-ab65712ec1b0)
- [Microsoft Support: 演算子と Excel での優先順位](https://support.microsoft.com/ja-jp/excel/calculation-operators-and-precedence-in-excel)
- [Microsoft Support: Excel で数式内の計算演算子を使用する](https://support.microsoft.com/ja-jp/office/excel-%E3%81%A7%E6%95%B0%E5%BC%8F%E5%86%85%E3%81%AE%E8%A8%88%E7%AE%97%E6%BC%94%E7%AE%97%E5%AD%90%E3%82%92%E4%BD%BF%E7%94%A8%E3%81%99%E3%82%8B-4d0b3b17-1a6c-4f0e-bc3c-2f6f8f4e0d9c)
