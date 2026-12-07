// ============================================================
// config.js — semua angka & data game ada di sini.
// Ubah file ini untuk mengatur kesulitan, harga, skin, bioma, dll.
// ============================================================

// Ukuran dunia game (koordinat logis, bukan piksel layar)
export const W = 960;      // lebar arena
export const H = 300;      // tinggi arena
export const GY = 250;     // garis tanah (ground Y)
export const PX = 60;      // posisi X komodo

// Panjang satu bioma (dalam poin jarak)
export const BIOME_LEN = 800;

export const QN = { low: 'Rendah', mid: 'Sedang', high: 'Tinggi' };

// Tingkat kesulitan: v0 = kecepatan awal, vm = tambahan kecepatan maksimum,
// bird = skor mulai munculnya elang, gap = jarak antar rintangan [min, max]
export const DIFF = {
  santai: { v0: 5,   vm: 6, bird: 400, gap: [340, 620] },
  normal: { v0: 6,   vm: 8, bird: 250, gap: [280, 540] },
  sulit:  { v0: 7.5, vm: 9, bird: 100, gap: [230, 460] },
};

export const DEFAULT_CFG = {
  q: 'auto', fps: 60, diff: 'normal',
  deco: true, part: true, shake: true, showFps: false, vol: 70,
  // Tombol (kode KeyboardEvent.code). Tombol pertama bisa diganti di Pengaturan.
  keys: { jump: ['Space', 'ArrowUp'], duck: ['ArrowDown', 'KeyS'], pause: ['KeyP', 'Escape'] },
};

// Nama tombol yang ramah dibaca
export function keyLabel(code) {
  const map = { Space: 'Spasi', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc',
    Enter: 'Enter', ShiftLeft: 'Shift', ShiftRight: 'Shift Kanan', ControlLeft: 'Ctrl', ControlRight: 'Ctrl Kanan', Tab: 'Tab' };
  if (map[code]) return map[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  return code || '–';
}

// Skin komodo: g = badan, d = gelap/bintik, y = perut, e = mata
export const SKINS = [
  { id: 'hijau',  nama: 'Komodo',   harga: 0,   g: '#5d8a4a', d: '#3c5f30', y: '#e3d3a1', e: '#2a1a0a' },
  { id: 'biru',   nama: 'Samudra',  harga: 120, g: '#3d7fb8', d: '#245a88', y: '#cfe4f3', e: '#0d2238' },
  { id: 'emas',   nama: 'Emas',     harga: 300, g: '#d9a52a', d: '#a5761a', y: '#fbefc4', e: '#3a2406' },
  { id: 'obs',    nama: 'Obsidian', harga: 500, g: '#35313f', d: '#1e1b26', y: '#7d7594', e: '#ff5a3d' },
  { id: 'sakura', nama: 'Sakura',   harga: 800, g: '#e58fb0', d: '#b8567d', y: '#fde3ec', e: '#3a0f22' },
];

// Power-up di arena
export const POWERUPS = {
  perisai: { nama: 'Perisai',   c: '#3f8fd8' },
  magnet:  { nama: 'Magnet',    c: '#e2483a' },
  lambat:  { nama: 'Jam Pasir', c: '#8a5cf0' },
  koin2x:  { nama: 'Koin 2×',   c: '#e0a21a' },
};

// Upgrade di toko: durasi = base + step × level (detik)
export const UPGRADES = [
  { id: 'perisai', nama: 'Perisai',   desc: 'Lama perisai aktif',      base: 12, step: 3 },
  { id: 'magnet',  nama: 'Magnet',    desc: 'Lama magnet menarik koin', base: 8,  step: 2 },
  { id: 'lambat',  nama: 'Jam Pasir', desc: 'Lama gerak lambat',        base: 5,  step: 1 },
  { id: 'koin2x',  nama: 'Koin 2×',   desc: 'Lama koin bernilai ganda', base: 10, step: 2 },
];
export const UP_COST = [60, 140, 260, 420, 650]; // harga level 1..5
export const START_SHIELD_COST = 100;            // item sekali pakai

// Bioma: berganti tiap BIOME_LEN poin. obs = bobot peluang rintangan.
export const BIOMES = [
  { id: 'savana', nama: 'Savana Komodo', night: false,
    sky: ['#7fcdef', '#fde6bd'], sun: '#ffd45c', far: '#a6c5b6', hill: '#5f9f69', hill2: '#4a8a57',
    deco: '#2f6b3f', cl: '#ffffff', gr: '#e9d09d', gl: '#c8a66b', sp: '#d2b47c',
    obs: { batu: 3, tunggul: 2, bambu: 1, elang: 2 } },
  { id: 'hutan', nama: 'Hutan Bambu', night: false,
    sky: ['#94d8bd', '#eef6d6'], sun: '#fff2a8', far: '#8fb9a0', hill: '#3f7d4f', hill2: '#2f6a40',
    deco: '#5b9a33', cl: '#f4fff4', gr: '#a3825a', gl: '#6f5333', sp: '#8a6c45',
    obs: { bambu: 4, tunggul: 2, batu: 1, elang: 2 } },
  { id: 'pantai', nama: 'Pantai Senja', night: false,
    sky: ['#ff9e7a', '#ffe2a6'], sun: '#fff0a0', far: '#3e8fb0', hill: '#e7c07a', hill2: '#d7ab62',
    deco: '#2c5a3a', cl: '#ffd6c6', gr: '#f3dca6', gl: '#d7b673', sp: '#e2c48a',
    obs: { batu: 2, kepiting: 3, elang: 2 } },
  { id: 'gunung', nama: 'Gunung Api', night: true,
    sky: ['#0b1030', '#5a2a3a'], sun: '#f3efe0', far: '#4a3550', hill: '#33283d', hill2: '#2a2032',
    deco: '#1a141f', cl: '#4a3a5a', gr: '#3a3040', gl: '#ff6a2a', sp: '#54465a',
    obs: { batuLava: 3, meteor: 2, elang: 2 } },
];

// Misi: n = target per tingkat; per 'run' = dalam satu lari, 'total' = akumulasi
export const MISSIONS = [
  { id: 'coins', per: 'run',   stat: 'coins',    n: [15, 30, 50],    t: n => `Kumpulkan ${n} koin dalam satu lari` },
  { id: 'score', per: 'run',   stat: 'score',    n: [500, 1000, 2000], t: n => `Capai skor ${n} dalam satu lari` },
  { id: 'dbl',   per: 'total', stat: 'dbl',      n: [10, 25, 50],    t: n => `Lompat ganda ${n} kali` },
  { id: 'duck',  per: 'total', stat: 'duckBird', n: [3, 8, 15],      t: n => `Merunduk di bawah ${n} elang` },
  { id: 'pw',    per: 'total', stat: 'pw',       n: [3, 6, 10],      t: n => `Ambil ${n} power-up` },
  { id: 'smash', per: 'total', stat: 'smash',    n: [2, 5, 10],      t: n => `Hancurkan ${n} rintangan dengan perisai` },
  { id: 'combo', per: 'run',   stat: 'combo',    n: [10, 20, 30],    t: n => `Raih kombo koin ×${n}` },
  { id: 'biome', per: 'run',   stat: 'biome',    n: [1, 2, 3],       t: n => `Capai bioma ke-${n + 1} (${BIOMES[n % BIOMES.length].nama})` },
];
