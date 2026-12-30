# 参考資料・調査先

アプリケーション基盤、エディター部品、Excel 数式言語の調査に使う資料を記録します。網羅的な文献目録ではありません。

## エディター候補

### CodeMirror 6

- [CodeMirror](https://codemirror.net/)
  - Web 向けの拡張可能なコードエディター。構文ハイライト、補完、折り畳み、検索、診断、複数選択などの機能を提供する。
- [CodeMirror — 言語パッケージの作成](https://codemirror.net/examples/lang-package/)
  - 独自言語サポートや Parser との連携方法。

### Monaco Editor

- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
  - Visual Studio Code のエディターを基にしたブラウザー用コードエディター。
- [Monaco Editor — GitHub](https://github.com/microsoft/monaco-editor)
  - API、配布物、Web Worker、ローカライズ、ライセンスなどの確認先。

### Scintilla

- [Scintilla and SciTE](https://www.scintilla.org/)
  - Windows、GTK、macOS 向けのソースコード編集コンポーネント。Windows 版は Windows Control として利用できる。
- [Scintilla Documentation](https://www.scintilla.org/ScintillaDoc.html)
  - テキスト編集、Undo/Redo、UTF-8、IME、スタイリング、補完、Call Tips、折り畳みなどの API。
- [How to use the Scintilla Edit Control in Windows](https://www.scintilla.org/Steps.html)
  - Windows アプリケーションへの組み込み方法を調べる入口。
- [Lexilla](https://www.scintilla.org/Lexilla.html)
  - Scintilla 5 系で分離された Lexer ライブラリ。Exceler 独自 Lexer との連携方法を確認する。

## アプリケーション基盤

- [Vite — はじめに](https://vite.dev/guide/)
  - Web アプリケーションの開発サーバー・ビルド環境。
- [TypeScript Handbook — Union Types](https://www.typescriptlang.org/docs/handbook/unions-and-intersections.html)
  - 複数の AST ノード型をまとめるユニオン型。
- [TypeScript Handbook — Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
  - kind などの判別フィールドに基づく型の絞り込み。
- [MDN — PWA をインストール可能にする](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_Installable)
  - Progressive Web App のインストール条件と挙動。
- [Electron — プロセスモデル](https://www.electronjs.org/docs/latest/tutorial/process-model)
  - Main プロセスと Renderer プロセスの役割。
- [Electron — プロセス間通信](https://www.electronjs.org/docs/latest/tutorial/ipc)
  - Electron のプロセス間通信。
- [Tauri — アーキテクチャ](https://v2.tauri.app/concept/architecture/)
  - WebView フロントエンドとネイティブアプリケーションコアの構成。

## Excel 数式言語

調査では Microsoft の公式資料と、対象バージョンの Excel を使った実機検証を優先します。

個別に資料を集める必要がある主な項目：

- 数式演算子と優先順位
- A1 形式・R1C1 形式の参照
- 参照演算子、特に共通部分と結合
- 動的配列、暗黙的な共通部分、スピル参照
- LET と LAMBDA
- 構造化参照
- 引数の省略とエラー時の挙動
- ロケール依存の数式構文

互換性に関する情報を追加するときは、次のどれに該当するか記録してください。

1. **公式資料で確認済み** — Microsoft の公式資料に記載されている。
2. **実機検証済み** — バージョンとロケールを明示して Excel で再現した。
3. **コミュニティで報告済み** — 公開実装や記事で報告されているが、まだ再現していない。
4. **仮説** — 未検証である。

## 調査したいコミュニティ資料

Excel ワンライナーの実例や実装上の知見を探すための入口です。特定の主張やテストケースの出典にした場合は、個別の記事へリンクしてください。

- [vunu さんの note](https://note.com/vunu)
- [leal_yucca2451 さんの note](https://note.com/leal_yucca2451)
- [kenji_uema さんの note](https://note.com/kenji_uema)
- [lambda_chan さんの note](https://note.com/lambda_chan)

Web 上で公開されている数式であっても、自由に再配布できるとは限りません。再利用の許諾が明確でない場合は、出典を記録したうえで、独立した小さなテストケースを作る方針を推奨します。


## TypeScript / JavaScript

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
  - TypeScript の基本文法と型システム。
- [TypeScript — Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
  - string、number、配列、関数、オブジェクトなどの基本型。
- [TypeScript — Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
  - union 型と条件分岐による型の絞り込み。
- [MDN JavaScript Guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide)
  - JavaScript の基本文法、関数、オブジェクト、モジュール、非同期処理。
- [Node.js](https://nodejs.org/en)
  - 開発時に npm / Vite を実行する環境。
- [npm documentation](https://docs.npmjs.com/)
  - package.json、package-lock.json、install、scripts の仕様。

## Monaco + Vite

- [Monaco Editor — ESM integration](https://github.com/microsoft/monaco-editor/blob/main/docs/integrate-esm.md)
  - ESM 版 Monaco の組み込み方と Vite Worker 設定。
- [Monaco Editor API](https://microsoft.github.io/monaco-editor/typedoc/)
  - 公開 API の参照先。
- [Monaco Editor Playground](https://microsoft.github.io/monaco-editor/playground.html)
  - API の小さな例を試す。
- [Vite — Getting Started](https://vite.dev/guide/)
  - プロジェクトの開発・ビルド方法。
- [Vite 8 release notes](https://vite.dev/blog/announcing-vite8.html)
  - Vite 8 の Node.js 要件・変更点。

## Monaco のセキュリティ確認

- [Monaco Editor issue #5517: bundled DOMPurify](https://github.com/microsoft/monaco-editor/issues/5517)
  - Monaco 0.58.0 に同梱される DOMPurify のバージョンと、依存関係スキャナーの警告に関する報告。公開配布前に再確認する。
