# Ember Clash

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ibnudot/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ibnudot/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Entered on [make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — "Make the best two-player fighting game" ($100 USDC).

A two-player fighting game under the lanterns: **Ember the fox** (fast, fiery)
against **Glacier the crane** (slow, heavy, longer reach). Best of three
rounds, 60 seconds a round, on a bamboo stage at dusk. Both fighters share
one screen and one keyboard — jab, heavy roundhouse, block, dash, jump, and
a meter-powered special (Foxfire / Frost Shard) that flies across the stage.

## How to play

Open `game/index.html` in a desktop browser (no server, no network needed).

- **Player 1 — Ember:** A/D move · W jump · S block · Q dash · F jab · G heavy · H Foxfire
- **Player 2 — Glacier:** ←/→ move · ↑ jump · ↓ block · / dash · K jab · L heavy · ; Frost Shard
- **Enter** — start / rematch · **P** — pause · **M** — mute

Blocking chips only 1 damage and builds meter; landing hits builds meter
faster. A full meter (50) casts a special. Hits freeze the action for a
beat, heavies knock the other fighter back, and a KO slows time before the
round banner drops.

## Layout

- `game/index.html` + `game/src/*.js` — the game, vanilla JS + canvas,
  one file per job, classic `<script>` tags (no modules, no libraries).
  All art is drawn in code and all sound is synthesised WebAudio.
- `main.ts` — the make.fun entry program (Node 22, stdlib only); copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — 4 real renders of the game (`?shot=` scenes).

## Screenshots

Deterministic scenes via `?shot=title|fight|clash|ko` — each plays the real
rules forward with a scripted exchange, so every frame is what a real
match looks like.

## License

MIT — see `LICENSE`.
