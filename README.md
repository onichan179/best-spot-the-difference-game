# best-spot-the-difference-game

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/onichan179/best-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/onichan179/best-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**TWIN HARBOR — Spot the Difference.** A complete original spot-the-difference game that plays offline in a desktop browser from static files. Six hand-painted canvas scenes — **Harbor Dawn, Market Lane, Observatory Garden, Mountain Station, The Bookshop, Festival Rooftops** — each drawn twice from the same code: the original, and "the twin", where **8 to 10 differences** quietly change one detail each (a gull flies off, a clock jumps, a shelf of books turns blue, a firework loses its golden core). Click either picture: a find rings **both** panels with a check-marked marker, feeds a **combo multiplier up to ×8**, bursts confetti and names what changed, while the big **STILL HIDING** counter and the progress dots track what remains. Wrong clicks shake the frame, break the combo and burn **5 seconds** off a clock you can feel draining. Three **golden-ring hints** per scene, a **magnifying lens** that follows your mouse, a full **keyboard reticle** (arrows + Enter, Tab switches picture), star ratings, time bonuses, a scene map with live painted thumbnails, and synthesized WebAudio pops and fanfares — no library, no network request, no install.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or just open `game/index.html` in a desktop browser. Controls: mouse click to guess, **H** hint, **L** lens, **P** pause, **M** sound, **1–6** jump to a scene, arrows + **Enter** for keyboard play.

## Test it

```sh
node tests/logic.test.mjs        # 54 diffs: zones, labels, painters, offline promise
node scripts/take-shots.mjs      # retakes the 4 screenshots by really playing
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # builds out/dossier.json
```

## Files

- `game/index.html` — layout, HUD, panels, overlays (scene map, clear card).
- `game/src/scenes.js` — the six scene painters and every difference's zone + label.
- `game/src/game.js` — state, timer, combos, hints, lens, reticle, confetti.
- `game/src/audio.js` — synthesized sound kit (no audio files).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders: Harbor Dawn mid-hunt (3 ringed, 5 hiding), the Bookshop with a hint ring, the scene map, and Festival Rooftops cleared with three stars.
- `tests/logic.test.mjs` — logic tests lifted from the shipped scene data.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6d7rxyjh&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
