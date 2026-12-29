# Granite Glide — Curling

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/2081317397/granite-glide-curling/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/2081317397/granite-glide-curling/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)


A complete, original curling game that runs offline in a desktop browser
from its own static files — no build step, no network requests.

## Play

Open `game/index.html` through any static server (or run `node serve.ts`
and open http://localhost:8080):

- **Mouse** aims the stone up the sheet; the dotted line previews the
  curling path and where the stone will stop.
- **Mouse wheel / ↑ ↓** sets the weight: Guard, Draw, Take-out or Peel.
- **← →** picks the turn (in-turn curls left, out-turn curls right).
- **Space or click** throws. While a stone slides, **hold Space or the
  mouse button to sweep** — sweeping makes the stone run farther and
  flattens its curl, and leaves a visible brush trail on the ice.
- **Enter** advances to the next end, **R** restarts the end,
  **N** starts a new match.

Six ends, eight stones a side per end. The hammer (last stone) goes to the
team that did not score the previous end. Gold is played by a skip AI that
draws to the button, guards when ahead late, and takes out your shot stone
when it can.

## How it is built

Plain canvas 2D, ES modules, no libraries and no assets fetched from the
network. The source is split by job so each file does one thing:

| File | Job |
| --- | --- |
| `game/src/config.js` | tuning numbers, sheet geometry, palette |
| `game/src/random.js` | seeded generator for replayable scenes |
| `game/src/physics.js` | friction, curl, collisions, aim prediction |
| `game/src/world.js` | ends, hammer, turns, scoring |
| `game/src/ai.js` | Gold's shot choice |
| `game/src/input.js` | mouse / keyboard, weight and turn |
| `game/src/render.js` | sheet, house, stones, brush trail, HUD |
| `game/src/shots.js` | deterministic scenes for the screenshots |
| `game/src/main.js` | game loop and state machine |

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `vendor/makefun-game.ts`, as the kit's starter does.

## Screenshots

`screenshots/` holds three real renders of the game in a browser
(`shots.json` lists the `?shot=` scene behind each one): the first stone
of end 1, a mid-end sweep with stones of both teams in the house, and a
scored end 6.

## Entry

An entry in [make.fun](https://make.fun)'s best curling game bounty
(`best-curling-game-20261228-2125`). MIT licensed.
