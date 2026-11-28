// The world: three hand-built stages of the escape — the Farmyard, the
// Barn and the Kitchen — plus the farmer who patrols, investigates and
// chases, his dog, the oven and the swinging carving knives. The turkey
// grabs the golden corn to unlock the green gate, then runs for it.
import {
  ALARM, CORN_POINTS, DOG, FARMER, FIELD, GOLDEN_CORN_POINTS, GOBBLES_PER_STAGE,
  INVULNERABLE_SECONDS, LIVES, OVEN_BURN_SECONDS, STAGE_CLEAR_POINTS,
  TIME_BONUS_PER_SECOND, TURKEY,
} from './config.js';
import { circleHitsWalls, circlePathClear, watcherSees } from './vision.js';

export const EVENT_PICKUP = 1;
export const EVENT_SPOTTED = 2;
export const EVENT_HURT = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_WIN = 16;
export const EVENT_STAGE_CLEAR = 32;
export const EVENT_GOBBLE = 64;
export const EVENT_DASH = 128;

// --- grid pathfinding for the farmer and the dog ---------------------------
// Straight-line steering stalls against walls (a patrol waypoint on the
// far side of a wall pins the walker to it forever), so walkers follow a
// BFS path over 20 px cells, walls inflated by their own radius.
const CELL = 20;
const COLS = 48;
const ROWS = 30;
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function bfsPath(walls, radius, from, to) {
  const blocked = [];
  for (let cy = 0; cy < ROWS; cy += 1) {
    blocked.push([]);
    for (let cx = 0; cx < COLS; cx += 1) {
      blocked[cy].push(circleHitsWalls(cx * CELL + CELL / 2, cy * CELL + CELL / 2, radius, walls));
    }
  }
  let sx = Math.max(0, Math.min(COLS - 1, Math.floor(from.x / CELL)));
  let sy = Math.max(0, Math.min(ROWS - 1, Math.floor(from.y / CELL)));
  let tx = Math.max(0, Math.min(COLS - 1, Math.floor(to.x / CELL)));
  let ty = Math.max(0, Math.min(ROWS - 1, Math.floor(to.y / CELL)));
  const nearestOpen = (cx, cy) => {
    if (!blocked[cy][cx]) return [cx, cy];
    for (let r = 1; r < 8; r += 1) {
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !blocked[ny][nx]) return [nx, ny];
        }
      }
    }
    return [cx, cy];
  };
  [sx, sy] = nearestOpen(sx, sy);
  [tx, ty] = nearestOpen(tx, ty);
  const prev = new Map();
  const queue = [[sx, sy]];
  prev.set(`${sx},${sy}`, null);
  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    if (cx === tx && cy === ty) break;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      if (blocked[ny][nx] || prev.has(`${nx},${ny}`)) continue;
      if (dx !== 0 && dy !== 0 && (blocked[cy][nx] || blocked[ny][cx])) continue;
      prev.set(`${nx},${ny}`, [cx, cy]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(`${tx},${ty}`)) return [];
  const cells = [];
  let cur = [tx, ty];
  while (cur) {
    cells.push(cur);
    cur = prev.get(`${cur[0]},${cur[1]}`);
  }
  cells.reverse();
  return cells.map(([cx, cy]) => ({ x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 }));
}

/**
 * Walk `mover` toward `target` along its cached BFS path, re-planning when
 * the target's cell changes. Returns true while the mover is still walking.
 */
function walkToward(mover, target, speed, dt, walls) {
  const key = `${Math.floor(target.x / CELL)},${Math.floor(target.y / CELL)}`;
  if (mover.pathKey !== key) {
    mover.path = bfsPath(walls, mover.radius, mover, target);
    mover.pathKey = key;
    mover.pathIndex = 0;
  }
  const path = mover.path || [];
  if (mover.pathIndex >= path.length) return false;
  const point = path[mover.pathIndex];
  const dx = point.x - mover.x;
  const dy = point.y - mover.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 12) {
    mover.pathIndex += 1;
    return mover.pathIndex < path.length;
  }
  mover.angle = Math.atan2(dy, dx);
  const stepLen = Math.min(dist, speed * dt);
  const nx = mover.x + (dx / dist) * stepLen;
  const ny = mover.y + (dy / dist) * stepLen;
  if (circlePathClear(mover.x, mover.y, nx, mover.y, mover.radius, walls)) mover.x = nx;
  if (circlePathClear(mover.x, mover.y, mover.x, ny, mover.radius, walls)) mover.y = ny;
  return true;
}

