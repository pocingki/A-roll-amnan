# Setup sekali di PC baru (Windows PowerShell):  powershell -ExecutionPolicy Bypass -File setup.ps1
$ErrorActionPreference = "Stop"
Write-Host "== Cek ffmpeg, node, python =="
foreach ($c in "ffmpeg", "node", "python") {
  if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { throw "$c belum terpasang. Lihat README." }
}
Write-Host "== Paket Node (Remotion) =="
npm install
Write-Host "== Paket Python (Whisper) =="
python -m pip install -r requirements.txt
Write-Host "== SFX & musik sintetis =="
python pipeline/run.py setup
Write-Host ""
Write-Host "Selesai. Buka Claude Code di folder ini lalu ketik: /edit-video"
