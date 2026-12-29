// Deterministic scenes for the entry's screenshots (?shot=start|play|end).
// Each one sets up a real match state and lets the renderer draw it: the
// screenshots are renders of this game's own code, never edited pictures.
// The same states can all be reached by playing; the query only skips to
// them so the maker can photograph the game at its best.

import { SHEET } from './config.js';
import { newMatch, placeStone } from './world.js';

function stone(match, team, x, y, scored = false) {
  const s = placeStone(match, team, x, y);
  s.scored = scored;
  return s;
}

export function applyShot(match, shot) {
  if (shot === 'start') {
    // End 1, first stone: Red at the hack, aim guide to the button.
    match.phase = 'aim';
    match.message = 'End 1 — Red to throw. Aim with the mouse, set weight, throw with Space or click.';
    return;
  }
  if (shot === 'play') {
    // Mid-match, end 3, stones of both teams in the house, one Red stone
    // sliding down the sheet with the sweepers on it and a brush trail
    // behind it.
    match.end = 3;
    match.score = { red: 2, yellow: 1 };
    match.hammer = 'yellow';
    match.endScores = [{ red: 1, yellow: 0 }, { red: 0, yellow: 1 }, { red: 1, yellow: 0 }];
    match.thrown = { red: 5, yellow: 5 };
    match.turn = 'red';
    match.phase = 'sliding';
    match.message = 'End 3 — sweeping! Hold Space to keep the stone running long.';
    stone(match, 'red', 640, 300);
    stone(match, 'yellow', 668, 326);
    stone(match, 'red', 596, 350);
    stone(match, 'yellow', 724, 282);
    stone(match, 'red', 560, 408);
    stone(match, 'yellow', 596, 496);
    stone(match, 'red', 700, 545);
    const sliding = stone(match, 'red', 640, 520);
    sliding.moving = true;
    sliding.vx = 6;
    sliding.vy = -260;
    sliding.turn = 1;
    sliding.swept = true;
    return { sliding, trail: trailFor(sliding) };
  }
  if (shot === 'end') {
    // The last end, scored: Red lies two, the scoring stones ringed gold.
    match.end = 6;
    match.score = { red: 5, yellow: 3 };
    match.hammer = 'yellow';
    match.endScores = [
      { red: 1, yellow: 0 },
      { red: 0, yellow: 1 },
      { red: 1, yellow: 0 },
      { red: 0, yellow: 1 },
      { red: 1, yellow: 0 },
      { red: 2, yellow: 0 },
    ];
    match.thrown = { red: 8, yellow: 8 };
    match.phase = 'endScore';
    match.lastScored = { team: 'red', points: 2, stones: [] };
    match.message = 'End 6 — Embers score 2.';
    stone(match, 'red', 640, 300, true);
    stone(match, 'red', 672, 332, true);
    stone(match, 'yellow', 700, 356);
    stone(match, 'yellow', 596, 338);
    stone(match, 'red', 560, 388);
    stone(match, 'yellow', 740, 418);
    stone(match, 'red', 640, 468);
    stone(match, 'yellow', 610, 518);
    return null;
  }
  return null;
}

// A brush trail behind a sliding stone: pale swept streaks along the path
// it has just travelled, from the stone back toward the hack.
export function trailFor(sliding) {
  const trail = [];
  for (let i = 1; i <= 9; i++) {
    const y1 = sliding.y + i * 16;
    trail.push({
      x1: sliding.x - 18, y1, x2: sliding.x + 18, y2: y1 - 8,
      life: 1 - i / 12,
    });
  }
  return trail;
}

export function shotMatch(shot) {
  const match = newMatch();
  const extra = applyShot(match, shot);
  return { match, extra };
}

export { SHEET };
