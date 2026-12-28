# Scintilla native comparison app

This is a standalone Win32 test application. It is not part of the Exceler product.

## Requirements

- Windows 10 or 11
- Visual Studio 2022 or Build Tools with the C++ Desktop Development workload
- MSVC x64 tools and Windows SDK
- PowerShell 7 recommended

Open Developer PowerShell for VS 2022 and run:

    .\prepare.ps1
    .\build.ps1
    .\run.ps1

prepare.ps1 downloads the official Scintilla 5.7.0 source archive and SciTE 5.7.0 Windows package. It copies the public headers and Scintilla.dll / SciLexer.dll into ignored local directories. Downloaded binaries are not committed.

The app provides size fixtures, wrap toggling, simple syntax styling, a bracket diagnostic indicator, an AutoComplete list, and a function Call Tip.

The syntax styling and bracket check are intentionally small test implementations, not an Excel parser. Styling is applied when loading a fixture; it is not continuously recomputed after every keystroke, so typing latency is not dominated by the demo highlighter.

Input data uses UTF-8. Scintilla document positions are UTF-8 byte offsets. This is deliberate: the experiment should expose the adapter work required to synchronize Scintilla positions with an editor-independent source model.

See ../../README.md for the common comparison procedure and ../results/template.md for recording results.
