#!/usr/bin/env bash
# ==========================================================
#  jalankan.sh — menjalankan Komodo Lari di Linux / macOS (Bash)
#  Pakai: ./jalankan.sh        atau   ./jalankan.sh lite
# ==========================================================
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "[!] Node.js belum terpasang. Unduh versi LTS di https://nodejs.org"
  exit 1
fi
[ -d node_modules ] || { echo "Memasang dependensi..."; npm install; }
if [ "$1" = "lite" ]; then npm run start:lite; else npm start; fi
