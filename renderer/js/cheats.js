// ============================================================
// cheats.js — Menu Cheat Komodo Lari (buka/tutup: F8 atau Ctrl+Shift+K)
//
// Cara memasang: tambahkan SATU baris ini di akhir renderer/js/main.js
//   import('./cheats.js').then(m => m.initCheats({ game, S, ui })).catch(console.error);
//
// File ini tidak mengubah file game lain. Cheat dipasang dengan
// "membungkus" (monkey-patch) beberapa fungsi kelas World, Player,
// dan Store saat file ini dimuat. Hapus baris di atas = cheat hilang.
//
// Aturan adil: skor dari lari yang memakai cheat TIDAK dicatat ke
// papan skor dan tidak mengubah rekor (bisa diubah di menu).
// ============================================================
import { W, GY, PX, BIOMES, BIOME_LEN, SKINS, UPGRADES, UP_COST, DIFF, MISSIONS, POWERUPS } from './config.js';
import { World } from './game/world.js';
import { Player } from './game/player.js';
import * as M from './game/missions.js';
import { Store, save } from './storage.js';


// Status cheat (hanya selama aplikasi terbuka, tidak disimpan)
const C = { god: false, infJump: false, highJump: false, speed: 1, perm: new Set(), record: false };
const BASE_DIFF = JSON.parse(JSON.stringify(DIFF));
const anyOn = () => C.god || C.infJump || C.highJump || C.speed !== 1 || C.perm.size > 0;

