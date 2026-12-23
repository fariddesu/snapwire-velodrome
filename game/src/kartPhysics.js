// Kart dynamics: intent-driven drift, boost response, high-banked timber handling,
// shortcut ramp vaulting, kart-to-kart collisions, and guaranteed single-spin hit recovery.

import { KART_ROSTER, getActiveShortcut, signedDeltaS, trackToWorld, wrapDistance } from './tracks.js';
import { updateSnapwireForKart } from './snapwire.js';

export const PHYSICS_CONSTANTS = {
  baseTopSpeed: 64.0,
  accelRate: 44.0,
  brakeRate: 52.0,
  coastDrag: 14.0,
  steerSpeed: 21.5,
  driftSteerBonus: 1.38,
  offTrackSlowdown: 0.72,
  singleSpinDuration: 0.85,
  invulnAfterSpin: 1.15,
  kartRadius: 1.65,
};

export function createRaceKarts(track) {
  const karts = [];
  for (let i = 0; i < KART_ROSTER.length; i++) {
    const spec = KART_ROSTER[i];
    // 2x4 starting grid behind start line (row 0 nearest start, player starts P4 or P1)
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -3.4 : 3.4;
    const startS = wrapDistance(track.totalLength - 10 - row * 7.2, track.totalLength);
    const wp = trackToWorld(track, startS, col, 0);

    karts.push({
      index: i,
      id: spec.id,
      name: spec.name,
      number: spec.number,
      isPlayer: i === 0,
      primary: spec.primary,
      trim: spec.trim,
      helmet: spec.helmet,
      accent: spec.accent,
      // Track coordinates
      s: startS,
      d: col,
      y: 0,
      vy: 0,
      // World projection cache
      worldX: wp.x,
      worldY: wp.y,
      worldZ: wp.z,
      dirX: wp.dirX,
      dirZ: wp.dirZ,
      bank: wp.bank,
      // Velocity & steering
      speed: 0,
      latVel: 0,
      steerInput: 0,
      driftAngle: 0,
      driftCharge: 0,
      isDrifting: false,
      // Boost & Snapwire state
      boostTimer: 0,
      boostMultiplier: 1.0,
      overwindTimer: 0,
      cable: {
        active: false,
        pylon: null,
        tension: 0,
        pulse: 0,
        snappedFlash: 0,
      },
      nearestPylon: null,
      snapCooldown: 0,
      slingCount: 0,
      snapCount: 0,
      // Single-spin hit system (spins exactly once: 0 -> 2*PI)
      spinTimer: 0,
      spinDuration: PHYSICS_CONSTANTS.singleSpinDuration,
      spinAngle: 0,
      invulnTimer: 0,
      // Items & progress
      heldItem: null,
      onShortcut: false,
      shortcutCooldown: 0,
      lap: 1,
      totalProgress: -10 - row * 7.2,
      prevS: startS,
      finished: false,
      finishTime: 0,
      rank: i + 1,
      // AI tuning parameters
      aiSkill: 0.93 + ((i * 7) % 10) * 0.014,
      aiLaneBias: ((i % 3) - 1) * 2.6,
      aiHookTimer: 0,
    });
  }
  return karts;
}

export function triggerSingleSpin(kart, reason = 'hit') {
  if (kart.invulnTimer > 0 || kart.overwindTimer > 0) return false;
  kart.spinTimer = PHYSICS_CONSTANTS.singleSpinDuration;
  kart.spinDuration = PHYSICS_CONSTANTS.singleSpinDuration;
  kart.spinAngle = 0;
  kart.invulnTimer = PHYSICS_CONSTANTS.singleSpinDuration + PHYSICS_CONSTANTS.invulnAfterSpin;
  kart.speed = Math.max(14, kart.speed * 0.42);
  kart.boostTimer = 0;
  kart.boostMultiplier = 1.0;
  kart.driftCharge = 0;
  kart.isDrifting = false;
  kart.lastSpinReason = reason;
  return true;
}

