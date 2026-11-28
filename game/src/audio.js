// Soft sound only: a low pad that never changes pitch quickly, a hollow bell when a ring settles,
// and the quietest of chimes as the lantern forms. Every level is scaled by the session's own
// quieting, so the sound dims with the light and never cuts out.
import { SOUND_STEPS } from './config.js';

let context = null;
let master = null;
let pad = null;

function ensure() {
  if (context) return context;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();
  master = context.createGain();
  master.gain.value = SOUND_STEPS[0];
  master.connect(context.destination);
  return context;
}

function bell(frequency, strength) {
  if (!ensure()) return;
  const now = context.currentTime;
  const tone = context.createOscillator();
  const air = context.createOscillator();
  const gain = context.createGain();
  tone.type = 'sine';
  air.type = 'sine';
  tone.frequency.value = frequency;
  air.frequency.value = frequency * 2.002;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.16 * strength, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.6);
  tone.connect(gain);
  air.connect(gain);
  gain.connect(master);
  tone.start(now);
  air.start(now);
  tone.stop(now + 2.8);
  air.stop(now + 2.8);
}

/** A slow two-note pad, started once the player first touches the puzzle. */
export function beginPad(level) {
  if (!ensure() || pad) return;
  const now = context.currentTime;
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.045 * level, now + 6);
  const low = context.createOscillator();
  const fifth = context.createOscillator();
  low.type = 'sine';
  fifth.type = 'sine';
  low.frequency.value = 110;
  fifth.frequency.value = 164.81;
  low.connect(gain);
  fifth.connect(gain);
  gain.connect(master);
  low.start();
  fifth.start();
  pad = { gain, low, fifth };
}

export function setQuiet(step) {
  if (!ensure()) return;
  const target = SOUND_STEPS[Math.min(step, SOUND_STEPS.length - 1)];
  const now = context.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(target, now + 3.5);
  if (pad) {
    pad.gain.gain.cancelScheduledValues(now);
    pad.gain.gain.setValueAtTime(pad.gain.gain.value, now);
    pad.gain.gain.linearRampToValueAtTime(0.045 * target, now + 3.5);
  }
}

export function chimeSettled(index) {
  bell([392, 329.63, 261.63][index % 3], 1);
}

export function chimeLantern() {
  bell(196, 0.9);
  window.setTimeout(() => bell(146.83, 0.7), 900);
}

export function chimeBreathTurn(inhale) {
  bell(inhale ? 261.63 : 196, 0.35);
}
