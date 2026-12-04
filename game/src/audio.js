// Tiny WebAudio sound effects, all generated.
let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.5, slide = 0, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  scan() { tone(880, 0.12, 'sine', 0.25, 220); },
  discovery() { tone(660, 0.14, 'sine', 0.4); tone(990, 0.2, 'sine', 0.35, 0, 0.1); },
  warning() { tone(220, 0.18, 'square', 0.22, -60); },
  upgrade() { tone(520, 0.1, 'triangle', 0.4); tone(780, 0.16, 'triangle', 0.35, 0, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.4, 0, i * 0.13)); },
  lose() { tone(320, 0.5, 'sawtooth', 0.25, -180); },
  click() { tone(440, 0.06, 'sine', 0.2); },
};
