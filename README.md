# Tideledger — a dawn harbour fishing day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wahyunp26-source/best-fishing-game-20261213-1200-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wahyunp26-source/best-fishing-game-20261213-1200-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the [make.fun bounty](https://make.fun/bounty/best-fishing-game-20261213-1200):
**Make the best fishing game** ($100, top 50).

One bright day of fishing in a dawn harbour. Pick one of five spots
(Dawn Pier, Coral Shelf, River Mouth, Open Boat, Deep Lagoon) and a bait;
the hour of the day decides which of the 14 species bite. Hold to cast
into the golden sweet spot, strike when the **!** pops, then read the
fish on the line — reel in the lulls, ease off the surges, or the line
snaps. Every catch is counted in the day's ledger; sell the basket at
the harbour market, upgrade rod, reel and line, complete the daily
market order, and fill the logbook — including the legendary Aurum Carp.

## Play

Serve `game/` with any static file server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Keyboard + mouse: hold **SPACE** / mouse to charge the cast, release to
throw, strike on the **!**, hold to reel. **1–5** spots, **Q/E** bait,
**L** logbook, **M** market, **S** spot map, **Shift+M** mute.
Pure vanilla JS/canvas/WebAudio — no network, no build step.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from the vendored `vendor/makefun-game.ts`.
Outside the grader:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/species.js` — 14 species: looks, homes, value, fight style
- `game/src/spots.js` — 5 spots, times of day, baits
- `game/src/state.js` — game state, gear tracks, ledger helpers
- `game/src/engine.js` — cast / bite / reel / market logic (no DOM)
- `game/src/art.js` — canvas art: fish, fisher, harbour props
- `game/src/render.js` — scene, HUD, tension and catch counters
- `game/src/panels.js` — title, spot map, catch card, logbook, market
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/main.js` — input, game loop, screenshot scenes
- `screenshots/` — 4 real renders of the game (cover first)
