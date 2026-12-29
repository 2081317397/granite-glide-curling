// Stone motion: friction, curl and collisions. Pure functions over plain
// stone objects {x, y, vx, vy, turn, moving, swept}, so the same step can be
// reused by the live game, the aim guide and the AI's planning.

import { PHYSICS, SHEET, STONE } from './config.js';

export function makeStone(team, x, y) {
  return {
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    turn: 1, // +1 curls right, -1 curls left
    moving: false,
    swept: false, // a sweeper is on this stone right now
    scored: false, // highlighted as a scoring stone at the end of an end
    id: 0,
  };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function isMoving(stone) {
  return stone.moving && speedOf(stone) > PHYSICS.restSpeed;
}

// One fixed physics step. `sweeping` is true while a sweeper works the ice
// ahead of the stone: less friction (it runs farther) and less curl.
export function stepStone(stone, dt, sweeping) {
  if (!stone.moving) return;
  const speed = speedOf(stone);
  if (speed <= PHYSICS.restSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
    return;
  }
  const friction = sweeping ? PHYSICS.sweepFriction : PHYSICS.friction;
  const curl = sweeping ? PHYSICS.sweepCurl : PHYSICS.curl;
  // Friction opposes the velocity.
  const decel = friction * dt;
  const nx = stone.vx / speed;
  const ny = stone.vy / speed;
  const newSpeed = Math.max(0, speed - decel);
  stone.vx = nx * newSpeed;
  stone.vy = ny * newSpeed;
  // Curl bends the path sideways, strongest at full speed.
  const side = curl * (newSpeed / 470) * stone.turn * dt;
  stone.vx += -ny * side;
  stone.vy += nx * side;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  if (speedOf(stone) <= PHYSICS.restSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
  }
}

// Resolve every pairwise collision among the stones on the sheet.
// Equal masses, so along the line of centres the stones swap that component.
export function resolveCollisions(stones) {
  const r = STONE.radius * 2;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= r) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Push the overlap apart so stones never sit inside each other.
      const overlap = (r - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      // Exchange the velocity component along the line of centres.
      const aAlong = a.vx * nx + a.vy * ny;
      const bAlong = b.vx * nx + b.vy * ny;
      const swap = (aAlong - bAlong) * PHYSICS.restitution;
      a.vx -= nx * swap;
      a.vy -= ny * swap;
      b.vx += nx * swap;
      b.vy += ny * swap;
      if (Math.abs(bAlong) > PHYSICS.restSpeed || Math.abs(aAlong) > PHYSICS.restSpeed) {
        a.moving = a.moving || Math.abs(a.vx) + Math.abs(a.vy) > 0;
        b.moving = b.moving || Math.abs(b.vx) + Math.abs(b.vy) > 0;
        if (speedOf(a) > PHYSICS.restSpeed) a.moving = true;
        if (speedOf(b) > PHYSICS.restSpeed) b.moving = true;
      }
    }
  }
}

// A stone is out of play once it crosses the back line or a side line.
export function isOutOfPlay(stone) {
  return (
    stone.y < PHYSICS.backY ||
    stone.x < SHEET.left + STONE.radius ||
    stone.x > SHEET.right - STONE.radius
  );
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.centerX, stone.y - SHEET.teeY);
}

// Predict where a throw will stop, for the aim guide: run the same physics
// on a copy, without touching the real stones.
export function predictPath(fromX, fromY, angle, power, turn, sweeping) {
  const ghost = makeStone('red', fromX, fromY);
  ghost.vx = Math.sin(angle) * power;
  ghost.vy = -Math.cos(angle) * power;
  ghost.turn = turn;
  ghost.moving = true;
  const points = [{ x: ghost.x, y: ghost.y }];
  for (let step = 0; step < 600 && ghost.moving; step++) {
    stepStone(ghost, 1 / 60, sweeping);
    if (step % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
  }
  points.push({ x: ghost.x, y: ghost.y });
  return points;
}
