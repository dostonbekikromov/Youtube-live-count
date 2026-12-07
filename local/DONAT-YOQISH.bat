@echo off
rem Donat kuzatuvchini yashirin oynada ishga tushiradi. Ikkinchi nusxa ochilmaydi (skript ichida tekshiriladi).
start "" powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File "%~dp0donat-kuzatuvchi.ps1"
echo Donat kuzatuvchi ishga tushirildi. Log: %~dp0donat-kuzatuvchi.log
timeout /t 3 >nul
