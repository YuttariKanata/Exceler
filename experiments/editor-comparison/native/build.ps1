$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$Source = Join-Path $Root "src\main.cpp"
$Include = Join-Path $Root "vendor\include"
$Bin = Join-Path $Root "bin"
$Exe = Join-Path $Bin "ExcelerScintillaLab.exe"

if (-not (Get-Command cl.exe -ErrorAction SilentlyContinue)) {
    throw "cl.exe is not on PATH. Run this script from Developer PowerShell for VS 2022."
}
if (-not (Test-Path (Join-Path $Include "Scintilla.h"))) {
    throw "Scintilla headers are missing. Run .\prepare.ps1 first."
}
if (-not ((Test-Path (Join-Path $Bin "Scintilla.dll")) -or (Test-Path (Join-Path $Bin "SciLexer.dll")))) {
    throw "Scintilla.dll / SciLexer.dll is missing. Run .\prepare.ps1 first."
}

New-Item -ItemType Directory -Force -Path $Bin | Out-Null
Push-Location $Root
try {
    & cl.exe /nologo /std:c++20 /EHsc /W4 /O2 /MD /utf-8 /DUNICODE /D_UNICODE "/I$Include" $Source "/Fe:$Exe" /link /SUBSYSTEM:WINDOWS user32.lib gdi32.lib comctl32.lib
    if ($LASTEXITCODE -ne 0) {
        throw "MSVC compilation failed with exit code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}
Write-Host "Built: $Exe"
