@echo off
rem Davlatlar jangi: eng yangi kodni oladi, efir havolasini soraydi va oyin serverini ishga tushiradi (OBS: http://localhost:5174/)
chcp 65001 >nul
cd /d "%~dp0.."
git pull -q --rebase --autostash
set "LINK="
set /p "LINK=Efir havolasini joylang va Enter (chatsiz bolsa shunchaki Enter): "
node jang.mjs "%LINK%"
pause
