@echo off
rem Donat va efir hodisalari (like/chat) kuzatuvchilarini yashirin oynada ishga tushiradi. Ikkinchi nusxa ochilmaydi.
start "" powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File "%~dp0donat-kuzatuvchi.ps1"
start "" powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File "%~dp0events-kuzatuvchi.ps1"
echo Kuzatuvchilar ishga tushirildi. Loglar: %~dp0*.log
timeout /t 3 >nul
