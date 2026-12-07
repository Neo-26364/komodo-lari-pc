// ============================================================
// particles.js — debu, kilau koin, ledakan (dimatikan di kualitas Rendah).
// ============================================================
const R = (a, b) => a + Math.random() * (b - a);

export class Particles {
  constructor() { this.a = []; }
  clear() { this.a = []; }

  puff(x, y, n, color, enabled, Q) {
    if (!enabled || Q === 'low') return;
    if (Q === 'mid') n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++)
      this.a.push({ x, y, vx: R(-2, 2), vy: R(-2.6, -.3), l: R(18, 32), c: color, r: R(1.5, 3) });
  }

  update(st, drift = 0) {
    for (const q of this.a) { q.x += q.vx * st - drift; q.y += q.vy * st; q.vy += .08 * st; q.l -= st; }
    this.a = this.a.filter(q => q.l > 0);
  }

  draw(g) {
    for (const q of this.a) { g.globalAlpha = Math.min(1, q.l / 20); g.fillStyle = q.c; g.fillRect(q.x, q.y, q.r, q.r); }
    g.globalAlpha = 1;
  }
}
