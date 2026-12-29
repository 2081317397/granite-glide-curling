// Match state: ends, hammer, whose turn it is, and scoring. A match is a
// fixed number of ends; each end both teams throw their stones in turn and
// the team with the stone closest to the button scores one for every stone
// of theirs closer than the opponent's best.

import { HOUSE, MATCH, SHEET, STONE } from './config.js';
import { distanceToButton, isOutOfPlay, makeStone } from './physics.js';

export function newMatch() {
  return {
    end: 1,
    score: { red: 0, yellow: 0 },
    // The hammer (last stone) belongs to the team that did not score last
    // end; Red holds it in the first end.
    hammer: 'red',
    stones: [],
    thrown: { red: 0, yellow: 0 },
    // 'aim' | 'sliding' | 'ai' | 'endScore' | 'matchEnd'
    phase: 'aim',
    turn: 'red',
    lastScored: null, // { team, points, stones: [ids] } after an end is scored
    message: 'End 1 — Red to throw. Aim with the mouse, set weight, throw with Space or click.',
    endScores: [], // per-end points, for the scorecard: [{red, yellow}]
    nextId: 1,
  };
}

export function stonesLeft(match, team) {
  return MATCH.stonesPerTeamPerEnd - match.thrown[team];
}

export function totalThrown(match) {
  return match.thrown.red + match.thrown.yellow;
}

export function endIsOver(match) {
  return totalThrown(match) >= MATCH.stonesPerTeamPerEnd * 2;
}

// Who throws next: teams alternate, and the hammer team throws last.
export function nextTurn(match) {
  const redLeft = stonesLeft(match, 'red');
  const yellowLeft = stonesLeft(match, 'yellow');
  if (redLeft === 0) return 'yellow';
  if (yellowLeft === 0) return 'red';
  // The hammer team throws the last stone of the end, so the other team
  // starts the end and they alternate from there.
  const thrown = totalThrown(match);
  if (thrown === 0) return match.hammer === 'red' ? 'yellow' : 'red';
  return match.turn === 'red' ? 'yellow' : 'red';
}

export function placeStone(match, team, x, y) {
  const stone = makeStone(team, x, y);
  stone.id = match.nextId++;
  match.stones.push(stone);
  return stone;
}

export function throwStone(match, team, x, y, vx, vy, turn) {
  const stone = placeStone(match, team, x, y);
  stone.vx = vx;
  stone.vy = vy;
  stone.turn = turn;
  stone.moving = true;
  match.thrown[team] += 1;
  return stone;
}

// Drop stones that left the sheet, then score the end: the closest stone
// to the button wins, and every stone of that team closer than the other
// team's best counts one point.
export function scoreEnd(match) {
  const inPlay = match.stones.filter((s) => !isOutOfPlay(s));
  const inHouse = inPlay.filter((s) => distanceToButton(s) <= HOUSE.outer + STONE.radius);
  match.stones = inPlay;
  let result = { team: null, points: 0, stones: [] };
  if (inHouse.length > 0) {
    const ranked = [...inHouse].sort((a, b) => distanceToButton(a) - distanceToButton(b));
    const winner = ranked[0].team;
    const otherBest = ranked.find((s) => s.team !== winner);
    const limit = otherBest ? distanceToButton(otherBest) : Infinity;
    const scoring = ranked.filter((s) => s.team === winner && distanceToButton(s) < limit);
    scoring.forEach((s) => {
      s.scored = true;
    });
    result = { team: winner, points: scoring.length, stones: scoring.map((s) => s.id) };
    match.score[winner] += scoring.length;
  }
  match.endScores.push({ red: result.team === 'red' ? result.points : 0, yellow: result.team === 'yellow' ? result.points : 0 });
  match.lastScored = result;
  // Hammer passes to the team that did not score; a blank end keeps it.
  if (result.team) match.hammer = result.team === 'red' ? 'yellow' : 'red';
  return result;
}

export function startNextEnd(match) {
  if (match.end >= MATCH.ends) {
    match.phase = 'matchEnd';
    const winner = match.score.red === match.score.yellow ? null : match.score.red > match.score.yellow ? 'red' : 'yellow';
    match.message = winner
      ? `Full time — ${winner === 'red' ? 'Embers' : 'Gold'} win ${match.score.red}–${match.score.yellow}. Press R for a new match.`
      : `Full time — a ${match.score.red}–${match.score.yellow} draw. Press R for a new match.`;
    return;
  }
  match.end += 1;
  match.stones = [];
  match.thrown = { red: 0, yellow: 0 };
  match.lastScored = null;
  match.turn = nextTurn(match);
  match.phase = match.turn === 'red' ? 'aim' : 'ai';
  match.message = `End ${match.end} — ${match.turn === 'red' ? 'Embers' : 'Gold'} to throw. Hammer: ${match.hammer === 'red' ? 'Embers' : 'Gold'}.`;
}

export function resetMatch(match) {
  const fresh = newMatch();
  Object.assign(match, fresh);
}

export function leader(match) {
  if (match.score.red === match.score.yellow) return null;
  return match.score.red > match.score.yellow ? 'red' : 'yellow';
}

// Where a stone starts its throw: on the centre line at the hack.
export function hackPosition() {
  return { x: SHEET.centerX, y: SHEET.hackY };
}
