// Core SNAPWIRE trade-off mechanic:
// Hold Space / Left-Click near a red apex pylon to fire a spring cable, carving the inside line
// and winding sling boost. Release in the orange sweet spot to launch; hold past 1.00 and the
// cable snaps, spinning the kart exactly once.

import { signedDeltaS } from './tracks.js';

export const SNAPWIRE_CONFIG = {
  hookRange: 52,
  minAheadS: -28,
  maxAheadS: 44,
  chargeRate: 0.98,
  sweetSpotMin: 0.42,
  warningThreshold: 0.78,
  snapThreshold: 1.0,
  pullStrength: 18.5,
  minBoostPower: 0.35,
  maxBoostDuration: 1.75,
  snapCooldown: 0.9,
};

export function findNearestApexPylon(track, kart) {
  let best = null;
  let bestScore = Infinity;

  for (const pylon of track.pylons) {
    const ds = signedDeltaS(kart.s, pylon.s, track.totalLength);
    if (ds < SNAPWIRE_CONFIG.minAheadS || ds > SNAPWIRE_CONFIG.maxAheadS) continue;
    const dx = pylon.x - kart.worldX;
    const dz = pylon.z - kart.worldZ;
    const dist = Math.hypot(dx, dz);
    if (dist > SNAPWIRE_CONFIG.hookRange) continue;
    const score = dist - Math.max(0, ds) * 0.25;
    if (score < bestScore) {
      bestScore = score;
      best = { pylon, dist, ds };
    }
  }
  return best;
}

export function updateSnapwireForKart(track, kart, wantsHook, dt, events) {
  if (kart.snapCooldown > 0) {
    kart.snapCooldown = Math.max(0, kart.snapCooldown - dt);
  }

  // Cannot hold cable while spinning out
  if (kart.spinTimer > 0) {
    if (kart.cable.active) {
      kart.cable.active = false;
      kart.cable.pylon = null;
      kart.cable.tension = 0;
    }
    return;
  }

  const candidate = findNearestApexPylon(track, kart);
  kart.nearestPylon = candidate ? candidate.pylon : null;

  // Attempt to latch onto an apex pylon
  if (wantsHook && !kart.cable.active && kart.snapCooldown <= 0 && candidate) {
    kart.cable.active = true;
    kart.cable.pylon = candidate.pylon;
    kart.cable.tension = 0.08;
    kart.cable.pulse = 0;
    kart.cable.snappedFlash = 0;
    events.push({ type: 'hook_latch', kart, pylon: candidate.pylon });
  }

  if (!kart.cable.active) {
    if (kart.cable.snappedFlash > 0) {
      kart.cable.snappedFlash = Math.max(0, kart.cable.snappedFlash - dt);
    }
    return;
  }

  const pylon = kart.cable.pylon;
  const ds = signedDeltaS(kart.s, pylon.s, track.totalLength);
  const dist = Math.hypot(pylon.x - kart.worldX, pylon.z - kart.worldZ);

  // If the player releases the button, convert stored cable tension into sling boost!
  if (!wantsHook || ds < -24 || dist > SNAPWIRE_CONFIG.hookRange * 1.25) {
    const releasedTension = kart.cable.tension;
    kart.cable.active = false;
    kart.cable.pylon = null;
    kart.cable.tension = 0;

    if (releasedTension >= SNAPWIRE_CONFIG.sweetSpotMin) {
      const quality = Math.min(1, (releasedTension - SNAPWIRE_CONFIG.sweetSpotMin) / (1 - SNAPWIRE_CONFIG.sweetSpotMin));
      const boostDur = 0.75 + quality * (SNAPWIRE_CONFIG.maxBoostDuration - 0.75);
      const boostStrength = 1.28 + quality * 0.24;
      kart.boostTimer = Math.max(kart.boostTimer, boostDur);
      kart.boostMultiplier = Math.max(kart.boostMultiplier, boostStrength);
      kart.slingCount += 1;
      events.push({ type: 'sling_release', kart, pylon, quality, tension: releasedTension });
    } else if (releasedTension >= 0.2) {
      kart.boostTimer = Math.max(kart.boostTimer, 0.42);
      kart.boostMultiplier = Math.max(kart.boostMultiplier, 1.16);
      events.push({ type: 'sling_small', kart, pylon, tension: releasedTension });
    }
    return;
  }

  // Cable is actively taut: wind tension and whip kart inward toward apex
  const speedRatio = Math.max(0.55, kart.speed / 58);
  const chargeDelta = SNAPWIRE_CONFIG.chargeRate * speedRatio * dt;
  // Overwind item protects from snapping while keeping boost charging
  const overwindShield = kart.overwindTimer > 0;
  kart.cable.tension += overwindShield ? chargeDelta * 0.65 : chargeDelta;
  kart.cable.pulse += dt * (8 + kart.cable.tension * 18);

  // Centripetal inward pull toward pylon side (tightening the cornering arc)
  const targetOffset = pylon.side * (track.halfWidth * 0.68);
  const latDiff = targetOffset - kart.d;
  kart.latVel += Math.sign(latDiff) * Math.min(Math.abs(latDiff), 5.0) * SNAPWIRE_CONFIG.pullStrength * 0.14 * dt;

  // Hold apex speed strongly while whipping around the bend
  kart.speed += 11.5 * dt;
  kart.driftAngle = pylon.side * (0.28 + kart.cable.tension * 0.24);

  // Overload snap check: holding past 1.0 snaps the wire and spins kart exactly once!
  if (kart.cable.tension >= SNAPWIRE_CONFIG.snapThreshold) {
    if (overwindShield) {
      kart.cable.tension = 0.94;
      return;
    }
    kart.cable.active = false;
    kart.cable.pylon = null;
    kart.cable.tension = 0;
    kart.cable.snappedFlash = 0.55;
    kart.snapCooldown = SNAPWIRE_CONFIG.snapCooldown;
    kart.snapCount += 1;
    events.push({ type: 'cable_snap', kart, pylon });
  }
}

export function getCableColorHex(tension) {
  if (tension >= SNAPWIRE_CONFIG.warningThreshold) return '#FF1E27';
  if (tension >= SNAPWIRE_CONFIG.sweetSpotMin) return '#FF6B00';
  return '#FFE033';
}
