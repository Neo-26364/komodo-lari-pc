// ============================================================
// missions.js — 3 misi aktif. Selesai → dapat koin, misi baru muncul
// dengan target lebih tinggi.
// ============================================================
import { MISSIONS } from '../config.js';

const tpl = id => MISSIONS.find(m => m.id === id);

function target(t, tier) {
  const n = t.n;
  return tier < n.length ? n[tier] : Math.round(n[n.length - 1] * (1 + (tier - n.length + 1) * .5));
}
export const reward = tier => 40 + tier * 30;

function make(S, exclude) {
  const pool = MISSIONS.filter(m => !exclude.includes(m.id));
  const t = pool[Math.floor(Math.random() * pool.length)];
  const tier = S.mTier[t.id] || 0;
  return { id: t.id, tier, n: target(t, tier), prog: 0 };
}

export function ensure(S) {
  S.mTier = S.mTier || {};
  S.missions = (S.missions || []).filter(m => tpl(m.id));
  while (S.missions.length < 3) S.missions.push(make(S, S.missions.map(m => m.id)));
}

// Misi "dalam satu lari" diulang dari nol tiap mulai
export function runStart(S) { for (const m of S.missions) if (tpl(m.id).per === 'run') m.prog = 0; }

export const text = m => tpl(m.id).t(m.n);

// mode 'add' = tambah, 'max' = simpan nilai tertinggi. Mengembalikan misi yang selesai.
export function event(S, stat, val, mode = 'add') {
  const done = [];
  for (let i = 0; i < S.missions.length; i++) {
    const m = S.missions[i];
    if (tpl(m.id).stat !== stat) continue;
    m.prog = mode === 'max' ? Math.max(m.prog, val) : m.prog + val;
    if (m.prog >= m.n) {
      const r = reward(m.tier);
      S.wallet += r;
      S.mTier[m.id] = m.tier + 1;
      done.push({ text: text(m), reward: r });
      S.missions[i] = make(S, S.missions.map(x => x.id));
    }
  }
  return done;
}
