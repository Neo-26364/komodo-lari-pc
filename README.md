# Komodo Lari — Versi PC

Game *endless runner* komodo untuk PC. Ini aplikasi desktop sungguhan: jalan di jendela sendiri tanpa browser, punya database **SQLite**, dan bisa dibuat menjadi file **.exe**.

## Bahasa & teknologi yang dipakai

| Bahasa / teknologi | Dipakai untuk | File |
|---|---|---|
| **JavaScript (Node.js)** | Proses utama: jendela, database, file | `main/*.js` |
| **JavaScript (browser)** | Logika game, gambar Canvas, UI | `renderer/js/**` |
| **SQL (SQLite)** | Struktur database & semua query | `main/schema.sql`, `main/db.js` |
| **HTML** | Kerangka tampilan | `renderer/index.html` |
| **CSS** | Tampilan PC (tema gelap, responsif) | `renderer/css/style.css` |
| **JSON** | Konfigurasi proyek & build | `package.json`, `.vscode/*.json` |
| **Batch (Windows)** | Jalan & buat installer sekali klik | `jalankan.bat`, `buat-installer.bat` |
| **Bash (Linux/macOS)** | Skrip jalan | `jalankan.sh` |

Framework: **Electron** (Node.js + Chromium). Database: **sql.js**, yaitu SQLite asli yang dikompilasi ke WebAssembly, jadi tidak perlu Visual Studio Build Tools atau Python untuk kompilasi.

## Yang perlu dipasang
1. **Node.js LTS** (versi 20 atau lebih baru) dari https://nodejs.org. npm sudah ikut terpasang.
2. **VS Code**
3. Opsional: ekstensi **SQLite Viewer** di VS Code, atau aplikasi **DB Browser for SQLite**, untuk melihat isi database.

## Cara menjalankan

**Cara paling mudah (Windows):** klik dua kali `jalankan.bat`. Pertama kali, skrip ini memasang dependensi (perlu internet, sekitar 1–3 menit).

**Lewat terminal VS Code** (Terminal → New Terminal):
```bash
npm install        # sekali saja, di awal
npm start          # jalankan game
npm run dev        # mode pengembang (DevTools terbuka, F12)
npm run start:lite # mode ringan: tanpa akselerasi GPU (laptop kentang / driver lama)
npm test           # uji otomatis database
```
Bisa juga tekan **F5** di VS Code (konfigurasi sudah ada di `.vscode/launch.json`).

## Membuat file .exe
```bash
npm run dist:win
```
Atau klik dua kali `buat-installer.bat`. Hasilnya muncul di folder `dist/`:
- `Komodo Lari Setup 1.0.0.exe`: installer
- `Komodo Lari 1.0.0.exe`: versi portable, tanpa instal

Buat installer Windows di PC Windows. Untuk Linux: `npm run dist:linux` (AppImage).

## Struktur folder
```
komodo-lari-pc/
├── package.json            Konfigurasi proyek, skrip npm, pengaturan build .exe
├── jalankan.bat / .sh      Jalankan sekali klik
├── buat-installer.bat      Buat .exe sekali klik
├── main/                   ── PROSES UTAMA (Node.js) ──
│   ├── main.js             Jendela, protokol app://, F11, IPC handler
│   ├── preload.js          Jembatan aman tampilan ↔ Node (window.api)
│   ├── db.js               Semua query SQLite + validasi data
│   └── schema.sql          Struktur tabel (SQL)
├── renderer/               ── TAMPILAN GAME (HTML/CSS/JS) ──
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── main.js         Titik awal tampilan, memilih profil
│       ├── config.js       ★ Semua angka: kesulitan, harga, skin, bioma, misi
│       ├── storage.js      Penyimpanan: SQLite (desktop) / localStorage (browser)
│       ├── input.js        Keyboard (bisa diatur), mouse, gamepad
│       ├── audio.js        Efek suara (Web Audio API)
│       ├── draw/           Gambar karakter & latar (Canvas 2D)
│       ├── game/           Inti game, fisika, rintangan, misi
│       └── ui/             Halaman: Main, Misi, Toko, Papan Skor, Statistik, Pengaturan
└── tests/db.test.js        Uji otomatis database (node:test)
```

## Alur data
```
[Tampilan / renderer]  --window.api-->  [preload.js]  --IPC-->  [main.js]  -->  [db.js]  -->  komodo-lari.sqlite
```
Tampilan **tidak bisa** mengakses file atau Node.js secara langsung (`contextIsolation`, `sandbox`). Semua permintaan lewat `window.api`, dan `db.js` memvalidasi setiap data sebelum disimpan.

## Database SQLite
Lokasi file:
- Windows: `C:\Users\<nama>\AppData\Roaming\Komodo Lari\komodo-lari.sqlite`
- Linux: `~/.config/Komodo Lari/komodo-lari.sqlite`

Lokasinya juga tampil di **Pengaturan → Data**, lengkap dengan tombol **Buka folder data** dan **Cadangkan database**.

| Tabel | Isi |
|---|---|
| `players` | Profil pemain: nama, koin, rekor, skin |
| `runs` | Riwayat setiap lari: skor, koin, bioma, kombo, durasi, kesulitan, waktu |
| `upgrades` | Level upgrade toko per pemain |
| `owned_skins` | Skin yang sudah dibeli |
| `missions` | 3 misi aktif per pemain |
| `mission_tiers` | Tingkat tiap jenis misi |
| `settings` | Pengaturan aplikasi (JSON) |
| `meta` | Versi skema, pemain terakhir |

Contoh query yang dipakai (papan skor, di `db.js`):
```sql
SELECT r.score, r.biome, p.name
FROM runs r JOIN players p ON p.id = r.player_id
ORDER BY r.score DESC LIMIT 15;
```

## Fitur versi PC
- Tampilan desktop: menu samping, tombol angka **1–6** untuk pindah halaman, **F11** layar penuh, jendela bisa diubah ukurannya (posisi & ukuran diingat)
- **Profil pemain** (multi-akun) di SQLite
- **Papan skor** semua pemain dan **Statistik** (grafik 20 lari terakhir, bioma, riwayat)
- **Atur tombol sendiri** dan dukungan **gamepad** (Xbox/PS: A lompat, ↓ merunduk, Start jeda)
- Cadangkan database ke file
- Semua fitur game: 4 bioma, misi, toko, power-up, kombo, kualitas grafis otomatis

## Tips laptop kentang
- Pengaturan → Kualitas **Rendah** dan batas FPS **30**
- Jalankan dengan `npm run start:lite` atau `jalankan.bat lite` jika layar berkedip atau patah-patah karena driver GPU

## Catatan ukuran
Electron membawa mesin Chromium sendiri, jadi installer berukuran sekitar 80–100 MB dan RAM yang terpakai sekitar 150–250 MB. Kode game sendiri hanya sekitar 150 KB. Kalau butuh aplikasi di bawah 20 MB, alternatifnya **Tauri** (memakai bahasa Rust), tetapi Tauri butuh instalasi Rust dan Visual Studio Build Tools.

## Mode browser
Folder `renderer/` juga bisa dibuka dengan **Live Server** untuk uji cepat. Di mode ini data disimpan di localStorage, bukan SQLite.

## Debug
`npm run dev`, lalu buka Console (F12):
```js
komodo.G.dist = 2390   // lompat ke dekat bioma Gunung Api
komodo.G               // lihat status game
```