const STAGES = [
  {
    name: 'The Farmyard',
    subtitle: 'Dawn on the farm — slip past Farmer Gus',
    ground: 'farm',
    start: { x: 70, y: 520 },
    gate: { x: 872, y: 24, w: 64, h: 26 },
    walls: [
      { x: 220, y: 0, w: 26, h: 190 },
      { x: 220, y: 300, w: 26, h: 300 },
      { x: 430, y: 120, w: 220, h: 26 },
      { x: 430, y: 400, w: 26, h: 200 },
      { x: 620, y: 400, w: 180, h: 26 },
      { x: 620, y: 120, w: 26, h: 170 },
      { x: 800, y: 300, w: 26, h: 180 },
    ],
    haystacks: [
      { x: 150, y: 180, r: 42 },
      { x: 520, y: 300, r: 42 },
      { x: 760, y: 480, r: 42 },
    ],
    corn: [
      { x: 120, y: 90 }, { x: 330, y: 260 }, { x: 350, y: 520 },
      { x: 560, y: 80 }, { x: 700, y: 250 }, { x: 880, y: 420 },
    ],
    goldenCorn: { x: 880, y: 120 },
    farmer: { x: 480, y: 240, waypoints: [[480, 240], [700, 240], [700, 480], [360, 480], [360, 240]] },
    dog: null,
    oven: null,
    knives: [],
  },
  {
    name: 'The Barn',
    subtitle: 'Hay, crates — and Biscuit the farm dog',
    ground: 'barn',
    start: { x: 70, y: 70 },
    gate: { x: 24, y: 500, w: 26, h: 64 },
    walls: [
      { x: 180, y: 140, w: 150, h: 26 },
      { x: 180, y: 140, w: 26, h: 200 },
      { x: 420, y: 60, w: 26, h: 180 },
      { x: 420, y: 330, w: 26, h: 200 },
      { x: 560, y: 200, w: 200, h: 26 },
      { x: 760, y: 330, w: 26, h: 200 },
      { x: 560, y: 470, w: 140, h: 26 },
    ],
    haystacks: [
      { x: 300, y: 460, r: 42 },
      { x: 660, y: 90, r: 42 },
    ],
    corn: [
      { x: 90, y: 300 }, { x: 260, y: 60 }, { x: 520, y: 140 },
      { x: 660, y: 300 }, { x: 880, y: 160 }, { x: 880, y: 500 },
    ],
    goldenCorn: { x: 880, y: 60 },
    farmer: { x: 500, y: 420, waypoints: [[500, 420], [700, 420], [700, 120], [300, 120], [300, 420]] },
    dog: { x: 300, y: 300, waypoints: [[300, 300], [620, 300], [620, 520], [180, 520]] },
    oven: null,
    knives: [],
  },
  {
    name: 'The Kitchen',
    subtitle: 'The oven is hot and the carving knife is out',
    ground: 'kitchen',
    start: { x: 70, y: 520 },
    gate: { x: 872, y: 500, w: 64, h: 26 },
    walls: [
      { x: 200, y: 0, w: 26, h: 160 },
      { x: 200, y: 260, w: 26, h: 160 },
      { x: 420, y: 120, w: 26, h: 220 },
      { x: 640, y: 0, w: 26, h: 160 },
      { x: 640, y: 330, w: 26, h: 200 },
      { x: 780, y: 220, w: 180, h: 26 },
    ],
    haystacks: [
      { x: 320, y: 480, r: 40 },
    ],
    corn: [
      { x: 110, y: 90 }, { x: 320, y: 120 }, { x: 520, y: 480 },
      { x: 740, y: 90 }, { x: 880, y: 330 },
    ],
    goldenCorn: { x: 880, y: 110 },
    farmer: { x: 520, y: 260, waypoints: [[520, 260], [740, 260], [740, 480], [300, 480], [300, 160]] },
    dog: null,
    oven: { x: 700, y: 420, w: 130, h: 90 },
    knives: [
      { kind: 'swing', cx: 330, cy: 230, len: 95, base: -Math.PI / 2, amp: 1.1, speed: 1.6, phase: 0 },
      { kind: 'swing', cx: 560, cy: 420, len: 85, base: 0, amp: 1.2, speed: 2.0, phase: 1.3 },
      { kind: 'slide', x1: 90, y1: 300, x2: 150, y2: 300, speed: 0.9, phase: 0.5, r: 22 },
    ],
  },
];

