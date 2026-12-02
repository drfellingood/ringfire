// The rules of Ringfire: one world state and a step function. The ship rides the orbit
// and fires at the aim point; shards fly at the core; a shard that touches the core or the
// ship costs a life. Kills build a multiplier; close kills and last-second saves pay extra.
// step() returns a bitmask of what happened, which main.js turns into sounds.
import { CENTER, CORE, GUN, LIVES, ORBIT, SCORING, SHARDS, SHIP, TAU } from './config.js';
import { burst, floatText, shake, stepEffects } from './effects.js';
import { createRng } from './rng.js';
import { makeShard, moveShard, placeShard, resetShardIds, splitShard, timeToRim } from './shards.js';
import { planWave, speedFactor } from './waves.js';

export const EVENT_SHOT = 1;
export const EVENT_HIT = 2;
export const EVENT_KILL = 4;
export const EVENT_CORE_HIT = 8;
export const EVENT_SHIP_HIT = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;
export const EVENT_EXTRA_LIFE = 128;
export const EVENT_CLOSE = 256;
export const EVENT_SAVE = 512;
export const EVENT_LEVEL_UP = 1024;

/** A fresh world for `seed`, wave 1 about to begin. */
export function createWorld(seed) {
  const state = { seed };
  resetWorld(state);
  return state;
}

/** Put `state` back to the start of a game, same seed. */
export function resetWorld(state) {
  resetShardIds();
  state.rng = createRng(state.seed);
  state.time = 0;
  state.score = 0;
  state.lives = LIVES.start;
  state.nextExtra = LIVES.extraEvery;
  state.multiplier = 1;
  state.streak = 0;
  state.kills = 0;
  state.wave = 0;
  state.waveClock = 0;
  state.queue = [];
  state.shards = [];
  state.bullets = [];
  state.particles = [];
  state.texts = [];
  state.ship = { angle: -Math.PI / 2, x: 0, y: 0, aim: -Math.PI / 2, cooldown: 0, safe: 0 };
  state.shake = 0;
  state.coreFlash = 0;
  state.banner = '';
  state.bannerTime = 0;
  state.threatId = 0;
  state.over = false;
  placeShip(state.ship);
  startWave(state, 1);
}

function placeShip(ship) {
  ship.x = CENTER.x + Math.cos(ship.angle) * ORBIT.radius;
  ship.y = CENTER.y + Math.sin(ship.angle) * ORBIT.radius;
}

function startWave(state, number) {
  state.wave = number;
  state.waveClock = 0;
  state.queue = planWave(number, state.rng);
  state.banner = `WAVE ${number}`;
  state.bannerTime = 1.6;
}

function addScore(state, points) {
  state.score += points;
  let events = 0;
  while (state.score >= state.nextExtra) {
    state.nextExtra += LIVES.extraEvery;
    if (state.lives < LIVES.max) {
      state.lives += 1;
      floatText(state, CENTER.x, CENTER.y - 70, '1UP', '#7dffb2', 30);
      events |= EVENT_EXTRA_LIFE;
    }
  }
  return events;
}

/** Lose a life: the multiplier and streak break, the screen shakes. */
function loseLife(state) {
  state.lives -= 1;
  state.multiplier = 1;
  state.streak = 0;
  shake(state, 16);
  state.ship.safe = SHIP.invulnerable;
  if (state.lives <= 0) {
    state.lives = 0;
    state.over = true;
    burst(state, state.ship.x, state.ship.y, '#ff4fd8', 70, 520);
    burst(state, CENTER.x, CENTER.y, '#5ff4ff', 90, 620);
    return EVENT_OVER;
  }
  return 0;
}

/** Score a broken shard: base points, close-range double, save bonus, multiplier. */
function scoreKill(state, shard) {
  const spec = SHARDS[shard.kind];
  let events = EVENT_KILL;
  let points = spec.points;
  const fromShip = Math.hypot(shard.x - state.ship.x, shard.y - state.ship.y);
  const close = fromShip < SCORING.closeRange;
  if (close) {
    points *= SCORING.closeFactor;
    events |= EVENT_CLOSE;
  }
  points *= state.multiplier;
  let label = `${points}`;
  if (close) label += ' CLOSE!';
  if (shard.radius - CORE.radius < SCORING.saveRange) {
    points += SCORING.saveBonus;
    label = `SAVE +${points}`;
    events |= EVENT_SAVE;
  }
  events |= addScore(state, points);
  floatText(state, shard.x, shard.y - shard.size, label, close ? '#ffffff' : spec.colour, close ? 22 : 18);
  state.kills += 1;
  state.streak += 1;
  if (state.streak % SCORING.killsPerStep === 0 && state.multiplier < SCORING.maxMultiplier) {
    state.multiplier += 1;
    floatText(state, state.ship.x, state.ship.y - 26, `x${state.multiplier}`, '#ffd84a', 26);
    events |= EVENT_LEVEL_UP;
  }
  burst(state, shard.x, shard.y, spec.colour, 18 + shard.size, 300);
  shake(state, close ? 5 : 3);
  return events;
}