export function initCheats({ game, S, ui }) {
  let worldRef = null, playerRef = null;
  let runCheated = false, bestBefore = S.best || 0;
  let clock = 0; const lastInject = {};
  let muteUntil = 0;

  const running = () => game.G.state === 'run';
  const durSec = k => { const u = UPGRADES.find(x => x.id === k); return u.base + u.step * (S.up?.[k] || 0); };
  const mark = () => { if (running()) runCheated = true; badge(); };

  // ---------- Patch: World ----------
  const oReset = World.prototype.reset;
  World.prototype.reset = function () {
    oReset.call(this);
    runCheated = anyOn();          // lari baru: dianggap curang jika ada cheat yang sedang aktif
    bestBefore = S.best || 0;
    badge();
  };
  const oBox = World.prototype.box;
  const NOWHERE = { x: -1e6, y: -1e6, w: 0, h: 0 };
  World.prototype.box = function (o) { return C.god ? NOWHERE : oBox.call(this, o); };   // kebal
  const oUpdate = World.prototype.update;
  World.prototype.update = function (v, st, slow) {
    worldRef = this;
    oUpdate.call(this, v, st, slow);
    clock += st / 60;
    for (const k of C.perm) {                                  // power-up permanen
      if (clock - (lastInject[k] ?? -1e9) >= durSec(k) * .85) { give(k, true); lastInject[k] = clock; }
    }
  };

  // ---------- Patch: Player ----------
  const oPUpdate = Player.prototype.update;
  Player.prototype.update = function (st, v) { playerRef = this; return oPUpdate.call(this, st, v); };
  const oJump = Player.prototype.jump;
  Player.prototype.jump = function () {
    let r = oJump.call(this);
    if (r === 0 && C.infJump) { this.vy = -10; r = 1; }       // lompat tanpa batas
    if (r && C.highJump) this.vy *= 1.3;                       // lompat tinggi
    return r;
  };

  // ---------- Patch: Store (papan skor tetap adil) ----------
  const oRecord = Store.recordRun;
  Store.recordRun = async (id, run) => {
    if (runCheated && !C.record) {
      S.best = bestBefore; save(S); ui.refresh();
      ui.toast('Skor tidak dicatat (cheat aktif)');
      return;
    }
    return oRecord(id, run);
  };

  // Sembunyikan toast "… aktif" saat power-up diberikan otomatis
  const oToast = ui.toast;
  ui.toast = msg => { if (performance.now() < muteUntil && / aktif$/.test(msg)) return; oToast(msg); };

  // Kecepatan dunia: skala nilai DIFF (objek config bisa diubah)
  function applySpeed() {
    for (const k in DIFF) { DIFF[k].v0 = BASE_DIFF[k].v0 * C.speed; DIFF[k].vm = BASE_DIFF[k].vm * C.speed; }
  }

  // ---------- Aksi ----------
  function give(type, silent) {
    if (!worldRef || !playerRef || !running()) return false;
    if (silent) muteUntil = performance.now() + 100;
    worldRef.pws.push({ t: type, x: PX + 44, y: playerRef.y + 18 });  // diletakkan tepat di komodo → langsung diambil
    return true;
  }
  const needRun = fn => () => { if (!running()) return oToast('Mulai lari dulu'); fn(); mark(); };
  const needProfile = fn => () => { if (!S.pid) return oToast('Pilih profil dulu'); fn(); save(S); ui.refresh(); };

  const ACTIONS = {
    // saat berlari
    pw_perisai: needRun(() => give('perisai')),
    pw_magnet: needRun(() => give('magnet')),
    pw_lambat: needRun(() => give('lambat')),
    pw_koin2x: needRun(() => give('koin2x')),
    clear: needRun(() => { for (const o of worldRef.obs) o.dead = true; worldRef.next = 400; oToast('Rintangan dihapus'); }),
    rain: needRun(() => {
      for (let i = 0; i < 24; i++) worldRef.cns.push({ x: W + 20 + i * 26, y: GY - 22 - Math.sin(i / 23 * Math.PI) * 70, a: i * .4 });
      oToast('Hujan koin!');
    }),
    score: needRun(() => { game.G.bonus += 1000; oToast('+1000 skor'); }),
    ...Object.fromEntries(BIOMES.map((b, i) => ['tp' + i, needRun(() => {
      const cycle = BIOME_LEN * BIOMES.length, cur = game.G.dist;
      let target = Math.floor(cur / cycle) * cycle + i * BIOME_LEN + 5;
      if (target <= cur) target += cycle;                      // selalu maju
      game.G.dist = target;
    })])),
    // profil
    coin100: needProfile(() => { S.wallet += 100; oToast('+100 koin'); }),
    coin1000: needProfile(() => { S.wallet += 1000; oToast('+1000 koin'); }),
    skins: needProfile(() => { S.owned = SKINS.map(s => s.id); oToast('Semua skin terbuka'); }),
    upmax: needProfile(() => { for (const u of UPGRADES) S.up[u.id] = UP_COST.length; oToast('Semua upgrade maksimal'); }),
    shield5: needProfile(() => { S.startShield = (S.startShield || 0) + 5; oToast('+5 Perisai awal'); }),
    missions: needProfile(() => {
      let total = 0;
      for (const m of [...S.missions]) {
        const tpl = MISSIONS.find(x => x.id === m.id);
        total += M.event(S, tpl.stat, m.n, 'max').reduce((a, d) => a + d.reward, 0);
      }
      oToast(`3 misi selesai: +${total} koin`);
    }),
    off: () => {
      C.god = C.infJump = C.highJump = false; C.speed = 1; C.perm.clear(); applySpeed();
      sync(); badge(); oToast('Semua cheat dimatikan');
    },
  };

  // ---------- Tampilan panel ----------
  const style = document.createElement('style');
  style.textContent = `
  .cp{position:fixed;top:72px;right:18px;z-index:40;width:300px;max-height:calc(100vh - 90px);display:flex;flex-direction:column;
    background:#101a16;border:1px solid #2f4a3d;border-radius:16px;box-shadow:0 24px 48px -16px #000;color:#e8efe6;font:13px/1.4 "Segoe UI",system-ui,sans-serif}
  .cp[hidden]{display:none}
  .cp-h{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 14px;border-bottom:1px solid #24332c;cursor:move;user-select:none}
  .cp-h b{flex:1;font-size:14px;color:#ff9a5c}
  .cp-h small{color:#93a59a}
  .cp-h button{min-height:28px;width:28px;padding:0;border-radius:8px;background:#17231e;border:1px solid #24332c;color:#e8efe6}
  .cp-b{overflow:auto;padding:4px 14px 14px}
  .cp h5{margin:12px 0 6px;font-size:11px;font-weight:600;color:#93a59a;text-transform:none}
  .cp label.t{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;cursor:pointer}
  .cp label.t input{width:34px;height:18px;appearance:none;border-radius:99px;background:#24332c;position:relative;cursor:pointer;flex:none;margin:0}
  .cp label.t input::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:.15s}
  .cp label.t input:checked{background:#ff7a3d}
  .cp label.t input:checked::after{left:18px}
  .cp .g{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .cp .g button,.cp .w{min-height:32px;padding:0 8px;border-radius:9px;background:#17231e;border:1px solid #24332c;color:#e8efe6;font:600 12.5px inherit;cursor:pointer}
  .cp .g button:hover,.cp .w:hover{border-color:#93a59a}
  .cp .w{width:100%;margin-top:10px}
  .cp .w.off{color:#ff8a73;border-color:rgba(255,90,60,.4)}
  .cp input[type=range]{width:100%;accent-color:#ff7a3d}
  .cp .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
  .cheat-badge{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:#ff7a3d;color:#2a1104;font:700 11px "Segoe UI",sans-serif;padding:3px 10px;border-radius:99px;pointer-events:none;z-index:2}
  .cheat-badge[hidden]{display:none}`;
  document.head.append(style);

  const toggles = [['god', 'Kebal (tidak bisa kalah)'], ['infJump', 'Lompat tanpa batas'], ['highJump', 'Lompat tinggi']];
  const panel = document.createElement('div');
  panel.className = 'cp'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Menu cheat');
  panel.innerHTML = `
    <div class="cp-h"><b>Menu Cheat</b><small>F8</small><button data-cx="close" aria-label="Tutup">✕</button></div>
    <div class="cp-b">
      <h5>Permainan</h5>
      ${toggles.map(([k, t]) => `<label class="t">${t}<input type="checkbox" data-ct="${k}"></label>`).join('')}
      <label style="display:block;padding:6px 0">Kecepatan dunia <b id="cpSpd">1.0×</b><input type="range" min="0.5" max="2" step="0.1" value="1" id="cpSpeed"></label>
      <h5>Power-up permanen</h5>
      ${Object.entries(POWERUPS).map(([k, p]) => `<label class="t"><span><i class="dot" style="background:${p.c}"></i>${p.nama}</span><input type="checkbox" data-cp="${k}"></label>`).join('')}
      <h5>Saat berlari</h5>
      <div class="g">
        ${Object.entries(POWERUPS).map(([k, p]) => `<button data-cx="pw_${k}"><i class="dot" style="background:${p.c}"></i>${p.nama}</button>`).join('')}
        <button data-cx="clear">Hapus rintangan</button><button data-cx="rain">Hujan koin</button>
        <button data-cx="score">+1000 skor</button><span></span>
      </div>
      <h5>Pindah bioma</h5>
      <div class="g">${BIOMES.map((b, i) => `<button data-cx="tp${i}">${b.nama}</button>`).join('')}</div>
      <h5>Profil</h5>
      <div class="g">
        <button data-cx="coin100">+100 koin</button><button data-cx="coin1000">+1000 koin</button>
        <button data-cx="skins">Buka semua skin</button><button data-cx="upmax">Upgrade maks</button>
        <button data-cx="shield5">+5 Perisai awal</button><button data-cx="missions">Selesaikan misi</button>
      </div>
      <h5>Aturan</h5>
      <label class="t">Catat skor curang ke papan skor<input type="checkbox" id="cpRecord"></label>
      <button class="w off" data-cx="off">Matikan semua cheat</button>
    </div>`;
  document.body.append(panel);

  const badgeEl = document.createElement('div');
  badgeEl.className = 'cheat-badge'; badgeEl.textContent = 'CHEAT'; badgeEl.hidden = true;
  document.querySelector('.stage')?.append(badgeEl);
  function badge() { badgeEl.hidden = !(anyOn() || runCheated); }

  function sync() {
    for (const i of panel.querySelectorAll('[data-ct]')) i.checked = C[i.dataset.ct];
    for (const i of panel.querySelectorAll('[data-cp]')) i.checked = C.perm.has(i.dataset.cp);
    panel.querySelector('#cpSpeed').value = C.speed;
    panel.querySelector('#cpSpd').textContent = C.speed.toFixed(1) + '×';
    panel.querySelector('#cpRecord').checked = C.record;
  }

  panel.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.ct) C[t.dataset.ct] = t.checked;
    else if (t.dataset.cp) { if (t.checked) { C.perm.add(t.dataset.cp); delete lastInject[t.dataset.cp]; } else C.perm.delete(t.dataset.cp); }
    else if (t.id === 'cpRecord') C.record = t.checked;
    if (t.checked && t.id !== 'cpRecord') mark();
    badge(); t.blur();
  });
  panel.querySelector('#cpSpeed').addEventListener('input', e => {
    C.speed = +e.target.value; applySpeed();
    panel.querySelector('#cpSpd').textContent = C.speed.toFixed(1) + '×';
    if (C.speed !== 1) mark(); badge();
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-cx]'); if (!b) return;
    b.blur();
    if (b.dataset.cx === 'close') return toggle(false);
    ACTIONS[b.dataset.cx]?.();
  });

  // Seret panel lewat judulnya
  const head = panel.querySelector('.cp-h');
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = ev => {
      panel.style.left = Math.max(0, Math.min(innerWidth - r.width, ev.clientX - dx)) + 'px';
      panel.style.top = Math.max(0, Math.min(innerHeight - 60, ev.clientY - dy)) + 'px';
      panel.style.right = 'auto';
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', () => head.removeEventListener('pointermove', move), { once: true });
  });

  function toggle(force) {
    panel.hidden = force === undefined ? !panel.hidden : !force;
    if (!panel.hidden) sync();
  }
  document.addEventListener('keydown', e => {
    if (e.code === 'F8' || (e.ctrlKey && e.shiftKey && e.code === 'KeyK')) { e.preventDefault(); toggle(); }
  });

  // Untuk DevTools: cheats.toggle(), cheats.state
  window.cheats = { toggle, state: C, actions: ACTIONS };
}
