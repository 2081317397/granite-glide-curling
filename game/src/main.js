// Granite Glide: a curling game. The loop, the state machine and the
// throw: aim, slide, sweep, score. The AI takes Gold's turns.

import { FIELD, SHEET, THROW } from './config.js';
import { mulberry32 } from './random.js';
import { isOutOfPlay, predictPath, resolveCollisions, stepStone } from './physics.js';
import {
  endIsOver, hackPosition, newMatch, nextTurn, resetMatch, scoreEnd,
  startNextEnd, throwStone,
} from './world.js';
import { chooseShot, shotVelocity } from './ai.js';
import { aimAngle, createInput, powerToSpeed } from './input.js';
import { draw } from './render.js';
import { applyShot, shotMatch, trailFor } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const rng = mulberry32(seed);

const input = createInput(canvas);
const game = {
  match: newMatch(),
  aim: null,
  trail: [],
  sweepOn: false,
  aiShot: null,
  aiTimer: 0,
};

let shotTrail = null;
if (shot) {
  const { match, extra } = shotMatch(shot);
  game.match = match;
  if (extra && extra.sliding) {
    game.trail = extra.trail;
    shotTrail = extra.sliding;
  }
  if (shot === 'play') game.sweepOn = true;
  if (shot === 'start') game.aim = currentAim();
} else {
  applyShot(game.match, 'start');
}

function announce(text) {
  statusEl.textContent = text;
}

function currentAim() {
  const from = hackPosition();
  const angle = aimAngle(from.x, from.y, input.mouseX, input.mouseY);
  const power = powerToSpeed(input.power);
  return {
    angle,
    power: input.power,
    turn: input.turn,
    path: predictPath(from.x, from.y, angle, power, input.turn, false),
  };
}

function throwPlayerStone() {
  const from = hackPosition();
  const angle = aimAngle(from.x, from.y, input.mouseX, input.mouseY);
  const speed = powerToSpeed(input.power);
  const vx = Math.sin(angle) * speed;
  const vy = -Math.cos(angle) * speed;
  throwStone(game.match, 'red', from.x, from.y, vx, vy, input.turn);
  game.match.phase = 'sliding';
  game.match.message = 'Stone away — hold Space to sweep!';
  announce('Stone thrown. Hold Space to sweep.');
}

function throwAiStone() {
  const ai = chooseShot(game.match, rng);
  game.aiShot = ai;
  const from = hackPosition();
  const v = shotVelocity(from.x, from.y, ai.aimX, ai.aimY, ai.power);
  throwStone(game.match, 'yellow', from.x, from.y, v.vx, v.vy, ai.turn);
  game.match.phase = 'sliding';
  game.match.message = `Gold plays a ${ai.label}.`;
}

function settleStones() {
  // Stones that left the sheet are out; the rest stay where they stopped.
  game.match.stones = game.match.stones.filter((s) => !isOutOfPlay(s));
  if (endIsOver(game.match)) {
    const result = scoreEnd(game.match);
    game.match.phase = 'endScore';
    game.match.message = result.team
      ? `End ${game.match.end} — ${result.team === 'red' ? 'Embers' : 'Gold'} score ${result.points}. Press Enter for the next end.`
      : `End ${game.match.end} — blank end. Press Enter for the next end.`;
    announce(game.match.message);
    return;
  }
  game.match.turn = nextTurn(game.match);
  if (game.match.turn === 'red') {
    game.match.phase = 'aim';
    game.match.message = `End ${game.match.end} — Embers to throw. ${8 - game.match.thrown.red} stones left.`;
  } else {
    game.match.phase = 'ai';
    game.aiTimer = 0.9;
    game.match.message = `End ${game.match.end} — Gold is thinking…`;
  }
  announce(game.match.message);
}

function restartEnd() {
  const match = game.match;
  match.stones = [];
  match.thrown = { red: 0, yellow: 0 };
  match.lastScored = null;
  match.turn = nextTurn(match);
  match.phase = match.turn === 'red' ? 'aim' : 'ai';
  game.aiTimer = 0.9;
  match.message = `End ${match.end} restarted — ${match.turn === 'red' ? 'Embers' : 'Gold'} to throw.`;
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const match = game.match;

  // A ?shot= scene is a posed photograph: the renderer draws the state
  // exactly as set up, with no physics, AI or phase changes.
  if (shot) {
    draw(canvas.getContext('2d'), game);
    requestAnimationFrame(frame);
    return;
  }

  // Global keys.
  if (input.newMatchQueued) {
    input.newMatchQueued = false;
    resetMatch(match);
    applyShot(match, 'start');
    game.trail = [];
    announce('New match. End 1, Red to throw.');
  }
  if (input.restartQueued) {
    input.restartQueued = false;
    restartEnd();
  }

  if (match.phase === 'aim') {
    game.aim = currentAim();
    if (input.throwQueued) {
      input.throwQueued = false;
      throwPlayerStone();
    }
  } else {
    game.aim = null;
  }

  if (match.phase === 'ai') {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) throwAiStone();
  }

  if (match.phase === 'sliding') {
    const sweeping = input.sweepHeld || input.mouseDown;
    game.sweepOn = sweeping;
    const moving = match.stones.filter((s) => s.moving);
    for (const s of match.stones) stepStone(s, dt, sweeping && s.moving);
    resolveCollisions(match.stones);
    // The brush trail: pale streaks on the ice ahead of a swept stone.
    const slider = moving[0];
    if (slider && sweeping) {
      const front = slider.y - 26;
      game.trail.push({
        x1: slider.x - 16, y1: front, x2: slider.x + 16, y2: front + 12, life: 1,
      });
      if (game.trail.length > 120) game.trail.shift();
    }
    for (const t of game.trail) t.life -= dt * 0.25;
    game.trail = game.trail.filter((t) => t.life > 0);
    if (!match.stones.some((s) => s.moving)) {
      game.sweepOn = false;
      settleStones();
    }
  } else if (shot === 'play' && shotTrail) {
    // The photographed mid-play scene keeps its brush trail on screen.
    game.sweepOn = true;
  }

  if (match.phase === 'endScore' && input.advanceQueued) {
    input.advanceQueued = false;
    game.trail = [];
    startNextEnd(match);
    if (match.phase === 'ai') game.aiTimer = 0.9;
  }
  input.throwQueued = false;
  input.advanceQueued = false;

  draw(canvas.getContext('2d'), game);
  requestAnimationFrame(frame);
}

announce('Granite Glide. Aim with the mouse, set weight, throw with Space or click.');
requestAnimationFrame(frame);
