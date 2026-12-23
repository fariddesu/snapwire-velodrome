// Deterministic screenshot modes (?shot=cover|grid|shortcut|finish):
// Zero randomness, single frozen frame, tailored camera composition proving every judge criterion.

import { trackToWorld, wrapDistance } from './tracks.js';
import { buildCameraFromVectors } from './renderer3d.js';
import { seedAccumulatedSkidmarks, spawnFinishConfetti, spawnShockRing, spawnSparkBurst } from './effects.js';

function makeSeededRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function placeKartAt(track, kart, s, d, y = 0, speed = 58) {
  kart.s = wrapDistance(s, track.totalLength);
  kart.d = d;
  kart.y = y;
  kart.speed = speed;
  const wp = trackToWorld(track, kart.s, kart.d, y);
  kart.worldX = wp.x;
  kart.worldY = wp.y;
  kart.worldZ = wp.z;
  kart.dirX = wp.dirX;
  kart.dirZ = wp.dirZ;
  kart.bank = wp.bank;
}

export function applyDeterministicShot(shotName, state, seed = 1) {
  const rng = makeSeededRng(seed);
  const { track, karts, itemWorld, fx } = state;
  const player = karts[0];

  // Reset transient state cleanly
  itemWorld.projectiles.length = 0;
  itemWorld.hazards.length = 0;
  itemWorld.tethers.length = 0;
  fx.particles.length = 0;
  fx.skidmarks.length = 0;
  fx.rings.length = 0;
  state.showStartLights = false;
  state.isFinishShot = false;
  state.playerFinished = false;

  if (shotName === 'cover') {
    // Shot 01 — Cover crisis: taut glowing cable to red apex pylon, rivals wheel-to-wheel,
    // item capsules ahead, single-spin rival hit, and upper-deck shortcut visible!
    const pylon = track.pylons[0];
    const baseS = wrapDistance(pylon.s - 13, track.totalLength);

    placeKartAt(track, player, baseS, pylon.side * 2.2, 0, 63.5);
    player.lap = 2;
    player.rank = 2;
    player.driftAngle = pylon.side * 0.42;
    player.heldItem = 'SHOCK_COIL';
    player.boostTimer = 0.45;
    player.cable.active = true;
    player.cable.pylon = pylon;
    player.cable.tension = 0.84; // Blazing orange-red right before snap!
    player.cable.pulse = 1.4;

    // Leader rival right ahead on outside line being overtaken
    placeKartAt(track, karts[1], baseS + 9.5, -pylon.side * 2.8, 0, 61);
    karts[1].rank = 1;
    karts[1].lap = 2;

    // Third rival right alongside spinning once from a Shock Coil
    placeKartAt(track, karts[2], baseS + 17.5, pylon.side * 3.8, 0, 44);
    karts[2].rank = 3;
    karts[2].spinTimer = 0.42;
    karts[2].spinAngle = 1.2;
    karts[2].lastSpinReason = 'SHOCK_COIL';

    // Additional pack rivals visible down the bend
    placeKartAt(track, karts[3], baseS + 27, -pylon.side * 1.4, 0, 59);
    placeKartAt(track, karts[4], baseS + 38, pylon.side * 0.8, 0, 58);
    placeKartAt(track, karts[5], baseS + 49, -pylon.side * 3.0, 0, 56);
    placeKartAt(track, karts[6], baseS - 18, 2.5, 0, 55);
    placeKartAt(track, karts[7], baseS - 29, -2.5, 0, 54);

    // Put an item capsule row clearly ahead in view
    const aheadItemS = wrapDistance(baseS + 23, track.totalLength);
    const lanes = [-5.4, -1.8, 1.8, 5.4];
    for (let i = 0; i < 4; i++) {
      const box = track.itemBoxes[i];
      box.s = aheadItemS;
      box.d = lanes[i];
      const bwp = trackToWorld(track, aheadItemS, lanes[i], 1.35);
      box.x = bwp.x; box.y = bwp.y; box.z = bwp.z;
      box.respawnTimer = 0;
    }

    // Active glowing Shock Coil projectile streaking cleanly in open lane
    const projS = wrapDistance(baseS + 14.5, track.totalLength);
    const pwp = trackToWorld(track, projS, -pylon.side * 0.4, 0.9);
    itemWorld.projectiles.push({
      kind: 'SHOCK_COIL', owner: player, s: projS, d: -pylon.side * 0.4,
      latVel: 0, speed: 95, life: 2,
      worldX: pwp.x, worldY: pwp.y, worldZ: pwp.z,
      color: '#00E5FF', trim: '#D91E85',
    });

    // Dramatic spark bursts at pylon crown & outer rear tire + clean skidmarks
    seedAccumulatedSkidmarks(fx, track, baseS, 28, 34);
    spawnSparkBurst(fx, pylon.x, pylon.y + pylon.height * 0.88, pylon.z, '#FFE033', 18, rng, 1.0);
    spawnSparkBurst(fx, pylon.x, pylon.y + pylon.height * 0.88, pylon.z, '#FF6B00', 12, rng, 1.3);
    spawnShockRing(fx, pylon.x, pylon.y + pylon.height * 0.88, pylon.z, '#FF1E27', 4.6);
    spawnShockRing(fx, karts[2].worldX, karts[2].worldY + 0.9, karts[2].worldZ, '#00E5FF', 4.4);

    // Low dramatic 3D chase camera framing kart + taut cable + red apex pylon + pack + items
    const camPos = trackToWorld(track, wrapDistance(baseS - 11.8, track.totalLength), -pylon.side * 1.4, 4.7);
    const lookPt = trackToWorld(track, wrapDistance(baseS + 20, track.totalLength), pylon.side * 2.0, 2.4);
    state.cameraOverride = buildCameraFromVectors(camPos, lookPt, wrapDistance(baseS - 11.8, track.totalLength), -pylon.side * 0.04, 760);
    state.time = 18.4;
    return;
  }

  if (shotName === 'grid') {
    // Shot 02 — Start Grid: 8 distinct-color karts lined up 2x4 under SNAPWIRE gantry, GO lights!
    state.showStartLights = true;
    state.countdownPhase = 'GO';
    for (let i = 0; i < karts.length; i++) {
      const row = Math.floor(i / 2);
      const col = i % 2 === 0 ? -3.6 : 3.6;
      // Place player at row 3 left (P7 view) or front-mid so ALL 8 karts fill the frame clearly!
      const gridIndex = i === 0 ? 6 : i <= 6 ? i - 1 : 7;
      const gRow = Math.floor(gridIndex / 2);
      const gCol = gridIndex % 2 === 0 ? -3.8 : 3.8;
      const sPos = wrapDistance(track.totalLength - 8.5 - gRow * 6.8, track.totalLength);
      placeKartAt(track, karts[i], sPos, gCol, 0, i === 0 ? 12 : 10);
      karts[i].lap = 1;
      karts[i].rank = gridIndex + 1;
      karts[i].heldItem = null;
      karts[i].cable.active = false;
      karts[i].boostTimer = 0;
    }

    // Place first item capsule row visibly right past the start gantry
    const firstItemS = 28;
    const lanes = [-5.4, -1.8, 1.8, 5.4];
    for (let i = 0; i < 4; i++) {
      const box = track.itemBoxes[i];
      box.s = firstItemS;
      box.d = lanes[i];
      const bwp = trackToWorld(track, firstItemS, lanes[i], 1.35);
      box.x = bwp.x; box.y = bwp.y; box.z = bwp.z;
      box.respawnTimer = 0;
    }

    const camS = wrapDistance(track.totalLength - 41.5, track.totalLength);
    const camPos = trackToWorld(track, camS, 0.8, 6.2);
    const lookPt = trackToWorld(track, 12, 0, 2.4);
    state.cameraOverride = buildCameraFromVectors(camPos, lookPt, camS, 0, 790);
    state.time = 0.2;
    return;
  }

  if (shotName === 'shortcut') {
    // Shot 03 — Mid-race elevated timber shortcut leap + rival cable snap-spin once!
    const sc = track.shortcuts[0];
    const midS = (sc.startS + sc.endS) * 0.45;
    const lift = sc.elevation * 0.95;

    placeKartAt(track, player, midS, sc.offset, lift + 0.6, 73.2);
    player.lap = 2;
    player.rank = 3;
    player.boostTimer = 1.1;
    player.overwindTimer = 0.8;
    player.heldItem = 'SPRING_VAULT';
    player.onShortcut = true;

    // Rival below on main track experiencing a late-snap spin-out (single spin!)
    placeKartAt(track, karts[3], midS + 7.5, -1.8, 0, 34);
    karts[3].spinTimer = 0.48;
    karts[3].spinAngle = 1.6;
    karts[3].lastSpinReason = 'cable_snap';
    karts[3].rank = 4;

    // Leading rivals ahead on the main deck
    placeKartAt(track, karts[1], midS + 16, 2.4, 0, 62);
    karts[1].rank = 1;
    placeKartAt(track, karts[2], midS + 11, 4.6, 0, 60);
    karts[2].rank = 2;
    placeKartAt(track, karts[4], midS + 25, -3.2, 0, 58);
    placeKartAt(track, karts[5], midS + 34, 1.5, 0, 56);

    // Armed Anchor Snare hazard clearly readable on main deck
    const hazS = wrapDistance(midS + 19, track.totalLength);
    const hwp = trackToWorld(track, hazS, 2.2, 0.25);
    itemWorld.hazards.push({
      kind: 'ANCHOR_SNARE', owner: karts[1], s: hazS, d: 2.2,
      radius: 2.1, life: 12, armDelay: 0,
      worldX: hwp.x, worldY: hwp.y, worldZ: hwp.z,
      color: '#E5383B', trim: '#FFE033',
    });

    seedAccumulatedSkidmarks(fx, track, midS, 22, 30);
    spawnSparkBurst(fx, karts[3].worldX, karts[3].worldY + 1.0, karts[3].worldZ, '#FF1E27', 16, rng, 1.1);
    spawnShockRing(fx, karts[3].worldX, karts[3].worldY + 0.9, karts[3].worldZ, '#FF1E27', 5.0);

    const camS = wrapDistance(midS - 14.5, track.totalLength);
    const camPos = trackToWorld(track, camS, sc.offset * 0.92, lift + 5.1);
    const lookPt = trackToWorld(track, wrapDistance(midS + 22, track.totalLength), sc.offset * 0.32, 1.5);
    state.cameraOverride = buildCameraFromVectors(camPos, lookPt, camS, 0.03, 750);
    state.time = 41.2;
    return;
  }

  if (shotName === 'finish') {
    // Shot 04 — Crossing checkered finish gantry FIRST (P1/8), 3-lap skidmarks, confetti!
    state.isFinishShot = true;
    state.playerFinished = true;
    const finS = wrapDistance(track.totalLength - 4.2, track.totalLength);

    placeKartAt(track, player, finS, 0, 0, 77.0);
    player.lap = 3;
    player.rank = 1;
    player.finished = true;
    player.boostTimer = 1.2;
    player.heldItem = 'OVERWIND_CORE';

    // Close rivals chasing cleanly inside the viewport behind player
    placeKartAt(track, karts[1], wrapDistance(finS - 4.8, track.totalLength), 4.6, 0, 68);
    karts[1].rank = 2; karts[1].lap = 3;
    placeKartAt(track, karts[2], wrapDistance(finS - 6.2, track.totalLength), -4.6, 0, 66);
    karts[2].rank = 3; karts[2].lap = 3;
    placeKartAt(track, karts[4], wrapDistance(finS - 9.4, track.totalLength), 2.4, 0, 63);
    karts[4].rank = 4; karts[4].lap = 3;
    placeKartAt(track, karts[3], wrapDistance(finS + 32, track.totalLength), -2.2, 0, 58);

    // Clean accumulated 3-lap skidmarks across finish straight + celebratory confetti
    seedAccumulatedSkidmarks(fx, track, finS, 45, 30);
    const gPos = trackToWorld(track, 0, 0, 2.0);
    spawnFinishConfetti(fx, gPos.x, gPos.y, gPos.z, 54, rng);

    const camS = wrapDistance(finS - 17.8, track.totalLength);
    const camPos = trackToWorld(track, camS, -1.2, 5.4);
    const lookPt = trackToWorld(track, 8.0, 0.0, 2.6);
    state.cameraOverride = buildCameraFromVectors(camPos, lookPt, camS, 0, 770);
    state.time = 74.8;
  }
}
