# Web editor comparison

Node.js 22.12 or newer is required by the pinned Vite 8 toolchain. PowerShell:

    npm install
    npm run dev

For an optimized bundle:

    npm run build
    npm run preview

CodeMirror and Monaco are dynamically imported and mounted one at a time. For a clean startup and memory comparison, open a fresh page with one of these URLs:\n\n    http://127.0.0.1:5173/?engine=codemirror\n    http://127.0.0.1:5173/?engine=monaco\n\nThe other engine is not imported until selected. Switching engines inside one page preserves the text and cursor, but the previously loaded module remains in memory; do not use that second switch for baseline memory measurements. The benchmark includes simple token coloring, completion suggestions, unmatched-parenthesis diagnostics, wrap toggling, input-size fixtures, cursor/context information and JSON export. The JSON report includes editor initialization time.

The tokenizer and diagnostics are deliberately small demonstration implementations. They are not Excel grammar validators.