# Web editor comparison

Node.js 22.12 or newer is required by the pinned Vite 8 toolchain. PowerShell:

    npm install
    npm run dev

For an optimized bundle:

    npm run build
    npm run preview

CodeMirror and Monaco are mounted one at a time. The benchmark includes simple token coloring, completion suggestions, unmatched-parenthesis diagnostics, wrap toggling, input-size fixtures, cursor/context information and JSON export.

The tokenizer and diagnostics are deliberately small demonstration implementations. They are not Excel grammar validators.