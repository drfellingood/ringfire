// Sound effects synthesised with the Web Audio API: no sound files, nothing to load.
// The context starts on the first click or key press, as browsers require. M mutes.
import {
  EVENT_CLOSE, EVENT_CORE_HIT, EVENT_EXTRA_LIFE, EVENT_HIT, EVENT_KILL, EVENT_LEVEL_UP,
  EVENT_OVER, EVENT_SAVE, EVENT_SHIP_HIT, EVENT_SHOT, EVENT_WAVE,
} from './world.js';

let ctx = null;
let master = null;
let muted = false;
let lastShot = 0;
let noiseBuffer = null;

/** Create the audio context; call from a user gesture. */
export function unlockAudio() {
  if (ctx !== null) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (Context === undefined) return;
  ctx = new Context();
  master = ctx.createGain();
  master.gain.value = 0.32;
  master.connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(type, from, to, duration, volume, delay = 0) {
  if (ctx === null || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noise(duration, volume, cutoff) {
  if (ctx === null || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(80, t + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
  src.stop(t + duration);
}

/** Play the sounds for a step's EVENT_ bits. */
export function playEvents(events) {
  if (ctx === null || events === 0) return;
  const now = ctx.currentTime;
  if (events & EVENT_SHOT && now - lastShot > 0.07) {
    lastShot = now;
    tone('square', 880, 520, 0.06, 0.08);
  }
  if (events & EVENT_HIT && !(events & EVENT_KILL)) tone('triangle', 420, 300, 0.05, 0.12);
  if (events & EVENT_KILL) {
    noise(0.22, 0.35, 2600);
    tone('sawtooth', 300, 90, 0.18, 0.12);
  }
  if (events & EVENT_CLOSE) tone('square', 1320, 1760, 0.08, 0.1, 0.02);
  if (events & EVENT_SAVE) {
    tone('triangle', 660, 660, 0.08, 0.18);
    tone('triangle', 990, 990, 0.12, 0.18, 0.08);
  }
  if (events & EVENT_LEVEL_UP) tone('square', 523, 1046, 0.16, 0.1);
  if (events & (EVENT_CORE_HIT | EVENT_SHIP_HIT)) {
    noise(0.6, 0.6, 1200);
    tone('sawtooth', 220, 40, 0.5, 0.25);
  }
  if (events & EVENT_WAVE) [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.12, 0.16, i * 0.08));
  if (events & EVENT_EXTRA_LIFE) [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, f, 0.1, 0.1, i * 0.07));
  if (events & EVENT_OVER) [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.98, 0.3, 0.18, 0.2 + i * 0.22));
}
