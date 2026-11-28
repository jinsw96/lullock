// One Lullock session, from the first nudge to the last breath: the phases, the slow dimming of
// light, and the stepping the drawn frame follows. It also plays the opening real rules forward
// for a screenshot, so a picture of a session is a session the game really plays.
import { LIGHT_STEPS, PHASES, SETTLE_ARC } from './config.js';
import { allSettled, createLullock, gapOf, selectRing, turnRing, updateLullock } from './lullock.js';

export const PHASE_OPEN = 'open';
export const PHASE_PUZZLE = 'puzzle';
export const PHASE_GATHER = 'gather';
export const PHASE_BREATH = 'breath';
export const PHASE_CLOSING = 'closing';

function breathLength() {
  const { inhale, hold, exhale, cycles } = PHASES.breath;
  return (inhale + hold + exhale) * cycles;
}

export function createSession(seed) {
  return {
    lullock: createLullock(seed),
    phase: PHASE_OPEN,
    phaseTime: 0,
    elapsed: 0,
    light: 0,
    lightStep: 0,
    lantern: 0,
    closing: 0,
    hint: 1,
    touched: false,
    cues: [],
    seed,
  };
}

export function touch(session) {
  session.touched = true;
}

/** A turn by the player (or the screenshot's hand). Each keyboard nudge is one small step. */
export function playerTurn(session, steps) {
  if (session.phase !== PHASE_OPEN && session.phase !== PHASE_PUZZLE) return;
  if (turnRing(session.lullock, session.lullock.selected, steps)) touch(session);
}

export function playerSelect(session, direction) {
  if (session.phase !== PHASE_OPEN && session.phase !== PHASE_PUZZLE) return;
  selectRing(session.lullock, direction);
  touch(session);
}

function targetLight(session) {
  return LIGHT_STEPS[Math.min(session.lightStep, LIGHT_STEPS.length - 1)];
}

// The light follows its step at a slow constant rate, so a settled ring brightens the room one
// shade darker over a few seconds and never in a single frame.
function easeLight(session, dt) {
  const target = targetLight(session);
  const rate = 0.22 * dt;
  if (session.light < target) session.light = Math.min(target, session.light + rate);
  else session.light = Math.max(target, session.light - rate);
}

function breathCue(session) {
  const { inhale, hold, exhale, cycles } = PHASES.breath;
  const cycleLength = inhale + hold + exhale;
  const within = session.phaseTime % cycleLength;
  const cycle = Math.floor(session.phaseTime / cycleLength) + 1;
  if (within < inhale) {
    return { size: within / inhale, words: 'breathe in', cycle, cycles };
  }
  if (within < inhale + hold) {
    return { size: 1, words: 'hold', cycle, cycles };
  }
  const out = (within - inhale - hold) / exhale;
  return { size: 1 - out, words: 'breathe out', cycle, cycles };
}

/**
 * Step the session. `notice(kind, detail)` reports the moments worth a sound; a screenshot run
 * passes nothing and stays silent.
 */
