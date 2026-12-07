// ============================================================
// main.js (renderer) — titik awal tampilan game.
// Urutan: muat pengaturan → buat UI & game → pilih profil pemain.
// ============================================================
import { SKINS } from './config.js';
import { Store, loadSettings, save, flush, freshProfile, isDesktop } from './storage.js';
import { initAudio } from './audio.js';
import { initInput } from './input.js';
import { komodo } from './draw/sprites.js';
import * as M from './game/missions.js';
import { createUI } from './ui/ui.js';
import { createGame } from './game/game.js';
import('./cheats.js').then(m => m.initCheats({ game, S, ui })).catch(console.error);

if (isDesktop) document.body.classList.add('desktop');

// S = status bersama: pengaturan + profil pemain aktif
const S = { ...(await loadSettings()), ...freshProfile(), pid: null, name: '' };
initAudio(S);

const actions = {};
const ui = createUI(S, actions);
const game = createGame(document.getElementById('game'), S, ui);

async function switchProfile(id) {
  if (S.pid) await flush(S);                 // simpan profil lama dulu
  const p = await Store.loadProfile(id);
  Object.assign(S, freshProfile(), p, { pid: p.id ?? id, name: p.name });
  M.ensure(S);
  await Store.setMeta('last_player', S.pid);
  save(S);
  game.toReady(); ui.refresh(); game.redraw();
}

Object.assign(actions, {
  start: () => game.start(),
  resume: () => game.setState('run'),
  pause: () => game.pause(),
  state: () => game.G.state,
  pauseIfRunning: () => { if (game.G.state === 'run') game.setState('pause'); },
  applyQ: () => game.applyQ(),
  redraw: () => game.redraw(),
  switchProfile,
  clearProfile: () => { Object.assign(S, freshProfile(), { pid: null, name: '' }); game.toReady(); ui.refresh(); },
});

initInput(document.getElementById('game'), S, {
  jump: () => game.press(),
  duck: b => game.duck(b),
  pause: () => { if (ui.view() !== 'play') ui.show('play'); else game.pause(); },
  escape: () => ui.escape(),
  hidden: () => { if (game.G.state === 'run') game.setState('pause'); },
  blocked: () => ui.modalOpen(),
  capturing: () => ui.capturing(),
  capture: code => ui.capture(code),
  toast: m => ui.toast(m),
});
document.getElementById('bPause').addEventListener('click', e => { e.currentTarget.blur(); game.pause(); });
window.addEventListener('beforeunload', () => flush(S));

// Logo
{ const g = document.getElementById('logo').getContext('2d'); g.scale(1.3, 1.3); komodo(g, 2, 6, SKINS[0], .8, 1, 1, false, true); }
document.getElementById('ver').textContent = isDesktop ? `v${await window.api.app.version()} · Desktop · SQLite` : 'Mode browser · localStorage';

// Pilih profil terakhir, atau minta buat profil baru
const players = await Store.listPlayers().catch(() => []);
const last = Number(await Store.getMeta('last_player').catch(() => null));
if (players.length) await switchProfile((players.find(p => p.id === last) || players[0]).id);
else ui.openProfiles(true);
ui.refresh();

// Untuk eksperimen di DevTools (npm run dev → F12): komodo.G.dist = 2390
window.komodo = game;
