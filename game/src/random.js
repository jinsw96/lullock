// A small seeded generator, so a screenshot scene replays the same session every time it is
// rendered and two runs of the hand-in write identical bytes.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}
