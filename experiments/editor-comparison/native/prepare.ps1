param(
    [string]$ScintillaVersion = "570"
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$Work = Join-Path $Root ".downloads"
$Vendor = Join-Path $Root "vendor"
$Include = Join-Path $Vendor "include"
$Bin = Join-Path $Root "bin"

New-Item -ItemType Directory -Force -Path $Work, $Include, $Bin | Out-Null

$ScintillaZip = Join-Path $Work "scintilla$ScintillaVersion.zip"
$SciTeZip = Join-Path $Work "wscite$ScintillaVersion.zip"
$ScintillaExtract = Join-Path $Work "scintilla"
$SciTeExtract = Join-Path $Work "wscite"

$ScintillaUri = "https://www.scintilla.org/scintilla$ScintillaVersion.zip"
$SciTeUri = "https://www.scintilla.org/wscite$ScintillaVersion.zip"

Write-Host "Downloading Scintilla source: $ScintillaUri"
Invoke-WebRequest -Uri $ScintillaUri -OutFile $ScintillaZip

Write-Host "Downloading SciTE Windows package: $SciTeUri"
Invoke-WebRequest -Uri $SciTeUri -OutFile $SciTeZip

if (Test-Path $ScintillaExtract) { Remove-Item $ScintillaExtract -Recurse -Force }
if (Test-Path $SciTeExtract) { Remove-Item $SciTeExtract -Recurse -Force }
New-Item -ItemType Directory -Force -Path $ScintillaExtract, $SciTeExtract | Out-Null

Expand-Archive -Path $ScintillaZip -DestinationPath $ScintillaExtract -Force
Expand-Archive -Path $SciTeZip -DestinationPath $SciTeExtract -Force

$Header = Get-ChildItem -Path $ScintillaExtract -Filter "Scintilla.h" -File -Recurse | Select-Object -First 1
if (-not $Header) {
    throw "Scintilla.h was not found in the downloaded source archive."
}
$HeaderDir = $Header.Directory.FullName
Write-Host "Copying Scintilla headers from $HeaderDir"
Get-ChildItem -Path $HeaderDir -File | Copy-Item -Destination $Include -Force

$LexerDll = Get-ChildItem -Path $SciTeExtract -Filter "SciLexer.dll" -File -Recurse |
    Where-Object { $_.FullName -match "64|x64" } |
    Select-Object -First 1
if (-not $LexerDll) {
    $LexerDll = Get-ChildItem -Path $SciTeExtract -Filter "SciLexer.dll" -File -Recurse | Select-Object -First 1
}
if (-not $LexerDll) {
    throw "SciLexer.dll was not found in the downloaded SciTE package."
}
Copy-Item -Path $LexerDll.FullName -Destination (Join-Path $Bin "SciLexer.dll") -Force

Write-Host "Prepared Scintilla $ScintillaVersion."
Write-Host "Headers: $Include"
Write-Host "DLL:     $(Join-Path $Bin 'SciLexer.dll')"
Write-Host "Build from an x64 Developer PowerShell for VS 2022."
