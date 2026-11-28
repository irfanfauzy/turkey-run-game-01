// Shared tuning for Gobble Dash, a top-down turkey escape game.
// One file, one job: every number the world, the renderer and the
// screenshot scenes agree on lives here.

export const FIELD = { width: 960, height: 600 };
export const BEST_KEY = 'gobble-dash-best';

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const TURKEY = {
  radius: 12,
  walkSpeed: 165,
  sneakSpeed: 92,
  dashSpeed: 330,
  dashSeconds: 0.32,
  dashCooldown: 1.1,
  staminaMax: 100,
  staminaDrain: 90,
  staminaRegen: 26,
};

export const FARMER = {
  radius: 13,
  patrolSpeed: 66,
  investigateSpeed: 105,
  chaseSpeed: 158,
  viewRange: 185,
  viewHalfAngle: 0.62,
  sneakViewRange: 95,
  catchRadius: 22,
};

export const DOG = {
  radius: 10,
  patrolSpeed: 118,
  viewRange: 135,
  viewHalfAngle: 0.7,
  barkRadius: 260,
};

export const ALARM = {
  seenPerSecond: 55,
  dogSeenPerSecond: 70,
  closeMultiplier: 1.5,
  sneakMultiplier: 0.45,
  decayPerSecond: 16,
  chaseAt: 70,
  max: 100,
};

export const LIVES = 3;
export const GOBBLES_PER_STAGE = 3;
export const CORN_POINTS = 50;
export const GOLDEN_CORN_POINTS = 200;
export const STAGE_CLEAR_POINTS = 300;
export const TIME_BONUS_PER_SECOND = 5;
export const OVEN_BURN_SECONDS = 1.1;
export const INVULNERABLE_SECONDS = 2;

export const PALETTE = {
  groundFarm: '#7a9b4e',
  groundFarmDark: '#6b8a42',
  groundBarn: '#8a6b45',
  groundBarnDark: '#7a5d3c',
  groundKitchen: '#b98d5f',
  groundKitchenDark: '#a87c50',
  wall: '#5d4326',
  wallTop: '#7a5a35',
  fence: '#a9803e',
  hay: '#e8c85a',
  hayDark: '#c9a83c',
  turkeyBody: '#8a5230',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c'],
  turkeyHead: '#e8e0d0',
  wattle: '#e5534b',
  farmerShirt: '#3b6ea5',
  farmerOveralls: '#2b4a6b',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b23c',
  dog: '#6b4a2b',
  corn: '#f2c94c',
  goldenCorn: '#ffd700',
  gate: '#22c55e',
  gateLocked: '#94a3b8',
  oven: '#3f3f46',
  ovenGlow: '#f97316',
  knifeBlade: '#d7dce3',
  knifeHandle: '#7a4a26',
  cone: 'rgba(250, 204, 21, 0.20)',
  coneHot: 'rgba(239, 68, 68, 0.28)',
  panel: '#1f2937',
  text: '#f8fafc',
  muted: '#cbd5e1',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