export function stepKartPhysics(track, kart, control, dt, raceTime, events) {
  if (kart.invulnTimer > 0) kart.invulnTimer = Math.max(0, kart.invulnTimer - dt);
  if (kart.overwindTimer > 0) kart.overwindTimer = Math.max(0, kart.overwindTimer - dt);
  if (kart.shortcutCooldown > 0) kart.shortcutCooldown = Math.max(0, kart.shortcutCooldown - dt);

  // Guaranteed single 360-degree spin recovery
  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    const progress = 1 - kart.spinTimer / kart.spinDuration;
    kart.spinAngle = progress * Math.PI * 2;
    if (kart.spinTimer <= 0) kart.spinAngle = 0;
  } else {
    kart.spinAngle = 0;
  }

  // Update Snapwire cable trade-off
  updateSnapwireForKart(track, kart, Boolean(control.hook) && !kart.finished, dt, events);
  for (const ev of events) {
    if (ev.type === 'cable_snap' && ev.kart === kart) {
      triggerSingleSpin(kart, 'cable_snap');
    }
  }

  // Active boost decay
  let activeBoost = 1.0;
  if (kart.boostTimer > 0) {
    kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    activeBoost = kart.boostMultiplier;
    if (kart.boostTimer <= 0) kart.boostMultiplier = 1.0;
  }
  if (kart.overwindTimer > 0) {
    activeBoost = Math.max(activeBoost, 1.38);
  }

  const shortcutInfo = getActiveShortcut(track, kart.s, kart.d);
  kart.onShortcut = Boolean(shortcutInfo);

  // Longitudinal speed integration
  const topSpeed = PHYSICS_CONSTANTS.baseTopSpeed * (kart.isPlayer ? 1.02 : kart.aiSkill) * activeBoost;
  if (kart.spinTimer > 0) {
    kart.speed = Math.max(12, kart.speed - 24 * dt);
  } else if (control.throttle > 0) {
    const accel = PHYSICS_CONSTANTS.accelRate * (activeBoost > 1.05 ? 1.65 : 1.0);
    if (kart.speed < topSpeed) {
      kart.speed = Math.min(topSpeed, kart.speed + accel * control.throttle * dt);
    } else {
      kart.speed = Math.max(topSpeed, kart.speed - 22 * dt);
    }
  } else if (control.brake > 0) {
    kart.speed = Math.max(0, kart.speed - PHYSICS_CONSTANTS.brakeRate * control.brake * dt);
  } else {
    kart.speed = Math.max(0, kart.speed - PHYSICS_CONSTANTS.coastDrag * dt);
  }

  // Lateral steering + intent-driven drift
  const steer = Math.max(-1, Math.min(1, control.steer || 0));
  kart.steerInput = steer;
  const wantsDrift = Math.abs(steer) > 0.55 && kart.speed > 34 && kart.spinTimer <= 0;
  if (wantsDrift) {
    kart.isDrifting = true;
    kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);
    const targetDrift = steer * 0.36;
    kart.driftAngle += (targetDrift - kart.driftAngle) * Math.min(1, dt * 8);
  } else {
    if (kart.isDrifting && kart.driftCharge > 0.65 && !kart.cable.active) {
      kart.boostTimer = Math.max(kart.boostTimer, 0.55);
      kart.boostMultiplier = Math.max(kart.boostMultiplier, 1.18);
      events.push({ type: 'drift_boost', kart });
    }
    kart.isDrifting = false;
    kart.driftCharge = Math.max(0, kart.driftCharge - dt * 2.5);
    if (!kart.cable.active) {
      kart.driftAngle += (steer * 0.14 - kart.driftAngle) * Math.min(1, dt * 10);
    }
  }

  // Steering force + gentle centrifugal drift on corners
  const speedFactor = Math.min(1, kart.speed / 28);
  const steerPower = PHYSICS_CONSTANTS.steerSpeed * (kart.isDrifting ? PHYSICS_CONSTANTS.driftSteerBonus : 1.0);
  const targetLat = steer * steerPower * speedFactor;
  kart.latVel += (targetLat - kart.latVel) * Math.min(1, dt * 9.5);

  // Subtle outward centrifugal pull on curved timber banks (countered by Snapwire!)
  if (!kart.cable.active && kart.speed > 20) {
    const spNow = trackToWorld(track, kart.s, 0, 0);
    const bankAssist = -spNow.bank * 9.5;
    kart.latVel += bankAssist * dt;
  }

  kart.d += kart.latVel * dt;

  // Shortcut entry & wall boundaries
  const maxD = track.halfWidth - 1.15;
  let minBound = -maxD;
  let maxBound = maxD;

  // Allow carving out onto an adjacent elevated timber shortcut deck
  for (const sc of track.shortcuts) {
    if (kart.s >= sc.startS - 8 && kart.s <= sc.endS + 8) {
      if (sc.offset < 0) minBound = Math.min(minBound, sc.offset - sc.width * 0.55);
      else maxBound = Math.max(maxBound, sc.offset + sc.width * 0.55);
    }
  }

  if (kart.d < minBound) {
    kart.d = minBound;
    kart.latVel = Math.max(0, kart.latVel * -0.3);
    kart.speed *= 0.985;
  } else if (kart.d > maxBound) {
    kart.d = maxBound;
    kart.latVel = Math.min(0, kart.latVel * -0.3);
    kart.speed *= 0.985;
  }

  // Vertical elevation (vault jumps + elevated shortcut decks)
  const floorY = shortcutInfo ? shortcutInfo.lift : 0;
  if (kart.y > floorY || kart.vy > 0) {
    kart.vy -= 28.0 * dt;
    kart.y += kart.vy * dt;
    if (kart.y <= floorY) {
      kart.y = floorY;
      kart.vy = 0;
    }
  } else {
    kart.y = floorY;
  }

  // Advance distance along track spline (inside line & shortcut gain effective progress!)
  const shortcutBonus = kart.onShortcut ? 1.14 : 1.0;
  const ds = kart.speed * shortcutBonus * dt;
  const prevS = kart.s;
  kart.s = wrapDistance(kart.s + ds, track.totalLength);
  kart.totalProgress += ds;

  // Detect lap crossing cleanly across s = 0
  if (prevS > track.totalLength * 0.78 && kart.s < track.totalLength * 0.22 && kart.totalProgress > track.totalLength * 0.5) {
    if (!kart.finished) {
      kart.lap += 1;
      events.push({ type: 'lap_cross', kart, lap: kart.lap });
      if (kart.lap > track.laps) {
        kart.lap = track.laps;
        kart.finished = true;
        kart.finishTime = raceTime;
        events.push({ type: 'race_finish', kart, time: raceTime });
      }
    }
  }
  kart.prevS = prevS;

  // Refresh world coordinates
  const wp = trackToWorld(track, kart.s, kart.d, kart.y);
  kart.worldX = wp.x;
  kart.worldY = wp.y;
  kart.worldZ = wp.z;
  kart.dirX = wp.dirX;
  kart.dirZ = wp.dirZ;
  kart.bank = wp.bank;
}

export function resolveKartCollisions(track, karts, events) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const ds = signedDeltaS(a.s, b.s, track.totalLength);
      if (Math.abs(ds) > 3.6) continue;
      const dd = b.d - a.d;
      if (Math.abs(dd) > 3.2) continue;
      const dy = Math.abs(b.y - a.y);
      if (dy > 2.0) continue;

      const dist = Math.hypot(ds, dd) || 0.01;
      const minDist = PHYSICS_CONSTANTS.kartRadius * 1.9;
      if (dist < minDist) {
        const push = (minDist - dist) * 0.55;
        const nx = dd / dist;
        a.d -= nx * push;
        b.d += nx * push;
        a.latVel -= nx * 4.5;
        b.latVel += nx * 4.5;
        events.push({ type: 'kart_bump', a, b });
      }
    }
  }
}

export function updateRaceStandings(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  for (let i = 0; i < sorted.length; i++) {
    sorted[i].rank = i + 1;
  }
  return sorted;
}
