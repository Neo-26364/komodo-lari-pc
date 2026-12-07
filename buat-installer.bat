@echo off
REM ==========================================================
REM  buat-installer.bat - membuat file .exe (installer + portable)
REM  Hasilnya ada di folder "dist"
REM ==========================================================
cd /d "%~dp0"
where node >nul 2>nul || (echo [!] Pasang Node.js dulu: https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
call npm run dist:win
if errorlevel 1 (echo [!] Gagal membuat installer. & pause & exit /b 1)
explorer dist
