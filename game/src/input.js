// Keyboard and pointer input. Held keys give a thrust vector; one-shot presses (start
// or restart, pause) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. A click sets a course:
// the ship flies itself there until the player steers or it arrives.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const SCAN = new Set(['KeyE']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let scan = false;
  let actions = 0;
  let navTarget = null;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (SCAN.has(event.code)) scan = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (SCAN.has(event.code)) scan = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    scan = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const x = (event.clientX - rect.left - (rect.width - FIELD.width * scale) / 2) / scale;
    const y = (event.clientY - rect.top - (rect.height - FIELD.height * scale) / 2) / scale;
    if (x >= 0 && x <= FIELD.width && y >= 0 && y <= FIELD.height) {
      navTarget = { x, y };
    }
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The thrust vector from held keys, each component -1, 0 or 1. */
    thrust() {
      return { tx: (right ? 1 : 0) - (left ? 1 : 0), ty: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** Whether the scan key is held down. */
    get scanning() {
      return scan;
    },
    /** The click-to-fly target, or null; the world clears it on arrival. */
    get target() {
      return navTarget;
    },
    set target(value) {
      navTarget = value;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
