// Everything you see: the night sky, the three rings and their runes, the bead gathering into a
// notch, the ripple a settled ring sends out, the lantern the rings become, and the breathing cue.
import { PALETTE } from './config.js';

const TAU = Math.PI * 2;

function wrap(value) {
  return ((value % TAU) + TAU) % TAU;
}

export function drawSky(ctx, view, light, elapsed) {
  const sky = ctx.createRadialGradient(
    view.cx, view.cy, view.base * 0.05,
    view.cx, view.cy, view.base * 1.15,
  );
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.globalAlpha = 0.55 + 0.45 * light;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.globalAlpha = 1;
  // A few far stars that never twinkle fast: they only breathe with the session's light.
  ctx.fillStyle = PALETTE.rune;
  for (let index = 0; index < 70; index += 1) {
    const x = ((index * 97) % 1000) / 1000;
    const y = ((index * 61) % 1000) / 1000;
    const slow = 0.6 + 0.4 * Math.sin(elapsed * 0.12 + index);
    ctx.globalAlpha = 0.16 * light * slow;
    ctx.beginPath();
    ctx.arc(x * view.width, y * view.height, 1.1, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The notch: a short dark gap in the ring with a faint rim on each side, wide enough to read at a
// glance on a dim screen and never bright enough to feel like a marker.
function drawNotch(ctx, cx, cy, radius, notch, alpha, locked) {
  ctx.save();
  const width = Math.max(7, radius * 0.06);
  ctx.strokeStyle = PALETTE.notch;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, notch - 0.085, notch + 0.085);
  ctx.stroke();
  ctx.strokeStyle = locked ? PALETTE.runeLit : PALETTE.ringLineActive;
  ctx.lineWidth = Math.max(1, radius * 0.008);
  ctx.globalAlpha = alpha * (locked ? 0.85 : 0.5);
  for (const edge of [notch - 0.085, notch + 0.085]) {
    const x = cx + Math.cos(edge) * radius;
    const y = cy + Math.sin(edge) * radius;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(edge) * radius * 0.03, y - Math.sin(edge) * radius * 0.03);
    ctx.lineTo(x + Math.cos(edge) * radius * 0.03, y + Math.sin(edge) * radius * 0.03);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRunes(ctx, ring, cx, cy, radius, alpha, time) {
  const lit = ring.state === 'locked' ? 1 : 0;
  for (let index = 0; index < ring.runes; index += 1) {
    const angle = ring.angle + (index / ring.runes) * TAU;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const breath = 0.55 + 0.45 * Math.sin(time * 0.6 + index * 0.7);
    ctx.globalAlpha = alpha * (0.16 + 0.3 * lit) * breath;
    ctx.fillStyle = lit ? PALETTE.runeLit : PALETTE.rune;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, radius * 0.014), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBead(ctx, ring, cx, cy, radius, alpha, time) {
  const x = cx + Math.cos(ring.angle) * radius;
  const y = cy + Math.sin(ring.angle) * radius;
  const pulse = ring.state === 'locked' ? 1 : 0.82 + 0.18 * Math.sin(time * 0.9);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.22);
  halo.addColorStop(0, PALETTE.beadHalo);
  halo.addColorStop(1, 'rgba(255, 226, 176, 0)');
  ctx.globalAlpha = alpha * pulse;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.bead;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2.4, radius * 0.028), 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Draw the three rings, the chosen one a touch warmer than the rest. */
export function drawRings(ctx, view, lullock, light, time) {
  const { cx, cy, base } = view;
  for (const ring of lullock.rings) {
    const radius = ring.radius * base;
    const active = ring.index === lullock.selected && ring.state !== 'locked';
    const alpha = light * (active ? 1 : 0.72);
    ctx.save();
    ctx.strokeStyle = active ? PALETTE.ringLineActive : PALETTE.ringLine;
    ctx.lineWidth = Math.max(1, radius * 0.008);
    ctx.globalAlpha = alpha;
    if (active) {
      ctx.shadowColor = PALETTE.lamp;
      ctx.shadowBlur = radius * 0.06;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
    drawNotch(ctx, cx, cy, radius, wrap(ring.notch), alpha, ring.state === 'locked');
    drawRunes(ctx, ring, cx, cy, radius, alpha, time);
    drawBead(ctx, ring, cx, cy, radius, alpha, time);
  }
}

/** A ripple of the same soft light runs out from a ring the moment it settles. */
export function drawRipples(ctx, view, lullock, ripples, elapsed, light) {
  for (const ripple of ripples) {
    const age = elapsed - ripple.at;
    if (age < 0 || age > 2.2) continue;
    const ring = lullock.rings[ripple.index];
    const radius = ring.radius * view.base * (1 + age * 0.55);
    ctx.globalAlpha = light * (1 - age / 2.2) * 0.35;
    ctx.strokeStyle = PALETTE.lamp;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(view.cx, view.cy, radius, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The lantern the settled rings become: three soft halos sharing one centre. */
export function drawLantern(ctx, view, light, presence, time) {
  const { cx, cy, base } = view;
  const strength = presence * (0.55 + 0.45 * light);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 0.3 * presence);
  glow.addColorStop(0, `rgba(255, 224, 166, ${0.60 * strength})`);
  glow.addColorStop(0.4, `rgba(255, 206, 140, ${0.24 * strength})`);
  glow.addColorStop(1, 'rgba(255, 198, 128, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, base * 0.3 * presence, 0, TAU);
  ctx.fill();
  const sway = Math.sin(time * 0.35) * base * 0.006;
  ctx.globalAlpha = Math.min(1, 0.55 + 0.45 * light) * presence;
  ctx.fillStyle = PALETTE.bead;
  ctx.beginPath();
  ctx.ellipse(cx + sway, cy, base * 0.013, base * 0.034, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The closing cue: a circle that swells on the in-breath and eases out on the out-breath. */
export function drawBreath(ctx, view, cue, light) {
  const { cx, cy, base } = view;
  const radius = base * (0.1 + 0.16 * cue.size);
  const near = 0.75 + 0.25 * light;
  ctx.globalAlpha = near * 0.75;
  ctx.strokeStyle = PALETTE.lamp;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.stroke();
  const wash = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
  wash.addColorStop(0, 'rgba(255, 222, 168, 0)');
  wash.addColorStop(1, `rgba(255, 214, 156, ${0.14 * cue.size})`);
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  drawWords(ctx, view, cue.words, cy + base * 0.30, 0.8 * near, base * 0.024);
  drawWords(ctx, view, `breath ${cue.cycle} of ${cue.cycles}`, cy + base * 0.36, 0.4 * near, base * 0.014);
}

export function drawWords(ctx, view, words, y, alpha, size) {
  if (!words) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `300 ${size}px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(words, view.cx, y);
  ctx.globalAlpha = 1;
}

/** The quiet line that closes a session. */
export function drawClosing(ctx, view, fade, light, base) {
  drawWords(ctx, view, 'sleep well', view.cy + base * 0.02, 0.72 * fade * light, base * 0.034);
  drawWords(ctx, view, 'the lamp is out', view.cy + base * 0.09, 0.34 * fade * light, base * 0.016);
}

export function drawHint(ctx, view, alpha, base) {
  if (alpha <= 0) return;
  drawWords(ctx, view, '← → turn a ring        ↑ ↓ choose one', view.height - base * 0.09, alpha, base * 0.018);
}

/** The name and the one line that says what this is, kept faint above the rings. */
export function drawTitle(ctx, view, alpha, light, base) {
  drawWords(ctx, view, 'Lullock', view.height * 0.06, alpha * light, base * 0.03);
  drawWords(ctx, view, 'three rings, and a lamp that dims itself', view.height * 0.105, alpha * 0.42 * light, base * 0.014);
}
