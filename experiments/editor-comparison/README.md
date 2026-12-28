# Editor Comparison Lab

Exceler本体とは独立した、エディター部品の比較実験です。ここで作るコードは製品コードではなく、採用候補を同じ条件で試すための実験用プロトタイプです。

比較対象：
- CodeMirror 6
- Monaco Editor
- Scintilla（Windows native）

Web版はCodeMirrorとMonacoを同じページで切り替えて試します。同時起動による計測への干渉を避けます。ScintillaはWin32ネイティブアプリとして別に動かします。

## Web版（CodeMirror / Monaco）

Node.js 22.12以降が必要です。PowerShellで次を実行してください。

    cd experiments/editor-comparison/web
    npm install
    npm run dev

表示されたローカルURLをブラウザーで開きます。ビルド確認は npm run build です。

入力サイズは1 KiB、10 KiB、100 KiB、1 MiBから選択できます。日本語IME、選択、貼り付け、Undo/Redo、補完、診断範囲、折り返し、スクロールを比較してください。

## Scintilla版（Windows native）

必要環境：
- Windows 10 / 11
- Visual Studio 2022 または Build Tools（C++ Desktop Development、MSVC cl.exe、Windows SDK）
- PowerShell 7推奨

Developer PowerShell for VS 2022で実行：

    cd experiments/editor-comparison/native
    .\prepare.ps1
    .\build.ps1
    .\run.ps1

prepare.ps1はScintilla 5.7.0のソースヘッダーと、SciTE 5.7.0配布物に含まれるScintilla.dll（環境によってはSciLexer.dll）を公式サイトから取得します。バイナリはリポジトリにコミットしません。Scintilla 5.7.0はC++20を要求し、MSVC 2022をサポート対象としています（公式履歴：https://www.scintilla.org/ScintillaHistory.html）。

## 比較上の注意

Web版とネイティブ版は実行環境が異なるため、数値だけで結論を出さず、操作性と不具合も記録してください。Web版の入力遅延は入力イベントから次のrequestAnimationFrameまでの近似値です。

この実験のハイライト・括弧診断は簡易デモであり、Excelの正式なLexer/Parserではありません。数式文法の正しさを評価するものではありません。

結果は results/template.md に記録してください。

Monaco 0.58.0にはnpm auditが検出するDOMPurify関連アドバイザリがあります。詳細と制約は [Web版README](web/README.md) を確認してください。この実験版は本体製品へ組み込むためのものではありません。
