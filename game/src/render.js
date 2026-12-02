// Drawing the playfield: the starry backdrop, the core, the orbit, the ship and its aim
// line, bullets, every shard kind with its own silhouette, the red bracket on the most
// urgent threat, sparks and floating text. The HUD and screens are in hud.js.
import { CENTER, CORE, FIELD, ORBIT, PALETTE, SHARDS, SHIP, TAU } from './config.js';
import { createRng } from './rng.js';

const STARS = (() => {
  const rng = createRng(7);
  const stars = [];
  for (let i = 0; i < 170; i += 1) stars.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, r: 0.4 + rng() * 1.5, tw: rng() * TAU });
  return stars;
})();

function glow(ctx, colour, blur) {
  ctx.shadowColor = colour;
  ctx.shadowBlur = blur;
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createRadialGradient(CENTER.x, CENTER.y, 40, CENTER.x, CENTER.y, 820);
  sky.addColorStop(0, PALETTE.skyEdge);
  sky.addColorStop(1, PALETTE.sky);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.3 + s.tw);
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Range rings: how far out a shard is, at a glance.
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 1;
  for (const r of [260, 370, 500]) {
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, r, 0, TAU);
    ctx.stroke();
  }
}

function drawCore(ctx, state) {
  const pulse = 1 + 0.06 * Math.sin(state.time * 4);
  const hurt = state.coreFlash > 0;
  const colour = hurt ? PALETTE.coreHurt : PALETTE.core;
  ctx.save();
  glow(ctx, colour, 40);
  const g = ctx.createRadialGradient(CENTER.x, CENTER.y, 4, CENTER.x, CENTER.y, CORE.radius * pulse);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, colour);
  g.addColorStop(1, hurt ? 'rgba(255,84,112,0.15)' : 'rgba(95,244,255,0.12)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CORE.radius * pulse, 0, TAU);
  ctx.fill();
  // Shield segments, one per life left.
  ctx.lineWidth = 5;
  ctx.strokeStyle = colour;
  const lives = Math.max(state.lives, 0);
  for (let i = 0; i < lives; i += 1) {
    const start = (TAU * i) / Math.max(lives, 1) + state.time * 0.6;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, CORE.radius + 12, start + 0.12, start + TAU / Math.max(lives, 1) - 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrbit(ctx, state) {
  ctx.save();
  ctx.setLineDash([6, 10]);
  ctx.lineDashOffset = -state.time * 30;
  ctx.strokeStyle = PALETTE.orbit;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, ORBIT.radius, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, state) {
  const ship = state.ship;
  if (state.over) return;
  if (ship.safe > 0 && Math.floor(ship.safe * 12) % 2 === 0) return;
  ctx.save();
  // Aim line: where the next shot goes.
  ctx.strokeStyle = 'rgba(255,79,216,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(ship.x + Math.cos(ship.aim) * 210, ship.y + Math.sin(ship.aim) * 210);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.aim);
  glow(ctx, PALETTE.ship, 22);
  ctx.fillStyle = PALETTE.ship;
  const r = SHIP.radius;
  ctx.beginPath();
  ctx.moveTo(r + 7, 0);
  ctx.lineTo(-r, -r);
  ctx.lineTo(-r * 0.45, 0);
  ctx.lineTo(-r, r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipGlow;
  ctx.beginPath();
  ctx.arc(1, 0, 3.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function polygon(ctx, sides, r, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rotation + (TAU * i) / sides;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function star(ctx, points, outer, inner, rotation) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const a = rotation + (Math.PI * i) / points;
    const r = i % 2 === 0 ? outer : inner;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function drawShard(ctx, shard, time) {
  const spec = SHARDS[shard.kind];
  const colour = shard.flash > 0 ? '#ffffff' : spec.colour;
  // Dasher's telegraph: a line straight to the core while it takes aim.
  if (shard.kind === 'dasher' && shard.phase === 'aim') {
    ctx.save();
    ctx.strokeStyle = `rgba(255,59,92,${0.35 + 0.4 * Math.sin(time * 30)})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(shard.x, shard.y);
    ctx.lineTo(CENTER.x, CENTER.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(shard.x, shard.y);
  glow(ctx, spec.colour, 18);
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const r = shard.size;
  switch (shard.kind) {
    case 'drifter':
      polygon(ctx, 6, r, time * 0.8 + shard.wobble);
      break;
    case 'splitter':
      polygon(ctx, 4, r, time * 0.5);
      break;
    case 'mite':
      polygon(ctx, 3, r, time * 3 + shard.wobble);
      break;
    case 'dasher':
      ctx.rotate(shard.angle + Math.PI);
      ctx.beginPath();
      ctx.moveTo(r + 6, 0);
      ctx.lineTo(-r, -r * 0.9);
      ctx.lineTo(-r * 0.3, 0);
      ctx.lineTo(-r, r * 0.9);
      ctx.closePath();
      break;
    default:
      star(ctx, 5, r, r * 0.45, time * 2 * Math.sign(shard.spin || 1));
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.85;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Pips for shots still needed on tough shards.
  if (spec.hp > 1) {
    ctx.fillStyle = '#0b0f1e';
    for (let i = 0; i < shard.hp; i += 1) {
      ctx.beginPath();
      ctx.arc((i - (shard.hp - 1) / 2) * 7, 0, 2.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawThreat(ctx, state) {
  const shard = state.shards.find((s) => s.id === state.threatId);
  if (shard === undefined) return;
  const r = shard.size + 12 + 3 * Math.sin(state.time * 12);
  ctx.save();
  ctx.strokeStyle = PALETTE.threat;
  ctx.lineWidth = 3;
  glow(ctx, PALETTE.threat, 12);
  for (let i = 0; i < 4; i += 1) {
    const a = (TAU * i) / 4 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(shard.x, shard.y, r, a - 0.35, a + 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw the whole playfield for `state` (no HUD). */
export function drawWorld(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake;
    ctx.translate(Math.sin(state.time * 97) * s, Math.cos(state.time * 83) * s);
  }
  drawBackdrop(ctx, state.time);
  drawOrbit(ctx, state);
  drawCore(ctx, state);
  for (const shard of state.shards) drawShard(ctx, shard, state.time);
  drawThreat(ctx, state);
  ctx.save();
  glow(ctx, PALETTE.bullet, 10);
  ctx.fillStyle = PALETTE.bullet;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  drawShip(ctx, state);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of state.texts) {
    ctx.globalAlpha = Math.min(1, (t.life / t.max) * 1.6);
    ctx.font = `800 ${t.size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#05060c';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.colour;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
