# One-time setup: installs Python + ffmpeg + Pillow and creates the folder structure.
$Root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
foreach ($d in "video","photo","attachments","_export") { New-Item -ItemType Directory -Force -Path (Join-Path $Root $d) | Out-Null }
winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements
winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
Write-Host "`nClose this window, open a NEW PowerShell, then run:  py -m pip install -r tools\requirements.txt" -ForegroundColor Green
