// ============================================================
// input.js — keyboard (tombol bisa diatur), mouse/sentuh, dan gamepad.
// h = { jump, duck(bool), pause, escape, blocked, capturing, capture(code), hidden, toast }
// ============================================================
export function initInput(canvas, S, h) {
  const is = (act, code) => (S.cfg.keys[act] || []).includes(code);

  document.addEventListener('keydown', e => {
    if (h.capturing()) { e.preventDefault(); h.capture(e.code); return; }   // sedang mengatur tombol
    if (h.blocked()) { if (e.code === 'Escape') h.escape(); return; }       // ada jendela/modal terbuka
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (tag === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
    if (is('jump', e.code)) { e.preventDefault(); if (!e.repeat) h.jump(); }
    else if (is('duck', e.code)) { e.preventDefault(); h.duck(true); }
    else if (is('pause', e.code)) { e.preventDefault(); h.pause(); }
    else if (e.code === 'Escape') h.escape();
  });
  document.addEventListener('keyup', e => { if (is('duck', e.code)) h.duck(false); });

  canvas.addEventListener('pointerdown', e => { e.preventDefault(); h.jump(); });
  const tj = document.getElementById('tJump'), td = document.getElementById('tDuck');
  if (tj) tj.addEventListener('pointerdown', e => { e.preventDefault(); h.jump(); });
  if (td) {
    td.addEventListener('pointerdown', e => { e.preventDefault(); h.duck(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => td.addEventListener(n, () => h.duck(false)));
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) h.hidden(); });
  window.addEventListener('blur', () => h.hidden());

  // ---------- Gamepad (Xbox/PS): A = lompat, ↓ / stik = merunduk, Start = jeda ----------
  let polling = false, prev = { a: false, d: false, s: false };
  function poll() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (!pads.length) { polling = false; return; }
    requestAnimationFrame(poll);
    const gp = pads[0], b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const a = b(0) || b(12), d = b(13) || gp.axes[1] > .6, s = b(9);
    if (!h.blocked()) {
      if (a && !prev.a) h.jump();
      if (d !== prev.d) h.duck(d);
      if (s && !prev.s) h.pause();
    }
    prev = { a, d, s };
  }
  window.addEventListener('gamepadconnected', e => {
    h.toast('Gamepad terhubung');
    if (!polling) { polling = true; requestAnimationFrame(poll); }
  });
  window.addEventListener('gamepaddisconnected', () => h.toast('Gamepad terputus'));
}
