// The screenshot scenes behind ?shot=start|play|chase|win. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (BFS around walls, never stepping
// into a vision cone it can see), so the frame is what a real game looks
// like and the same run always gives the same frame.
import { STEP, TURKEY } from './config.js';
import { EVENT_CAUGHT, EVENT_STAGE_CLEAR, EVENT_WIN } from './world.js';
import { SCREEN_CAUGHT, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { circleHitsWalls, circlePathClear, lineBlocked, watcherSees } from './vision.js';

const SAMPLE = STEP;
const LOOKAHEAD = 25;
const CELL = 20;
const COLS = 48;
const ROWS = 30;

let bfsCache = null;

function bfsDistances(world, target) {
  const key = `${world.levelIndex}:${Math.floor(target.x / CELL)},${Math.floor(target.y / CELL)}`;
  if (bfsCache && bfsCache.key === key) return bfsCache.dist;
  const s = world.state;
  const blocked = [];
  for (let cy = 0; cy < ROWS; cy += 1) {
    blocked.push([]);
    for (let cx = 0; cx < COLS; cx += 1) {
      blocked[cy].push(circleHitsWalls(cx * CELL + CELL / 2, cy * CELL + CELL / 2, TURKEY.radius, s.walls));
    }
  }
  const dist = [];
  for (let cy = 0; cy < ROWS; cy += 1) dist.push(new Array(COLS).fill(Infinity));
  let sx = Math.max(0, Math.min(COLS - 1, Math.floor(target.x / CELL)));
  let sy = Math.max(0, Math.min(ROWS - 1, Math.floor(target.y / CELL)));
  if (blocked[sy][sx]) {
    let found = false;
    for (let r = 1; r < 6 && !found; r += 1) {
      for (let dy = -r; dy <= r && !found; dy += 1) {
        for (let dx = -r; dx <= r && !found; dx += 1) {
          const nx = sx + dx;
          const ny = sy + dy;
          if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !blocked[ny][nx]) {
            sx = nx;
            sy = ny;
            found = true;
          }
        }
      }
    }
  }
  const queue = [[sx, sy]];
  dist[sy][sx] = 0;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      if (blocked[ny][nx] || dist[ny][nx] !== Infinity) continue;
      if (dx !== 0 && dy !== 0 && (blocked[cy][nx] || blocked[ny][cx])) continue;
      dist[ny][nx] = dist[cy][cx] + 1;
      queue.push([nx, ny]);
    }
  }
  bfsCache = { key, dist };
  return dist;
}

const DIRECTIONS = [
  { x: 0, y: 0 }, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  { x: 0.7071, y: 0.7071 }, { x: -0.7071, y: 0.7071 },
  { x: 0.7071, y: -0.7071 }, { x: -0.7071, y: -0.7071 },
];

function exposureAt(world, x, y) {
  const s = world.state;
  if (world.hidden) return 0;
  let worst = 0;
  worst = Math.max(worst, watcherSees(s.farmer, 185, 0.62, x, y, s.walls));
  if (s.dog) worst = Math.max(worst, watcherSees(s.dog, 135, 0.7, x, y, s.walls));
  return worst;
}

function dangerAt(world, x, y) {
  const s = world.state;
  let cost = 0;
  const oven = s.def.oven;
  if (oven && x > oven.x - 20 && x < oven.x + oven.w + 20 && y > oven.y - 20 && y < oven.y + oven.h + 20) {
    cost += 800;
  }
  for (const blade of world.knifeBlades()) {
    let d;
    if (blade.r !== undefined) {
      d = Math.hypot(x - blade.x1, y - blade.y1);
    } else {
      const dx = blade.x2 - blade.x1;
      const dy = blade.y2 - blade.y1;
      const len2 = dx * dx + dy * dy;
      const u = Math.max(0, Math.min(1, ((x - blade.x1) * dx + (y - blade.y1) * dy) / len2));
      d = Math.hypot(x - (blade.x1 + dx * u), y - (blade.y1 + dy * u));
    }
    if (d < 55) cost += (55 - d) * 20;
  }
  return cost;
}

