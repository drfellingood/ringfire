// A simple autopilot that plays the real rules: it aims at the most urgent shard (leading
// its motion a little), fires, and slides along the ring away from shards that would hit
// the ship. The title screen's attract mode and the ?shot= screenshot scenes use it.
import { CENTER, GUN, ORBIT, SHIP, TAU } from './config.js';
import { timeToRim } from './shards.js';

/** Controls for `state`; `skill` 0..1 sets how well it leads and how often it fires. */
export function autopilot(state, skill) {
  const ship = state.ship;
  let target = null;
  let soonest = Infinity;
  for (const shard of state.shards) {
    const eta = timeToRim(shard, 40);
    // Only shards that are on screen.
    if (shard.radius > 640) continue;
    if (eta < soonest) {
      soonest = eta;
      target = shard;
    }
  }
  let aimX = ship.x + (ship.x - CENTER.x);
  let aimY = ship.y + (ship.y - CENTER.y);
  let fire = false;
  if (target !== null) {
    const travel = Math.hypot(target.x - ship.x, target.y - ship.y) / GUN.speed;
    const inward = Math.atan2(CENTER.y - target.y, CENTER.x - target.x);
    const lead = travel * target.speed * skill;
    aimX = target.x + Math.cos(inward) * lead;
    aimY = target.y + Math.sin(inward) * lead;
    fire = skill >= 1 || Math.sin(state.time * 9) < skill * 2 - 1;
  }
  // Dodge: move away from any shard about to touch the ship; otherwise drift toward the target's side.
  let turn = 0;
  for (const shard of state.shards) {
    const d = Math.hypot(shard.x - ship.x, shard.y - ship.y);
    if (d < shard.size + SHIP.radius + 60) {
      const side = Math.sin(shard.angle - ship.angle);
      turn = side > 0 ? -1 : 1;
    }
  }
  if (turn === 0 && target !== null && skill >= 0.7) {
    const want = Math.atan2(target.y - CENTER.y, target.x - CENTER.x);
    const diff = ((want - ship.angle + Math.PI * 3) % TAU) - Math.PI;
    if (Math.abs(diff) > 0.5 && Math.hypot(target.x - ship.x, target.y - ship.y) > ORBIT.radius) turn = Math.sign(diff);
  }
  return { turn, aimX, aimY, fire };
}
