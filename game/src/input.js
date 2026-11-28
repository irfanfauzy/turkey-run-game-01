// Keyboard and mouse input for Gobble Dash: WASD / arrows to move,
// Shift to sneak, Space to dash, G to gobble, Enter / click to confirm,
// P or Escape to pause. Clicking the field sets a click-to-move target.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_GOBBLE = 8;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clickTarget = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    const action = KEY_ACTIONS[event.key];
    if (action !== undefined) actions |= action;
    if (event.key === ' ') actions |= ACTION_DASH;
    if (event.key === 'g' || event.key === 'G') actions |= ACTION_GOBBLE;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    clickTarget = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function keyDown(...names) {
    return names.some((name) => keys.has(name));
  }

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    sneaking() {
      return keyDown('Shift');
    },
    clearClickTarget() {
      clickTarget = null;
    },
    /** A unit move vector from keys, or toward the click target. */
    direction(turkey) {
      let x = 0;
      let y = 0;
      if (keyDown('a', 'ArrowLeft')) x -= 1;
      if (keyDown('d', 'ArrowRight')) x += 1;
      if (keyDown('w', 'ArrowUp')) y -= 1;
      if (keyDown('s', 'ArrowDown')) y += 1;
      if (x !== 0 || y !== 0) {
        clickTarget = null;
        const len = Math.hypot(x, y);
        return { x: x / len, y: y / len };
      }
      if (clickTarget) {
        const dx = clickTarget.x - turkey.x;
        const dy = clickTarget.y - turkey.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 8) {
          clickTarget = null;
          return { x: 0, y: 0 };
        }
        return { x: dx / dist, y: dy / dist };
      }
      return { x: 0, y: 0 };
    },
  };
}
