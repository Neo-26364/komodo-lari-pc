// ============================================================
// player.js — fisika & gambar komodo.
// ============================================================
import { GY, PX } from '../config.js';
import { komodo, shadow } from '../draw/sprites.js';

const BASE = GY - 38; // posisi Y saat berdiri di tanah

export class Player {
  constructor() { this.reset(); }

  reset() {
    this.y = BASE; this.vy = 0; this.jumps = 0; this.ph = 0;
    this.land = 0; this.tongue = 0; this.duck = false;
  }

  get onGround() { return this.y >= BASE - 0.01; }
  get ducking() { return this.duck && this.onGround; }

  // Mengembalikan 1 = lompat biasa, 2 = lompat ganda, 0 = gagal
  jump() {
    if (this.onGround) { this.vy = -12; this.jumps = 1; return 1; }
    if (this.jumps < 2) { this.vy = -10; this.jumps = 2; return 2; }
    return 0;
  }

  // st = langkah waktu (1 = satu frame di 60 FPS), v = jarak tempuh dunia
  update(st, v) {
    const gravity = this.duck && !this.onGround ? 2.2 : 0.62; // tahan ↓ = jatuh cepat
    this.vy += gravity * st; this.y += this.vy * st;
    let landed = false;
    if (this.y >= BASE) {
      if (this.vy > 4) { landed = true; this.land = 8; }
      this.y = BASE; this.vy = 0; this.jumps = 0;
    }
    this.ph += v * 0.09;
    if (this.land > 0) this.land -= st;
    this.tongue -= st; if (this.tongue < -90) this.tongue = 14;
    return landed;
  }

  // Kotak tabrakan (sedikit lebih kecil dari gambar agar adil)
  hitbox() {
    return this.ducking ? { x: PX + 10, y: GY - 21, w: 70, h: 21 } : { x: PX + 10, y: this.y + 5, w: 66, h: 31 };
  }
  center() { return { x: PX + 44, y: this.y + 18 }; }

  draw(g, skin, o) {
    if (o.Q !== 'low') shadow(g, PX + 46, 34 * Math.max(.35, 1 - (BASE - this.y) / 140), .16);
    if (o.inv > 0 && Math.floor(o.inv / 4) % 2) return; // berkedip saat kebal
    const air = !this.onGround;
    let sx = 1, sy = 1;
    if (this.ducking) { sx = 1.08; sy = .62; }
    else if (air) { sx = this.vy < 0 ? .94 : 1; sy = this.vy < 0 ? 1.07 : 1; }
    else if (this.land > 0) { sx = 1.06; sy = .92; }
    const bob = !air && o.running && !this.ducking ? -Math.abs(Math.sin(this.ph)) * 1.5 : 0;
    komodo(g, PX, (this.ducking ? BASE : this.y) + bob, skin, air ? .6 : this.ph, sx, sy, o.dead, this.tongue > 0 && o.running);

    const cy = this.ducking ? GY - 12 : this.y + 20;
    if (o.shield > 0) {
      const blink = o.shield < 120 && Math.floor(o.shield / 8) % 2;
      g.strokeStyle = `rgba(110,190,255,${blink ? .25 : .9})`; g.lineWidth = 2.5; g.fillStyle = 'rgba(110,190,255,.12)';
      g.beginPath(); g.ellipse(PX + 46, cy, 54, this.ducking ? 20 : 30, 0, 0, 7); g.fill(); g.stroke();
    }
    if (o.magnet > 0 && o.Q !== 'low') {
      g.strokeStyle = 'rgba(240,90,80,.35)'; g.lineWidth = 1.5; g.setLineDash([4, 6]);
      g.beginPath(); g.arc(PX + 44, this.y + 18, 90 + Math.sin(o.t / 20) * 6, 0, 7); g.stroke(); g.setLineDash([]);
    }
    if (o.koin2x > 0) {
      g.fillStyle = '#e0a21a'; g.font = '800 12px Sora, system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('2×', PX + 44, cy - 30);
    }
  }
}
