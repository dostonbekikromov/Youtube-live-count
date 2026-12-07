@echo off
rem Donat kuzatuvchini yashirin oynada ishga tushiradi (allaqachon ishlayotgan bo'lsa, ikkinchisini ochmaydi)
powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.CommandLine -like '*donat-kuzatuvchi.ps1*' }) { exit 0 } else { Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','%~dp0donat-kuzatuvchi.ps1' }"
