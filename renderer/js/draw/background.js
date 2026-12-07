// ============================================================
// background.js — latar paralaks per bioma.
// Optimasi laptop kentang: tiap lapisan digambar SEKALI ke canvas
// tersembunyi (cache), lalu tiap frame hanya disalin (drawImage).
// Maksimal 2 bioma disimpan di memori sekaligus.
// ============================================================
import { W, H, GY, BIOMES } from '../config.js';

let scale = 1, Q = 'mid';
const cache = new Map();

export function setQuality(s, q) { scale = s; Q = q; cache.clear(); }

// Lapisan: per = lebar ubin yang diulang, spd = kecepatan paralaks
export const LAYERS = [
  { k: 'far',   per: 1100, spd: .05, deco: false },
  { k: 'cloud', per: 560,  spd: .12, deco: true },
  { k: 'hill',  per: 680,  spd: .22, deco: true },
  { k: 'near',  per: 420,  spd: .45, deco: true },
];

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
  const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0);
  return [c, g];
}

function sky(B) {
  const [c, g] = mk(W, GY);
  const gr = g.createLinearGradient(0, 0, 0, GY);
  gr.addColorStop(0, B.sky[0]); gr.addColorStop(1, B.sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, GY);
  if (B.night) {
    g.fillStyle = 'rgba(255,255,240,.85)';
    for (let i = 0; i < 60; i++) { g.beginPath(); g.arc((i * 151.3) % W, (i * 67.7) % 150, i % 7 ? 1.2 : 2, 0, 7); g.fill(); }
  }
  const sy = B.id === 'pantai' ? 150 : 66, sr = B.id === 'pantai' ? 40 : 28;
  g.fillStyle = B.sun;
  if (!B.night && Q !== 'low') { g.globalAlpha = .25; g.beginPath(); g.arc(790, sy, sr + 20, 0, 7); g.fill(); g.globalAlpha = 1; }
  g.beginPath(); g.arc(790, sy, sr, 0, 7); g.fill();
  if (B.night) { g.fillStyle = B.sky[0]; g.beginPath(); g.arc(801, sy - 8, 24, 0, 7); g.fill(); }
  return c;
}

