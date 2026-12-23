// 6 readable comeback items weighted by race position, with telegraphed hazards
// and guaranteed single-spin hits.

import { signedDeltaS, trackToWorld, wrapDistance } from './tracks.js';
import { triggerSingleSpin } from './kartPhysics.js';

export const ITEM_CATALOG = {
  SHOCK_COIL: {
    id: 'SHOCK_COIL',
    name: 'Shock Coil',
    color: '#00E5FF',
    trim: '#D91E85',
    glyph: '⚡',
    kind: 'projectile',
  },
  ANCHOR_SNARE: {
    id: 'ANCHOR_SNARE',
    name: 'Anchor Snare',
    color: '#E5383B',
    trim: '#FFE033',
    glyph: '⚓',
    kind: 'trap',
  },
  SPRING_VAULT: {
    id: 'SPRING_VAULT',
    name: 'Spring Vault',
    color: '#FFE033',
    trim: '#FF6B00',
    glyph: '▲',
    kind: 'boost',
  },
  DRAFT_MAGNET: {
    id: 'DRAFT_MAGNET',
    name: 'Draft Magnet',
    color: '#26E0C8',
    trim: '#16304A',
    glyph: '🧲',
    kind: 'comeback',
  },
  OVERWIND_CORE: {
    id: 'OVERWIND_CORE',
    name: 'Overwind Core',
    color: '#FF9F1C',
    trim: '#FFFDF7',
    glyph: '★',
    kind: 'comeback',
  },
  OIL_SPLICE: {
    id: 'OIL_SPLICE',
    name: 'Oil Splice',
    color: '#2B2D42',
    trim: '#FFE033',
    glyph: '●',
    kind: 'trap',
  },
};

const FRONT_POOL = ['ANCHOR_SNARE', 'OIL_SPLICE', 'SHOCK_COIL', 'SPRING_VAULT'];
const MID_POOL = ['SHOCK_COIL', 'SPRING_VAULT', 'DRAFT_MAGNET', 'ANCHOR_SNARE'];
const BACK_POOL = ['OVERWIND_CORE', 'DRAFT_MAGNET', 'SPRING_VAULT', 'SHOCK_COIL'];

export function createItemWorld() {
  return {
    projectiles: [],
    hazards: [],
    tethers: [],
  };
}

export function rollComebackItem(rank, rng) {
  const pool = rank <= 2 ? FRONT_POOL : rank <= 5 ? MID_POOL : BACK_POOL;
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return pool[idx];
}

export function checkItemBoxPickups(track, karts, rng, dt, events) {
  for (const box of track.itemBoxes) {
    if (box.respawnTimer > 0) {
      box.respawnTimer = Math.max(0, box.respawnTimer - dt);
      continue;
    }
    for (const kart of karts) {
      if (kart.y > 2.2) continue;
      const ds = Math.abs(signedDeltaS(kart.s, box.s, track.totalLength));
      if (ds > 3.2) continue;
      if (Math.abs(kart.d - box.d) > 2.4) continue;

      box.respawnTimer = 4.2;
      if (!kart.heldItem) {
        kart.heldItem = rollComebackItem(kart.rank, rng);
        events.push({ type: 'item_pickup', kart, item: kart.heldItem, box });
      }
      break;
    }
  }
}

export function useHeldItem(track, itemWorld, kart, karts, events) {
  const itemId = kart.heldItem;
  if (!itemId || kart.spinTimer > 0) return false;
  kart.heldItem = null;

  if (itemId === 'SPRING_VAULT') {
    kart.boostTimer = Math.max(kart.boostTimer, 1.45);
    kart.boostMultiplier = Math.max(kart.boostMultiplier, 1.38);
    kart.vy = Math.max(kart.vy, 11.2);
    events.push({ type: 'item_vault', kart });
    return true;
  }

  if (itemId === 'OVERWIND_CORE') {
    kart.overwindTimer = Math.max(kart.overwindTimer, 2.6);
    kart.boostTimer = Math.max(kart.boostTimer, 2.2);
    kart.boostMultiplier = Math.max(kart.boostMultiplier, 1.42);
    events.push({ type: 'item_overwind', kart });
    return true;
  }

  if (itemId === 'DRAFT_MAGNET') {
    // Pull speed from the nearest rival ahead
    let target = null;
    let bestAhead = Infinity;
    for (const other of karts) {
      if (other === kart) continue;
      const ds = signedDeltaS(kart.s, other.s, track.totalLength);
      if (ds > 4 && ds < 90 && ds < bestAhead) {
        bestAhead = ds;
        target = other;
      }
    }
    kart.boostTimer = Math.max(kart.boostTimer, 1.65);
    kart.boostMultiplier = Math.max(kart.boostMultiplier, 1.36);
    if (target) {
      target.speed = Math.max(24, target.speed * 0.86);
      itemWorld.tethers.push({
        from: kart,
        to: target,
        timer: 0.75,
        color: ITEM_CATALOG.DRAFT_MAGNET.color,
      });
    }
    events.push({ type: 'item_magnet', kart, target });
    return true;
  }

  if (itemId === 'SHOCK_COIL') {
    const startS = wrapDistance(kart.s + 3.8, track.totalLength);
    const wp = trackToWorld(track, startS, kart.d, 0.9);
    itemWorld.projectiles.push({
      kind: 'SHOCK_COIL',
      owner: kart,
      s: startS,
      d: kart.d,
      latVel: kart.latVel * 0.25,
      speed: Math.max(96, kart.speed + 42),
      life: 3.4,
      worldX: wp.x,
      worldY: wp.y,
      worldZ: wp.z,
      color: ITEM_CATALOG.SHOCK_COIL.color,
      trim: ITEM_CATALOG.SHOCK_COIL.trim,
    });
    events.push({ type: 'item_fire', kart, item: itemId });
    return true;
  }

  if (itemId === 'ANCHOR_SNARE' || itemId === 'OIL_SPLICE') {
    const dropS = wrapDistance(kart.s - 4.2, track.totalLength);
    const wp = trackToWorld(track, dropS, kart.d, 0.25);
    itemWorld.hazards.push({
      kind: itemId,
      owner: kart,
      s: dropS,
      d: kart.d,
      radius: itemId === 'OIL_SPLICE' ? 2.5 : 2.1,
      life: 16.0,
      armDelay: 0.35,
      worldX: wp.x,
      worldY: wp.y,
      worldZ: wp.z,
      color: ITEM_CATALOG[itemId].color,
      trim: ITEM_CATALOG[itemId].trim,
    });
    events.push({ type: 'item_drop', kart, item: itemId });
    return true;
  }

  return false;
}