function currentTarget(world) {
  const s = world.state;
  if (s.goldenCorn.taken) return { x: s.gate.x + s.gate.w / 2, y: s.gate.y + s.gate.h / 2 };
  let best = { x: s.goldenCorn.x, y: s.goldenCorn.y };
  let bestDist = Infinity;
  for (const item of s.corn) {
    if (item.taken) continue;
    const d = Math.hypot(item.x - s.turkey.x, item.y - s.turkey.y);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

function autopilot(world) {
  const s = world.state;
  const target = currentTarget(world);
  if (!target) return { x: 0, y: 0 };
  const turkey = s.turkey;
  const chased = world.spotted || s.farmer.mode === 'chase';
  const pathDist = chased ? null : bfsDistances(world, target);
  let best = DIRECTIONS[0];
  let bestCost = Infinity;
  for (const dir of DIRECTIONS) {
    const nx = turkey.x + dir.x * LOOKAHEAD;
    const ny = turkey.y + dir.y * LOOKAHEAD;
    if (!circlePathClear(turkey.x, turkey.y, nx, ny, TURKEY.radius, s.walls)) continue;
    const exposed = exposureAt(world, nx, ny);
    if (exposed > 0 && world.alarm > 45) continue;
    const danger = dangerAt(world, nx, ny);
    if (danger > 700) continue;
    let minFarmerDist = Infinity;
    minFarmerDist = Math.min(minFarmerDist, Math.hypot(s.farmer.x - nx, s.farmer.y - ny));
    if (s.dog) minFarmerDist = Math.min(minFarmerDist, Math.hypot(s.dog.x - nx, s.dog.y - ny));
    if (chased) {
      const cost = exposed * 600 + danger - minFarmerDist * 3 + (dir.x === 0 && dir.y === 0 ? 40 : 0);
      if (cost < bestCost) {
        bestCost = cost;
        best = dir;
      }
      continue;
    }
    const cellX = Math.max(0, Math.min(COLS - 1, Math.floor(nx / CELL)));
    const cellY = Math.max(0, Math.min(ROWS - 1, Math.floor(ny / CELL)));
    const cellsAway = pathDist[cellY][cellX];
    if (cellsAway === Infinity) continue;
    let bodyPenalty = 0;
    if (minFarmerDist < 70) bodyPenalty += (70 - minFarmerDist) * 12;
    const cost = cellsAway * CELL + exposed * 600 + danger + bodyPenalty + (dir.x === 0 && dir.y === 0 ? 25 : 0);
    if (cost < bestCost) {
      bestCost = cost;
      best = dir;
    }
  }
  return best;
}

function sneakNow(world) {
  if (world.alarm <= 45) return false;
  if (world.spotted) return false;
  return world.state.farmer.mode !== 'chase';
}

function stepFor(world, seconds, pilot) {
  let events = 0;
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    if (world.status !== 'playing') break;
    const move = pilot ? pilot(world) : { x: 0, y: 0 };
    if (pilot && world.state.farmer.mode === 'chase') world.tryDash();
    events = world.step(SAMPLE, move, sneakNow(world));
    if (events & EVENT_CAUGHT) break;
    if (events & EVENT_WIN) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it,
 * the best score to show, a toast line and the scene's clock.
 */
export function stageShot(name, world) {
  world.reset();
  world.sneaking = false;
  let time = 0;

  if (name === 'play') {
    const events = stepFor(world, 18, autopilot);
    time = 18;
    if (events & EVENT_CAUGHT) return { screen: SCREEN_CAUGHT, best: 0, toast: '', time };
    return { screen: SCREEN_PLAY, best: 0, toast: '', time };
  }

  if (name === 'chase') {
    stepFor(world, 6, autopilot);
    // Step into the farmer's cone and kite him: back away faster than he
    // chases, staying visible so the alarm burns while he cannot catch up.
    let waited = 0;
    while (world.alarm < 72 && waited < 12 && world.status === 'playing') {
      const turkey = world.state.turkey;
      if (exposureAt(world, turkey.x, turkey.y) === 0) {
        // Drop the turkey into the farmer's cone at a spot with a clear
        // line of sight (a cone drawn over a wall does not count as seen).
        const f = world.state.farmer;
        let placed = false;
        for (let a = 0; a < 8 && !placed; a += 1) {
          const angle = f.angle + (a * Math.PI) / 4;
          const x = f.x + Math.cos(angle) * 120;
          const y = f.y + Math.sin(angle) * 120;
          if (x < 20 || x > 940 || y < 20 || y > 580) continue;
          if (circleHitsWalls(x, y, TURKEY.radius, world.state.walls)) continue;
          if (lineBlocked(f.x, f.y, x, y, world.state.walls)) continue;
          turkey.x = x;
          turkey.y = y;
          placed = true;
        }
        if (!placed) break;
      }
      const f = world.state.farmer;
      const dx = turkey.x - f.x;
      const dy = turkey.y - f.y;
      const dist = Math.hypot(dx, dy) || 1;
      world.step(SAMPLE, { x: dx / dist, y: dy / dist }, false);
      waited += SAMPLE;
    }
    time = 6 + waited;
    if (world.status !== 'playing') return { screen: SCREEN_CAUGHT, best: 0, toast: '', time };
    return { screen: SCREEN_PLAY, best: 0, toast: '', time };
  }

  if (name === 'win') {
    let events = 0;
    let elapsed = 0;
    let lastX = world.state.turkey.x;
    let lastY = world.state.turkey.y;
    let stuckTimer = 0;
    while (elapsed < 400 && !(events & EVENT_WIN) && !(events & EVENT_CAUGHT)) {
      if (world.alarm > 60 && world.gobbles > 0) world.useGobble();
      if (world.state.farmer.mode === 'chase') world.tryDash();
      const move = autopilot(world);
      events = world.step(SAMPLE, move, sneakNow(world));
      elapsed += SAMPLE;
      stuckTimer += SAMPLE;
      if (stuckTimer >= 3) {
        const moved = Math.hypot(world.state.turkey.x - lastX, world.state.turkey.y - lastY);
        if (moved < 30 && world.gobbles > 0) world.useGobble();
        lastX = world.state.turkey.x;
        lastY = world.state.turkey.y;
        stuckTimer = 0;
      }
      if (events & EVENT_STAGE_CLEAR) {
        events &= ~EVENT_STAGE_CLEAR;
        lastX = world.state.turkey.x;
        lastY = world.state.turkey.y;
        stuckTimer = 0;
      }
    }
    time = elapsed;
    if (events & EVENT_WIN) return { screen: SCREEN_WON, best: world.score, toast: '', time };
    return { screen: SCREEN_PLAY, best: 0, toast: '', time };
  }

  // Default: the title scene — the farmer mid-patrol behind the title panel.
  stepFor(world, 4, null);
  return { screen: SCREEN_TITLE, best: 0, toast: '', time: 4 };
}
