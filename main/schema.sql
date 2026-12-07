-- ============================================================
-- schema.sql — struktur database SQLite Komodo Lari
-- Dijalankan setiap aplikasi dibuka (aman diulang: IF NOT EXISTS).
-- ============================================================

-- Profil pemain (bisa lebih dari satu di satu PC)
CREATE TABLE IF NOT EXISTS players (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  wallet        INTEGER NOT NULL DEFAULT 0,   -- koin yang bisa dibelanjakan
  earned        INTEGER NOT NULL DEFAULT 0,   -- total koin yang pernah didapat
  best          INTEGER NOT NULL DEFAULT 0,   -- skor tertinggi
  plays         INTEGER NOT NULL DEFAULT 0,   -- jumlah permainan
  skin          TEXT    NOT NULL DEFAULT 'hijau',
  start_shield  INTEGER NOT NULL DEFAULT 0,   -- stok item "Perisai awal"
  created_at    TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  last_played   TEXT
);

-- Riwayat setiap lari
CREATE TABLE IF NOT EXISTS runs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  score       INTEGER NOT NULL,
  coins       INTEGER NOT NULL DEFAULT 0,
  biome       TEXT    NOT NULL,
  max_combo   INTEGER NOT NULL DEFAULT 0,
  duration_s  REAL    NOT NULL DEFAULT 0,
  difficulty  TEXT    NOT NULL DEFAULT 'normal',
  played_at   TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_runs_score  ON runs(score DESC);
CREATE INDEX IF NOT EXISTS idx_runs_player ON runs(player_id, id DESC);

-- Level upgrade toko per pemain
CREATE TABLE IF NOT EXISTS upgrades (
  player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  upgrade_id  TEXT    NOT NULL,
  level       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, upgrade_id)
);

-- Skin yang sudah dibeli
CREATE TABLE IF NOT EXISTS owned_skins (
  player_id  INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  skin_id    TEXT    NOT NULL,
  bought_at  TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  PRIMARY KEY (player_id, skin_id)
);

-- 3 misi aktif per pemain (slot 0..2)
CREATE TABLE IF NOT EXISTS missions (
  player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot        INTEGER NOT NULL,
  mission_id  TEXT    NOT NULL,
  tier        INTEGER NOT NULL DEFAULT 0,
  target      INTEGER NOT NULL,
  progress    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, slot)
);

-- Tingkat tiap jenis misi (naik setiap misi itu selesai)
CREATE TABLE IF NOT EXISTS mission_tiers (
  player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mission_id  TEXT    NOT NULL,
  tier        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, mission_id)
);

-- Pengaturan aplikasi (kunci → nilai JSON)
CREATE TABLE IF NOT EXISTS settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

-- Data meta (versi skema, pemain terakhir, dll.)
CREATE TABLE IF NOT EXISTS meta (
  key    TEXT PRIMARY KEY,
  value  TEXT
);
INSERT OR IGNORE INTO meta(key, value) VALUES ('schema_version', '1');
