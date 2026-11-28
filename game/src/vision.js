// Vision helpers: cone tests and line-of-sight against rectangular
// walls. A watcher sees a point when it is inside the cone and no wall
// blocks the segment between them.
import { FIELD } from './config.js';

function segmentHitsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;
  const axes = [
    [dx, x1 - rect.x],
    [dy, y1 - rect.y],
    [-dx, rect.x + rect.w - x1],
    [-dy, rect.y + rect.h - y1],
  ];
  for (const [p, q] of axes) {
    if (p === 0) {
      if (q < 0) return true;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > tMax) return false;
        if (t > tMin) tMin = t;
      } else {
        if (t < tMin) return false;
        if (t < tMax) tMax = t;
      }
    }
  }
  return true;
}

export function lineBlocked(x1, y1, x2, y2, walls) {
  for (const wall of walls) {
    if (segmentHitsRect(x1, y1, x2, y2, wall)) return true;
  }
  return false;
}

/** 0 = unseen, 1 = seen. `range` already accounts for sneaking. */
export function watcherSees(watcher, range, halfAngle, x, y, walls) {
  const dx = x - watcher.x;
  const dy = y - watcher.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return 0;
  if (dist < 14) return 1;
  let diff = Math.atan2(dy, dx) - watcher.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  if (Math.abs(diff) > halfAngle) return 0;
  if (lineBlocked(watcher.x, watcher.y, x, y, walls)) return 0;
  return 1;
}

/** True when a circle at (x, y) overlaps any wall. */
export function circleHitsWalls(x, y, radius, walls) {
  for (const wall of walls) {
    const cx = Math.max(wall.x, Math.min(x, wall.x + wall.w));
    const cy = Math.max(wall.y, Math.min(y, wall.y + wall.h));
    if (Math.hypot(x - cx, y - cy) < radius) return true;
  }
  return false;
}

/** True when the swept circle from (x1, y1) to (x2, y2) stays clear. */
export function circlePathClear(x1, y1, x2, y2, radius, walls) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist / 6));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    if (circleHitsWalls(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, walls)) return false;
  }
  return x1 >= radius && x1 <= FIELD.width - radius && y1 >= radius && y1 <= FIELD.height - radius
    && x2 >= radius && x2 <= FIELD.width - radius && y2 >= radius && y2 <= FIELD.height - radius;
}
