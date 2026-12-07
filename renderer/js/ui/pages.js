// ============================================================
// pages.js — isi halaman: Misi, Toko, Papan Skor, Statistik, Pengaturan.
// Papan skor & statistik dibaca dari database (SQLite di desktop).
// ============================================================
import { SKINS, UPGRADES, UP_COST, START_SHIELD_COST, POWERUPS, QN, MISSIONS, DEFAULT_CFG, keyLabel } from '../config.js';
import { komodo, powerup } from '../draw/sprites.js';
import * as M from '../game/missions.js';
import { save, Store, isDesktop } from '../storage.js';
import { sfx } from '../audio.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIFF_N = { santai: 'Santai', normal: 'Normal', sulit: 'Sulit' };
function fmtDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(s || ''));
  return m ? `${m[3]}/${m[2]}/${m[1].slice(2)} ${m[4]}:${m[5]}` : '';
}
function fmtTime(sec) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h} j ${m} m` : m ? `${m} m ${s} d` : `${s} d`;
}

export function createPages(S, A, ui) {
  let shopTab = 'up', listening = null;

  // ================= MISI =================
  function renderMissions() {
    $('missions').innerHTML = (S.missions || []).map(m => {
      const tpl = MISSIONS.find(x => x.id === m.id), pct = Math.min(100, m.prog / m.n * 100);
      return `<li><div class="mt"><b>${esc(M.text(m))}</b><span>${Math.min(m.prog, m.n)}/${m.n}</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <small><span class="rw">+${M.reward(m.tier)} koin</span> · tingkat ${m.tier + 1}${tpl.per === 'run' ? ' · harus dalam satu lari' : ' · akumulasi'}</small></li>`;
    }).join('');
  }

  // ================= TOKO =================
  function skinCanvas(s) {
    const c = document.createElement('canvas'); c.width = 240; c.height = 120;
    const g = c.getContext('2d'); g.scale(2.5, 2.5); komodo(g, 2, 6, s, .8);
    return c;
  }
  function renderShop() {
    $('shopWallet').textContent = S.wallet;
    for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', b.dataset.tab === shopTab);
    const body = $('shopBody'); body.innerHTML = '';
    if (shopTab === 'up') {
      body.innerHTML = '<div class="ups">' + UPGRADES.map(u => {
        const lv = S.up[u.id], max = lv >= UP_COST.length, cost = UP_COST[lv], now = u.base + u.step * lv;
        return `<div class="up"><canvas class="upi" data-pw="${u.id}" width="88" height="88"></canvas>
          <div><b>${u.nama}</b><small>${u.desc}: ${now} detik${max ? ' (maks)' : ` → ${now + u.step} detik`}</small>
          <div class="lv">${UP_COST.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="pri buy" data-buy="up:${u.id}" ${max || S.wallet < cost ? 'disabled' : ''}>${max ? 'Maks' : `<i class="coin"></i>${cost}`}</button></div>`;
      }).join('') + '</div>';
    } else if (shopTab === 'skin') {
      const grid = document.createElement('div'); grid.className = 'skins';
      for (const s of SKINS) {
        const own = S.owned.includes(s.id), using = S.skin === s.id && own;
        const b = document.createElement('button'); b.className = 'skin';
        b.setAttribute('aria-pressed', using); b.dataset.buy = 'skin:' + s.id;
        b.disabled = !own && S.wallet < s.harga;
        const n = document.createElement('b'); n.textContent = s.nama;
        const m = document.createElement('small');
        m.textContent = using ? 'Sedang dipakai' : own ? 'Klik untuk memakai' : `Beli ${s.harga} koin`;
        b.append(skinCanvas(s), n, m); grid.append(b);
      }
      body.append(grid);
    } else {
      body.innerHTML = `<div class="ups"><div class="up"><canvas class="upi" data-pw="perisai" width="88" height="88"></canvas>
        <div><b>Perisai awal</b><small>Langsung aktif saat mulai lari. Sekali pakai. Stok: ${S.startShield}</small></div>
        <button class="pri buy" data-buy="item:shield" ${S.wallet < START_SHIELD_COST ? 'disabled' : ''}><i class="coin"></i>${START_SHIELD_COST}</button></div></div>`;
    }
    for (const c of body.querySelectorAll('canvas[data-pw]')) {
      const g = c.getContext('2d'); g.scale(2, 2); powerup(g, 22, 22, c.dataset.pw, POWERUPS[c.dataset.pw].c);
    }
  }
  function buy(what) {
    if (!S.pid) return ui.needProfile();
    const [kind, id] = what.split(':');
    if (kind === 'up') {
      const cost = UP_COST[S.up[id]]; if (cost == null || S.wallet < cost) return;
      S.wallet -= cost; S.up[id]++; ui.toast('Upgrade berhasil');
    } else if (kind === 'skin') {
      const s = SKINS.find(x => x.id === id);
      if (!S.owned.includes(id)) { if (S.wallet < s.harga) return; S.wallet -= s.harga; S.owned.push(id); ui.toast('Skin ' + s.nama + ' dibeli'); }
      S.skin = id; A.redraw();
    } else if (kind === 'item') {
      if (S.wallet < START_SHIELD_COST) return;
      S.wallet -= START_SHIELD_COST; S.startShield++; ui.toast('Perisai awal +1');
    }
    sfx('buy'); save(S); ui.refresh(); renderShop();
  }
  $('v-shop').addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { shopTab = t.dataset.tab; return renderShop(); }
    const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.buy);
  });

  // ================= PAPAN SKOR =================
  async function loadBoard() {
    const mine = document.querySelector('input[name=board]:checked').value === 'mine';
    const body = $('boardBody');
    try {
      const rows = await Store.leaderboard({ limit: 15, mine: mine ? S.pid : null });
      body.innerHTML = rows.length ? rows.map((r, i) => `<tr class="${r.player_id === S.pid ? 'me' : ''}">
        <td><span class="rank ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</span></td><td>${esc(r.name)}</td><td>${esc(r.biome)}</td>
        <td>${esc(DIFF_N[r.difficulty] || r.difficulty)}</td><td>${esc(fmtDate(r.played_at))}</td>
        <td class="num">${+r.coins}</td><td class="num">${+r.score}</td></tr>`).join('')
        : '<tr><td colspan="7" class="empty">Belum ada skor. Mainkan satu lari dulu!</td></tr>';
    } catch (e) { body.innerHTML = `<tr><td colspan="7" class="empty">${esc(e.message)}</td></tr>`; }
  }
  for (const r of document.querySelectorAll('input[name=board]')) r.addEventListener('change', loadBoard);

  // ================= STATISTIK =================
  async function loadStats() {
    $('stName').textContent = S.name ? '· ' + S.name : '';
    if (!S.pid) { $('kpis').innerHTML = ''; return; }
    let st;
    try { st = await Store.stats(S.pid); } catch (e) { $('kpis').innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
    const a = st.agg;
    $('kpis').innerHTML = [['Total lari', a.runs], ['Rekor', a.best], ['Rata-rata skor', a.avg], ['Koin dari lari', a.coins],
      ['Waktu main', fmtTime(a.time)], ['Kombo tertinggi', '×' + a.combo]].map(([l, v]) => `<div class="kpi">${l}<b>${esc(v)}</b></div>`).join('');
    const rec = st.recent.slice().reverse(), max = Math.max(1, ...rec.map(r => r.score));
    $('recentChart').innerHTML = rec.length ? rec.map(r => `<i style="height:${Math.max(2, r.score / max * 100)}%" title="${+r.score} · ${esc(r.biome)}"></i>`).join('')
      : '<p class="empty" style="width:100%">Belum ada data.</p>';
    const bmax = Math.max(1, ...st.biomes.map(b => b.n));
    $('biomeBars').innerHTML = st.biomes.length ? st.biomes.map(b => `<div class="hb"><span>${esc(b.biome)}</span><div class="bar"><i style="width:${b.n / bmax * 100}%"></i></div><span>${+b.n}</span></div>`).join('')
      : '<p class="empty">Belum ada data.</p>';
    $('histBody').innerHTML = st.recent.length ? st.recent.map(r => `<tr><td>${esc(fmtDate(r.played_at))}</td><td>${esc(r.biome)}</td>
      <td>${esc(DIFF_N[r.difficulty] || r.difficulty)}</td><td class="num">${esc(fmtTime(r.duration_s))}</td><td class="num">×${+r.max_combo}</td>
      <td class="num">${+r.coins}</td><td class="num">${+r.score}</td></tr>`).join('')
      : '<tr><td colspan="7" class="empty">Belum ada riwayat.</td></tr>';
  }

  // ================= PENGATURAN =================
  const syncQ = () => {
    $('qHint').textContent = S.cfg.q === 'auto' ? `Otomatis: saat ini ${QN[S.autoQ] || 'Sedang'}. Turun sendiri jika game terasa berat.` : `Ditetapkan manual: ${QN[S.cfg.q]}.`;
  };
  const ACTS = [['jump', 'Lompat'], ['duck', 'Merunduk'], ['pause', 'Jeda']];
  function renderKeys() {
    $('keyRows').innerHTML = ACTS.map(([a, n]) => `<div class="krow"><span>${n}</span>
      <span>${S.cfg.keys[a].map(c => `<kbd>${esc(keyLabel(c))}</kbd>`).join(' ')}</span>
      <button class="sec ${listening === a ? 'listen' : ''}" data-key="${a}">${listening === a ? 'Tekan tombol…' : 'Ubah'}</button></div>`).join('')
      + '<div class="krow"><span>Kembalikan bawaan</span><span></span><button class="sec" data-key="reset">Reset</button></div>';
  }
  async function syncSet() {
    for (const g of document.querySelectorAll('#v-settings .seg')) for (const i of g.querySelectorAll('input')) i.checked = String(S.cfg[g.dataset.k]) === i.value;
    for (const i of document.querySelectorAll('#v-settings .sw input')) i.checked = !!S.cfg[i.dataset.k];
    $('vol').value = S.cfg.vol; $('volV').textContent = S.cfg.vol + '%';
    syncQ(); renderKeys();
    if (isDesktop) {
      try { $('dbInfo').innerHTML = 'Data tersimpan di database SQLite:<br><code>' + esc(await window.api.app.dbPath()) + '</code>'; } catch (e) { /* abaikan */ }
    } else $('dbInfo').textContent = 'Mode browser: data tersimpan di localStorage. Jalankan versi desktop (npm start) untuk memakai SQLite.';
  }
  $('v-settings').addEventListener('input', e => {
    const t = e.target, g = t.closest('[data-k]'); if (!g) return;
    const k = g.dataset.k;
    if (t.type === 'radio') S.cfg[k] = k === 'fps' ? +t.value : t.value;
    else if (t.type === 'checkbox') S.cfg[k] = t.checked;
    else if (t.type === 'range') { S.cfg.vol = +t.value; $('volV').textContent = S.cfg.vol + '%'; }
    save(S);
    if (k === 'q') { A.applyQ(); syncQ(); }
    $('hFps').hidden = !S.cfg.showFps;
    A.redraw();
  });
  $('keyRows').addEventListener('click', e => {
    const b = e.target.closest('[data-key]'); if (!b) return;
    if (b.dataset.key === 'reset') { S.cfg.keys = JSON.parse(JSON.stringify(DEFAULT_CFG.keys)); listening = null; save(S); renderKeys(); ui.refresh(); return; }
    listening = listening === b.dataset.key ? null : b.dataset.key; renderKeys();
  });
  function capture(code) {
    const act = listening; listening = null;
    if (code !== 'Escape' && act) {
      for (const [a] of ACTS) S.cfg.keys[a] = S.cfg.keys[a].filter(c => c !== code); // hindari tombol bentrok
      S.cfg.keys[act] = [code, ...S.cfg.keys[act].filter(c => c !== code)].slice(0, 2);
      save(S); ui.toast(`Tombol diubah: ${keyLabel(code)}`); ui.refresh();
    }
    renderKeys();
  }

  async function action(a, b) {
    if (a === 'backup' && isDesktop) {
      try { const p = await window.api.app.backup(); if (p) ui.toast('Cadangan disimpan'); } catch (e) { ui.toast(e.message); }
    } else if (a === 'openFolder' && isDesktop) window.api.app.openDataFolder();
    else if (a === 'reset') {
      if (!S.pid) return;
      if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Klik lagi untuk yakin'; return; }
      delete b.dataset.c; b.textContent = 'Reset progres profil ini';
      await Store.resetPlayer(S.pid); await A.switchProfile(S.pid); ui.toast('Progres profil direset');
    }
  }

  function render(v) {
    if (v === 'missions') renderMissions();
    else if (v === 'shop') renderShop();
    else if (v === 'board') loadBoard();
    else if (v === 'stats') loadStats();
    else if (v === 'settings') syncSet();
  }

  return { render, syncQ, action, capturing: () => !!listening, capture, cancelCapture: () => { listening = null; renderKeys(); } };
}
