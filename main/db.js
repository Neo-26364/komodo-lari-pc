// ============================================================
// db.js — lapisan database SQLite (berjalan di proses utama Node.js).
//
// Memakai sql.js: SQLite asli yang dikompilasi ke WebAssembly,
// jadi TIDAK perlu Visual Studio Build Tools / Python untuk kompilasi.
// Database dimuat ke memori, lalu disimpan ke file
// "komodo-lari.sqlite" di folder data aplikasi setiap ada perubahan.
// File itu bisa dibuka dengan "DB Browser for SQLite".
// ============================================================
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

let SQL = null, db = null, file = null, timer = null;

const UPGRADE_IDS = ['perisai', 'magnet', 'lambat', 'koin2x'];
const DEFAULT_SKIN = 'hijau';

// ---------- Inisialisasi ----------
async function init(dir) {
  fs.mkdirSync(dir, { recursive: true });
  file = path.join(dir, 'komodo-lari.sqlite');
  // Di aplikasi terpaket, file .wasm berada di app.asar.unpacked
  const wasm = require.resolve('sql.js/dist/sql-wasm.wasm').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
  SQL = await initSqlJs({ locateFile: () => wasm });
  db = fs.existsSync(file) ? new SQL.Database(fs.readFileSync(file)) : new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  flush();
  return file;
}

// ---------- Simpan ke disk (ditunda 400 ms agar tidak terlalu sering) ----------
function persist() { clearTimeout(timer); timer = setTimeout(flush, 400); }
function flush() {
  clearTimeout(timer);
  if (!db) return;
  const data = db.export();             // export() membuka ulang DB → PRAGMA perlu diset lagi
  db.run('PRAGMA foreign_keys = ON');
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, Buffer.from(data));
  fs.renameSync(tmp, file);             // tulis atomik: aman jika listrik mati saat menyimpan
}

// ---------- Helper query ----------
function all(sql, params = {}) {
  const st = db.prepare(sql);
  st.bind(params);
  const rows = [];
  while (st.step()) rows.push(st.getAsObject());
  st.free();
  return rows;
}
const one = (sql, params) => all(sql, params)[0] || null;
const run = (sql, params = {}) => db.run(sql, params);
function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); persist(); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

// ---------- Validasi input dari tampilan ----------
const int = (v, min = 0, max = 1e9) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
const str = (v, max = 40) => String(v ?? '').slice(0, max);
function cleanName(name) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (n.length < 1 || n.length > 20) throw new Error('Nama harus 1–20 karakter');
  return n;
}
const pid = id => { const n = int(id, 1); if (!one('SELECT id FROM players WHERE id=$id', { $id: n })) throw new Error('Profil tidak ditemukan'); return n; };

// ---------- Pemain ----------
function listPlayers() {
  return all(`SELECT id, name, best, plays, wallet, skin, last_played
              FROM players ORDER BY COALESCE(last_played, created_at) DESC`);
}
function createPlayer(name) {
  const n = cleanName(name);
  if (one('SELECT id FROM players WHERE name=$n', { $n: n })) throw new Error('Nama sudah dipakai');
  return tx(() => {
    run('INSERT INTO players(name) VALUES ($n)', { $n: n });
    const id = one('SELECT last_insert_rowid() AS id').id;
    run('INSERT INTO owned_skins(player_id, skin_id) VALUES ($id, $s)', { $id: id, $s: DEFAULT_SKIN });
    return id;
  });
}
function renamePlayer(id, name) {
  const n = cleanName(name), p = pid(id);
  if (one('SELECT id FROM players WHERE name=$n AND id<>$id', { $n: n, $id: p })) throw new Error('Nama sudah dipakai');
  tx(() => run('UPDATE players SET name=$n WHERE id=$id', { $n: n, $id: p }));
}
function removePlayer(id) { const p = pid(id); tx(() => run('DELETE FROM players WHERE id=$id', { $id: p })); }
function resetPlayer(id) {
  const p = pid(id);
  tx(() => {
    run(`UPDATE players SET wallet=0, earned=0, best=0, plays=0, skin=$s, start_shield=0 WHERE id=$id`, { $id: p, $s: DEFAULT_SKIN });
    for (const t of ['runs', 'upgrades', 'owned_skins', 'missions', 'mission_tiers']) run(`DELETE FROM ${t} WHERE player_id=$id`, { $id: p });
    run('INSERT INTO owned_skins(player_id, skin_id) VALUES ($id, $s)', { $id: p, $s: DEFAULT_SKIN });
  });
}

// ---------- Profil (progres) ----------
function loadProfile(id) {
  const p = pid(id), $ = { $id: p };
  const row = one('SELECT * FROM players WHERE id=$id', $);
  const up = Object.fromEntries(UPGRADE_IDS.map(k => [k, 0]));
  for (const r of all('SELECT upgrade_id, level FROM upgrades WHERE player_id=$id', $)) up[r.upgrade_id] = r.level;
  const mTier = {};
  for (const r of all('SELECT mission_id, tier FROM mission_tiers WHERE player_id=$id', $)) mTier[r.mission_id] = r.tier;
  return {
    id: p, name: row.name, best: row.best, wallet: row.wallet, earned: row.earned, plays: row.plays,
    skin: row.skin, startShield: row.start_shield, up, mTier,
    owned: all('SELECT skin_id FROM owned_skins WHERE player_id=$id ORDER BY bought_at', $).map(r => r.skin_id),
    missions: all('SELECT mission_id AS id, tier, target AS n, progress AS prog FROM missions WHERE player_id=$id ORDER BY slot', $),
  };
}

