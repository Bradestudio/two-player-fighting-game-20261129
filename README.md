# Ember Clash — Duel of the Sky Shrine

A complete, original two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200**. It runs offline in a desktop
browser from static files under `game/`, with no network request and no
libraries: every sprite is drawn in code and every sound is synthesised live
with WebAudio.

## The fight

Kira the Ember Fox (orange, stocky, big tail) faces Sora the Storm Heron
(teal, tall, long beak and crest) on a floating shrine at sunset. Best of 3
rounds, 60 seconds each; the first to win 2 rounds takes the shrine.

| Move | Reach | Damage | Notes |
| --- | --- | --- | --- |
| Jab | short | 5 | Fast, safe, builds meter |
| Kick | medium | 9 | Slower, longer hitstun, big knockback |
| Special | full screen | 12 | Costs 50 meter; a projectile (Foxfire Bolt / Gale Feather) |

Blocking (hold) shrugs a blow off for 1 chip damage. Hits freeze the action
for a frame (hitstop), knock the loser back, burst into sparks and shake the
screen. Landing hits and blocking fill the meter; a full meter glows
"SPECIAL READY". The timer decides a round on health when it runs out, and a
drawn round is replayed. No second player? Sora fights on her own until you
take her keys — the autopilot takes over any side left idle for 6 seconds.

## Controls

- **Player 1 — Kira:** `A`/`D` move, `W` jump, `S` block, `F` jab, `G` kick,
  `H` special. Clicking the left half of the arena throws a jab.
- **Player 2 — Sora:** `←`/`→` move, `↑` jump, `↓` block, `,` jab, `.` kick,
  `/` special. Clicking the right half throws a jab.
- `Space` / click starts, `P` pauses, `R` restarts a match.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

`shots.json` lists the four deterministic scenes (`?shot=title|fight|special|ko`
with `&seed=7`): the title with both fighters posed, a mid-fight exchange, a
special projectile crossing the stage, and the K.O. banner over the fallen
loser. Each scene plays the real rules forward from a fresh match, so every
frame is what a real match looks like, and the same seed always gives the same
frame.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/config.js` — tuning numbers, move data, palette.
- `game/src/fighters.js` — the two fighters: names, colours, silhouettes, moves.
- `game/src/world.js` — the match: health, meter, rounds, blows, projectiles.
- `game/src/render.js` — all drawing: shrine, fighters, HUD, banners, effects.
- `game/src/input.js` — keyboard and mouse for two players.
- `game/src/ai.js` — the autopilot that fights an idle side and stages shots.
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files).
- `game/src/shots.js` — the four deterministic screenshot scenes.
- `game/src/random.js` — the seeded RNG behind repeatable matches.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## License

MIT — see `LICENSE`.
