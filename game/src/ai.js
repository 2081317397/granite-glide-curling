// The Gold skip: picks a shot from the state of the house, then throws it
// with a little human wobble. Draw when the house is empty or we are
// already closest; take out the opponent's best stone when it sits shot;
// guard when we are behind late in the end.

import { HOUSE, SHEET, THROW } from './config.js';
import { distanceToButton } from './physics.js';
import { jitter } from './random.js';

// A shot the AI can throw: { aimX, aimY, power, turn, label }.
export function chooseShot(match, rng) {
  const house = match.stones.filter((s) => distanceToButton(s) <= HOUSE.outer + 15);
  const mine = house.filter((s) => s.team === 'yellow');
  const theirs = house.filter((s) => s.team === 'red');
  const best = (list) => (list.length ? [...list].sort((a, b) => distanceToButton(a) - distanceToButton(b))[0] : null);
  const myBest = best(mine);
  const theirBest = best(theirs);
  const stonesLeft = 8 - match.thrown.yellow;
  const late = match.thrown.red + match.thrown.yellow >= 12;

  // Take out their shot stone when we are not lying shot.
  if (theirBest && (!myBest || distanceToButton(myBest) > distanceToButton(theirBest))) {
    return {
      aimX: theirBest.x + jitter(rng, 6),
      aimY: theirBest.y + jitter(rng, 4),
      power: THROW.takeout + jitter(rng, 30),
      turn: theirBest.x < SHEET.centerX ? 1 : -1,
      label: 'Take-out',
    };
  }
  // Guard the house when we are ahead late in the end.
  if (myBest && late && stonesLeft > 1 && rng() < 0.4) {
    return {
      aimX: SHEET.centerX + (myBest.x < SHEET.centerX ? -46 : 46) + jitter(rng, 10),
      aimY: SHEET.teeY + 150 + jitter(rng, 12),
      power: THROW.guard + jitter(rng, 14),
      turn: rng() < 0.5 ? 1 : -1,
      label: 'Guard',
    };
  }
  // Otherwise draw to the button, or just behind our own best stone.
  const targetX = myBest
    ? myBest.x + (myBest.x < SHEET.centerX ? -8 : 8)
    : SHEET.centerX + jitter(rng, 26);
  const targetY = myBest ? myBest.y + 30 : SHEET.teeY + jitter(rng, 18);
  return {
    aimX: targetX,
    aimY: Math.min(targetY, SHEET.teeY + 60),
    power: THROW.draw + jitter(rng, 18),
    turn: targetX < SHEET.centerX ? 1 : -1,
    label: 'Draw',
  };
}

// Turn a target point on the sheet into a release velocity. The stone is
// thrown from the hack; the aim angle points at the target and the power
// carries it there (the curl bends it a little on the way).
export function shotVelocity(fromX, fromY, aimX, aimY, power) {
  const dx = aimX - fromX;
  const dy = aimY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  return { vx: (dx / len) * power, vy: (dy / len) * power };
}
