// Uji otomatis lapisan database. Jalankan: npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const db = require('../main/db');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'komodo-db-'));

test('membuat database & tabel', async () => {
  const file = await db.init(dir);
  assert.ok(fs.existsSync(file));
});

test('membuat, memuat, dan menyimpan profil', () => {
  const id = db.createPlayer('Aiden');
  assert.throws(() => db.createPlayer('aiden'), /sudah dipakai/);
  assert.throws(() => db.createPlayer(''), /1–20/);
  const p = db.loadProfile(id);
  assert.deepStrictEqual(p.owned, ['hijau']);
  assert.strictEqual(p.up.perisai, 0);
  p.wallet = 250; p.up.magnet = 2; p.owned.push('biru'); p.skin = 'biru';
  p.missions = [{ id: 'coins', tier: 1, n: 30, prog: 12 }, { id: 'dbl', tier: 0, n: 10, prog: 3 }, { id: 'pw', tier: 0, n: 3, prog: 0 }];
  p.mTier = { coins: 1 };
  db.saveProfile(id, p);
  const q = db.loadProfile(id);
  assert.strictEqual(q.wallet, 250);
  assert.strictEqual(q.up.magnet, 2);
  assert.deepStrictEqual(q.owned.sort(), ['biru', 'hijau']);
  assert.strictEqual(q.missions.length, 3);
  assert.strictEqual(q.missions[0].prog, 12);
  assert.strictEqual(q.mTier.coins, 1);
});

test('riwayat lari, papan skor, statistik', () => {
  const a = db.listPlayers()[0].id, b = db.createPlayer('Budi');
  db.recordRun(a, { score: 1200, coins: 30, biome: 'Hutan Bambu', maxCombo: 12, duration: 65, difficulty: 'normal' });
  db.recordRun(a, { score: 400, coins: 8, biome: 'Savana Komodo', maxCombo: 3, duration: 20, difficulty: 'normal' });
  db.recordRun(b, { score: 2500, coins: 50, biome: 'Pantai Senja', maxCombo: 20, duration: 120, difficulty: 'sulit' });
  const lb = db.leaderboard({ limit: 10 });
  assert.strictEqual(lb[0].name, 'Budi');
  assert.strictEqual(db.leaderboard({ mine: a }).length, 2);
  const s = db.stats(a);
  assert.strictEqual(s.agg.runs, 2);
  assert.strictEqual(s.agg.best, 1200);
  assert.strictEqual(s.agg.avg, 800);
  assert.strictEqual(s.biomes.length, 2);
});

test('hapus pemain ikut menghapus datanya (ON DELETE CASCADE)', () => {
  const b = db.listPlayers().find(p => p.name === 'Budi').id;
  db.removePlayer(b);
  assert.strictEqual(db.leaderboard().length, 2);
});

test('pengaturan & data tersimpan ke file', async () => {
  db.setSettings({ cfg: { q: 'low' }, sound: false });
  db.setMeta('last_player', 1);
  db.flush();
  await db.init(dir); // muat ulang dari file
  assert.strictEqual(db.getSettings().cfg.q, 'low');
  assert.strictEqual(db.getMeta('last_player'), '1');
  assert.strictEqual(db.listPlayers().length, 1);
});