/**
 * Advance the world by dt seconds under `controls`: { turn: -1|0|1, aimX, aimY, fire }.
 * Returns the EVENT_ bits of what happened.
 */
export function stepWorld(state, dt, controls) {
  let events = 0;
  state.time += dt;
  stepEffects(state, dt);
  if (state.over) return events;

  // The ship: slide along the orbit, turn the gun to the aim point, fire.
  const ship = state.ship;
  ship.angle = (ship.angle + controls.turn * SHIP.turnSpeed * dt + TAU) % TAU;
  placeShip(ship);
  ship.aim = Math.atan2(controls.aimY - ship.y, controls.aimX - ship.x);
  ship.cooldown = Math.max(0, ship.cooldown - dt);
  ship.safe = Math.max(0, ship.safe - dt);
  if (controls.fire && ship.cooldown === 0) {
    ship.cooldown = GUN.cooldown;
    const nose = SHIP.radius + 4;
    state.bullets.push({
      x: ship.x + Math.cos(ship.aim) * nose,
      y: ship.y + Math.sin(ship.aim) * nose,
      vx: Math.cos(ship.aim) * GUN.speed,
      vy: Math.sin(ship.aim) * GUN.speed,
      life: GUN.life,
    });
    events |= EVENT_SHOT;
  }

  // Spawning from the wave's queue.
  state.waveClock += dt;
  const factor = speedFactor(state.wave);
  while (state.queue.length > 0 && state.queue[0].at <= state.waveClock) {
    const next = state.queue.shift();
    const shard = makeShard(next.kind, next.angle, undefined, factor, state.rng);
    placeShard(shard);
    state.shards.push(shard);
  }

  // Bullets fly and break shards.
  let keep = 0;
  for (const bullet of state.bullets) {
    bullet.life -= dt;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    let spent = bullet.life <= 0;
    for (const shard of state.shards) {
      if (spent || !shard.alive) continue;
      if (Math.hypot(shard.x - bullet.x, shard.y - bullet.y) < shard.size + GUN.radius) {
        spent = true;
        shard.hp -= 1;
        shard.flash = 0.08;
        events |= EVENT_HIT;
        burst(state, bullet.x, bullet.y, '#fff36b', 4, 160);
        if (shard.hp <= 0) {
          shard.alive = false;
          events |= scoreKill(state, shard);
          if (shard.kind === 'splitter') state.shards.push(...splitShard(shard, factor, state.rng));
        }
      }
    }
    if (!spent) state.bullets[keep++] = bullet;
  }
  state.bullets.length = keep;

  // Shards move; touching the core or the ship costs a life.
  let threat = null;
  let threatTime = Infinity;
  for (const shard of state.shards) {
    if (!shard.alive) continue;
    moveShard(shard, dt, state.time);
    if (shard.radius <= CORE.radius + shard.size * 0.4) {
      shard.alive = false;
      state.coreFlash = 0.5;
      burst(state, shard.x, shard.y, '#ff5470', 40, 420);
      floatText(state, CENTER.x, CENTER.y - CORE.radius - 18, 'CORE HIT', '#ff5470', 26);
      events |= EVENT_CORE_HIT | loseLife(state);
      continue;
    }
    if (ship.safe === 0 && Math.hypot(shard.x - ship.x, shard.y - ship.y) < shard.size + SHIP.radius) {
      shard.alive = false;
      burst(state, ship.x, ship.y, '#ff4fd8', 46, 440);
      floatText(state, ship.x, ship.y - 24, 'SHIP HIT', '#ff4fd8', 24);
      events |= EVENT_SHIP_HIT | loseLife(state);
      continue;
    }
    const eta = timeToRim(shard, CORE.radius);
    if (eta < threatTime) {
      threatTime = eta;
      threat = shard;
    }
  }
  state.shards = state.shards.filter((s) => s.alive);
  state.threatId = threat === null ? 0 : threat.id;
  if (state.over) return events;

  // Wave clear: bonus, then the next wave.
  if (state.queue.length === 0 && state.shards.length === 0) {
    const bonus = SCORING.waveBonus * state.wave;
    events |= addScore(state, bonus) | EVENT_WAVE;
    floatText(state, CENTER.x, CENTER.y + CORE.radius + 34, `WAVE CLEAR +${bonus}`, '#7dffb2', 24);
    startWave(state, state.wave + 1);
  }
  return events;
}
