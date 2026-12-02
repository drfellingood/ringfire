// Ringfire's entry point: sizes the canvas to the window, runs the fixed-step loop, and
// moves between the title, play, pause and game over screens. Restarts are instant.
// ?shot=title|play|action|over&seed=N freezes a staged screenshot scene instead.
import { FIELD, STEP } from './config.js';
import { autopilot } from './autopilot.js';
import { playEvents, toggleMute, unlockAudio } from './audio.js';
import { drawGameOver, drawHud, drawPause, drawTitle } from './hud.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, stageScene } from './scenes.js';
import { createWorld, resetWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const BEST_KEY = 'ringfire.best';

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
}

function toField(clientX, clientY) {
  const ratio = window.devicePixelRatio || 1;
  return { x: (clientX * ratio - offsetX) / scale, y: (clientY * ratio - offsetY) / scale };
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage blocked: the hi score lasts this visit only.
  }
}

function draw(world, screen, best, newBest, paused) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, FIELD.width, FIELD.height);
  ctx.clip();
  drawWorld(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else drawHud(ctx, world, best);
  if (screen === SCREEN_OVER) drawGameOver(ctx, world, best, newBest);
  if (paused) drawPause(ctx);
  ctx.restore();
}

function runShot(name, seed) {
  const staged = stageScene(name, seed);
  const render = () => {
    fitCanvas();
    draw(staged.world, staged.screen, staged.best, false, false);
  };
  window.addEventListener('resize', render);
  render();
  document.title = `Ringfire - ${name}`;
  document.body.dataset.ready = 'true';
}

function runGame() {
  const input = createInput(canvas, toField);
  let best = readBest();
  let newBest = false;
  let screen = SCREEN_TITLE;
  let paused = false;
  // The title screen plays itself behind the menu.
  let world = createWorld(1);
  let last = performance.now();
  let carry = 0;

  function start() {
    unlockAudio();
    world = createWorld((Date.now() ^ (Math.random() * 1e9)) >>> 0);
    screen = SCREEN_PLAY;
    paused = false;
    newBest = false;
    status.textContent = 'Wave 1. Guard the core.';
  }

  function handlePresses() {
    for (const code of input.takePresses()) {
      if (code === 'KeyM') toggleMute();
      if (screen === SCREEN_TITLE && (code === 'Space' || code === 'Click' || code === 'Enter')) start();
      else if (screen === SCREEN_OVER && (code === 'KeyR' || code === 'Space' || code === 'Click' || code === 'Enter')) start();
      else if (screen === SCREEN_PLAY) {
        if (code === 'KeyP' || code === 'Escape') paused = !paused;
        if (code === 'Blur') paused = true;
        if (code === 'KeyR' && paused) start();
      }
    }
  }

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    handlePresses();
    if (!paused) {
      carry += elapsed;
      while (carry >= STEP) {
        carry -= STEP;
        if (screen === SCREEN_TITLE) {
          stepWorld(world, STEP, autopilot(world, 1));
          if (world.over) resetWorld(world);
        } else if (screen === SCREEN_PLAY) {
          const events = stepWorld(world, STEP, input.controls(world.ship));
          playEvents(events);
          if (world.over) {
            screen = SCREEN_OVER;
            if (world.score > best) {
              best = world.score;
              newBest = true;
              saveBest(best);
            }
            status.textContent = `Game over. Final score ${world.score}, wave ${world.wave}.`;
          }
        } else {
          stepWorld(world, STEP, input.controls(world.ship));
        }
      }
    }
    draw(world, screen, best, newBest, paused);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', fitCanvas);
  fitCanvas();
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
if (params.has('shot')) runShot(params.get('shot'), Number(params.get('seed')) || 1);
else runGame();
