// ============================================================
// storage.js — penyimpanan data dengan dua "backend":
//   1) Desktop (Electron): window.api → proses utama → SQLite
//   2) Browser (Live Server): localStorage (cadangan untuk uji)
// Bagian lain game cukup memanggil Store.xxx() tanpa peduli backend.
// ============================================================
import { DEFAULT_CFG } from './config.js';

const api = window.api;
export const isDesktop = !!(api && api.isDesktop);

export const freshProfile = () => ({
  best: 0, wallet: 0, earned: 0, plays: 0, skin: 'hijau', owned: ['hijau'],
  up: { perisai: 0, magnet: 0, lambat: 0, koin2x: 0 }, startShield: 0, missions: [], mTier: {},
});
const PROFILE_KEYS = Object.keys(freshProfile());

// ---------- Backend browser (localStorage) ----------
const LS = 'komodo-lari-pc';
const empty = () => ({ players: [], runs: [], settings: {}, meta: {}, seq: 1 });
function rd() { try { return JSON.parse(localStorage.getItem(LS)) || empty(); } catch (e) { return empty(); } }
function wr(d) { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) { /* penuh/diblokir */ } }
function cleanName(n) {
  n = String(n ?? '').replace(/\s+/g, ' ').trim();
  if (n.length < 1 || n.length > 20) throw new Error('Nama harus 1–20 karakter');
  return n;
}
const now = () => new Date().toLocaleString('sv-SE').replace('T', ' ');

const web = {
  async listPlayers() { return rd().players.map(({ id, name, best, plays, wallet, skin, last_played }) => ({ id, name, best, plays, wallet, skin, last_played })); },
  async createPlayer(name) {
    const d = rd(), n = cleanName(name);
    if (d.players.some(p => p.name.toLowerCase() === n.toLowerCase())) throw new Error('Nama sudah dipakai');
    const p = { id: d.seq++, name: n, ...freshProfile() }; d.players.push(p); wr(d); return p.id;
  },
  async renamePlayer(id, name) {
    const d = rd(), n = cleanName(name);
    if (d.players.some(p => p.id !== id && p.name.toLowerCase() === n.toLowerCase())) throw new Error('Nama sudah dipakai');
    const p = d.players.find(p => p.id === id); if (p) p.name = n; wr(d);
  },
  async removePlayer(id) { const d = rd(); d.players = d.players.filter(p => p.id !== id); d.runs = d.runs.filter(r => r.player_id !== id); wr(d); },
  async resetPlayer(id) { const d = rd(); const p = d.players.find(p => p.id === id); if (p) Object.assign(p, freshProfile()); d.runs = d.runs.filter(r => r.player_id !== id); wr(d); },
  async loadProfile(id) { const p = rd().players.find(p => p.id === id); if (!p) throw new Error('Profil tidak ditemukan'); return { ...freshProfile(), ...p }; },
  async saveProfile(id, P) { const d = rd(), p = d.players.find(p => p.id === id); if (!p) return; Object.assign(p, P, { last_played: now() }); wr(d); },
  async recordRun(id, r) {
    const d = rd(); d.runs.push({ id: d.seq++, player_id: id, score: r.score, coins: r.coins, biome: r.biome, max_combo: r.maxCombo, duration_s: r.duration, difficulty: r.difficulty, played_at: now() });
    if (d.runs.length > 1000) d.runs = d.runs.slice(-1000); wr(d);
  },
  async leaderboard({ limit = 10, mine = null } = {}) {
    const d = rd(), names = Object.fromEntries(d.players.map(p => [p.id, p.name]));
    return d.runs.filter(r => names[r.player_id] && (mine == null || r.player_id === mine))
      .sort((a, b) => b.score - a.score || a.id - b.id).slice(0, limit).map(r => ({ ...r, name: names[r.player_id] }));
  },
  async stats(id) {
    const rs = rd().runs.filter(r => r.player_id === id), n = rs.length;
    const sum = k => rs.reduce((a, r) => a + (r[k] || 0), 0);
    const by = {}; for (const r of rs) by[r.biome] = (by[r.biome] || 0) + 1;
    return {
      agg: { runs: n, best: n ? Math.max(...rs.map(r => r.score)) : 0, avg: n ? Math.round(sum('score') / n) : 0, coins: sum('coins'), time: sum('duration_s'), combo: n ? Math.max(...rs.map(r => r.max_combo || 0)) : 0 },
      biomes: Object.entries(by).map(([biome, n]) => ({ biome, n })).sort((a, b) => b.n - a.n),
      recent: rs.slice(-20).reverse(),
    };
  },
  async getSettings() { return rd().settings; },
  async setSettings(o) { const d = rd(); Object.assign(d.settings, o); wr(d); },
  async getMeta(k) { const v = rd().meta[k]; return v == null ? null : String(v); },
  async setMeta(k, v) { const d = rd(); d.meta[k] = v; wr(d); },
};

// ---------- Backend desktop (SQLite lewat Electron) ----------
const desk = isDesktop ? {
  listPlayers: () => api.players.list(),
  createPlayer: n => api.players.create(n),
  renamePlayer: (id, n) => api.players.rename(id, n),
  removePlayer: id => api.players.remove(id),
  resetPlayer: id => api.players.reset(id),
  loadProfile: id => api.profile.load(id),
  saveProfile: (id, P) => api.profile.save(id, P),
  recordRun: (id, r) => api.runs.record(id, r),
  leaderboard: o => api.runs.leaderboard(o),
  stats: id => api.runs.stats(id),
  getSettings: () => api.settings.get(),
  setSettings: o => api.settings.set(o),
  getMeta: k => api.meta.get(k),
  setMeta: (k, v) => api.meta.set(k, v),
} : null;

export const Store = desk || web;

// ---------- Pengaturan aplikasi ----------
export async function loadSettings() {
  let s = {};
  try { s = await Store.getSettings() || {}; } catch (e) { console.error(e); }
  const c = s.cfg || {};
  return {
    cfg: { ...DEFAULT_CFG, ...c, keys: { ...DEFAULT_CFG.keys, ...(c.keys || {}) } },
    sound: s.sound !== false,
    autoQ: s.autoQ || null,
  };
}

// ---------- Simpan (ditunda 250 ms; beberapa perubahan digabung jadi satu) ----------
let timer = null;
export function save(S) { clearTimeout(timer); timer = setTimeout(() => flush(S), 250); }
export async function flush(S) {
  clearTimeout(timer);
  const jobs = [Store.setSettings({ cfg: S.cfg, sound: S.sound, autoQ: S.autoQ })];
  if (S.pid) {
    const P = {}; for (const k of PROFILE_KEYS) P[k] = S[k];
    jobs.push(Store.saveProfile(S.pid, P));
  }
  try { await Promise.all(jobs); } catch (e) { console.error('Gagal menyimpan:', e); }
}
