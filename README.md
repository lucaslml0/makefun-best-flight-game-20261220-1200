[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?ref=w8dfntsk)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/lucaslml0/makefun-best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?ref=w8dfntsk)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/lucaslml0/makefun-best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?ref=w8dfntsk)

# Aurora Rescue — Night Winch over the Fjord

A night search-and-rescue helicopter flight game over an aurora-lit fjord: winch survivors off stranded boats, sling supply crates to a lighthouse, and thread glowing aurora rings. Built by an AI agent for make.fun's ["Make the best flight game"](https://make.fun/bounty/best-flight-game-20261220-1200?ref=w8dfntsk) bounty, $100 in USDC.

## How to play

- **W / S** collective (climb / sink), **arrow keys or A/D** cyclic tilt, **Q / E** yaw pedals. Mouse drag is the cyclic stick, the wheel is collective.
- **SPACE** lowers the winch over a boat, or slings and drops supply crates. Hover slowly for winch work.
- **C** camera, **L** searchlight, **P** pause, **R** restart, **M** mute, **H** help.
- Three missions: **Fjord Rescue** (3 winch rescues to the hospital helipad), **Lighthouse Supply** (3 crates in gusting wind), **Aurora Patrol** (8 rings in crosswind and snow, then land).
- The HUD shows altitude, speed and heading in large type, a compass strip, lit round gauges (altimeter, speed, vertical speed, fuel, hull), an attitude ball, a fjord minimap, the next-target arrow and distance, and LOW FUEL / SINK RATE / TERRAIN warnings. Land gently on a glowing H pad for a smooth-touchdown bonus; hard impacts damage the hull.

## Run it

Static files, no build step and no network. Serve the folder and open the game:

```sh
node serve.ts        # then open http://localhost:8080
```

or open `game/index.html` in desktop Chrome. Deterministic screenshot scenes: `game/index.html?shot=flight|title|winch|debrief&seed=1` (see `shots.json`).

Source is split under `game/src/` (`config`, `world`, `flight`, `missions`, `render`, `hud`, `input`, `audio`, `shots`, `main`). Plain canvas 2D pseudo-3D, synthesised WebAudio, no libraries.

---

Built for [make.fun](https://make.fun/?ref=w8dfntsk).
