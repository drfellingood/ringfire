// The heads-up display and the full screens: score at the top centre, lives in the top-left
// corner, the wave in the top-right, the multiplier under the score; the title screen,
// the wave banner, the pause card and the game over card with the final score.
import { CENTER, FIELD, PALETTE, SCORING, SHARDS, SHIP } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const MONO = 'Consolas, "Courier New", monospace';

function text(ctx, value, x, y, size, colour, align = 'center', font = FONT, weight = 800) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = '#04050b';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function padScore(score) {
  return String(score).padStart(7, '0');
}

function shipIcon(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(size + 4, 0);
  ctx.lineTo(-size, -size);
  ctx.lineTo(-size * 0.45, 0);
  ctx.lineTo(-size, size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The in-game HUD over the playfield. */
export function drawHud(ctx, state, best) {
  ctx.fillStyle = 'rgba(4,6,14,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 74);
  // Score, top centre.
  text(ctx, 'SCORE', CENTER.x, 22, 15, PALETTE.dim, 'center', FONT, 700);
  text(ctx, padScore(state.score), CENTER.x, 60, 40, PALETTE.text, 'center', MONO, 800);
  // Lives, top-left corner.
  text(ctx, 'LIVES', 24, 26, 15, PALETTE.dim, 'left', FONT, 700);
  for (let i = 0; i < state.lives; i += 1) shipIcon(ctx, 36 + i * 30, 52, SHIP.radius * 0.85, PALETTE.ship);
  text(ctx, `x${state.lives}`, 36 + Math.max(state.lives, 1) * 30, 60, 22, PALETTE.ship, 'left');
  // Wave, top-right corner.
  text(ctx, 'WAVE', FIELD.width - 24, 26, 15, PALETTE.dim, 'right', FONT, 700);
  text(ctx, String(state.wave).padStart(2, '0'), FIELD.width - 24, 62, 38, PALETTE.gold, 'right', MONO);
  text(ctx, `HI ${padScore(Math.max(best, state.score))}`, FIELD.width - 110, 60, 16, PALETTE.dim, 'right', MONO, 700);
  // Multiplier and its streak bar, under the score.
  const step = state.streak % SCORING.killsPerStep;
  const full = state.multiplier >= SCORING.maxMultiplier;
  ctx.fillStyle = 'rgba(255,216,74,0.18)';
  ctx.fillRect(CENTER.x - 80, 84, 160, 8);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(CENTER.x - 80, 84, full ? 160 : (160 * step) / SCORING.killsPerStep, 8);
  text(ctx, `x${state.multiplier} MULTIPLIER`, CENTER.x, 116, 18, PALETTE.gold);
  // Wave banner.
  if (state.bannerTime > 0) {
    const a = Math.min(1, state.bannerTime * 2);
    ctx.globalAlpha = a;
    text(ctx, state.banner, CENTER.x, CENTER.y - 210, 64, PALETTE.gold);
    ctx.globalAlpha = 1;
  }
  text(ctx, 'A/D or ←/→ ride the ring · mouse aims · click or SPACE fires · P pauses', CENTER.x, FIELD.height - 14, 15, PALETTE.dim, 'center', FONT, 600);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5,8,20,0.82)';
  ctx.strokeStyle = PALETTE.orbit;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

/** The title screen, drawn over the attract-mode playfield. */
export function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(3,4,10,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.shadowColor = PALETTE.ship;
  ctx.shadowBlur = 30;
  text(ctx, 'RINGFIRE', CENTER.x, 150, 108, PALETTE.ship);
  ctx.restore();
  text(ctx, 'Ride the ring. Guard the heart. Break every shard.', CENTER.x, 196, 24, PALETTE.text, 'center', FONT, 700);
  card(ctx, CENTER.x - 330, 470, 660, 196);
  const rows = [
    ['drifter', 'DRIFTER', '100'],
    ['splitter', 'SPLITTER  breaks in two', '150'],
    ['dasher', 'DASHER  lunges on the red line', '250'],
    ['spinner', 'SPINNER  spirals, 3 hits', '220'],
  ];
  rows.forEach(([kind, label, points], i) => {
    const y = 504 + i * 30;
    ctx.fillStyle = SHARDS[kind].colour;
    ctx.beginPath();
    ctx.arc(CENTER.x - 290, y - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, CENTER.x - 268, y, 19, PALETTE.text, 'left', FONT, 700);
    text(ctx, `${points} pts`, CENTER.x + 300, y, 19, SHARDS[kind].colour, 'right', MONO, 700);
  });
  text(ctx, 'Kills near your ship score DOUBLE · last-second saves +500', CENTER.x, 646, 18, PALETTE.gold, 'center', FONT, 700);
  if (Math.floor(state.time * 2) % 2 === 0) text(ctx, 'CLICK OR PRESS SPACE TO START', CENTER.x, 290, 30, PALETTE.gold);
  text(ctx, `HI SCORE ${padScore(best)}`, CENTER.x, 330, 20, PALETTE.dim, 'center', MONO, 700);
}

/** The game over card with the final score. */
export function drawGameOver(ctx, state, best, newBest) {
  ctx.fillStyle = 'rgba(20,0,10,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  card(ctx, CENTER.x - 300, 170, 600, 360);
  text(ctx, 'GAME OVER', CENTER.x, 250, 72, PALETTE.threat);
  text(ctx, 'FINAL SCORE', CENTER.x, 308, 22, PALETTE.dim, 'center', FONT, 700);
  text(ctx, padScore(state.score), CENTER.x, 378, 66, PALETTE.text, 'center', MONO);
  text(ctx, `REACHED WAVE ${state.wave}  ·  ${state.kills} SHARDS BROKEN`, CENTER.x, 424, 20, PALETTE.gold, 'center', FONT, 700);
  text(ctx, newBest ? 'NEW HI SCORE!' : `HI SCORE ${padScore(best)}`, CENTER.x, 462, 22, newBest ? '#7dffb2' : PALETTE.dim, 'center', MONO, 700);
  text(ctx, 'PRESS R, SPACE OR CLICK TO PLAY AGAIN', CENTER.x, 506, 20, PALETTE.text, 'center', FONT, 700);
}

/** The pause card. */
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(3,4,10,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', CENTER.x, CENTER.y - 10, 64, PALETTE.text);
  text(ctx, 'press P to resume', CENTER.x, CENTER.y + 34, 22, PALETTE.dim, 'center', FONT, 700);
}
