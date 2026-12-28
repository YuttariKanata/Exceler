$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$Exe = Join-Path $Root "bin\ExcelerScintillaLab.exe"
if (-not (Test-Path $Exe)) {
    & (Join-Path $Root "build.ps1")
}
Start-Process -FilePath $Exe -WorkingDirectory (Join-Path $Root "bin")
