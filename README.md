# Exceler

Exceler は、複雑な Excel 数式・ワンライナーを快適かつ正確に編集・解析するための専用エディターです。

> **開発状況：初期実装開始。** Monaco Editor を使った編集画面の土台を作り、TypeScript と Excel 数式言語処理系を段階的に実装します。Excel の数式評価器や表計算アプリ全体を再実装する計画ではありません。

## 採用する技術構成

| 役割 | 採用技術 |
|---|---|
| 主な実装言語 | TypeScript |
| コードエディター | Monaco Editor |
| 開発サーバー・ビルド | Vite |
| 初期実行環境 | Windows 上のブラウザー |
| UI フレームワーク | 当面使用しない（素の DOM と TypeScript） |
| バックエンド | 初期段階ではなし |
| 数式処理系 | Exceler 独自実装 |

技術選定の詳細・制約・セキュリティ上の確認事項は [ADR 0003](docs/decisions/0003-typescript-monaco-vite.md) を参照してください。

## 開発環境

- Windows 10 / 11
- Node.js 22.12 以降
- npm
- Git

Vite 8 は Node.js 20.19 以降、または 22.12 以降を必要とします。Exceler では環境を揃えやすくするため Node.js 22.12 以降を推奨します。

## 起動方法

リポジトリのルートで実行します。

```powershell
npm install
npm run dev
```

表示されたローカル URL をブラウザーで開きます。通常は http://127.0.0.1:5173/ です。

型検査と本番ビルド：

```powershell
npm run typecheck
npm run build
```

- `node_modules/` はローカルに生成される依存パッケージ置き場です。Git に追加しません。
- `package-lock.json` は依存関係の再現性のため Git に追加します。
- `dist/` はビルド生成物であり Git に追加しません。

## 開発の進め方

最初に作るのは編集画面です。現在の画面は Monaco Editor を起動してテキストを編集できる最小の土台であり、Excel 数式の構文ハイライト・補完・診断はまだ実装していません。

数式処理系は UI から独立させ、次の順に実装します。

1. TypeScript の基礎と開発環境に慣れる。
2. Excel 数式の Lexer（字句解析）。
3. Parser（構文解析）と AST（抽象構文木）。
4. 構文・意味解析の診断。
5. Monaco と Lexer / Parser を接続し、ハイライト・補完・引数情報・診断を表示する。

学習順序は [学習ガイド](docs/learning/README.md) に記載しています。最初の教材は [TypeScript はじめの一歩](docs/learning/01-typescript-first-steps.md) です。

## 重要な設計文書

- [アーキテクチャ](docs/architecture.md)
- [数式の字句解析・構文解析方針](docs/formula-parsing-design.md)
- [AST の初期設計方針](docs/ast-design.md)
- [Lossless Syntax Tree の初期設計方針](docs/syntax-tree-design.md)
- [Lexer のテストと検証方針](docs/lexer-testing.md)
- [Excel 定義名の構文調査・実機検証](docs/formula-name-syntax.md)
- [エディター要件](docs/editor-requirements.md)
- [数式言語の対応範囲](docs/formula-language-scope.md)
- [参考資料](docs/references.md)
- [ADR 0001：初期提案の記録](docs/decisions/0001-language-and-platform.md)
- [ADR 0002：エディター比較方針](docs/decisions/0002-editor-first-technical-selection.md)
- [ADR 0003：TypeScript + Monaco + Vite の採用](docs/decisions/0003-typescript-monaco-vite.md)

## 初期段階で対象にしないこと

- Excel のセルグリッドやワークブック UI の再実装。
- Excel の計算エンジン全体の再実装。
- VBA やマクロの実行。
- 初期段階からのサーバー・アカウント・クラウド同期。
- 実機検証なしにすべての Excel バージョン・ロケールへの対応を主張すること。

## ライセンス

プロジェクトのライセンスはまだ選定していません。ライセンスが追加されるまでは、リポジトリ内の内容を再利用・再配布できると解釈しないでください。
