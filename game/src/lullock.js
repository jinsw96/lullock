// The rules of a Lullock session, with no drawing in them: three rings that drift, a bead and a
// notch on each, and a ring that locks once its bead has been turned into its notch.
import { RINGS, SETTLE_ARC, TURN_STEP } from './config.js';
import { makeRandom } from './random.js';

export const LOCKED = 'locked';
export const TURNING = 'turning';

export function createLullock(seed) {
  const random = makeRandom(seed);
  const rings = RINGS.map((spec, index) => {
    const notch = random() * Math.PI * 2;
    // Start the bead well away from its notch, but never a sliver away: too easy loses the calm.
    const offset = (0.9 + random() * 1.5) * (index % 2 === 0 ? 1 : -1);
    return {
      index,
      radius: spec.radius,
      runes: spec.runes,
      drift: spec.drift,
      angle: notch + offset,
      notch,
      state: TURNING,
      settled: 0,
    };
  });
  return { rings, selected: 0, settled: 0, ripples: [], elapsed: 0 };
}

/** Turn the chosen ring by one nudge, or a longer drag when `steps` is larger. */
export function turnRing(lullock, index, steps) {
  const ring = lullock.rings[index];
  if (!ring || ring.state === LOCKED) return false;
  ring.angle += TURN_STEP * steps;
  return true;
}

export function selectRing(lullock, direction) {
  const count = lullock.rings.length;
  for (let hop = 1; hop <= count; hop += 1) {
    const next = (lullock.selected + direction * hop + count * 2) % count;
    if (lullock.rings[next].state !== LOCKED) {
      lullock.selected = next;
      return lullock.selected;
    }
  }
  return lullock.selected;
}

function wrap(value) {
  const full = Math.PI * 2;
  return ((value % full) + full) % full;
}

/** How far the bead still is from its notch, 0 when they meet. */
export function gapOf(ring) {
  const delta = wrap(ring.angle - ring.notch);
  return Math.min(delta, Math.PI * 2 - delta);
}

// Drift keeps the rings breathing a little on their own, and a ring that comes close to its
// notch settles on its own too: the puzzle rewards attention, never speed.
export function updateLullock(lullock, dt) {
  lullock.elapsed += dt;
  for (const ring of lullock.rings) {
    if (ring.state === LOCKED) {
      ring.settled = Math.min(1, ring.settled + dt / 0.9);
      continue;
    }
    ring.angle += ring.drift * dt;
    if (gapOf(ring) <= SETTLE_ARC) {
      ring.state = LOCKED;
      lullock.settled += 1;
      lullock.ripples.push({ at: lullock.elapsed, index: ring.index });
      const nextOpen = lullock.rings.findIndex((other) => other.state !== LOCKED);
      if (nextOpen !== -1) lullock.selected = nextOpen;
    }
  }
  return lullock;
}

export function allSettled(lullock) {
  return lullock.rings.every((ring) => ring.state === LOCKED);
}

/** 0 at the first ring still turning, 1 once every ring has settled. */
export function settledShare(lullock) {
  return lullock.settled / lullock.rings.length;
}
