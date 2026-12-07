// ============================================================
// sprites.js — semua karakter & objek digambar dengan Canvas 2D
// (vektor, tanpa file gambar). g = context canvas.
// ============================================================
import { GY } from '../config.js';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
}

export function shadow(g, x, w, a = 0.13) {
  g.fillStyle = `rgba(0,0,0,${a})`;
  g.beginPath(); g.ellipse(x, GY + 2, w, 4, 0, 0, 7); g.fill();
}

// ---------- Komodo (ukuran dasar 88×38, menghadap kanan) ----------
// s = skin, ph = fase lari, sx/sy = skala (squash & stretch)
export function komodo(g, x, y, s, ph, sx = 1, sy = 1, dead = false, tongue = false) {
  g.save();
  g.translate(x + 42, y + 38); g.scale(sx, sy); g.translate(-42, -38);
  const leg = (hx, hy, a, c) => {
    const fx = hx + Math.sin(a) * 9, fy = hy + 11 - Math.abs(Math.sin(a)) * 2.5;
    g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(fx, fy); g.stroke();
    g.fillStyle = c; g.beginPath(); g.ellipse(fx + 2.5, fy + .5, 4.2, 2.3, 0, 0, 7); g.fill();
  };
  // kaki belakang (lebih gelap)
  leg(30, 26, Math.sin(ph + Math.PI) * .75, s.d);
  leg(58, 26, Math.sin(ph) * .75, s.d);
  g.fillStyle = s.g;
  // ekor
  g.beginPath(); g.moveTo(26, 14); g.quadraticCurveTo(8, 17, 0, 29 + Math.sin(ph * .5) * 2);
  g.quadraticCurveTo(13, 27, 28, 29); g.closePath(); g.fill();
  // badan, leher, kepala
  g.beginPath(); g.ellipse(44, 21, 24, 10.5, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(65, 16, 10.5, 8.2, -.3, 0, 7); g.fill();
  g.beginPath(); g.moveTo(64, 8.5); g.quadraticCurveTo(80, 6, 86.5, 12.5);
  g.quadraticCurveTo(88, 19, 80, 20.5); g.lineTo(64, 22); g.closePath(); g.fill();
  // perut & rahang
  g.fillStyle = s.y;
  g.beginPath(); g.ellipse(46, 27.5, 19, 3.4, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(76, 19.4, 8, 1.8, -.08, 0, 7); g.fill();
  // bintik punggung
  g.fillStyle = s.d;
  for (const [a, b, r] of [[24, 18, 1.6], [33, 14, 2.2], [41, 12, 2.6], [49, 12.5, 2.3], [57, 14, 1.8], [38, 19, 1.4], [50, 19, 1.4]]) {
    g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
  }
  g.beginPath(); g.arc(84.6, 12, .95, 0, 7); g.fill(); // lubang hidung
  // mata
  if (dead) {
    g.strokeStyle = s.e; g.lineWidth = 1.6; g.beginPath();
    g.moveTo(71, 9.5); g.lineTo(76, 14.5); g.moveTo(76, 9.5); g.lineTo(71, 14.5); g.stroke();
  } else {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(73, 11.8, 3.4, 0, 7); g.fill();
    g.fillStyle = s.e; g.beginPath(); g.arc(74.2, 11.8, 2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(74.9, 11, .7, 0, 7); g.fill();
  }
  // lidah bercabang
  if (tongue) {
    g.strokeStyle = '#e2483a'; g.lineWidth = 1.6; g.beginPath();
    g.moveTo(86, 17); g.lineTo(93, 17.5); g.lineTo(96, 15.5); g.moveTo(93, 17.5); g.lineTo(96, 19.5); g.stroke();
  }
  // kaki depan
  leg(34, 27, Math.sin(ph) * .75, s.g);
  leg(62, 27, Math.sin(ph + Math.PI) * .75, s.g);
  g.restore();
}

// ---------- Elang bondol (titik tengah cx, cy) ----------
export function eagle(g, cx, cy, t) {
  g.save(); g.translate(cx, cy);
  const w = Math.sin(t) * 17;
  g.fillStyle = '#5e3218';
  g.beginPath(); g.moveTo(2, -2); g.quadraticCurveTo(8, -6 - w * .5, 18, -w * .9 - 2); g.quadraticCurveTo(15, 0, 10, 3); g.closePath(); g.fill();
  g.fillStyle = '#8a4b22';
  g.beginPath(); g.ellipse(4, 0, 16, 6.5, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(17, -3); g.lineTo(30, -7); g.lineTo(30, 6); g.lineTo(17, 3); g.closePath(); g.fill();
  g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(-12, -2, 6.6, 0, 7); g.fill();
  g.fillStyle = '#f2a21e'; g.beginPath(); g.moveTo(-17.5, -3.5); g.lineTo(-24, 0); g.lineTo(-17, 1.5); g.closePath(); g.fill();
  g.fillStyle = '#1b120a'; g.beginPath(); g.arc(-14, -3.4, 1.3, 0, 7); g.fill();
  g.fillStyle = '#a65f2c';
  g.beginPath(); g.moveTo(-4, -1); g.quadraticCurveTo(2, -8 - w * .6, 12, -w - 4); g.quadraticCurveTo(11, -1, 7, 3); g.closePath(); g.fill();
  g.restore();
}

// ---------- Rintangan darat ----------
export function batu(g, o) {
  const { x, y, w, h } = o, lava = o.t === 'batuLava';
  g.fillStyle = lava ? '#3a2f36' : '#8c877c';
  g.beginPath(); g.moveTo(x, GY); g.lineTo(x + 2, y + h * .45);
  g.quadraticCurveTo(x + 6, y, x + w * .42, y + 1); g.quadraticCurveTo(x + w * .85, y, x + w, y + h * .5);
  g.lineTo(x + w, GY); g.fill();
  g.fillStyle = lava ? '#56464f' : '#b4afa3';
  g.beginPath(); g.ellipse(x + w * .35, y + h * .3, w * .18, h * .14, -.3, 0, 7); g.fill();
  if (lava) {
    g.strokeStyle = '#ff7a2a'; g.lineWidth = 2; g.beginPath();
    g.moveTo(x + w * .3, y + h * .35); g.lineTo(x + w * .45, y + h * .6); g.lineTo(x + w * .4, GY - 3);
    g.moveTo(x + w * .45, y + h * .6); g.lineTo(x + w * .72, y + h * .55); g.stroke();
  }
  g.fillStyle = lava ? '#241c22' : '#6f6a60'; g.fillRect(x, GY - 4, w, 4);
}

export function tunggul(g, o) {
  const { x, y, w, h } = o;
  g.fillStyle = '#7a4b2a'; rr(g, x, y + 5, w, h - 5, 4); g.fill();
  g.beginPath(); g.moveTo(x - 6, GY); g.quadraticCurveTo(x, GY - 8, x + 4, GY - 10);
  g.lineTo(x + w - 4, GY - 10); g.quadraticCurveTo(x + w, GY - 8, x + w + 6, GY); g.fill();
  g.fillStyle = '#d8aa70'; g.beginPath(); g.ellipse(x + w / 2, y + 5, w / 2, 5, 0, 0, 7); g.fill();
  g.strokeStyle = '#a9784a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x + w / 2, y + 5, w / 4, 2.4, 0, 0, 7); g.stroke();
}

export function bambu(g, o) {
  for (let i = 0; i < o.n; i++) {
    const x = o.x + i * 13, h = o.h - (i % 2) * 9, y = GY - h;
    g.fillStyle = '#78a33a'; rr(g, x + 1, y + 6, 10, h - 6, 3); g.fill();
    g.fillStyle = '#557a22'; for (let k = y + 18; k < GY - 4; k += 14) g.fillRect(x + 1, k, 10, 2.5);
    g.fillStyle = '#cfe08a'; g.beginPath(); g.moveTo(x + 1, y + 7); g.lineTo(x + 11, y + 7); g.lineTo(x + 11, y); g.closePath(); g.fill();
  }
}

// Kepiting: berjalan ke arah komodo
export function kepiting(g, o) {
  const cx = o.x + o.w / 2, t = o.f;
  g.strokeStyle = '#b8321f'; g.lineWidth = 2.5; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const s = Math.sin(t + i * 1.3) * 3;
    g.beginPath(); g.moveTo(cx - 8, GY - 9); g.lineTo(cx - 14 - i * 3, GY - 6); g.lineTo(cx - 16 - i * 3 + s, GY); g.stroke();
    g.beginPath(); g.moveTo(cx + 8, GY - 9); g.lineTo(cx + 14 + i * 3, GY - 6); g.lineTo(cx + 16 + i * 3 - s, GY); g.stroke();
  }
  g.fillStyle = '#e2483a'; g.beginPath(); g.ellipse(cx, GY - 10, 15, 8.5, 0, 0, 7); g.fill();
  g.fillStyle = '#f07a5a'; g.beginPath(); g.ellipse(cx - 3, GY - 13, 7, 3, 0, 0, 7); g.fill();
  g.strokeStyle = '#b8321f'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx - 5, GY - 16); g.lineTo(cx - 7, GY - 23); g.moveTo(cx + 3, GY - 16); g.lineTo(cx + 4, GY - 23); g.stroke();
  for (const ex of [cx - 7, cx + 4]) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, GY - 24, 2.8, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(ex - .8, GY - 24, 1.4, 0, 7); g.fill();
  }
  const cl = Math.sin(t * 2) * .3;
  g.fillStyle = '#e2483a';
  g.beginPath(); g.arc(cx - 20, GY - 14, 5.5, cl, Math.PI * 1.7 + cl); g.lineTo(cx - 20, GY - 14); g.fill();
  g.beginPath(); g.arc(cx + 19, GY - 12, 4, 0, 7); g.fill();
}

// Meteor jatuh → menjadi kawah (rintangan rendah)
export function meteor(g, o) {
  if (o.t === 'kawah') {
    g.fillStyle = '#2b2228'; g.beginPath(); g.ellipse(o.x + o.w / 2, GY, o.w / 2, 12, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#ff7a2a'; g.beginPath(); g.ellipse(o.x + o.w / 2, GY - 3, o.w / 4, 3, 0, 0, 7); g.fill();
    return;
  }
  const p = o.p;
  g.fillStyle = `rgba(255,90,40,${.15 + .4 * p})`;
  g.beginPath(); g.ellipse(o.x + o.w / 2, GY + 2, 10 + 16 * p, 3 + 2 * p, 0, 0, 7); g.fill();
  for (let i = 4; i >= 1; i--) {
    g.fillStyle = `rgba(255,${150 + i * 20},70,${.55 - i * .11})`;
    g.beginPath(); g.arc(o.mx + i * 7, o.my - i * 9, 10 - i * 1.6, 0, 7); g.fill();
  }
  g.fillStyle = '#ff6a2a'; g.beginPath(); g.arc(o.mx, o.my, 10, 0, 7); g.fill();
  g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(o.mx - 2, o.my - 2, 5, 0, 7); g.fill();
}

// ---------- Koin & power-up ----------
export function coin(g, c) {
  const w = Math.max(1.5, Math.abs(Math.cos(c.a)) * 8);
  g.fillStyle = '#e09a12'; g.beginPath(); g.ellipse(c.x, c.y, w, 8, 0, 0, 7); g.fill();
  g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(c.x, c.y, Math.max(1, w - 1.8), 6.2, 0, 0, 7); g.fill();
  if (w > 4) { g.fillStyle = '#fff6c2'; g.fillRect(c.x - w * .35, c.y - 3.5, 1.8, 5); }
}

export function powerup(g, x, y, type, color) {
  g.save(); g.translate(x, y);
  g.globalAlpha = .28; g.fillStyle = color; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill();
  g.fillStyle = color; g.strokeStyle = color;
  if (type === 'perisai') {
    g.beginPath(); g.moveTo(-6.5, -7); g.lineTo(6.5, -7); g.lineTo(6.5, 0); g.quadraticCurveTo(5, 6, 0, 8); g.quadraticCurveTo(-5, 6, -6.5, 0); g.fill();
  } else if (type === 'magnet') {
    g.lineWidth = 4.5; g.beginPath(); g.arc(0, -1, 5.5, Math.PI, 0, true); g.stroke();
    g.fillStyle = '#9aa4ad'; g.fillRect(-8, -1, 5, 4); g.fillRect(3, -1, 5, 4);
  } else if (type === 'lambat') {
    g.beginPath(); g.moveTo(-6, -8); g.lineTo(6, -8); g.lineTo(0, 0); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-6, 8); g.lineTo(6, 8); g.lineTo(0, 0); g.closePath(); g.fill();
  } else {
    g.font = '800 11px Sora, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2×', 0, .5);
  }
  g.restore();
}
