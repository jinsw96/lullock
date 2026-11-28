// Palette, ring layout and the timing of one Lullock session. Every colour is kept low in
// contrast so the scene can darken without ever losing its shape.
export const PALETTE = {
  skyTop: '#131a2a',
  skyBottom: '#05070c',
  night: '#06080f',
  ringLine: 'rgba(226, 208, 176, 0.28)',
  ringLineActive: 'rgba(245, 226, 190, 0.55)',
  rune: 'rgba(233, 216, 186, 0.42)',
  runeLit: '#f6dfb2',
  bead: '#ffe9c4',
  beadHalo: 'rgba(255, 226, 176, 0.30)',
  notch: 'rgba(10, 13, 22, 0.85)',
  text: 'rgba(238, 226, 205, 0.78)',
  textQuiet: 'rgba(238, 226, 205, 0.42)',
  lamp: 'rgba(255, 220, 158, 0.55)',
};

// Three concentric rings, widest first. radius is a share of the short side of the viewport.
export const RINGS = [
  { radius: 0.335, runes: 54, drift: 0.030, lit: 1.0 },
  { radius: 0.245, runes: 40, drift: -0.042, lit: 1.0 },
  { radius: 0.155, runes: 26, drift: 0.052, lit: 1.0 },
];

export const PHASES = {
  open: { fadeIn: 2.4 },
  settleRipple: 1.6,
  gather: 7.0,
  breath: { inhale: 4.0, hold: 0.8, exhale: 6.0, cycles: 3 },
  closing: 6.0,
};

// Each settled ring takes one step of the same dimming, both light and sound, so the session
// gets quieter in a step you can feel but never notice as a jump.
export const LIGHT_STEPS = [1.0, 0.8, 0.58, 0.36, 0.22];
export const SOUND_STEPS = [0.85, 0.68, 0.5, 0.34, 0.2];

export const TURN_STEP = Math.PI / 90; // one keypress, three degrees: a gentle nudge
export const SETTLE_ARC = Math.PI / 45; // within four degrees the bead gathers into the notch
