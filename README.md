# Emberwing Courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/testheroku000012-hub/emberwing-courier-frey-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/testheroku000012-hub/emberwing-courier-frey-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

![Emberwing Courier cover screenshot](screenshots/1-start.jpg)

A complete, original flight game for the desktop browser: fly the lantern post
between the Ember Isles at dusk in a red-and-cream propeller courier plane.
Thread eight glowing lantern rings in order — past Lantern Village and its
lighthouse, over Palm Crown, around the smoking shoulder of Mount Ember — then
bring her home to the lit strip at Ember Field before the fuel runs dry.

Built for make.fun's **best-flight-game** bounty. Plain static files, no build
step, no network requests, no libraries: a hand-written pseudo-3D canvas
renderer projects terraced islands, sea glitter, villages, a lighthouse, a
volcano and the runway, with a chase-view aircraft, lit instrument panel,
minimap and procedural WebAudio engine sound.

## Play

Serve the `game/` folder with any static server and open it in a desktop
browser:

```sh
node serve.ts        # then open http://localhost:8080
```

## Mission

- Fly through the **active lantern ring** (the big glowing orange hoop, also
  marked on the minimap with a direction arrow on the HUD). Rings must be
  flown in order, 1 to 8. Dead-centre threading earns a bonus.
- Mind your **fuel**, the **wind**, and the **stall**: below 52 kt the wing
  stops holding you up and the nose drops.
- After the eighth lantern, land on **Ember Field (RWY 36)**: aligned with
  the strip, under 98 kt, gentle sink rate. Too fast, too steep, or touching
  down anywhere else ends the sortie.
- Score rewards centre threading, a smooth landing, fuel remaining and a
  fast route.

## Controls

| Input | Action |
| --- | --- |
| W / S or ↑ / ↓, or mouse | Pitch (climb / descend) |
| A / D or ← / →, or mouse | Bank and turn |
| Shift / Ctrl or + / −, mouse wheel | Throttle up / down |
| Space | Boost (full throttle) |
| C | Camera: chase ⇄ cockpit |
| P or Esc | Pause |
| R | Restart the sortie |
| M | Mute |
| Enter / click | Take off / fly again |

## Screenshots

| | |
| --- | --- |
| ![Departure toward lantern 1, Mount Ember smoking](screenshots/1-start.jpg) | ![Threading lantern 3 over Lantern Village](screenshots/2-ring.jpg) |
| ![Banking along the coast toward the final lantern](screenshots/3-coast.jpg) | ![Final approach to Ember Field](screenshots/4-landing.jpg) |

Deterministic screenshot scenes are built in: `?shot=start|ring|coast|landing&seed=1`
(see `shots.json`).

## Source layout

- `game/index.html` — page shell and canvas
- `game/src/config.js` — tuning, palette, scoring, helpers
- `game/src/world.js` — Ember Isles, lantern route, runway, terrain height field
- `game/src/physics.js` — flight model, stall, wind, fuel, ring and landing rules
- `game/src/render.js` — pseudo-3D projection: sky, sea, islands, volcano, runway, rings
- `game/src/plane.js` — the courier aircraft in chase and cockpit views
- `game/src/hud.js` — HUD, lit instruments, compass, minimap, screens
- `game/src/input.js` — keyboard and mouse controls
- `game/src/audio.js` — procedural WebAudio engine, chimes and effects
- `game/src/main.js` — game loop, screen flow, screenshot scenes
- `main.ts` — hands `game/` and `screenshots/` in with the vendored make.fun library

## License

MIT — see [LICENSE](LICENSE).
