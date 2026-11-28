// Bootstrap: size the canvas, read the scene from the URL, wire the keyboard and the pointer, and
// run the frame loop. A plain session starts fresh; ?shot=name&seed=n renders one staged frame for
// a screenshot and tells the browser it is ready.
import {
  PHASE_BREATH, PHASE_CLOSING, PHASE_GATHER, PHASE_OPEN, PHASE_PUZZLE, createSession, frameOf,
  playerSelect, playerTurn, stageShot, stepSession, touch,
} from './session.js';
import { drawBreath, drawClosing, drawHint, drawLantern, drawRings, drawRipples, drawSky, drawTitle, drawWords } from './render.js';
import { beginPad, chimeBreathTurn, chimeLantern, chimeSettled, setQuiet } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

let view = { width: 0, height: 0, cx: 0, cy: 0, base: 0 };
let session = shot ? stageShot(shot, seed) : createSession(seed);

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  view = {
    width: window.innerWidth,
    height: window.innerHeight,
    cx: window.innerWidth / 2,
    cy: window.innerHeight * 0.46,
    base: Math.min(window.innerWidth, window.innerHeight * 1.35),
  };
  canvas.width = Math.round(view.width * ratio);
  canvas.height = Math.round(view.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function announce(text) {
  if (status) status.textContent = text;
}

function paint() {
  const frame = frameOf(session);
  drawSky(ctx, view, frame.light, frame.elapsed);
  if (frame.phase === PHASE_CLOSING) {
    drawLantern(ctx, view, frame.light * (1 - frame.closing), frame.lantern, frame.elapsed);
    drawClosing(ctx, view, frame.closing, 1, view.base);
    return;
  }
  if (frame.phase === PHASE_BREATH || frame.phase === PHASE_GATHER) {
    drawLantern(ctx, view, frame.light, frame.lantern, frame.elapsed);
    drawRings(ctx, view, session.lullock, frame.light * (1 - frame.lantern * 0.85), frame.elapsed);
  } else {
    drawRings(ctx, view, session.lullock, frame.light, frame.elapsed);
  }
  drawRipples(ctx, view, session.lullock, session.lullock.ripples, frame.elapsed, frame.light);
  if (frame.cue) drawBreath(ctx, view, frame.cue, frame.light);
  if (frame.phase === PHASE_OPEN || frame.phase === PHASE_PUZZLE) {
    drawTitle(ctx, view, 0.9, frame.light, view.base);
    if (frame.hint > 0) drawHint(ctx, view, frame.hint * 0.55 * frame.light, view.base);
  }
  if (frame.phase === PHASE_GATHER) drawWords(ctx, view, 'let the lamp settle', view.cy + view.base * 0.42, 0.32 * frame.light, view.base * 0.02);
}

function notice(kind, detail) {
  if (shot) return;
  if (kind === 'settled') {
    chimeSettled(detail);
    setQuiet(detail + 1);
    announce(`ring ${detail + 1} settled`);
  } else if (kind === 'lantern') {
    chimeLantern();
    announce('the rings have gathered into a lamp');
  } else if (kind === 'breath-start') {
    beginPad(0.6);
    announce('breathe with the circle');
  } else if (kind === 'cue') {
    chimeBreathTurn(detail === 'breathe in');
    announce(detail);
  }
}

function once(input) {
  touch(session);
  beginPad(1);
  if (!shot) input();
}

window.addEventListener('keydown', (event) => {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  once(() => {
    if (event.key === 'ArrowLeft') playerTurn(session, -1);
    else if (event.key === 'ArrowRight') playerTurn(session, 1);
    else if (event.key === 'ArrowUp') playerSelect(session, -1);
    else playerSelect(session, 1);
  });
});

let dragging = null;
canvas.addEventListener('pointerdown', (event) => {
  const dx = event.clientX - view.cx;
  const dy = event.clientY - view.cy;
  const distance = Math.hypot(dx, dy) / view.base;
  let nearest = 0;
  let best = Infinity;
  session.lullock.rings.forEach((ring) => {
    const gap = Math.abs(ring.radius - distance);
    if (gap < best) {
      best = gap;
      nearest = ring.index;
    }
  });
  session.lullock.selected = nearest;
  dragging = { angle: Math.atan2(dy, dx), step: 0 };
  once(() => {});
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - view.cx;
  const dy = event.clientY - view.cy;
  const angle = Math.atan2(dy, dx);
  let delta = angle - dragging.angle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  dragging.angle = angle;
  const steps = Math.round(delta / 0.06);
  if (steps !== 0) playerTurn(session, steps);
});
canvas.addEventListener('pointerup', () => { dragging = null; });
canvas.addEventListener('pointercancel', () => { dragging = null; });

window.addEventListener('resize', () => { resize(); paint(); });

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stepSession(session, dt, notice);
  paint();
  if (session.phase === PHASE_CLOSING && session.closing >= 1 && !shot) {
    announce('the lamp is out. sleep well.');
    return;
  }
  window.requestAnimationFrame(loop);
}

resize();
if (shot) {
  paint();
  window.__shotReady = true;
} else {
  paint();
  announce('Lullock. Turn each ring until its light rests in the notch.');
  window.requestAnimationFrame(loop);
}
