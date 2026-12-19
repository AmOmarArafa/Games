// مؤثرات صوتية بسيطة بالـ WebAudio (من غير موسيقى ومن غير ملفات)
let ac = null;
let master = null;
let muted = false;
try { muted = localStorage.getItem('bb_muted') === '1'; } catch (e) { /* تجاهل */ }

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

export function unlockAudio() { ctx(); }
export function isMuted() { return muted; }
let quiet = false;
// صوت الخلفية (البوتات في القائمة) ساكت
export function setQuiet(v) { quiet = v; }
export function setMuted(v) {
  muted = v;
  try { localStorage.setItem('bb_muted', v ? '1' : '0'); } catch (e) { /* تجاهل */ }
}

function noiseBuffer(a, dur) {
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function noise({ dur = 0.2, freq = 1000, q = 1, type = 'lowpass', vol = 0.5, sweepTo = null }) {
  if (quiet || muted) return; const a = ctx(); if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a, dur);
  const f = a.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, a.currentTime + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start();
}

function tone({ f0 = 400, f1 = 200, dur = 0.15, type = 'sine', vol = 0.3, delay = 0 }) {
  if (quiet || muted) return; const a = ctx(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  whoosh(power = 1) { noise({ dur: 0.28, freq: 600, sweepTo: 2400, type: 'bandpass', q: 1.2, vol: 0.25 + 0.25 * power }); },
  bounce(v = 1) { tone({ f0: 300 + 200 * v, f1: 140, dur: 0.09, type: 'triangle', vol: 0.12 * v }); },
  thud() { tone({ f0: 160, f1: 60, dur: 0.16, type: 'sine', vol: 0.5 }); noise({ dur: 0.08, freq: 900, vol: 0.25 }); },
  slap() { noise({ dur: 0.1, freq: 2200, type: 'highpass', vol: 0.55 }); tone({ f0: 220, f1: 90, dur: 0.1, vol: 0.35 }); },
  splat() { noise({ dur: 0.22, freq: 900, sweepTo: 200, vol: 0.5 }); },
  splash() { noise({ dur: 0.6, freq: 3000, sweepTo: 500, type: 'bandpass', q: 0.6, vol: 0.45 }); },
  crunch() { noise({ dur: 0.25, freq: 700, sweepTo: 150, vol: 0.6 }); tone({ f0: 120, f1: 50, dur: 0.2, vol: 0.4 }); },
  boom() {
    noise({ dur: 1.0, freq: 900, sweepTo: 60, vol: 0.9 });
    tone({ f0: 110, f1: 30, dur: 0.8, type: 'sine', vol: 0.8 });
  },
  fuse() { noise({ dur: 0.12, freq: 4000, type: 'highpass', vol: 0.12 }); },
  clang() {
    tone({ f0: 1250, f1: 1180, dur: 0.5, type: 'square', vol: 0.06 });
    tone({ f0: 1870, f1: 1800, dur: 0.35, type: 'sine', vol: 0.08 });
    noise({ dur: 0.05, freq: 3000, type: 'highpass', vol: 0.2 });
  },
  shatter() {
    noise({ dur: 0.35, freq: 5000, type: 'highpass', vol: 0.45 });
    tone({ f0: 2600, f1: 1800, dur: 0.15, type: 'triangle', vol: 0.05 });
  },
  step() { noise({ dur: 0.05, freq: 500, vol: 0.18 }); },
  ouch() { tone({ f0: 700, f1: 380, dur: 0.18, type: 'square', vol: 0.06 }); },
  ko() { tone({ f0: 520, f1: 120, dur: 0.7, type: 'sawtooth', vol: 0.08 }); },
  click() { tone({ f0: 900, f1: 700, dur: 0.05, type: 'triangle', vol: 0.12 }); },
  turn() { tone({ f0: 520, f1: 780, dur: 0.12, type: 'triangle', vol: 0.12 }); tone({ f0: 780, f1: 1040, dur: 0.12, type: 'triangle', vol: 0.1, delay: 0.1 }); },
  win() {
    tone({ f0: 500, f1: 1400, dur: 0.5, type: 'triangle', vol: 0.12 });
    noise({ dur: 1.2, freq: 1800, type: 'bandpass', q: 0.4, vol: 0.25 });
  },
};
