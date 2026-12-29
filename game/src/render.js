// Everything on screen: the sheet seen from above, the house, the stones,
// the brush trail, and the scoreboard with end, hammer and score. All
// drawing is plain canvas 2D; the pebble texture is a fixed seeded scatter
// so the ice looks the same every frame.

import { FIELD, HOUSE, MATCH, PALETTE, SHEET, STONE, TEAMS } from './config.js';
import { distanceToButton } from './physics.js';
import { mulberry32 } from './random.js';
import { shotName } from './input.js';

const PEBBLES = (() => {
  const rng = mulberry32(20261228);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    dots.push({
      x: SHEET.left + 6 + rng() * (SHEET.right - SHEET.left - 12),
      y: SHEET.top + 6 + rng() * (SHEET.bottom - SHEET.top - 12),
      r: 0.6 + rng() * 1.1,
      a: 0.05 + rng() * 0.1,
    });
  }
  return dots;
})();

export function draw(ctx, game) {
  const { match, aim, trail, sweepOn, aiShot } = game;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawBackdrop(ctx);
  drawSheet(ctx);
  drawTrail(ctx, trail);
  drawHouse(ctx);
  drawStones(ctx, match.stones);
  drawAim(ctx, game);
  drawHud(ctx, match, aim, aiShot);
  drawSidePanels(ctx, match, aim, sweepOn);
  if (match.phase === 'endScore') drawEndBanner(ctx, match);
  if (match.phase === 'matchEnd') drawMatchBanner(ctx, match);
  if (match.phase === 'aim' && match.end === 1 && match.thrown.red === 0 && match.thrown.yellow === 0) {
    drawTitleCard(ctx);
  }
}

function drawBackdrop(ctx) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Rink boards around the sheet.
  ctx.fillStyle = '#1b3a52';
  ctx.fillRect(SHEET.left - 14, SHEET.top - 10, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 20);
}

