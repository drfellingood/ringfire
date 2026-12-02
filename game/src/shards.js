// The shards: how each kind is made and how it moves toward the core each step.
// drifter  - floats straight in with a slight wobble.
// splitter - slow and tough; breaks into two fast mites.
// mite     - small, quick, straight in.
// dasher   - stops at range, telegraphs a line for a moment, then lunges.
// spinner  - spirals in, hard to lead, takes three shots.
import { CENTER, SHARDS, SPAWN_RADIUS, TAU } from './config.js';
import { between } from './rng.js';

let nextId = 1;

/** Reset shard ids (a fresh world numbers its shards from 1, so seeds replay exactly). */
export function resetShardIds() {
  nextId = 1;
}

/** A new shard of `kind` at polar (angle, radius) around the core. */
export function makeShard(kind, angle, radius, speedFactor, rng) {
  const spec = SHARDS[kind];
  return {
    id: nextId++,
    kind,
    angle,
    radius: radius ?? SPAWN_RADIUS,
    x: 0,
    y: 0,
    size: spec.radius,
    hp: spec.hp,
    speed: spec.speed * speedFactor,
    spin: kind === 'spinner' ? (rng() < 0.5 ? -1 : 1) * spec.spin : 0,
    wobble: between(rng, 0, TAU),
    phase: 'approach',
    timer: 0,
    flash: 0,
    alive: true,
  };
}

/** Place the shard's x, y from its polar position. */
export function placeShard(shard) {
  shard.x = CENTER.x + Math.cos(shard.angle) * shard.radius;
  shard.y = CENTER.y + Math.sin(shard.angle) * shard.radius;
}

/** Advance one shard by dt seconds along its kind's path. */
export function moveShard(shard, dt, time) {
  const spec = SHARDS[shard.kind];
  shard.flash = Math.max(0, shard.flash - dt);
  switch (shard.kind) {
    case 'dasher':
      if (shard.phase === 'approach') {
        shard.radius -= shard.speed * dt;
        if (shard.radius <= spec.holdRadius) {
          shard.radius = spec.holdRadius;
          shard.phase = 'aim';
          shard.timer = spec.aimTime;
        }
      } else if (shard.phase === 'aim') {
        shard.timer -= dt;
        if (shard.timer <= 0) shard.phase = 'dash';
      } else {
        shard.radius -= spec.dashSpeed * dt;
      }
      break;
    case 'spinner': {
      shard.radius -= shard.speed * dt;
      // Spins faster the closer it gets, like water to a drain.
      shard.angle += shard.spin * dt * Math.min(2.6, 320 / Math.max(80, shard.radius));
      break;
    }
    case 'drifter':
      shard.radius -= shard.speed * dt;
      shard.angle += Math.sin(time * 1.7 + shard.wobble) * 0.12 * dt;
      break;
    default:
      shard.radius -= shard.speed * dt;
  }
  placeShard(shard);
}

/** Seconds until the shard reaches radius `rim`, the way it is moving now. */
export function timeToRim(shard, rim) {
  const distance = Math.max(0, shard.radius - rim);
  if (shard.kind === 'dasher') {
    const spec = SHARDS.dasher;
    if (shard.phase === 'dash') return distance / spec.dashSpeed;
    if (shard.phase === 'aim') return shard.timer + distance / spec.dashSpeed;
    return (shard.radius - spec.holdRadius) / shard.speed + spec.aimTime + (spec.holdRadius - rim) / spec.dashSpeed;
  }
  return distance / Math.max(1, shard.speed);
}

/** The two mites a broken splitter leaves, fanning out either side of it. */
export function splitShard(shard, speedFactor, rng) {
  const mites = [];
  for (const side of [-1, 1]) {
    const mite = makeShard('mite', shard.angle + side * 0.2, shard.radius + 8, speedFactor, rng);
    placeShard(mite);
    mites.push(mite);
  }
  return mites;
}
