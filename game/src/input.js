// Mouse and keyboard: aim with the pointer, set the weight with the wheel
// or the arrow keys, throw with Space or a click, sweep by holding Space
// or the mouse button while a stone slides.

import { SHEET, THROW } from './config.js';

export function createInput(canvas) {
  const input = {
    mouseX: SHEET.centerX,
    mouseY: SHEET.teeY,
    mouseDown: false,
    // Weight of the shot, 0..1. 0.45 is a draw to the button, 0.75 a
    // take-out, 1.0 a peel. The meter sits at draw weight by default.
    power: 0.45,
    turn: 1, // +1 curls right (out-turn), -1 curls left (in-turn)
    sweepHeld: false,
    throwQueued: false,
    advanceQueued: false,
    restartQueued: false,
    newMatchQueued: false,
  };

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.sweepHeld = true;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
    input.sweepHeld = false;
  });
  canvas.addEventListener('click', () => {
    input.throwQueued = true;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.power = clamp(input.power - Math.sign(e.deltaY) * 0.05, 0.15, 1);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowUp':
        input.power = clamp(input.power + 0.05, 0.15, 1);
        e.preventDefault();
        break;
      case 'ArrowDown':
        input.power = clamp(input.power - 0.05, 0.15, 1);
        e.preventDefault();
        break;
      case 'ArrowLeft':
        input.turn = -1;
        break;
      case 'ArrowRight':
        input.turn = 1;
        break;
      case 'Space':
        input.throwQueued = true;
        input.sweepHeld = true;
        e.preventDefault();
        break;
      case 'Enter':
        input.advanceQueued = true;
        break;
      case 'KeyR':
        input.restartQueued = true;
        break;
      case 'KeyN':
        input.newMatchQueued = true;
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') input.sweepHeld = false;
  });

  return input;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// The release speed for a power setting: the curve gives fine control at
// low weights, so the default 0.45 is a draw to the button and 1.0 a peel.
export function powerToSpeed(power) {
  const min = THROW.guard - 40;
  const max = THROW.peel;
  return min + (max - min) * Math.pow(power, 1.6);
}

// What the weight is called, for the HUD and the shot label.
export function shotName(power) {
  if (power < 0.25) return 'Guard';
  if (power < 0.55) return 'Draw';
  if (power < 0.9) return 'Take-out';
  return 'Peel';
}

// The aim angle from the hack to the pointer, clamped so a stone can only
// be thrown up the sheet.
export function aimAngle(fromX, fromY, mouseX, mouseY) {
  const dx = mouseX - fromX;
  const dy = mouseY - fromY;
  if (dy >= -8) return 0; // pointer below the hack: aim straight up
  return Math.atan2(dx, -dy);
}
