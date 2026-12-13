// audio.js — tiny WebAudio harbour sounds, synthesised, no audio files.
// Cast whoosh, splash, bite plip, reel clicks, catch jingle, coin chime.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function soundCast() { noiseBurst(0.35, 2400, 0.05); tone(700, 0.3, 'sine', 0.03, 1400); }
export function soundSplash(big = false) { noiseBurst(big ? 0.5 : 0.28, 900, big ? 0.16 : 0.09); }
export function soundBite() { tone(880, 0.12, 'sine', 0.14, 1320); tone(1320, 0.16, 'sine', 0.12, null, 0.1); }
export function soundHook() { tone(520, 0.15, 'triangle', 0.14, 780); noiseBurst(0.2, 1200, 0.08); }
export function soundReelClick() { tone(1900, 0.03, 'square', 0.025); }
export function soundStrain() { tone(180, 0.2, 'sawtooth', 0.05, 140); }
export function soundSnap() { noiseBurst(0.15, 4000, 0.18); tone(900, 0.35, 'sawtooth', 0.08, 200); }
export function soundCatch(rare = false) {
  const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, 0.28, 'triangle', 0.13, null, i * 0.09));
  soundSplash(true);
}
export function soundCoin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.07); }
export function soundClick() { tone(660, 0.06, 'triangle', 0.06); }
export function soundGull() { tone(1400, 0.25, 'sine', 0.02, 900); }
