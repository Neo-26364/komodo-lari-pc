// ============================================================
// ui.js — inti antarmuka: navigasi halaman, HUD, layar mulai/jeda/
// tamat, toast, strip info, dan jendela profil pemain.
// A = aksi dari main.js (start, pause, switchProfile, dll.)
// ============================================================
import { POWERUPS, MISSIONS, keyLabel } from '../config.js';
import * as M from '../game/missions.js';
import { save, Store } from '../storage.js';
import { sfx } from '../audio.js';
import { createPages } from './pages.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(Math.floor(n)).padStart(5, '0');
const VIEWS = ['play', 'missions', 'shop', 'board', 'stats', 'settings'];

export function createUI(S, A) {
  const ui = {};
  let view = 'play', modal = null, forceProfile = false;
  ui.view = () => view;
  ui.modalOpen = () => !!modal;

  // ---------- Layar dalam arena ----------
  const SCR = { ready: 'sStart', pause: 'sPause', over: 'sOver' };
  ui.screen = s => { for (const k in SCR) $(SCR[k]).classList.toggle('on', k === s); };
  ui.over = r => {
    $('oScore').textContent = r.score; $('oCoin').textContent = r.coins; $('oBest').textContent = r.best;
    $('oCombo').textContent = r.combo; $('oBiome').textContent = r.biome;
    $('oBadge').innerHTML = r.rec ? '<span class="badge">Rekor baru!</span>' : '';
    $('oDone').innerHTML = r.done.map(m => `<li>${esc(m.text)} <b>+${m.reward}</b></li>`).join('');
  };

  // ---------- Toast ----------
  ui.toast = msg => {
    const box = $('toasts');
    while (box.children.length >= 2) box.firstChild.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.append(t);
    setTimeout(() => t.classList.add('out'), 1800); setTimeout(() => t.remove(), 2100);
  };

  // ---------- HUD (diperbarui hanya jika berubah) ----------
  let hS = -1, hC = -1, hB = -1, hK = '', hP = '';
  ui.hud = d => {
    if (d.score !== hS) { hS = d.score; $('hScore').textContent = pad(d.score); }
    if (d.coins !== hC) { hC = d.coins; $('hCoin').textContent = d.coins; }
    if (d.best !== hB) { hB = d.best; $('hBest').textContent = pad(d.best); }
    $('hScoreP').classList.toggle('flash', d.flash);
    const k = d.combo >= 5 ? 'Kombo ×' + d.combo : '';
    if (k !== hK) { hK = k; $('hCombo').textContent = k; $('hCombo').hidden = !k; }
    let sig = ''; for (const key in d.pw) if (d.pw[key] > 0) sig += key + Math.ceil(d.pw[key] / 30);
    if (sig !== hP) {
      hP = sig;
      $('hPw').innerHTML = Object.keys(d.pw).filter(key => d.pw[key] > 0).map(key =>
        `<div class="chip" style="--c:${POWERUPS[key].c}">${POWERUPS[key].nama} ${Math.ceil(d.pw[key] / 60)}s<i style="width:${Math.min(100, d.pw[key] / d.dur(key) * 100)}%"></i></div>`).join('');
    }
  };
  ui.fps = t => { if (S.cfg.showFps) $('hFps').textContent = t; };

  const pages = createPages(S, A, ui);
  ui.syncQ = pages.syncQ;

  // ---------- Navigasi ----------
  ui.show = v => {
    if (!VIEWS.includes(v)) return;
    if (v !== 'play') A.pauseIfRunning();
    view = v;
    for (const s of document.querySelectorAll('.view')) s.classList.toggle('on', s.id === 'v-' + v);
    for (const b of document.querySelectorAll('.side [data-view]')) {
      if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    pages.render(v);
    if (v === 'play') { A.redraw(); renderMini(); }
  };
  ui.escape = () => {
    if (pages.capturing()) pages.cancelCapture();
    else if (modal) closeProfiles();
    else if (view !== 'play') ui.show('play');
  };
  ui.capturing = () => pages.capturing();
  ui.capture = code => pages.capture(code);

  // ---------- Strip di bawah arena ----------
  function renderMini() {
    $('miniMissions').innerHTML = (S.missions || []).map(m => {
      const pct = Math.min(100, m.prog / m.n * 100);
      return `<li><span>${esc(M.text(m))}</span><div class="bar"><i style="width:${pct}%"></i></div><span>${Math.min(m.prog, m.n)}/${m.n}</span></li>`;
    }).join('') || '<li><span>Pilih profil untuk melihat misi.</span></li>';
    const k = S.cfg.keys;
    $('keyHints').innerHTML = [['jump', 'Lompat (2× di udara)'], ['duck', 'Merunduk / jatuh cepat'], ['pause', 'Jeda']]
      .map(([a, t]) => `<li><span>${k[a].map(c => `<kbd>${esc(keyLabel(c))}</kbd>`).join(' ')}</span><span>${t}</span></li>`).join('');
    $('kStart').textContent = keyLabel(k.jump[0]);
  }

  ui.refresh = () => {
    $('wallet').textContent = S.wallet ?? 0;
    $('pName').textContent = S.name || 'Pilih profil';
    $('pAvatar').textContent = S.name ? S.name[0].toUpperCase() : '?';
    $('hello').textContent = S.name ? `Siap lari, ${S.name}?` : 'Siap lari?';
    renderMini();
    if (view === 'missions' || view === 'shop' || view === 'settings') pages.render(view);
  };

  // ---------- Profil pemain ----------
  async function renderPlist() {
    let list = [];
    try { list = await Store.listPlayers(); } catch (e) { $('perr').textContent = e.message; }
    $('plist').innerHTML = list.map(p => `<li class="${p.id === S.pid ? 'cur' : ''}">
      <span class="avatar">${esc(p.name[0].toUpperCase())}</span>
      <button class="pick" data-pid="${+p.id}"><span>${esc(p.name)}<small>Rekor ${+p.best} · ${+p.plays} main · ${+p.wallet} koin</small></span></button>
      <button class="del" data-del="${+p.id}" title="Hapus profil">Hapus</button></li>`).join('');
    $('profHint').textContent = list.length ? 'Pilih profil, atau buat yang baru. Setiap profil punya koin, skin, upgrade, misi, dan rekor sendiri.'
      : 'Selamat datang! Buat profil dulu untuk mulai bermain.';
    return list;
  }
  async function openProfiles(force = false) {
    A.pauseIfRunning();
    modal = 'mProfiles'; forceProfile = force;
    $('mProfiles').classList.add('on'); $('perr').textContent = '';
    $('profClose').hidden = force;
    await renderPlist();
    $('pname').focus();
  }
  function closeProfiles() {
    if (forceProfile && !S.pid) return;
    modal = null; $('mProfiles').classList.remove('on');
  }
  ui.needProfile = async () => { const l = await Store.listPlayers().catch(() => []); openProfiles(!l.length); };
  ui.openProfiles = openProfiles;

  $('pform').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const id = await Store.createPlayer($('pname').value);
      $('pname').value = '';
      await A.switchProfile(id);
      forceProfile = false; closeProfiles(); sfx('buy'); ui.toast('Profil dibuat');
    } catch (err) { $('perr').textContent = err.message; }
  });
  $('plist').addEventListener('click', async e => {
    const pick = e.target.closest('[data-pid]'), del = e.target.closest('[data-del]');
    if (pick) { await A.switchProfile(+pick.dataset.pid); forceProfile = false; closeProfiles(); }
    else if (del) {
      if (!del.dataset.c) { del.dataset.c = 1; del.textContent = 'Yakin?'; return; }
      const id = +del.dataset.del;
      try {
        await Store.removePlayer(id);
        if (id === S.pid) { A.clearProfile(); }
        const list = await renderPlist();
        if (!S.pid) { if (list.length) await A.switchProfile(list[0].id); else openProfiles(true); }
      } catch (err) { $('perr').textContent = err.message; }
    }
  });
  $('mProfiles').addEventListener('click', e => { if (e.target.id === 'mProfiles') closeProfiles(); });

  // ---------- Suara & layar penuh ----------
  function soundUi() {
    $('bSound').setAttribute('aria-pressed', S.sound);
    $('wave').style.display = S.sound ? '' : 'none';
  }
  async function fullscreen() {
    if (window.api) return window.api.app.toggleFullscreen();
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch (e) { ui.toast('Layar penuh tidak didukung di sini'); }
  }

  // ---------- Klik (delegasi untuk semua tombol data-view / data-a) ----------
  document.addEventListener('click', e => {
    const v = e.target.closest('[data-view]');
    if (v) { v.blur(); ui.show(v.dataset.view); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    b.blur();
    const a = b.dataset.a;
    if (a === 'start') { ui.show('play'); A.start(); }
    else if (a === 'resume') A.resume();
    else if (a === 'profiles') openProfiles(false);
    else if (a === 'close') closeProfiles();
    else if (a === 'sound') { S.sound = !S.sound; save(S); soundUi(); }
    else if (a === 'fullscreen') fullscreen();
    else if (a === 'quit') window.api && window.api.app.quit();
    else pages.action(a, b);
  });

  // Tombol angka 1–6 untuk pindah halaman (saat tidak sedang berlari)
  document.addEventListener('keydown', e => {
    if (modal || pages.capturing() || A.state() === 'run') return;
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const n = /^Digit([1-6])$/.exec(e.code);
    if (n) { e.preventDefault(); ui.show(VIEWS[+n[1] - 1]); }
  });

  soundUi();
  $('hFps').hidden = !S.cfg.showFps;
  return ui;
}
