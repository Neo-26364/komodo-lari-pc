@echo off
REM ==========================================================
REM  jalankan.bat - klik dua kali untuk menjalankan Komodo Lari
REM  (Windows Batch Script)
REM ==========================================================
title Komodo Lari
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js belum terpasang.
  echo     Unduh versi LTS di https://nodejs.org lalu jalankan file ini lagi.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Memasang dependensi untuk pertama kali, mohon tunggu 1-3 menit...
  call npm install
  if errorlevel 1 (
    echo [!] npm install gagal. Periksa koneksi internet lalu coba lagi.
    pause
    exit /b 1
  )
)

REM Tambahkan "lite" saat menjalankan untuk mode ringan: jalankan.bat lite
if /i "%1"=="lite" (
  call npm run start:lite
) else (
  call npm start
)
