@echo off
rem Davlatlar jangi: efir havolasini soraydi va oyin serverini ishga tushiradi (OBS: http://localhost:5174/)
chcp 65001 >nul
cd /d "%~dp0.."
set "LINK="
set /p "LINK=Efir havolasini joylang va Enter (chatsiz bolsa shunchaki Enter): "
node jang.mjs "%LINK%"
pause
