// ============================================================
// world.js — rintangan, koin, power-up: muncul, bergerak, digambar.
// ============================================================
import { W, GY, BIOMES, POWERUPS } from '../config.js';
import * as SP from '../draw/sprites.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// Pilih acak berdasarkan bobot, mis. { batu: 3, elang: 2 }
function weighted(entries) {
  let total = 0; for (const [, w] of entries) total += w;
  let r = Math.random() * total;
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k; }
  return entries[0][0];
}

export class World {
  constructor() { this.reset(); }
  reset() { this.obs = []; this.cns = []; this.pws = []; this.next = 520; }

  spawn(score, bi, D, sp) {
    const B = BIOMES[bi];
    const types = Object.entries(B.obs).filter(([k]) => k !== 'elang' || score > D.bird);
    const t = weighted(types);
    let o;
    switch (t) {
      case 'elang': {
        const lvl = pick(['lompat', 'runduk', 'runduk', 'tinggi']);
        o = { t, x: W + 30, w: 54, f: Math.random() * 6, lvl, cy: { lompat: GY - 14, runduk: GY - 36, tinggi: GY - 100 }[lvl] };
        break;
      }
      case 'bambu': { const n = 1 + Math.floor(Math.random() * (score > 400 ? 3 : 2)); o = { t, x: W + 20, n, w: n * 13, h: R(42, 54) | 0 }; break; }
      case 'tunggul': o = { t, x: W + 20, w: 32, h: 36 }; break;
      case 'kepiting': o = { t, x: W + 20, w: 34, h: 22, f: 0 }; break;
      case 'meteor': o = { t, x: W + R(80, 260), w: 34, h: 12, p: 0 }; break;
      default: o = { t, x: W + 20, w: R(34, 44) | 0, h: R(22, 28) | 0 }; // batu / batuLava
    }
    if (o.h) o.y = GY - o.h;
    this.obs.push(o);

    this.next = R(D.gap[0], D.gap[1]) + sp * 20;

    // Koin melengkung di atas rintangan darat
    if (t !== 'elang' && t !== 'meteor' && Math.random() < .55)
      for (let i = 0; i < 3; i++) this.cns.push({ x: o.x + o.w / 2 + (i - 1) * 28, y: o.y - 44 - (i === 1 ? 14 : 0), a: Math.random() * 6 });
    // Deretan koin di tanah, di antara rintangan
    else if (Math.random() < .3)
      for (let i = 0; i < 5; i++) this.cns.push({ x: o.x + o.w + this.next * .3 + i * 26, y: GY - 22, a: i * .6 });
    // Power-up
    if (Math.random() < .09)
      this.pws.push({ t: pick(Object.keys(POWERUPS)), x: o.x + o.w + this.next * .55, y: GY - 46 });
  }

  // v = jarak gerak dunia frame ini, st = langkah waktu, slow = faktor gerak lambat
  update(v, st, slow) {
    for (const o of this.obs) {
      o.x -= v;
      if (o.t === 'elang') { o.x -= 1.6 * st * slow; o.f += .22 * st; }
      else if (o.t === 'kepiting') { o.x -= 1.4 * st * slow; o.f += .3 * st * slow; }
      else if (o.t === 'meteor') {
        o.p = Math.min(1, o.p + st * slow / 70);
        o.mx = o.x + o.w / 2 + (1 - o.p) * 160;
        o.my = -30 + (GY - 10 + 30) * o.p;
        if (o.p >= 1) { o.t = 'kawah'; o.y = GY - 12; o.landed = true; }
      }
    }
    this.obs = this.obs.filter(o => !o.dead && o.x + o.w > -60);
    for (const c of this.cns) { c.x -= v; c.a += .15 * st; }
    this.cns = this.cns.filter(c => !c.got && c.x > -20);
    for (const w of this.pws) w.x -= v;
    this.pws = this.pws.filter(w => !w.got && w.x > -30);
  }

  // Kotak tabrakan tiap jenis rintangan
  box(o) {
    if (o.t === 'elang') return { x: o.x + 6, y: o.cy - 8, w: o.w - 12, h: 16 };
    if (o.t === 'meteor') return { x: o.mx - 9, y: o.my - 9, w: 18, h: 18 };
    if (o.t === 'kepiting') return { x: o.x - 4, y: GY - 18, w: o.w + 4, h: 18 };
    return { x: o.x + 3, y: o.y + 3, w: o.w - 6, h: o.h - 3 };
  }

  draw(g, Q, t) {
    for (const c of this.cns) SP.coin(g, c);
    for (const w of this.pws) SP.powerup(g, w.x, w.y + Math.sin(t / 30) * 3, w.t, POWERUPS[w.t].c);
    for (const o of this.obs) {
      if (Q !== 'low' && o.t !== 'elang' && o.t !== 'meteor') SP.shadow(g, o.x + o.w / 2, o.w / 2 + 4, .12);
      switch (o.t) {
        case 'elang': SP.eagle(g, o.x + o.w / 2, o.cy, o.f); break;
        case 'bambu': SP.bambu(g, o); break;
        case 'tunggul': SP.tunggul(g, o); break;
        case 'kepiting': SP.kepiting(g, o); break;
        case 'meteor': case 'kawah': SP.meteor(g, o); break;
        default: SP.batu(g, o);
      }
    }
  }
}
