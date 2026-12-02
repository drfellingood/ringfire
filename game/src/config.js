// Every tuning number of Ringfire in one place: the field, the orbit, the ship, the gun,
// the shard kinds, the waves and the scoring. Nothing else in the game hard-codes a number
// a designer would want to tweak.

export const TAU = Math.PI * 2;

/** One simulation step, in seconds. The world always advances by whole steps, so a seed replays exactly. */
export const STEP = 1 / 120;

/** The logical playfield; the canvas scales it to fit the window. */
export const FIELD = { width: 1280, height: 720 };

/** The heart the player guards, and the ring the ship rides. */
export const CENTER = { x: 640, y: 392 };
export const CORE = { radius: 40 };
export const ORBIT = { radius: 160 };

/** Shards appear on this circle, just outside every edge of the field. */
export const SPAWN_RADIUS = 790;

export const SHIP = {
  radius: 13,
  /** Radians a second along the orbit. */
  turnSpeed: 3.3,
  /** Seconds of blinking safety after a hit. */
  invulnerable: 2.2,
};

export const GUN = {
  cooldown: 0.115,
  speed: 960,
  life: 0.8,
  radius: 4,
};

export const LIVES = { start: 3, max: 5, extraEvery: 30000 };

export const SCORING = {
  /** A kill this close to the ship counts double: the risk of letting a shard near you pays. */
  closeRange: 115,
  closeFactor: 2,
  /** A kill this close to the core's rim earns a flat save bonus. */
  saveRange: 80,
  saveBonus: 500,
  /** Kills in a row, with no life lost, to raise the multiplier one step. */
  killsPerStep: 6,
  maxMultiplier: 8,
  /** Bonus for clearing a wave, times the wave number. */
  waveBonus: 750,
};

/**
 * The shard kinds. speed is pixels a second toward the core before the wave's speed-up;
 * hp is shots to break; points before the multiplier.
 */
export const SHARDS = {
  drifter: { radius: 17, speed: 62, hp: 1, points: 100, colour: '#ffb020' },
  splitter: { radius: 23, speed: 46, hp: 2, points: 150, colour: '#38f28a' },
  mite: { radius: 10, speed: 118, hp: 1, points: 60, colour: '#9dff6a' },
  dasher: { radius: 15, speed: 95, hp: 1, points: 250, colour: '#ff3b5c', holdRadius: 370, aimTime: 0.75, dashSpeed: 600 },
  spinner: { radius: 18, speed: 34, hp: 3, points: 220, colour: '#b46bff', spin: 1.05 },
};

export const WAVES = {
  baseCount: 7,
  countPerWave: 3,
  firstGap: 1.25,
  gapShrink: 0.085,
  minGap: 0.3,
  speedUp: 0.07,
  maxSpeedUp: 2.3,
  /** Seconds the WAVE banner holds the field before the first shard. */
  intro: 1.6,
  /** The wave each kind first appears in. */
  unlock: { drifter: 1, splitter: 2, dasher: 3, spinner: 4 },
};

export const PALETTE = {
  sky: '#070a14',
  skyEdge: '#0d1430',
  ring: '#1d2c5c',
  orbit: '#2f4fa8',
  core: '#5ff4ff',
  coreHurt: '#ff5470',
  ship: '#ff4fd8',
  shipGlow: '#ffb3f1',
  bullet: '#fff36b',
  text: '#f4f7ff',
  dim: '#8ea0d6',
  threat: '#ff2e4d',
  gold: '#ffd84a',
};
