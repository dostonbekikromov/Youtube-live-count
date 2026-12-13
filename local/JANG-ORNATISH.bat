@echo off
rem Davlatlar jangi: yangi kompyuterda bir martalik ornatish
chcp 65001 >nul
cd /d "%~dp0.."
node local\jang-ornatish.mjs
pause