export function updateItemWorld(track, itemWorld, karts, dt, events) {
  // Update Shock Coil projectiles (homing gently when near a rival ahead, readable telegraph trail)
  for (let i = itemWorld.projectiles.length - 1; i >= 0; i--) {
    const p = itemWorld.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      itemWorld.projectiles.splice(i, 1);
      continue;
    }

    // Mild guidance toward nearest ahead kart within 35m so comeback hits feel crisp
    let nearestTarget = null;
    let bestAhead = 35;
    for (const k of karts) {
      if (k === p.owner || k.y > 2.2) continue;
      const ds = signedDeltaS(p.s, k.s, track.totalLength);
      if (ds > 0 && ds < bestAhead) {
        bestAhead = ds;
        nearestTarget = k;
      }
    }
    if (nearestTarget) {
      const dd = nearestTarget.d - p.d;
      p.latVel += Math.sign(dd) * Math.min(Math.abs(dd), 4.0) * 6.5 * dt;
    }

    p.s = wrapDistance(p.s + p.speed * dt, track.totalLength);
    p.d += p.latVel * dt;
    const edge = track.halfWidth - 1.0;
    if (p.d < -edge || p.d > edge) {
      p.d = Math.max(-edge, Math.min(edge, p.d));
      p.latVel *= -0.9;
    }

    const wp = trackToWorld(track, p.s, p.d, 0.9);
    p.worldX = wp.x;
    p.worldY = wp.y;
    p.worldZ = wp.z;

    let hit = false;
    for (const k of karts) {
      if (k === p.owner || k.y > 2.2) continue;
      const ds = Math.abs(signedDeltaS(p.s, k.s, track.totalLength));
      if (ds < 2.8 && Math.abs(p.d - k.d) < 2.4) {
        const spun = triggerSingleSpin(k, p.kind);
        events.push({ type: 'item_hit', target: k, owner: p.owner, kind: p.kind, spun });
        hit = true;
        break;
      }
    }
    if (hit) itemWorld.projectiles.splice(i, 1);
  }

  // Update dropped traps (Anchor Snare & Oil Splice)
  for (let i = itemWorld.hazards.length - 1; i >= 0; i--) {
    const h = itemWorld.hazards[i];
    h.life -= dt;
    if (h.armDelay > 0) h.armDelay = Math.max(0, h.armDelay - dt);
    if (h.life <= 0) {
      itemWorld.hazards.splice(i, 1);
      continue;
    }
    let triggered = false;
    for (const k of karts) {
      if (h.armDelay > 0 && k === h.owner) continue;
      if (k.y > 2.0) continue;
      const ds = Math.abs(signedDeltaS(h.s, k.s, track.totalLength));
      if (ds < h.radius && Math.abs(h.d - k.d) < h.radius) {
        const spun = triggerSingleSpin(k, h.kind);
        events.push({ type: 'item_hit', target: k, owner: h.owner, kind: h.kind, spun });
        triggered = true;
        break;
      }
    }
    if (triggered) itemWorld.hazards.splice(i, 1);
  }

  // Decay Draft Magnet beams
  for (let i = itemWorld.tethers.length - 1; i >= 0; i--) {
    itemWorld.tethers[i].timer -= dt;
    if (itemWorld.tethers[i].timer <= 0) itemWorld.tethers.splice(i, 1);
  }
}