// ---------- Gambar tiap lapisan per bioma ----------
function far(g, B, per) {
  if (B.id === 'pantai') {
    g.fillStyle = B.far; g.fillRect(0, GY - 70, per, 70);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 14; i++) g.fillRect((i * 83) % per, GY - 60 + (i * 17) % 50, 26, 2);
    g.fillStyle = '#2c6e8c'; g.beginPath(); g.ellipse(420, GY - 70, 120, 26, 0, Math.PI, 0); g.fill();
    return;
  }
  g.fillStyle = B.far; g.beginPath(); g.moveTo(60, GY);
  g.bezierCurveTo(200, GY - 60, 270, GY - 150, 310, GY - 158); g.lineTo(370, GY - 160);
  g.bezierCurveTo(420, GY - 150, 500, GY - 60, 660, GY); g.fill();
  if (B.id === 'hutan') {
    g.beginPath(); g.moveTo(560, GY); g.quadraticCurveTo(760, GY - 190, 980, GY); g.fill();
  } else if (B.id === 'gunung') {
    g.fillStyle = '#ff6a2a'; g.beginPath(); g.ellipse(340, GY - 159, 30, 6, 0, 0, 7); g.fill();
    g.strokeStyle = '#ff7a2a'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(326, GY - 156); g.quadraticCurveTo(300, GY - 120, 268, GY - 96); g.stroke();
    g.beginPath(); g.moveTo(356, GY - 156); g.quadraticCurveTo(384, GY - 110, 420, GY - 70); g.stroke();
    g.fillStyle = 'rgba(255,120,60,.18)'; g.beginPath(); g.arc(340, GY - 175, 46, 0, 7); g.fill();
  } else {
    g.fillStyle = 'rgba(255,255,255,.4)';
    [[338, GY - 182, 8], [350, GY - 200, 11], [334, GY - 222, 14]].forEach(([a, b, r]) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); });
  }
}
function cloud(g, B) {
  g.fillStyle = B.cl; g.globalAlpha = .9;
  for (const [x, y, s] of [[60, 52, 1], [330, 92, .75]]) {
    for (const [a, b, r] of [[0, 0, 16], [18, -8, 20], [40, -2, 16], [58, 4, 12]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); }
    g.fillRect(x - 4 * s, y, 66 * s, 14 * s);
  }
  g.globalAlpha = 1;
}
function hill(g, B, per) {
  g.fillStyle = B.hill2; g.beginPath(); g.moveTo(0, GY); g.quadraticCurveTo(170, GY - 110, 340, GY); g.quadraticCurveTo(510, GY - 70, per, GY); g.fill();
  g.fillStyle = B.hill; g.beginPath(); g.moveTo(-100, GY); g.quadraticCurveTo(80, GY - 60, 260, GY); g.quadraticCurveTo(470, GY - 84, per + 80, GY); g.fill();
}
function near(g, B) {
  const x = 120;
  g.fillStyle = B.deco; g.strokeStyle = B.deco; g.lineCap = 'round';
  if (B.id === 'savana') { // pohon akasia
    g.lineWidth = 6; g.beginPath(); g.moveTo(x, GY); g.lineTo(x + 4, GY - 60); g.lineTo(x - 20, GY - 84); g.moveTo(x + 4, GY - 60); g.lineTo(x + 26, GY - 86); g.stroke();
    g.beginPath(); g.ellipse(x + 2, GY - 92, 58, 12, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x - 14, GY - 100, 26, 8, 0, 0, 7); g.fill();
  } else if (B.id === 'hutan') { // rumpun bambu
    for (let i = 0; i < 5; i++) {
      const bx = x - 30 + i * 14, h = 150 + (i % 3) * 25;
      g.fillRect(bx, GY - h, 7, h);
      g.fillStyle = 'rgba(0,0,0,.15)'; for (let k = GY - h + 20; k < GY; k += 22) g.fillRect(bx, k, 7, 2);
      g.fillStyle = B.deco;
      g.beginPath(); g.ellipse(bx + 16, GY - h + 30, 14, 4, -.4, 0, 7); g.fill();
    }
  } else if (B.id === 'pantai') { // pohon kelapa
    g.lineWidth = 7; g.beginPath(); g.moveTo(x, GY); g.quadraticCurveTo(x + 14, GY - 56, x - 2, GY - 112); g.stroke();
    for (const a of [-2.8, -2.2, -1.5, -.8, -.15, .45]) {
      g.save(); g.translate(x - 2, GY - 112); g.rotate(a);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(18, -9, 40, 2); g.quadraticCurveTo(18, 3, 0, 0); g.fill(); g.restore();
    }
  } else { // pohon mati berlatar lava
    g.lineWidth = 5; g.beginPath(); g.moveTo(x, GY); g.lineTo(x, GY - 70); g.lineTo(x - 18, GY - 96);
    g.moveTo(x, GY - 50); g.lineTo(x + 20, GY - 78); g.moveTo(x - 9, GY - 82); g.lineTo(x - 2, GY - 100); g.stroke();
    g.fillStyle = 'rgba(255,106,42,.5)'; g.beginPath(); g.ellipse(300, GY, 50, 6, 0, Math.PI, 0); g.fill();
  }
}
const DRAW = { far, cloud, hill, near };

function build(i) {
  const B = BIOMES[i], t = { sky: sky(B) };
  for (const L of LAYERS) { const [c, g] = mk(L.per, GY); DRAW[L.k](g, B, L.per); t[L.k] = c; }
  return t;
}
function tiles(i) {
  if (!cache.has(i)) {
    if (cache.size >= 2) cache.delete(cache.keys().next().value);
    cache.set(i, build(i));
  }
  return cache.get(i);
}

const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };

// bi = bioma sekarang, prev = bioma sebelumnya, bt = progres transisi 0..1
export function drawBg(cx, bgx, bi, prev, bt, deco) {
  const layer = (i, a) => {
    const T = tiles(i); cx.globalAlpha = a;
    cx.drawImage(T.sky, 0, 0, W, GY);
    for (const L of LAYERS) {
      if (L.deco && (!deco || (Q === 'low' && L.k !== 'hill'))) continue;
      let x = -((bgx * L.spd) % L.per); if (x > 0) x -= L.per;
      for (; x < W; x += L.per) cx.drawImage(T[L.k], x, 0, L.per, GY);
    }
  };
  const fading = bt < 1 && prev !== bi;
  if (fading) { layer(prev, 1); layer(bi, bt); } else layer(bi, 1);
  cx.globalAlpha = 1;
  const A = BIOMES[fading ? prev : bi], B = BIOMES[bi], t = fading ? bt : 1;
  cx.fillStyle = mix(A.gr, B.gr, t); cx.fillRect(0, GY, W, H - GY);
  cx.fillStyle = mix(A.gl, B.gl, t); cx.fillRect(0, GY, W, 4);
  if (Q !== 'low') {
    cx.fillStyle = mix(A.sp, B.sp, t);
    for (let i = 0; i < 30; i++) { const x = ((i * 83 - bgx) % W + W) % W; cx.fillRect(x, GY + 12 + (i * 13) % 34, i % 3 ? 5 : 10, 2.5); }
  }
}
