// ============================================================
// game.js — inti permainan: status, loop, skor, tabrakan,
// power-up, kombo, bioma, misi, dan kualitas grafis otomatis.
// ============================================================
import { W, H, GY, PX, DIFF, BIOMES, BIOME_LEN, UPGRADES, SKINS, POWERUPS, QN } from '../config.js';
import { Player } from './player.js';
import { World } from './world.js';
import { Particles } from './particles.js';
import * as BG from '../draw/background.js';
import * as M from './missions.js';
import { sfx } from '../audio.js';
import { save, Store } from '../storage.js';

const R = (a, b) => a + Math.random() * (b - a);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function createGame(cv, S, ui) {
  const cx = cv.getContext('2d', { alpha: false });
  const player = new Player(), world = new World(), fx = new Particles();
  const dpr = window.devicePixelRatio || 1;
  const pw = { perisai: 0, magnet: 0, lambat: 0, koin2x: 0 }; // sisa waktu (frame)
  const G = { state: 'ready', Q: 'mid', scale: 1, dirty: true, t: 0 };
  let inv = 0, shake = 0, flash = 0, diedAt = 0;

  const dur = k => { const u = UPGRADES.find(u => u.id === k); return (u.base + u.step * S.up[k]) * 60; };
  const skin = () => SKINS.find(s => s.id === S.skin && S.owned.includes(s.id)) || SKINS[0];
  const score = () => Math.floor(G.dist + G.bonus);

  // ---------- Kualitas grafis ----------
  function applyQ() {
    if (!S.autoQ) {
      const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4;
      S.autoQ = c <= 2 || m <= 2 ? 'low' : (c >= 8 && m >= 8 && dpr > 1 ? 'high' : 'mid');
    }
    G.Q = S.cfg.q === 'auto' ? S.autoQ : S.cfg.q;
    G.scale = G.Q === 'low' ? .6 : G.Q === 'mid' ? 1 : Math.min(2, dpr);
    cv.width = Math.round(W * G.scale); cv.height = Math.round(H * G.scale);
    cx.setTransform(G.scale, 0, 0, G.scale, 0, 0);
    cx.imageSmoothingEnabled = G.Q !== 'low';
    BG.setQuality(G.scale, G.Q);
    G.dirty = true;
  }

  // ---------- Status ----------
  function resetRun() {
    player.reset(); world.reset(); fx.clear();
    for (const k in pw) pw[k] = 0;
    Object.assign(G, { dist: 0, bonus: 0, coins: 0, sp: 6, bgx: 0, bi: 0, prev: 0, bt: 1, bCount: 0, time: 0,
      combo: 0, comboT: 0, maxCombo: 0, lastMile: 0, done: [] });
    inv = 0; shake = 0; flash = 0;
  }
  resetRun();

  function setState(s) { G.state = s; ui.screen(s); G.dirty = true; }

  function start() {
    resetRun(); M.runStart(S);
    if (S.startShield > 0) { S.startShield--; pw.perisai = dur('perisai'); ui.toast('Perisai awal dipakai'); save(S); }
    setState('run'); sfx('start'); ui.refresh();
  }
  function jump() {
    const r = player.jump();
    if (r === 1) sfx('jump');
    else if (r === 2) { sfx('dbl'); fx.puff(PX + 40, player.y + 34, 6, '#ffffff', S.cfg.part, G.Q); mission('dbl', 1); }
  }
  function press() {
    if (ui.modalOpen()) return;
    if (!S.pid) { ui.needProfile(); return; }
    if (ui.view() !== 'play') { ui.show('play'); return; }
    if (G.state === 'run') jump();
    else if (G.state === 'pause') setState('run');
    else if (G.state === 'ready' || (G.state === 'over' && performance.now() - diedAt > 450)) start();
  }
  function pause() { if (G.state === 'run') setState('pause'); else if (G.state === 'pause') setState('run'); }

  function mission(stat, val, mode) {
    const done = M.event(S, stat, val, mode);
    if (!done.length) return;
    for (const m of done) { G.done.push(m); ui.toast(`Misi selesai! +${m.reward} koin`); }
    sfx('mission'); save(S); ui.refresh();
  }

  function die() {
    const total = score();
    mission('score', total, 'max');
    setState('over'); diedAt = performance.now(); sfx('die');
    fx.puff(PX + 44, player.y + 18, 18, '#e2483a', S.cfg.part, G.Q);
    if (S.cfg.shake) shake = 14;
    const rec = total > S.best;
    S.best = Math.max(S.best, total); S.wallet += G.coins; S.earned += G.coins; S.plays++;
    save(S);
    // Catat lari ke database (tabel runs)
    Store.recordRun(S.pid, { score: total, coins: G.coins, biome: BIOMES[G.bi].nama, maxCombo: G.maxCombo,
      duration: Math.round(G.time * 10) / 10, difficulty: S.cfg.diff }).catch(e => console.error(e));
    ui.over({ score: total, coins: G.coins, best: S.best, rec, done: G.done, biome: BIOMES[G.bi].nama, combo: G.maxCombo });
    ui.refresh();
  }

  // ---------- Update satu frame ----------
  function update(st) {
    const D = DIFF[S.cfg.diff];
    G.sp = D.v0 + Math.min(D.vm, G.dist / 160);
    const slow = pw.lambat > 0 ? .55 : 1;
    const v = G.sp * st * slow;
    G.dist += st * .17 * G.sp / 6 * slow; G.bgx += v; G.t += st; G.time += st / 60;

    const mile = Math.floor(score() / 100);
    if (mile > G.lastMile) { G.lastMile = mile; sfx('mile'); flash = 40; mission('score', score(), 'max'); }

    const nb = Math.floor(G.dist / BIOME_LEN) % BIOMES.length;
    if (nb !== G.bi) {
      G.prev = G.bi; G.bi = nb; G.bt = 0; G.bCount++;
      ui.toast('Memasuki ' + BIOMES[nb].nama); sfx('biome'); mission('biome', G.bCount, 'max');
    }
    if (G.bt < 1) G.bt = Math.min(1, G.bt + .012 * st);

    if (player.update(st, v)) fx.puff(PX + 30, GY, 6, BIOMES[G.bi].gl, S.cfg.part, G.Q);
    for (const k in pw) if (pw[k] > 0) pw[k] -= st;
    if (inv > 0) inv -= st; if (shake > 0) shake -= st; if (flash > 0) flash -= st;
    if (G.comboT > 0) G.comboT -= st; else G.combo = 0;

    world.next -= v; if (world.next <= 0) world.spawn(G.dist, G.bi, D, G.sp);
    world.update(v, st, slow);

    const hb = player.hitbox();
    for (const o of world.obs) {
      if (o.t === 'elang' && o.lvl === 'runduk' && !o.passed && o.x + o.w / 2 < PX + 44) {
        o.passed = true; if (player.ducking) mission('duckBird', 1);
      }
      if (o.dead || !overlap(hb, world.box(o))) continue;
      if (pw.perisai > 0) {
        pw.perisai = 0; o.dead = true; inv = 45;
        fx.puff(o.x + o.w / 2, o.y || o.cy || GY - 20, 16, '#7cc4ff', S.cfg.part, G.Q);
        if (S.cfg.shake) shake = 8;
        sfx('smash'); mission('smash', 1);
      } else if (inv <= 0) { die(); return; }
    }

    const c0 = player.center();
    for (const c of world.cns) {
      if (c.got) continue;
      if (pw.magnet > 0) {
        const dx = c0.x - c.x, dy = c0.y - c.y;
        if (dx * dx + dy * dy < 48400) { c.x += dx * .16 * st; c.y += dy * .16 * st; }
      }
      if (overlap(hb, { x: c.x - 8, y: c.y - 8, w: 16, h: 16 })) {
        c.got = true;
        const val = pw.koin2x > 0 ? 2 : 1;
        G.coins += val; G.combo++; G.comboT = 70; G.maxCombo = Math.max(G.maxCombo, G.combo);
        G.bonus += 10 * val * (1 + Math.floor(G.combo / 10)); // kombo menaikkan poin koin
        sfx('coin'); fx.puff(c.x, c.y, 6, '#ffd34a', S.cfg.part, G.Q);
        mission('coins', G.coins, 'max'); mission('combo', G.combo, 'max');
      }
    }
    for (const w of world.pws) {
      if (w.got || !overlap(hb, { x: w.x - 13, y: w.y - 13, w: 26, h: 26 })) continue;
      w.got = true; pw[w.t] = dur(w.t);
      sfx('pw'); ui.toast(POWERUPS[w.t].nama + ' aktif'); mission('pw', 1);
    }
    fx.update(st, v * .3);
  }

  // ---------- Gambar ----------
  function draw() {
    cx.save();
    if (shake > 0 && S.cfg.shake) { const k = shake / 14; cx.translate(R(-3, 3) * k, R(-3, 3) * k); }
    BG.drawBg(cx, G.bgx, G.bi, G.prev, G.bt, S.cfg.deco);
    world.draw(cx, G.Q, G.t);
    player.draw(cx, skin(), { Q: G.Q, inv, shield: pw.perisai, magnet: pw.magnet, koin2x: pw.koin2x,
      running: G.state !== 'over', dead: G.state === 'over', t: G.t });
    fx.draw(cx);
    if (pw.lambat > 0) { cx.fillStyle = 'rgba(120,80,240,.10)'; cx.fillRect(0, 0, W, H); }
    cx.restore();
  }

  const hudData = () => ({ score: score(), coins: G.coins, best: S.best, flash: flash > 0 && Math.floor(flash / 8) % 2 === 0, combo: G.combo, pw, dur });

  // ---------- Loop utama (dengan batas FPS & kualitas otomatis) ----------
  let last = performance.now(), fN = 0, fT = 0, aSum = 0, aN = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const min = S.cfg.fps >= 999 ? 0 : 1000 / S.cfg.fps - 2;
    if (now - last < min) return;
    const dt = Math.min(50, now - last); last = now;
    const st = dt / 16.667;

    if (G.state === 'run') {
      update(st); draw(); ui.hud(hudData());
      if (S.cfg.q === 'auto' && S.autoQ !== 'low') {
        aSum += dt; aN++;
        if (aN >= 120) {
          if (aSum / aN > (1000 / Math.min(S.cfg.fps, 60)) * 1.35) {
            S.autoQ = S.autoQ === 'high' ? 'mid' : 'low'; save(S); applyQ();
            ui.toast('Kualitas otomatis: ' + QN[S.autoQ]); ui.syncQ();
          }
          aSum = aN = 0;
        }
      }
    } else if (G.state === 'ready') {
      // Layar awal: latar bergerak pelan (statis di kualitas Rendah agar hemat)
      G.bgx += 1.4 * st; G.t += st; player.ph += .12 * st;
      player.tongue -= st; if (player.tongue < -90) player.tongue = 14;
      if (G.Q !== 'low' || G.dirty) { draw(); ui.hud(hudData()); }
      G.dirty = false;
    } else if (shake > 0 || fx.a.length || G.dirty) {
      // Jeda / tamat: hanya menggambar ulang bila ada yang berubah
      if (shake > 0) shake -= st;
      fx.update(st); draw(); ui.hud(hudData()); G.dirty = false;
    }

    fN++; fT += dt;
    if (fT >= 500) { ui.fps(Math.round(fN * 1000 / fT) + ' FPS · ' + QN[G.Q]); fN = 0; fT = 0; }
  }

  applyQ();
  requestAnimationFrame(loop);

  return {
    G, start, press, pause, setState, applyQ, skin,
    duck: b => { player.duck = b; },
    redraw: () => { G.dirty = true; },
    toReady: () => { resetRun(); setState('ready'); },
  };
}
