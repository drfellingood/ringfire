// A small seeded random number generator (mulberry32), so the same seed always gives
// the same game: the screenshot scenes and any replay depend on it.

/** A function returning floats in [0, 1), fully determined by `seed`. */
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [low, high). */
export function between(rng, low, high) {
  return low + (high - low) * rng();
}

/** One item of `list`, chosen by `weights` (same length). */
export function pickWeighted(rng, list, weights) {
  let total = 0;
  for (const w of weights) total += w;
  let roll = rng() * total;
  for (let i = 0; i < list.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return list[i];
  }
  return list[list.length - 1];
}
