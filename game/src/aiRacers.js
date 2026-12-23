// Rival AI controller: racing line selection, apex pylon snapwire timing (including occasional
// greedy late snaps), shortcut hunting, and tactical comeback item deployment.

import { sampleAtDistance, signedDeltaS } from './tracks.js';
import { findNearestApexPylon } from './snapwire.js';

export function computeAiControl(track, kart, karts, itemWorld, dt, rng) {
  const player = karts[0];
  const lookAheadS = kart.s + 24;
  const ahead = sampleAtDistance(track.samples, track.totalLength, lookAheadS);

  // Target ideal inside racing line on bends
  let desiredD = kart.aiLaneBias;
  if (Math.abs(ahead.smoothCurvature) > 0.005) {
    const innerSign = ahead.smoothCurvature > 0 ? -1 : 1;
    desiredD = innerSign * (track.halfWidth * 0.56);
  }

  // Opportunistic shortcut hunting when carrying boost or aligned cleanly
  for (const sc of track.shortcuts) {
    const distToEntry = signedDeltaS(kart.s, sc.startS, track.totalLength);
    if (distToEntry > -35 && distToEntry < 34 && (kart.boostTimer > 0.2 || kart.index % 3 === 1)) {
      desiredD = sc.offset;
      break;
    }
  }

  // Steer toward nearby uncollected item capsule if slot empty
  if (!kart.heldItem) {
    for (const box of track.itemBoxes) {
      if (box.respawnTimer > 0) continue;
      const ds = signedDeltaS(kart.s, box.s, track.totalLength);
      if (ds > 4 && ds < 28 && Math.abs(box.d - kart.d) < 5.5) {
        desiredD = box.d;
        break;
      }
    }
  }

  // Dodge armed hazards ahead
  for (const h of itemWorld.hazards) {
    const ds = signedDeltaS(kart.s, h.s, track.totalLength);
    if (ds > 2 && ds < 22 && Math.abs(h.d - kart.d) < 3.4) {
      desiredD = h.d > 0 ? h.d - 4.2 : h.d + 4.2;
      break;
    }
  }

  const diffD = desiredD - kart.d;
  const steer = Math.max(-1, Math.min(1, diffD * 0.24));

  // Snapwire cable decision: latch near apex pylon, release in sweet spot (rarely over-hold!)
  let wantsHook = false;
  if (kart.cable.active) {
    const greedy = kart.index % 4 === 3;
    const releaseAt = greedy ? 0.94 : 0.68 + (kart.index % 3) * 0.06;
    wantsHook = kart.cable.tension < releaseAt;
  } else {
    const cand = findNearestApexPylon(track, kart);
    if (cand && cand.ds > 0 && cand.ds < 32 && kart.speed > 34) {
      wantsHook = true;
    }
  }

  // Gentle fair pacing so races remain close and player can win P1 with good lines
  let throttle = 1.0;
  if (player && !player.finished) {
    const gapToPlayer = kart.totalProgress - player.totalProgress;
    if (gapToPlayer > 72) throttle = 0.88;
    else if (gapToPlayer < -85) throttle = 1.05;
  }

  // Tactical item usage
  let useItem = false;
  if (kart.heldItem && kart.spinTimer <= 0) {
    if (kart.heldItem === 'SPRING_VAULT' || kart.heldItem === 'OVERWIND_CORE' || kart.heldItem === 'DRAFT_MAGNET') {
      useItem = rng() < dt * 1.4;
    } else if (kart.heldItem === 'SHOCK_COIL') {
      const targetAhead = karts.some((o) => {
        if (o === kart) return false;
        const ds = signedDeltaS(kart.s, o.s, track.totalLength);
        return ds > 6 && ds < 36 && Math.abs(o.d - kart.d) < 4.5;
      });
      useItem = targetAhead && rng() < dt * 3.0;
    } else {
      const rivalBehind = karts.some((o) => {
        if (o === kart) return false;
        const ds = signedDeltaS(o.s, kart.s, track.totalLength);
        return ds > 4 && ds < 22 && Math.abs(o.d - kart.d) < 3.6;
      });
      useItem = rivalBehind && rng() < dt * 2.5;
    }
  }

  return {
    throttle,
    brake: 0,
    steer,
    hook: wantsHook,
    useItem,
  };
}
