// The screenshot scenes behind ?shot=title|play|action|over&seed=N: each plays the real
// rules forward from a fresh world under the autopilot for a fixed time, so the frame is
// what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { autopilot } from './autopilot.js';
import { EVENT_OVER, createWorld, stepWorld } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// busy: after `seconds`, keep playing (up to a minute more) until this many shards are on screen.
const SCENES = {
  title: { seconds: 7, skill: 1, screen: SCREEN_TITLE, busy: 0 },
  play: { seconds: 62, skill: 1, screen: SCREEN_PLAY, busy: 8 },
  action: { seconds: 95, skill: 1, screen: SCREEN_PLAY, busy: 11 },
  over: { seconds: 900, skill: 0.55, screen: SCREEN_OVER, busy: 0 },
};

function shardsOnScreen(world) {
  return world.shards.filter((s) => s.x > 20 && s.x < 1260 && s.y > 90 && s.y < 700).length;
}

/**
 * Hold fire until the field is busy (or a minute has passed), as a player does who lets a
 * wave close in to farm close kills; then open fire for a moment, so shots and sparks fly.
 */
function runUntilBusy(world, busy, skill) {
  for (let i = 0; i < 60 / STEP && !world.over; i += 1) {
    if (shardsOnScreen(world) >= busy) break;
    // Shoot only what has come inside the inner range ring; let the rest gather.
    const near = world.shards.some((s) => s.radius < 300);
    stepWorld(world, STEP, { ...autopilot(world, skill), fire: near });
  }
  for (let i = 0; i < 0.45 / STEP && !world.over; i += 1) stepWorld(world, STEP, autopilot(world, skill));
}

/** Run `world` forward for `seconds` under an autopilot of `skill`; stops early at game over. */
export function runAutopilot(world, seconds, skill) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (stepWorld(world, STEP, autopilot(world, skill)) & EVENT_OVER) {
      // Let the final explosion settle a little before the frame is taken.
      for (let j = 0; j < 0.6 / STEP; j += 1) stepWorld(world, STEP, autopilot(world, skill));
      return;
    }
  }
}

/** The world and screen for scene `name` (unknown names give the title). */
export function stageScene(name, seed) {
  const scene = SCENES[name] ?? SCENES.title;
  const world = createWorld(seed);
  runAutopilot(world, scene.seconds, scene.skill);
  if (scene.busy > 0) runUntilBusy(world, scene.busy, scene.skill);  const screen = scene.screen === SCREEN_OVER && !world.over ? SCREEN_PLAY : scene.screen;
  return { world, screen, best: screen === SCREEN_OVER ? world.score : 48250 };
}
