// ============================================================
// audio.js — efek suara sintetis dengan Web Audio API (tanpa file audio).
// ============================================================
let ac = null, master = null, S = null;

export function initAudio(save) { S = save; }

// Daftar efek: [frekuensi awal, durasi, bentuk gelombang, frekuensi akhir]
const SFX = {
  start:   [520, .10, 'triangle', 780],
  jump:    [600, .10, 'triangle', 900],
  dbl:     [820, .09, 'triangle', 1240],
  coin:    [1320, .07, 'sine', 1760],
  pw:      [523, .30, 'triangle', 1046],
  smash:   [220, .25, 'triangle', 660],
  die:     [280, .40, 'sawtooth', 70],
  mile:    [1046, .12, 'triangle', 1318],
  mission: [660, .35, 'square', 1320],
  buy:     [880, .15, 'sine', 1760],
  biome:   [392, .45, 'sine', 784],
};

export function sfx(name) {
  if (!S || !S.sound || S.cfg.vol <= 0) return;
  const s = SFX[name]; if (!s) return;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.connect(ac.destination);
    }
    master.gain.value = S.cfg.vol / 100 * 0.12;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = s[2];
    o.frequency.setValueAtTime(s[0], t);
    o.frequency.exponentialRampToValueAtTime(s[3], t + s[1]);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + s[1]);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + s[1]);
  } catch (e) { /* audio diblokir browser */ }
}
