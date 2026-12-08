# Efir hodisalari (like + chat ismlari) kuzatuvchisi. Faqat bitta nusxa ishlaydi.
$created = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\YoutubeLiveCountEvents', [ref]$created)
if (-not $created) { exit 0 }
Set-Location (Split-Path -Parent $PSScriptRoot)
$log = Join-Path $PSScriptRoot 'events-kuzatuvchi.log'
while ($true) {
  node events.mjs 2>&1 | ForEach-Object { "$_" } | Add-Content -Encoding utf8 $log
  "$(Get-Date -Format s) to'xtadi, 15 s dan keyin qayta" | Add-Content -Encoding utf8 $log
  if ((Get-Item $log).Length -gt 1MB) { Get-Content $log -Tail 200 | Set-Content -Encoding utf8 $log }
  Start-Sleep 15
}
