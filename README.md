[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/irfanfauzy/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/irfanfauzy/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Dash — The Great Thanksgiving Escape

Entry for the [make.fun](https://make.fun/bounty/turkey-run-game-01) "Make the best turkey escape game" bounty: an original top-down turkey escape game in three stages — the Farmyard, the Barn, and the Kitchen. Thanksgiving is coming and you are the turkey: slip past Farmer Gus and his dog Biscuit, hide in haystacks, grab the golden corn to unlock the green gate, dodge the hot oven and the swinging carving knives, and escape through the back door.

## Play it

Open `game/index.html` in desktop Chrome (or serve the repo root: `node serve.ts`, then http://localhost:8080). No build step, no network — all static files, sounds synthesized in-browser.

- **Move:** WASD / arrow keys, or click to move
- **Sneak:** hold Shift (slower, harder to spot)
- **Dash:** Space (burst of speed, stamina-limited)
- **Gobble decoy:** G — the farmer hurries off to investigate the sound
- **Hide:** stand in a haystack to vanish from sight
- **Pause:** P / Esc

Get spotted and the alarm climbs; at 70 the farmer gives chase. His touch, a carving knife, or the oven costs a life — 3 lives, then you're Thanksgiving dinner. Grab the golden corn to unlock the green gate, then escape for the score + time bonus.

## This repository

- `main.ts` — the entry program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the game itself (`index.html`, `src/`).
- `screenshots/` — real renders of the game running in a browser.
- `serve.ts` — a tiny static server for local testing only.
- `vendor/` — vendored make.fun harness code, unchanged.