export function stepSession(session, dt, notice) {
  session.elapsed += dt;
  session.phaseTime += dt;
  const report = notice || (() => {});

  if (session.phase === PHASE_OPEN) {
    session.light = Math.min(1, session.light + dt / PHASES.open.fadeIn);
    if (session.phaseTime >= PHASES.open.fadeIn) {
      session.phase = session.touched ? PHASE_PUZZLE : PHASE_OPEN;
      session.phaseTime = 0;
    }
  }

  if (session.phase === PHASE_OPEN || session.phase === PHASE_PUZZLE) {
    const before = session.lullock.settled;
    updateLullock(session.lullock, dt);
    if (session.lullock.settled > before) {
      session.lightStep = session.lullock.settled;
      report('settled', session.lullock.settled - 1);
    }
    if (session.hint > 0 && (session.touched || session.elapsed > 14)) {
      session.hint = Math.max(0, session.hint - dt * 0.35);
    }
    if (allSettled(session.lullock)) {
      session.phase = PHASE_GATHER;
      session.phaseTime = 0;
      report('lantern');
    }
  } else if (session.phase === PHASE_GATHER) {
    session.lantern = Math.min(1, session.phaseTime / (PHASES.gather * 0.85));
    if (session.phaseTime >= PHASES.gather) {
      session.phase = PHASE_BREATH;
      session.phaseTime = 0;
      session.lightStep = LIGHT_STEPS.length - 1;
      report('breath-start');
    }
  } else if (session.phase === PHASE_BREATH) {
    session.lantern = Math.min(1, 0.55 + session.phaseTime / 12);
    const cue = breathCue(session);
    const last = session.cues[session.cues.length - 1];
    if (!last || last.words !== cue.words) {
      session.cues.push({ words: cue.words, at: session.phaseTime });
      report('cue', cue.words);
    }
    if (session.phaseTime >= breathLength()) {
      session.phase = PHASE_CLOSING;
      session.phaseTime = 0;
    }
  } else if (session.phase === PHASE_CLOSING) {
    session.closing = Math.min(1, session.phaseTime / PHASES.closing);
  }

  easeLight(session, dt);
  return session;
}

/** The frame's values, all read-only for the renderer. */
export function frameOf(session) {
  return {
    light: session.light,
    elapsed: session.elapsed,
    hint: session.hint,
    lantern: session.lantern,
    closing: session.closing,
    phase: session.phase,
    cue: session.phase === PHASE_BREATH ? breathCue(session) : null,
  };
}

// ---- screenshot staging -------------------------------------------------------------

/**
 * How far the player must still turn the chosen ring. The staged hand turns in small, patient
 * nudges, the way the hint teaches: it never jumps the bead into the notch.
 */
function nudgeFor(lullock) {
  const ring = lullock.rings[lullock.selected];
  if (!ring) return 0;
  const delta = ((ring.notch - ring.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const distance = Math.min(delta, Math.PI * 2 - delta);
  if (distance <= SETTLE_ARC * 0.5) return 0;
  return delta > Math.PI ? -1 : 1;
}

function stagedHand(session, settleLimit) {
  if (session.lullock.settled >= settleLimit) return;
  const step = nudgeFor(session.lullock);
  if (step !== 0) playerTurn(session, step);
}

const STEP = 1 / 60;

/** Play forward until `done` says the scene has arrived, or the second budget runs out. */
function play(session, done, maxSeconds, settleLimit) {
  const steps = Math.round(maxSeconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    if (settleLimit !== undefined) stagedHand(session, settleLimit);
    stepSession(session, STEP);
    if (done(session)) return true;
  }
  return false;
}

// A staged scene keeps the hint and the title visible: they are what the first screen of a session
// really shows, and a picture needs them to read as a game.
function keepFirstScreenWords(session) {
  session.hint = 1;
  session.touched = false;
}

function breathAtPeak(session) {
  if (session.phase !== PHASE_BREATH) return false;
  const length = PHASES.breath.inhale + PHASES.breath.hold + PHASES.breath.exhale;
  const within = session.phaseTime % length;
  return within > PHASES.breath.inhale * 0.62 && within < PHASES.breath.inhale + PHASES.breath.hold;
}

/** Play a named scene forward from a fresh session and return it, at the moment its picture shows. */
export function stageShot(name, seed) {
  const session = createSession(seed);
  if (name === 'open') {
    play(session, () => session.light >= 1, 6);
    touch(session);
    play(session, () => false, 4.5, 0);
    keepFirstScreenWords(session);
  } else if (name === 'mid') {
    touch(session);
    play(session, () => session.lullock.settled >= 2, 90, 2);
    play(session, () => false, 3.5, 2);
  } else if (name === 'breath') {
    touch(session);
    play(session, () => breathAtPeak(session), 150, 3);
  } else if (name === 'end') {
    touch(session);
    play(session, () => session.phase === PHASE_CLOSING && session.closing >= 0.92, 200, 3);
  }
  return session;
}
