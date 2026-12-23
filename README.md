# SNAPWIRE — Hook apex pylons to whip past rivals, snap late and spin · 4 timber velodromes, 8 karts, 6 items

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/fariddesu/snapwire-velodrome/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/fariddesu/snapwire-velodrome/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Offline desktop browser kart racer built for [make.fun's best kart racer game bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600) ($100).

## Core Mechanic
Hold **Space** or **Left Mouse Button** near any red apex pylon to fire a spring cable and whip tightly around the banked timber bend while charging a sling boost. Release in the orange sweet spot to launch out of the corner; hold past the red overload limit and the cable snaps, spinning your kart once.

## Features
- **4 sunlit Bauhaus timber velodromes**: Pinecrest Bowl, Switchback Truss, Carousel Hairpins, Grand Canopy (banked timber decks, red-white apex pylons, elevated plank shortcuts)
- **8 distinct-color karts** on a 2×4 starting grid with 3-lap races
- **6 comeback items**: Shock Coil, Anchor Snare, Spring Vault, Draft Magnet, Overwind Core, Oil Splice
- **100% offline static HTML5 Canvas 3D + procedural Web Audio**, zero network requests, deterministic `?shot=cover|grid|shortcut|finish` modes

## Controls
- **W / Up**: Drive (responsive forward assist + full throttle)
- **A / D** or **Left / Right**: Steer & Drift
- **Space** or **Left Click**: Hold to hook nearest apex pylon, release to sling boost
- **E / Shift** or **Right Click**: Fire held comeback item
- **R**: Restart race · **Esc**: Track selector

## Run Locally
```bash
node serve.ts
# open http://127.0.0.1:8080
```

## Build Dossier Output
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
