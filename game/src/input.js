// Keyboard and mouse: which way the ship turns, where the mouse aims in field
// coordinates, whether the gun is firing, and one-shot presses (start, restart, pause).
import { CENTER } from './config.js';

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);

/**
 * Listen on `canvas`; `toField(clientX, clientY)` maps a pointer position to field coordinates.
 * Returns { controls(), takePresses(), mouseUsed() }.
 */
export function createInput(canvas, toField) {
  const held = new Set();
  const presses = [];
  let mouseDown = false;
  let aim = { x: CENTER.x, y: 0 };
  let usedMouse = false;

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) presses.push(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouseDown = false;
    presses.push('Blur');
  });
  canvas.addEventListener('pointermove', (e) => {
    aim = toField(e.clientX, e.clientY);
    usedMouse = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    aim = toField(e.clientX, e.clientY);
    usedMouse = true;
    mouseDown = true;
    presses.push('Click');
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    /** The controls for this frame. With no mouse yet, the gun points straight out from the core. */
    controls(ship) {
      let turn = 0;
      for (const code of held) {
        if (LEFT.has(code)) turn -= 1;
        if (RIGHT.has(code)) turn += 1;
      }
      let aimX = aim.x;
      let aimY = aim.y;
      if (!usedMouse) {
        aimX = ship.x + (ship.x - CENTER.x);
        aimY = ship.y + (ship.y - CENTER.y);
      }
      return { turn: Math.sign(turn), aimX, aimY, fire: mouseDown || held.has('Space') };
    },
    /** The key codes ('Click', 'Blur') pressed since the last call. */
    takePresses() {
      return presses.splice(0, presses.length);
    },
  };
}
