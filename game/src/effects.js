// Visual feedback that lives in the world state: spark particles, floating score text,
// screen shake and flashes. Driven by the world's seeded rng so screenshots replay exactly.
import { TAU } from './config.js';
import { between } from './rng.js';

const MAX_PARTICLES = 700;

/** A burst of `count` sparks of `colour` from (x, y). */
export function burst(state, x, y, colour, count, power) {
  const rng = state.rng;
  for (let i = 0; i < count && state.particles.length < MAX_PARTICLES; i += 1) {
    const angle = rng() * TAU;
    const speed = between(rng, 0.25, 1) * power;
    const life = between(rng, 0.35, 0.9);
    state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, max: life, colour, size: between(rng, 1.5, 3.6) });
  }
}

/** A line of text that floats up from (x, y) and fades. */
export function floatText(state, x, y, text, colour, size = 20) {
  state.texts.push({ x, y, text, colour, size, life: 1.1, max: 1.1 });
}

/** Shake the screen by `amount` pixels, decaying; the strongest request wins. */
export function shake(state, amount) {
  state.shake = Math.max(state.shake, amount);
}

/** Age particles, texts, shake and flashes by dt seconds. */
export function stepEffects(state, dt) {
  const drag = Math.pow(0.04, dt);
  let keep = 0;
  for (const p of state.particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    state.particles[keep++] = p;
  }
  state.particles.length = keep;
  keep = 0;
  for (const t of state.texts) {
    t.life -= dt;
    if (t.life <= 0) continue;
    t.y -= 38 * dt;
    state.texts[keep++] = t;
  }
  state.texts.length = keep;
  state.shake = Math.max(0, state.shake - dt * 40);
  state.coreFlash = Math.max(0, state.coreFlash - dt);
  state.bannerTime = Math.max(0, state.bannerTime - dt);
}