function freshStage(index) {
  const def = STAGES[index];
  return {
    def,
    walls: def.walls.map((w) => ({ ...w })),
    haystacks: def.haystacks.map((h) => ({ ...h })),
    corn: def.corn.map((c) => ({ x: c.x, y: c.y, taken: false })),
    goldenCorn: { x: def.goldenCorn.x, y: def.goldenCorn.y, taken: false },
    gate: { ...def.gate },
    turkey: { x: def.start.x, y: def.start.y, angle: 0, radius: TURKEY.radius },
    farmer: {
      x: def.farmer.x, y: def.farmer.y, angle: Math.PI / 2, radius: FARMER.radius,
      mode: 'patrol', waypointIndex: 0, target: null, searchTimer: 0, unseenTimer: 0,
      path: [], pathKey: '', pathIndex: 0,
    },
    dog: def.dog
      ? {
        x: def.dog.x, y: def.dog.y, angle: 0, radius: DOG.radius, waypointIndex: 0,
        target: null, searchTimer: 0, path: [], pathKey: '', pathIndex: 0,
      }
      : null,
    ovenHeat: 0,
    knifeTime: 0,
  };
}

export function createWorld() {
  const world = {
    levelIndex: 0,
    state: freshStage(0),
    status: 'playing',
    score: 0,
    lives: LIVES,
    gobbles: GOBBLES_PER_STAGE,
    distanceMeters: 0,
    alarm: 0,
    spotted: false,
    hidden: false,
    stamina: TURKEY.staminaMax,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    stageTime: 0,
    totalTime: 0,
    stageClearBonus: 0,
    levelClearBonus: 0,
    sneaking: false,

    reset() {
      this.levelIndex = 0;
      this.state = freshStage(0);
      this.status = 'playing';
      this.score = 0;
      this.lives = LIVES;
      this.gobbles = GOBBLES_PER_STAGE;
      this.distanceMeters = 0;
      this.alarm = 0;
      this.spotted = false;
      this.hidden = false;
      this.stamina = TURKEY.staminaMax;
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.invulnerable = 0;
      this.stageTime = 0;
      this.totalTime = 0;
      this.stageClearBonus = 0;
    },

    stageName() {
      return STAGES[this.levelIndex].name;
    },

    stageSubtitle() {
      return STAGES[this.levelIndex].subtitle;
    },

    isHidden() {
      const s = this.state;
      return s.haystacks.some((h) => Math.hypot(s.turkey.x - h.x, s.turkey.y - h.y) < h.r - 6);
    },

    tryDash() {
      if (this.status !== 'playing') return 0;
      if (this.dashCooldown > 0 || this.dashTimer > 0 || this.stamina < 25) return 0;
      this.dashTimer = TURKEY.dashSeconds;
      this.dashCooldown = TURKEY.dashCooldown;
      this.stamina -= 25;
      return EVENT_DASH;
    },

    useGobble() {
      if (this.status !== 'playing' || this.gobbles <= 0) return 0;
      this.gobbles -= 1;
      const s = this.state;
      const t = s.turkey;
      const f = s.farmer;
      // The decoy lands past the farmer, away from the turkey: the farmer
      // hurries off to investigate while the turkey slips away.
      const dx = t.x - f.x;
      const dy = t.y - f.y;
      const len = Math.hypot(dx, dy) || 1;
      const decoy = {
        x: Math.max(30, Math.min(FIELD.width - 30, t.x + (dx / len) * 170)),
        y: Math.max(30, Math.min(FIELD.height - 30, t.y + (dy / len) * 170)),
      };
      f.mode = 'investigate';
      f.target = decoy;
      f.searchTimer = 5;
      if (s.dog) {
        s.dog.target = decoy;
        s.dog.searchTimer = 5;
      }
      return EVENT_GOBBLE;
    },

    loseLife() {
      this.lives -= 1;
      this.invulnerable = INVULNERABLE_SECONDS;
      this.alarm = 0;
      const s = this.state;
      s.farmer.mode = 'patrol';
      s.farmer.target = null;
      s.farmer.unseenTimer = 0;
      if (this.lives <= 0) {
        this.status = 'caught';
        return EVENT_CAUGHT;
      }
      s.turkey.x = s.def.start.x;
      s.turkey.y = s.def.start.y;
      s.ovenHeat = 0;
      return EVENT_HURT;
    },

    knifeBlades() {
      const s = this.state;
      const blades = [];
      for (const k of s.def.knives) {
        if (k.kind === 'swing') {
          const angle = k.base + k.amp * Math.sin(s.knifeTime * k.speed + k.phase);
          blades.push({
            x1: k.cx, y1: k.cy,
            x2: k.cx + Math.cos(angle) * k.len,
            y2: k.cy + Math.sin(angle) * k.len,
          });
        } else {
          const t = (Math.sin(s.knifeTime * k.speed + k.phase) + 1) / 2;
          blades.push({
            x1: k.x1 + (k.x2 - k.x1) * t, y1: k.y1 + (k.y2 - k.y1) * t, r: k.r,
          });
        }
      }
      return blades;
    },

    step(dt, move, sneaking) {
      if (this.status !== 'playing') return 0;
      let events = 0;
      const s = this.state;
      const t = s.turkey;
      this.stageTime += dt;
      this.totalTime += dt;
      if (this.invulnerable > 0) this.invulnerable -= dt;
      if (this.dashCooldown > 0) this.dashCooldown -= dt;
      if (this.dashTimer > 0) this.dashTimer -= dt;
      this.stamina = Math.min(TURKEY.staminaMax, this.stamina + TURKEY.staminaRegen * dt);
      s.knifeTime += dt;

      // --- move the turkey, sliding along walls ---
      const speed = this.dashTimer > 0
        ? TURKEY.dashSpeed
        : sneaking ? TURKEY.sneakSpeed : TURKEY.walkSpeed;
      const mx = move.x * speed * dt;
      const my = move.y * speed * dt;
      if (mx !== 0 || my !== 0) {
        t.angle = Math.atan2(my, mx);
        const nx = Math.max(t.radius, Math.min(FIELD.width - t.radius, t.x + mx));
        const ny = Math.max(t.radius, Math.min(FIELD.height - t.radius, t.y + my));
        if (circlePathClear(t.x, t.y, nx, t.y, t.radius, s.walls)) t.x = nx;
        if (circlePathClear(t.x, t.y, t.x, ny, t.radius, s.walls)) t.y = ny;
        this.distanceMeters += Math.hypot(mx, my) / 50;
      }

      this.hidden = this.isHidden();

      // --- who sees the turkey? ---
      const range = sneaking ? FARMER.sneakViewRange : FARMER.viewRange;
      const farmerSees = !this.hidden && this.invulnerable <= 0
        && watcherSees(s.farmer, range, FARMER.viewHalfAngle, t.x, t.y, s.walls);
      let dogSees = 0;
      if (s.dog) {
        dogSees = !this.hidden && this.invulnerable <= 0
          && watcherSees(s.dog, DOG.viewRange, DOG.viewHalfAngle, t.x, t.y, s.walls);
      }
      const wasSpotted = this.spotted;
      this.spotted = farmerSees === 1 || dogSees === 1;
      if (this.spotted && !wasSpotted) events |= EVENT_SPOTTED;
      if (farmerSees) {
        const dist = Math.hypot(t.x - s.farmer.x, t.y - s.farmer.y);
        this.alarm += ALARM.seenPerSecond * (dist < 90 ? ALARM.closeMultiplier : 1)
          * (sneaking ? ALARM.sneakMultiplier : 1) * dt;
      }
      if (dogSees) this.alarm += ALARM.dogSeenPerSecond * dt;
      if (!this.spotted) this.alarm = Math.max(0, this.alarm - ALARM.decayPerSecond * dt);
      this.alarm = Math.min(ALARM.max, this.alarm);

      // --- farmer brain ---
      const f = s.farmer;
      if (this.spotted && this.alarm >= ALARM.chaseAt) f.mode = 'chase';
      if (f.mode === 'chase' && !this.spotted) {
        f.unseenTimer += dt;
        if (f.unseenTimer > 2.5) {
          f.mode = 'search';
          f.target = { x: t.x, y: t.y };
          f.searchTimer = 4;
          f.unseenTimer = 0;
        }
      } else if (this.spotted) {
        f.unseenTimer = 0;
      }
      if (f.mode === 'investigate' || f.mode === 'search') {
        f.searchTimer -= dt;
        if (f.searchTimer <= 0) {
          f.mode = 'patrol';
          f.target = null;
        }
      }
      let fTarget = null;
      let fSpeed = FARMER.patrolSpeed;
      if (f.mode === 'chase') {
        fTarget = { x: t.x, y: t.y };
        fSpeed = FARMER.chaseSpeed;
      } else if (f.mode === 'investigate' || f.mode === 'search') {
        fTarget = f.target;
        fSpeed = FARMER.investigateSpeed;
      } else {
        const wp = s.def.farmer.waypoints[f.waypointIndex];
        fTarget = { x: wp[0], y: wp[1] };
        if (Math.hypot(f.x - wp[0], f.y - wp[1]) < 12) {
          f.waypointIndex = (f.waypointIndex + 1) % s.def.farmer.waypoints.length;
        }
      }
      if (fTarget) walkToward(f, fTarget, fSpeed, dt, s.walls);

      // --- dog patrols; a bark spikes the alarm and sends the farmer over ---
      if (s.dog) {
        const d = s.dog;
        let dTarget;
        if (d.searchTimer > 0 && d.target) {
          dTarget = d.target;
          d.searchTimer -= dt;
        } else {
          const wp = s.def.dog.waypoints[d.waypointIndex];
          dTarget = { x: wp[0], y: wp[1] };
          if (Math.hypot(d.x - wp[0], d.y - wp[1]) < 12) {
            d.waypointIndex = (d.waypointIndex + 1) % s.def.dog.waypoints.length;
          }
        }
        walkToward(d, dTarget, DOG.patrolSpeed, dt, s.walls);
        if (dogSees && f.mode === 'patrol') {
          f.mode = 'investigate';
          f.target = { x: t.x, y: t.y };
          f.searchTimer = 4;
        }
      }

      // --- corn ---
      for (const c of s.corn) {
        if (!c.taken && Math.hypot(t.x - c.x, t.y - c.y) < 24) {
          c.taken = true;
          this.score += CORN_POINTS;
          events |= EVENT_PICKUP;
        }
      }
      if (!s.goldenCorn.taken && Math.hypot(t.x - s.goldenCorn.x, t.y - s.goldenCorn.y) < 26) {
        s.goldenCorn.taken = true;
        this.score += GOLDEN_CORN_POINTS;
        events |= EVENT_PICKUP;
      }

      // --- oven heat ---
      const oven = s.def.oven;
      if (oven && this.invulnerable <= 0) {
        const inside = t.x > oven.x && t.x < oven.x + oven.w && t.y > oven.y && t.y < oven.y + oven.h;
        if (inside) {
          s.ovenHeat += dt;
          if (s.ovenHeat >= OVEN_BURN_SECONDS) {
            s.ovenHeat = 0;
            events |= this.loseLife();
            if (this.status !== 'playing') return events;
          }
        } else {
          s.ovenHeat = Math.max(0, s.ovenHeat - dt * 2);
        }
      }

      // --- carving knives ---
      if (this.invulnerable <= 0) {
        for (const blade of this.knifeBlades()) {
          let hit = false;
          if (blade.r !== undefined) {
            hit = Math.hypot(t.x - blade.x1, t.y - blade.y1) < blade.r + t.radius - 4;
          } else {
            const dx = blade.x2 - blade.x1;
            const dy = blade.y2 - blade.y1;
            const len2 = dx * dx + dy * dy;
            const u = Math.max(0, Math.min(1, ((t.x - blade.x1) * dx + (t.y - blade.y1) * dy) / len2));
            const px = blade.x1 + dx * u;
            const py = blade.y1 + dy * u;
            hit = Math.hypot(t.x - px, t.y - py) < 22;
          }
          if (hit) {
            events |= this.loseLife();
            if (this.status !== 'playing') return events;
            break;
          }
        }
      }

      // --- caught by the farmer's hands ---
      if (this.invulnerable <= 0 && Math.hypot(t.x - f.x, t.y - f.y) < FARMER.catchRadius + t.radius - 2) {
        events |= this.loseLife();
        if (this.status !== 'playing') return events;
      }

      // --- the green gate ---
      const g = s.gate;
      const atGate = t.x > g.x - 6 && t.x < g.x + g.w + 6 && t.y > g.y - 6 && t.y < g.y + g.h + 6;
      if (atGate && s.goldenCorn.taken) {
        const timeBonus = Math.max(0, Math.round((90 - this.stageTime) * TIME_BONUS_PER_SECOND));
        this.score += STAGE_CLEAR_POINTS + timeBonus;
        this.stageClearBonus = STAGE_CLEAR_POINTS + timeBonus;
        this.levelClearBonus = this.stageClearBonus;
        if (this.levelIndex >= STAGES.length - 1) {
          this.status = 'escaped';
          events |= EVENT_WIN;
        } else {
          this.levelIndex += 1;
          this.state = freshStage(this.levelIndex);
          this.gobbles = GOBBLES_PER_STAGE;
          this.alarm = 0;
          this.stageTime = 0;
          this.invulnerable = 1;
          events |= EVENT_STAGE_CLEAR;
        }
      }
      return events;
    },
  };
  return world;
}
