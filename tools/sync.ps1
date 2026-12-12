# Uploads C:\aleksandaratanasov.com\_export to your R2 bucket. Existing remote files are never deleted.
param([string]$Remote = "r2")   # the remote name you chose in `rclone config` (check with: rclone listremotes)
$Bucket = "aleksandar-portfolio"
$Rclone = "C:\rclone-v1.76.1-windows-amd64\rclone.exe"
$Export = Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) "_export"
if (-not (Test-Path $Export)) { Write-Host "Nothing to upload. Run: py tools\process_media.py" -ForegroundColor Yellow; exit 1 }
& $Rclone copy $Export "${Remote}:${Bucket}" --progress --transfers 8 --checkers 16 --s3-no-check-bucket --header-upload "Cache-Control: public, max-age=604800"
