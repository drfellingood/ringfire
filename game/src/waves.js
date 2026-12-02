// Wave planning: each wave is a timed queue of shards, built from a few readable
// formations (a scatter, a fan from one side, a full ring) so the player can learn the
// patterns while they speed up and new kinds join.
import { TAU, WAVES } from './config.js';
import { between, pickWeighted } from './rng.js';

/** The shard kinds unlocked by wave `number`, with how often each appears. */
function kindsFor(number) {
  const kinds = [];
  const weights = [];
  for (const [kind, first] of Object.entries(WAVES.unlock)) {
    if (number >= first) {
      kinds.push(kind);
      // A newly unlocked kind shows up often in its debut wave so the player meets it.
      weights.push(kind === 'drifter' ? 3 : number === first ? 3 : 1.6);
    }
  }
  return { kinds, weights };
}

/** Seconds between spawns in wave `number`. */
export function spawnGap(number) {
  return Math.max(WAVES.minGap, WAVES.firstGap - WAVES.gapShrink * (number - 1));
}

/** How much faster than base the shards of wave `number` move. */
export function speedFactor(number) {
  return Math.min(WAVES.maxSpeedUp, 1 + WAVES.speedUp * (number - 1));
}

/**
 * The wave's spawn queue: entries { at, kind, angle }, sorted by `at` (seconds after the
 * wave starts). Formations: scatter (random angles), fan (a 70-degree sector), ring (evenly
 * spaced all round, from wave 3, every third formation).
 */
export function planWave(number, rng) {
  const { kinds, weights } = kindsFor(number);
  const total = WAVES.baseCount + WAVES.countPerWave * (number - 1);
  const gap = spawnGap(number);
  const queue = [];
  let at = WAVES.intro;
  let formation = 0;
  while (queue.length < total) {
    const left = total - queue.length;
    const ring = number >= 3 && formation % 3 === 2;
    const size = Math.min(left, ring ? 5 + Math.min(4, Math.floor(number / 3)) : 3 + Math.floor(rng() * 3));
    const kind = pickWeighted(rng, kinds, weights);
    const base = rng() * TAU;
    for (let i = 0; i < size; i += 1) {
      let angle;
      if (ring) angle = base + (TAU * i) / size;
      else if (formation % 3 === 1) angle = base + between(rng, -0.6, 0.6);
      else angle = rng() * TAU;
      // A ring arrives together; the others trickle in.
      const when = ring ? at : at + i * gap;
      queue.push({ at: when, kind: ring ? kind : pickWeighted(rng, kinds, weights), angle });
    }
    at += ring ? gap * 3.5 : size * gap + gap * 1.5;
    formation += 1;
  }
  queue.sort((a, b) => a.at - b.at);
  return queue;
}