function saveProfile(id, P) {
  const p = pid(id), $id = p;
  tx(() => {
    run(`UPDATE players SET wallet=$w, earned=$e, best=$b, plays=$pl, skin=$s, start_shield=$ss,
         last_played=datetime('now','localtime') WHERE id=$id`,
      { $w: int(P.wallet), $e: int(P.earned), $b: int(P.best), $pl: int(P.plays), $s: str(P.skin, 20), $ss: int(P.startShield, 0, 999), $id });
    for (const k of UPGRADE_IDS)
      run(`INSERT INTO upgrades(player_id, upgrade_id, level) VALUES ($id,$k,$l)
           ON CONFLICT(player_id, upgrade_id) DO UPDATE SET level=excluded.level`, { $id, $k: k, $l: int(P.up?.[k], 0, 5) });
    for (const s of (P.owned || []).slice(0, 50))
      run('INSERT OR IGNORE INTO owned_skins(player_id, skin_id) VALUES ($id,$s)', { $id, $s: str(s, 20) });
    run('DELETE FROM missions WHERE player_id=$id', { $id });
    (P.missions || []).slice(0, 3).forEach((m, slot) =>
      run(`INSERT INTO missions(player_id, slot, mission_id, tier, target, progress) VALUES ($id,$slot,$m,$t,$n,$pr)`,
        { $id, $slot: slot, $m: str(m.id, 20), $t: int(m.tier, 0, 99), $n: int(m.n, 1), $pr: int(m.prog) }));
    for (const [k, t] of Object.entries(P.mTier || {}).slice(0, 50))
      run(`INSERT INTO mission_tiers(player_id, mission_id, tier) VALUES ($id,$k,$t)
           ON CONFLICT(player_id, mission_id) DO UPDATE SET tier=excluded.tier`, { $id, $k: str(k, 20), $t: int(t, 0, 99) });
  });
}

// ---------- Riwayat lari, papan skor, statistik ----------
function recordRun(id, r) {
  const p = pid(id);
  tx(() => run(`INSERT INTO runs(player_id, score, coins, biome, max_combo, duration_s, difficulty)
                VALUES ($id,$s,$c,$b,$mc,$d,$df)`,
    { $id: p, $s: int(r.score), $c: int(r.coins), $b: str(r.biome), $mc: int(r.maxCombo), $d: Math.max(0, Number(r.duration) || 0), $df: str(r.difficulty, 10) }));
}

function leaderboard({ limit = 10, mine = null } = {}) {
  return all(`SELECT r.score, r.coins, r.biome, r.difficulty, r.played_at, p.name, p.id AS player_id
              FROM runs r JOIN players p ON p.id = r.player_id
              WHERE ($mine IS NULL OR r.player_id = $mine)
              ORDER BY r.score DESC, r.id ASC LIMIT $lim`,
    { $mine: mine == null ? null : int(mine, 1), $lim: int(limit, 1, 100) });
}

function stats(id) {
  const $ = { $id: pid(id) };
  return {
    agg: one(`SELECT COUNT(*) AS runs, COALESCE(MAX(score),0) AS best, COALESCE(ROUND(AVG(score)),0) AS avg,
                     COALESCE(SUM(coins),0) AS coins, COALESCE(SUM(duration_s),0) AS time, COALESCE(MAX(max_combo),0) AS combo
              FROM runs WHERE player_id=$id`, $),
    biomes: all('SELECT biome, COUNT(*) AS n FROM runs WHERE player_id=$id GROUP BY biome ORDER BY n DESC', $),
    recent: all(`SELECT score, coins, biome, difficulty, max_combo, duration_s, played_at
                 FROM runs WHERE player_id=$id ORDER BY id DESC LIMIT 20`, $),
  };
}

// ---------- Pengaturan & meta ----------
function getSettings() {
  const o = {};
  for (const r of all('SELECT key, value FROM settings')) { try { o[r.key] = JSON.parse(r.value); } catch (e) { /* lewati */ } }
  return o;
}
function setSettings(obj) {
  tx(() => {
    for (const [k, v] of Object.entries(obj || {}).slice(0, 30))
      run(`INSERT INTO settings(key, value) VALUES ($k,$v) ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
        { $k: str(k, 40), $v: JSON.stringify(v ?? null).slice(0, 5000) });
  });
}
const getSetting = (k, d) => { const s = getSettings(); return k in s ? s[k] : d; };
const setSetting = (k, v) => setSettings({ [k]: v });
function getMeta(k) { const r = one('SELECT value FROM meta WHERE key=$k', { $k: str(k) }); return r ? r.value : null; }
function setMeta(k, v) { tx(() => run('INSERT INTO meta(key,value) VALUES ($k,$v) ON CONFLICT(key) DO UPDATE SET value=excluded.value', { $k: str(k), $v: str(v, 200) })); }

function backup(dest) { flush(); fs.copyFileSync(file, dest); }
const filePath = () => file;

module.exports = {
  init, flush, backup, filePath,
  listPlayers, createPlayer, renamePlayer, removePlayer, resetPlayer,
  loadProfile, saveProfile, recordRun, leaderboard, stats,
  getSettings, setSettings, getSetting, setSetting, getMeta, setMeta,
};