function drawSheet(ctx) {
  ctx.fillStyle = PALETTE.ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  // Pebble.
  ctx.fillStyle = '#ffffff';
  for (const d of PEBBLES) {
    ctx.globalAlpha = d.a;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Centre line and side lines.
  ctx.strokeStyle = PALETTE.iceLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SHEET.centerX, SHEET.top);
  ctx.lineTo(SHEET.centerX, SHEET.bottom);
  ctx.stroke();
  // Hog lines (red) and back line.
  ctx.strokeStyle = PALETTE.iceRed;
  ctx.lineWidth = 4;
  line(ctx, SHEET.left, SHEET.hogY, SHEET.right, SHEET.hogY);
  ctx.strokeStyle = PALETTE.iceLine;
  ctx.lineWidth = 2;
  line(ctx, SHEET.left, SHEET.teeY, SHEET.right, SHEET.teeY);
  line(ctx, SHEET.left, SHEET.teeY - HOUSE.outer, SHEET.right, SHEET.teeY - HOUSE.outer);
  // Hack: two footholds at the bottom.
  ctx.fillStyle = '#334155';
  ctx.fillRect(SHEET.centerX - 34, SHEET.hackY - 6, 26, 12);
  ctx.fillRect(SHEET.centerX + 8, SHEET.hackY - 6, 26, 12);
  // Sheet labels.
  ctx.fillStyle = '#5b7a8c';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.centerX, SHEET.hogY + 22);
  ctx.fillText('GRANITE GLIDE RINK', SHEET.centerX, SHEET.bottom - 12);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawHouse(ctx) {
  const { x, y } = { x: SHEET.centerX, y: SHEET.teeY };
  ring(ctx, x, y, HOUSE.outer, PALETTE.iceRed);
  ring(ctx, x, y, HOUSE.mid, '#ffffff');
  ring(ctx, x, y, HOUSE.inner, PALETTE.iceBlue);
  ring(ctx, x, y, HOUSE.button, '#ffffff');
  ctx.fillStyle = PALETTE.iceRed;
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function ring(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrail(ctx, trail) {
  // The swept ice: pale streaks where the brush has passed, fading out.
  for (const t of trail) {
    ctx.globalAlpha = Math.max(0, t.life) * 0.5;
    ctx.strokeStyle = PALETTE.brush;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(t.x1, t.y1);
    ctx.lineTo(t.x2, t.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawStones(ctx, stones) {
  for (const s of stones) {
    drawStone(ctx, s);
  }
}

export function drawStone(ctx, s) {
  const team = TEAMS[s.team];
  // Shadow.
  ctx.fillStyle = 'rgba(15, 40, 60, 0.25)';
  ctx.beginPath();
  ctx.ellipse(s.x + 3, s.y + 4, STONE.radius, STONE.radius * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Granite body.
  const grad = ctx.createRadialGradient(s.x - 5, s.y - 6, 2, s.x, s.y, STONE.radius);
  grad.addColorStop(0, '#8d99a5');
  grad.addColorStop(0.7, '#5b6672');
  grad.addColorStop(1, '#39424d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE.radius, 0, Math.PI * 2);
  ctx.fill();
  // Team ring and handle.
  ctx.strokeStyle = team.colour;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE.radius - 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = team.handle;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.x - 7, s.y);
  ctx.lineTo(s.x + 7, s.y);
  ctx.stroke();
  ctx.fillStyle = team.handle;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
  ctx.fill();
  // Scoring stones get a gold ring at the end of an end.
  if (s.scored) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawAim(ctx, game) {
  const { match, aim } = game;
  if (match.phase !== 'aim' || !aim) return;
  const from = { x: SHEET.centerX, y: SHEET.hackY };
  // The stone waiting at the hack.
  drawStone(ctx, { team: 'red', x: from.x, y: from.y, scored: false });
  // Predicted path, dotted, bending with the curl.
  ctx.strokeStyle = PALETTE.guide;
  ctx.globalAlpha = 0.85;
  ctx.setLineDash([2, 7]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  aim.path.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  // Target marker.
  const last = aim.path[aim.path.length - 1];
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(last.x, last.y, 12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHud(ctx, match, aim, aiShot) {
  // Top scoreboard bar: end, hammer and score, always on screen.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 76);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 76, FIELD.width, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('GRANITE GLIDE', 20, 34);
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('curling  ·  six ends  ·  hammer decides the last stone', 20, 58);

  // End and hammer, centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`END ${match.end} / ${MATCH.ends}`, 640, 32);
  const hammerTeam = TEAMS[match.hammer];
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillStyle = hammerTeam.colour === '#e8b400' ? PALETTE.gold : '#ff8a75';
  ctx.fillText(`HAMMER  ${hammerTeam.name.toUpperCase()}`, 640, 56);

  // Score, right.
  scoreBlock(ctx, 'red', 1010, match.score.red, match.thrown.red);
  scoreBlock(ctx, 'yellow', 1150, match.score.yellow, match.thrown.yellow);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('–', 1080, 34);

  // Shot callout: a dark strip at the bottom left, always on the backdrop
  // (white text on the pale ice would wash out), wrapped to two lines.
  const call = match.phase === 'ai' && aiShot ? `Gold plays a ${aiShot.label}…` : match.message;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(16, 660, 368, 44);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(16.5, 660.5, 367, 43);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '500 13px system-ui, sans-serif';
  wrapText(ctx, call, 30, 678, 340, 17).slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 30, 678 + i * 17);
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function scoreBlock(ctx, team, x, score, thrown) {
  const t = TEAMS[team];
  ctx.textAlign = 'center';
  ctx.fillStyle = t.colour;
  ctx.beginPath();
  ctx.arc(x - 52, 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(String(score), x, 36);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.fillText(`${t.name} · ${8 - thrown} left`, x, 58);
}

function drawSidePanels(ctx, match, aim, sweepOn) {
  // Left panel: weight meter, turn, and how to play.
  panel(ctx, 16, 120, 368, 250);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('YOUR SHOT', 36, 148);
  if (aim) {
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Call: ${shotName(aim.power)}  ·  ${aim.turn > 0 ? 'out-turn (curls right)' : 'in-turn (curls left)'}`, 36, 172);
    // Weight meter.
    ctx.fillStyle = '#0a1826';
    ctx.fillRect(36, 186, 328, 18);
    const w = 328 * aim.power;
    const grad = ctx.createLinearGradient(36, 0, 364, 0);
    grad.addColorStop(0, '#4da3ff');
    grad.addColorStop(0.55, '#ffd94d');
    grad.addColorStop(1, '#e5534b');
    ctx.fillStyle = grad;
    ctx.fillRect(36, 186, w, 18);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 12px system-ui, sans-serif';
    ctx.fillText('Guard', 36, 222);
    ctx.fillText('Draw', 150, 222);
    ctx.fillText('Take-out', 250, 222);
    ctx.fillText('Peel', 330, 222);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`Weight ${Math.round(aim.power * 100)}%`, 36, 248);
  }
  ctx.fillStyle = sweepOn ? PALETTE.gold : PALETTE.muted;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(sweepOn ? 'SWEEPING — stone running long, curl flattening' : 'Hold Space / mouse to sweep a sliding stone', 36, 282);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText('Mouse aims - wheel or Up/Down sets weight', 36, 312);
  ctx.fillText('Space or click throws - Left/Right picks turn', 36, 334);
  ctx.fillText('R restarts the end - N starts a new match', 36, 356);

  // Right panel: end-by-end scorecard.
  panel(ctx, 896, 120, 368, 330);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('SCORECARD', 916, 148);
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('End', 916, 176);
  ctx.fillStyle = '#ff8a75';
  ctx.fillText('Embers', 1000, 176);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('Gold', 1100, 176);
  ctx.fillStyle = PALETTE.muted;
  for (let e = 1; e <= MATCH.ends; e++) {
    const y = 176 + e * 26;
    ctx.fillStyle = e === match.end ? PALETTE.text : PALETTE.muted;
    ctx.fillText(String(e), 916, y);
    const s = match.endScores[e - 1];
    ctx.fillStyle = '#ff8a75';
    ctx.fillText(s ? String(s.red) : e === match.end ? '·' : '–', 1000, y);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(s ? String(s.yellow) : e === match.end ? '·' : '–', 1100, y);
  }
  // Stones on the sheet, by team.
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('ON THE SHEET', 916, 176 + 7 * 26 + 6);
  ctx.font = '500 14px system-ui, sans-serif';
  const inHouse = match.stones.filter((s) => distanceToButton(s) <= HOUSE.outer + STONE.radius);
  ctx.fillStyle = '#ff8a75';
  ctx.fillText(`Embers in the house: ${inHouse.filter((s) => s.team === 'red').length}`, 916, 176 + 8 * 26 + 6);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`Gold in the house: ${inHouse.filter((s) => s.team === 'yellow').length}`, 916, 176 + 9 * 26 + 6);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawEndBanner(ctx, match) {
  banner(ctx, match.lastScored && match.lastScored.team
    ? `End ${match.end} — ${match.lastScored.team === 'red' ? 'Embers' : 'Gold'} score ${match.lastScored.points}`
    : `End ${match.end} — blank end, no score`,
  'Press Enter for the next end');
}

function drawMatchBanner(ctx, match) {
  const winner = match.score.red === match.score.yellow
    ? 'A draw'
    : `${match.score.red > match.score.yellow ? 'Embers' : 'Gold'} win the match`;
  banner(ctx, `${winner}  ${match.score.red}–${match.score.yellow}`, 'Press N for a new match');
}

function banner(ctx, title, sub) {
  // A dark box over the sheet alone, so the scorecard stays readable.
  ctx.fillStyle = 'rgba(8, 20, 32, 0.82)';
  ctx.fillRect(396, 300, 488, 110);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(title, 640, 344);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText(sub, 640, 376);
}

function drawTitleCard(ctx) {
  ctx.fillStyle = 'rgba(8, 20, 32, 0.72)';
  ctx.fillRect(400, 420, 480, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Granite Glide', 640, 462);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillText('Aim with the mouse, set the weight, throw with Space.', 640, 490);
  ctx.fillText('Sweep with Space held while the stone slides.', 640, 514);
}
