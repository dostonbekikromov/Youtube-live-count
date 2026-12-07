# Taps donatlarini doimiy kuzatadi: yangi donat kelsa data/donations.json ga yozib GitHub'ga push qiladi
# (va Pages'ni yangilaydi). Server/efir sahifasi shu fayldan oladi.
# Kerak: Node.js, git, gh (GitHub'ga kirilgan) va loyiha papkasida .env (TAPS_TOKEN=...; git'ga kirmaydi).
# Ishga tushirish: local\DONAT-YOQISH.bat  (Windows boshlanganda o'zi yonishi uchun Startup yorlig'i bor).
$ErrorActionPreference = 'Continue'
# Faqat bitta nusxa ishlasin
$created = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\YoutubeLiveCountDonat', [ref]$created)
if (-not $created) { exit 0 }
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$log = Join-Path $PSScriptRoot 'donat-kuzatuvchi.log'
$env:GIT_PUSH = '1'
$env:LISTEN_MIN = '720'   # 12 soat (Node'da setTimeout 24 kundan oshmasin); tugagach sikl qayta ulanadi
while ($true) {
  "$(Get-Date -Format s) node donations.mjs boshlandi" | Add-Content $log
  node donations.mjs *>> $log
  "$(Get-Date -Format s) to'xtadi (kod $LASTEXITCODE), 15 s dan keyin qayta" | Add-Content $log
  if ((Get-Item $log).Length -gt 1MB) { Get-Content $log -Tail 200 | Set-Content $log }
  Start-Sleep 15
}
