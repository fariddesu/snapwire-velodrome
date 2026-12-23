// Diegetic visual effects: cable tension sparks, tire smoke, persistent timber skidmarks,
// boost trails, single-spin shock rings, and finish confetti.

import { trackToWorld } from './tracks.js';
import { getCableColorHex } from './snapwire.js';

export function createEffectsState() {
  return {
    particles: [],
    skidmarks: [],
    rings: [],
  };
}

export function spawnSparkBurst(fx, x, y, z, color, count, rng, speedScale = 1.0) {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const spd = (4 + rng() * 11) * speedScale;
    fx.particles.push({
      kind: 'spark',
      x,
      y,
      z,
      vx: Math.cos(angle) * spd,
      vy: (3 + rng() * 9) * speedScale,
      vz: Math.sin(angle) * spd,
      life: 0.25 + rng() * 0.35,
      maxLife: 0.6,
      size: 4 + rng() * 6,
      color,
    });
  }
}

export function spawnTireSmoke(fx, x, y, z, color, rng) {
  fx.particles.push({
    kind: 'smoke',
    x,
    y: y + 0.35,
    z,
    vx: (rng() - 0.5) * 2.5,
    vy: 1.6 + rng() * 1.8,
    vz: (rng() - 0.5) * 2.5,
    life: 0.38 + rng() * 0.22,
    maxLife: 0.6,
    size: 7 + rng() * 7,
    color,
  });
}

export function spawnShockRing(fx, x, y, z, color, maxRadius = 4.5) {
  fx.rings.push({
    x,
    y,
    z,
    radius: 0.8,
    maxRadius,
    life: 0.45,
    maxLife: 0.45,
    color,
  });
}

export function spawnFinishConfetti(fx, x, y, z, count, rng) {
  const palette = ['#E5383B', '#FFE033', '#1D63D8', '#1BA664', '#FFFDF7', '#FF6B00'];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const spd = 4 + rng() * 12;
    fx.particles.push({
      kind: 'confetti',
      x: x + (rng() - 0.5) * 14,
      y: y + 3 + rng() * 7,
      z: z + (rng() - 0.5) * 8,
      vx: Math.cos(angle) * spd * 0.5,
      vy: 2 + rng() * 6,
      vz: Math.sin(angle) * spd * 0.5,
      life: 1.4 + rng() * 1.2,
      maxLife: 2.6,
      size: 6 + rng() * 5,
      color: palette[Math.floor(rng() * palette.length) % palette.length],
    });
  }
}

export function addSkidmark(fx, track, s, d, intensity = 0.7) {
  const wpL = trackToWorld(track, s, d - 0.85, 0.04);
  const wpR = trackToWorld(track, s, d + 0.85, 0.04);
  fx.skidmarks.push({
    s,
    d,
    lx: wpL.x, ly: wpL.y, lz: wpL.z,
    rx: wpR.x, ry: wpR.y, rz: wpR.z,
    alpha: Math.min(0.65, intensity),
  });
  if (fx.skidmarks.length > 420) {
    fx.skidmarks.shift();
  }
}

export function seedAccumulatedSkidmarks(fx, track, centerS, spanBefore, spanAfter) {
  for (let offset = -spanBefore; offset <= spanAfter; offset += 2.6) {
    const s = (centerS + offset + track.totalLength) % track.totalLength;
    const wave = Math.sin(offset * 0.12) * 1.4;
    addSkidmark(fx, track, s, -3.4 + wave * 0.4, 0.42);
  }
  for (let offset = -spanBefore; offset <= spanAfter; offset += 2.6) {
    const s = (centerS + offset + track.totalLength) % track.totalLength;
    const wave = Math.sin(offset * 0.12) * 1.2;
    addSkidmark(fx, track, s, 2.8 - wave * 0.35, 0.36);
  }
}

export function updateEffects(fx, track, karts, events, dt, rng) {
  // Emit continuous diegetic signals from karts
  for (const kart of karts) {
    if (kart.cable.active && kart.cable.pylon) {
      const col = getCableColorHex(kart.cable.tension);
      if (rng() < dt * (28 + kart.cable.tension * 45)) {
        spawnSparkBurst(
          fx,
          kart.cable.pylon.x,
          kart.cable.pylon.y + kart.cable.pylon.height * 0.78,
          kart.cable.pylon.z,
          col,
          2,
          rng,
          0.9 + kart.cable.tension * 0.6,
        );
      }
      if (rng() < dt * 26) {
        spawnSparkBurst(fx, kart.worldX, kart.worldY + 0.5, kart.worldZ, col, 1, rng, 0.65);
        addSkidmark(fx, track, kart.s, kart.d, 0.58);
      }
    } else if (kart.isDrifting && kart.speed > 34) {
      if (rng() < dt * 20) {
        spawnTireSmoke(fx, kart.worldX, kart.worldY, kart.worldZ, '#F7F3E9', rng);
        addSkidmark(fx, track, kart.s, kart.d, 0.48);
      }
    }

    if (kart.boostTimer > 0 && rng() < dt * 32) {
      spawnSparkBurst(fx, kart.worldX - kart.dirX * 1.4, kart.worldY + 0.55, kart.worldZ - kart.dirZ * 1.4, '#FFE033', 1, rng, 0.55);
    }
  }

  // Handle discrete gameplay events
  for (const ev of events) {
    if (ev.type === 'hook_latch') {
      spawnShockRing(fx, ev.pylon.x, ev.pylon.y + ev.pylon.height * 0.78, ev.pylon.z, '#FFE033', 5.2);
    } else if (ev.type === 'sling_release') {
      spawnSparkBurst(fx, ev.kart.worldX, ev.kart.worldY + 0.8, ev.kart.worldZ, '#FF6B00', 14, rng, 1.25);
      spawnShockRing(fx, ev.kart.worldX, ev.kart.worldY + 0.6, ev.kart.worldZ, '#FFE033', 6.0);
    } else if (ev.type === 'cable_snap') {
      spawnSparkBurst(fx, ev.kart.worldX, ev.kart.worldY + 1.0, ev.kart.worldZ, '#FF1E27', 20, rng, 1.5);
      spawnSparkBurst(fx, ev.pylon.x, ev.pylon.y + ev.pylon.height * 0.78, ev.pylon.z, '#FF1E27', 16, rng, 1.3);
      spawnShockRing(fx, ev.kart.worldX, ev.kart.worldY + 0.8, ev.kart.worldZ, '#FF1E27', 6.5);
    } else if (ev.type === 'item_hit' && ev.spun) {
      spawnSparkBurst(fx, ev.target.worldX, ev.target.worldY + 1.0, ev.target.worldZ, '#00E5FF', 16, rng, 1.2);
      spawnShockRing(fx, ev.target.worldX, ev.target.worldY + 0.9, ev.target.worldZ, '#D91E85', 5.5);
    } else if (ev.type === 'race_finish' && ev.kart.isPlayer) {
      spawnFinishConfetti(fx, ev.kart.worldX, ev.kart.worldY, ev.kart.worldZ, 48, rng);
    }
  }

  // Integrate particles
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const p = fx.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      fx.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.kind === 'spark') p.vy -= 18 * dt;
    else if (p.kind === 'confetti') p.vy -= 4.2 * dt;
  }

  for (let i = fx.rings.length - 1; i >= 0; i--) {
    const r = fx.rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      fx.rings.splice(i, 1);
      continue;
    }
    const t = 1 - r.life / r.maxLife;
    r.radius = 0.8 + t * (r.maxRadius - 0.8);
  }
}
