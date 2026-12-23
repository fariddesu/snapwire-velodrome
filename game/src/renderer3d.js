// True 3D perspective cel-shaded Bauhaus Timber Velodrome renderer (1280x800).
// High figure-ground contrast, thick ink outlines, banked timber planks, red-white apex pylons,
// taut multi-layer snapwire cables, elevated plank shortcuts, checkered gantry, and 8 distinct karts.

import { sampleAtDistance, signedDeltaS, trackToWorld, wrapDistance } from './tracks.js';
import { getCableColorHex, SNAPWIRE_CONFIG } from './snapwire.js';

const INK = '#141923';

export function buildChaseCamera(track, focusKart, override = null) {
  if (override) return override;

  const camDist = 11.2 + Math.min(2.8, focusKart.speed * 0.032) + (focusKart.boostTimer > 0 ? 1.4 : 0);
  const camS = wrapDistance(focusKart.s - camDist, track.totalLength);
  const camD = focusKart.d * 0.74;
  const camBase = trackToWorld(track, camS, camD, 4.9 + focusKart.y * 0.55);

  const lookS = wrapDistance(focusKart.s + 26, track.totalLength);
  const lookD = focusKart.d * 0.35 + (focusKart.cable.active && focusKart.cable.pylon ? focusKart.cable.pylon.side * 3.8 : 0);
  const lookBase = trackToWorld(track, lookS, lookD, 1.5 + focusKart.y * 0.35);

  const fx = lookBase.x - camBase.x;
  const fy = lookBase.y - camBase.y;
  const fz = lookBase.z - camBase.z;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  const fwdX = fx / fLen;
  const fwdY = fy / fLen;
  const fwdZ = fz / fLen;

  // World up tilted slightly by banking + snapwire lean for kinetic feel
  const tilt = (focusKart.bank || 0) * 0.35 + (focusKart.cable.active ? -focusKart.cable.pylon.side * 0.06 : 0);
  const rawUpX = Math.sin(tilt);
  const rawUpY = Math.cos(tilt);
  const rawUpZ = 0;

  // right = normalize(cross(up, fwd)) so +X goes screen right
  let rx = rawUpY * fwdZ - rawUpZ * fwdY;
  let ry = rawUpZ * fwdX - rawUpX * fwdZ;
  let rz = rawUpX * fwdY - rawUpY * fwdX;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen; ry /= rLen; rz /= rLen;

  // orthogonal up = cross(fwd, right)
  const ux = fwdY * rz - fwdZ * ry;
  const uy = fwdZ * rx - fwdX * rz;
  const uz = fwdX * ry - fwdY * rx;

  return {
    x: camBase.x,
    y: camBase.y,
    z: camBase.z,
    s: camS,
    fwdX, fwdY, fwdZ,
    rightX: rx, rightY: ry, rightZ: rz,
    upX: ux, upY: uy, upZ: uz,
    focal: 780,
    horizonY: 292,
  };
}

export function buildCameraFromVectors(pos, lookAt, sRef, roll = 0, focal = 780) {
  const fx = lookAt.x - pos.x;
  const fy = lookAt.y - pos.y;
  const fz = lookAt.z - pos.z;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  const fwdX = fx / fLen;
  const fwdY = fy / fLen;
  const fwdZ = fz / fLen;

  const up0x = Math.sin(roll);
  const up0y = Math.cos(roll);
  const up0z = 0;

  let rx = up0y * fwdZ - up0z * fwdY;
  let ry = up0z * fwdX - up0x * fwdZ;
  let rz = up0x * fwdY - up0y * fwdX;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen; ry /= rLen; rz /= rLen;

  const ux = fwdY * rz - fwdZ * ry;
  const uy = fwdZ * rx - fwdX * rz;
  const uz = fwdX * ry - fwdY * rx;

  return {
    x: pos.x, y: pos.y, z: pos.z,
    s: sRef,
    fwdX, fwdY, fwdZ,
    rightX: rx, rightY: ry, rightZ: rz,
    upX: ux, upY: uy, upZ: uz,
    focal,
    horizonY: 286,
  };
}

export function projectPoint(cam, wx, wy, wz, width, height) {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const dz = wz - cam.z;
  const cz = dx * cam.fwdX + dy * cam.fwdY + dz * cam.fwdZ;
  if (cz <= 0.6) return null;
  const cx = dx * cam.rightX + dy * cam.rightY + dz * cam.rightZ;
  const cy = dx * cam.upX + dy * cam.upY + dz * cam.upZ;
  const scale = cam.focal / cz;
  return {
    sx: width * 0.5 + cx * scale,
    sy: height * 0.44 - cy * scale,
    depth: cz,
    scale,
  };
}

function fillQuad(ctx, a, b, c, d, fill, stroke = null, lineWidth = 1.5) {
  if (!a || !b || !c || !d) return;
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.lineTo(c.sx, c.sy);
  ctx.lineTo(d.sx, d.sy);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawSkyAndStadiumBackdrop(ctx, track, cam, width, height) {
  // Bright Bauhaus daylight sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.56);
  skyGrad.addColorStop(0, track.skyTop);
  skyGrad.addColorStop(0.68, track.skyHorizon);
  skyGrad.addColorStop(1, '#E7F6F9');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height * 0.56);

  // Lower infield sunlit lawn / cream concourse floor
  const groundGrad = ctx.createLinearGradient(0, height * 0.42, 0, height);
  groundGrad.addColorStop(0, '#58A878');
  groundGrad.addColorStop(0.45, '#3E8C63');
  groundGrad.addColorStop(1, '#295F4B');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, height * 0.42, width, height * 0.58);

  // Crisp Bauhaus graphic clouds + velodrome canopy ribs shifting with camera yaw
  const yaw = Math.atan2(cam.fwdX, cam.fwdZ);
  const shift = ((yaw / (Math.PI * 2)) * width * 1.6) % width;

  // Graphic sunlight disc
  const sunX = ((width * 0.78 - shift * 0.35) % (width + 200) + width + 200) % (width + 200) - 100;
  ctx.save();
  ctx.fillStyle = '#FFF5C2';
  ctx.beginPath();
  ctx.arc(sunX, 134, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFE033';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Distant Bauhaus stadium roofline & triangular timber-canopy trusses along horizon
  const horY = height * 0.44;
  ctx.save();
  ctx.fillStyle = '#1B4965';
  ctx.fillRect(0, horY - 46, width, 48);

  const archSpan = 160;
  const offset = ((shift * 0.7) % archSpan + archSpan) % archSpan;
  for (let x = -archSpan; x < width + archSpan; x += archSpan) {
    const ax = x - offset;
    // Cream velodrome roof arch
    ctx.fillStyle = track.canopyColor;
    ctx.beginPath();
    ctx.moveTo(ax, horY - 42);
    ctx.quadraticCurveTo(ax + archSpan * 0.5, horY - 108, ax + archSpan, horY - 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Primary color pennant above each arch peak
    ctx.fillStyle = (Math.round(x / archSpan) % 2 === 0) ? '#E5383B' : '#FFE033';
    ctx.beginPath();
    ctx.moveTo(ax + archSpan * 0.5, horY - 76);
    ctx.lineTo(ax + archSpan * 0.5, horY - 112);
    ctx.lineTo(ax + archSpan * 0.5 + 28, horY - 101);
    ctx.lineTo(ax + archSpan * 0.5, horY - 90);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crowd colour bands in grandstand
    ctx.fillStyle = '#E5383B';
    ctx.fillRect(ax + 12, horY - 34, 34, 8);
    ctx.fillStyle = '#FFE033';
    ctx.fillRect(ax + 54, horY - 34, 38, 8);
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(ax + 100, horY - 34, 42, 8);
    ctx.fillStyle = '#1D63D8';
    ctx.fillRect(ax + 24, horY - 22, 50, 7);
    ctx.fillStyle = '#FF6B00';
    ctx.fillRect(ax + 84, horY - 22, 52, 7);
  }
  ctx.restore();
}

function drawTimberRoadAndShortcuts(ctx, track, cam, fx, width, height) {
  const segStep = 3.2;
  const segCount = 74;
  const startS = cam.s + 1.4;
  const halfW = track.halfWidth;
  const kerbW = 1.65;
  const wallH = 1.95;

  // Draw from farthest segment to nearest for clean occlusion
  for (let i = segCount - 1; i >= 0; i--) {
    const s0 = wrapDistance(startS + i * segStep, track.totalLength);
    const s1 = wrapDistance(startS + (i + 1) * segStep, track.totalLength);
    const plankParity = Math.floor(s0 / segStep) % 2;

    const p0L = trackToWorld(track, s0, -halfW, 0);
    const p0R = trackToWorld(track, s0, halfW, 0);
    const p1L = trackToWorld(track, s1, -halfW, 0);
    const p1R = trackToWorld(track, s1, halfW, 0);

    const s0L = projectPoint(cam, p0L.x, p0L.y, p0L.z, width, height);
    const s0R = projectPoint(cam, p0R.x, p0R.y, p0R.z, width, height);
    const s1L = projectPoint(cam, p1L.x, p1L.y, p1L.z, width, height);
    const s1R = projectPoint(cam, p1R.x, p1R.y, p1R.z, width, height);
    if (!s0L || !s0R || !s1L || !s1R) continue;

    // Outer deep-navy timber support apron (clear track edges for Criterion #4)
    const p0OL = trackToWorld(track, s0, -(halfW + kerbW + 1.4), -0.4);
    const p0OR = trackToWorld(track, s0, (halfW + kerbW + 1.4), -0.4);
    const p1OL = trackToWorld(track, s1, -(halfW + kerbW + 1.4), -0.4);
    const p1OR = trackToWorld(track, s1, (halfW + kerbW + 1.4), -0.4);
    fillQuad(
      ctx,
      projectPoint(cam, p0OL.x, p0OL.y, p0OL.z, width, height),
      s0L, s1L,
      projectPoint(cam, p1OL.x, p1OL.y, p1OL.z, width, height),
      '#16304A',
    );
    fillQuad(
      ctx,
      s0R,
      projectPoint(cam, p0OR.x, p0OR.y, p0OR.z, width, height),
      projectPoint(cam, p1OR.x, p1OR.y, p1OR.z, width, height),
      s1R,
      '#16304A',
    );

    // Main sunlit honey-pine velodrome plank surface
    const plankFill = plankParity === 0 ? track.plankLight : track.plankDark;
    fillQuad(ctx, s0L, s0R, s1R, s1L, plankFill, '#B97822', 0.8);

    // Crisp racing lane guidelines (white bauhaus timber velodrome lines)
    for (const laneFrac of [-0.55, 0, 0.55]) {
      if (laneFrac === 0 && plankParity === 1) continue;
      const dA = laneFrac * halfW - 0.16;
      const dB = laneFrac * halfW + 0.16;
      const q0a = trackToWorld(track, s0, dA, 0.03);
      const q0b = trackToWorld(track, s0, dB, 0.03);
      const q1b = trackToWorld(track, s1, dB, 0.03);
      const q1a = trackToWorld(track, s1, dA, 0.03);
      fillQuad(
        ctx,
        projectPoint(cam, q0a.x, q0a.y, q0a.z, width, height),
        projectPoint(cam, q0b.x, q0b.y, q0b.z, width, height),
        projectPoint(cam, q1b.x, q1b.y, q1b.z, width, height),
        projectPoint(cam, q1a.x, q1a.y, q1a.z, width, height),
        laneFrac === 0 ? '#FFFDF7' : 'rgba(255,253,247,0.72)',
      );
    }

    // High-contrast red & white kerbs along both track edges
    const kerbColor = plankParity === 0 ? '#E5383B' : '#FFFDF7';
    const k0L = trackToWorld(track, s0, -(halfW + kerbW), 0.12);
    const k1L = trackToWorld(track, s1, -(halfW + kerbW), 0.12);
    const k0R = trackToWorld(track, s0, halfW + kerbW, 0.12);
    const k1R = trackToWorld(track, s1, halfW + kerbW, 0.12);
    fillQuad(
      ctx,
      projectPoint(cam, k0L.x, k0L.y, k0L.z, width, height),
      s0L, s1L,
      projectPoint(cam, k1L.x, k1L.y, k1L.z, width, height),
      kerbColor, INK, 1.2,
    );
    fillQuad(
      ctx,
      s0R,
      projectPoint(cam, k0R.x, k0R.y, k0R.z, width, height),
      projectPoint(cam, k1R.x, k1R.y, k1R.z, width, height),
      s1R,
      kerbColor, INK, 1.2,
    );

    // Low outer velodrome barrier walls with crisp dark ink top-rail
    const w0L = trackToWorld(track, s0, -(halfW + kerbW), wallH);
    const w1L = trackToWorld(track, s1, -(halfW + kerbW), wallH);
    const w0R = trackToWorld(track, s0, halfW + kerbW, wallH);
    const w1R = trackToWorld(track, s1, halfW + kerbW, wallH);
    const wallFill = plankParity === 0 ? '#F7F3E9' : '#D9E4EC';
    fillQuad(
      ctx,
      projectPoint(cam, k0L.x, k0L.y, k0L.z, width, height),
      projectPoint(cam, w0L.x, w0L.y, w0L.z, width, height),
      projectPoint(cam, w1L.x, w1L.y, w1L.z, width, height),
      projectPoint(cam, k1L.x, k1L.y, k1L.z, width, height),
      wallFill, INK, 1.1,
    );
    fillQuad(
      ctx,
      projectPoint(cam, k0R.x, k0R.y, k0R.z, width, height),
      projectPoint(cam, w0R.x, w0R.y, w0R.z, width, height),
      projectPoint(cam, w1R.x, w1R.y, w1R.z, width, height),
      projectPoint(cam, k1R.x, k1R.y, k1R.z, width, height),
      wallFill, INK, 1.1,
    );

    // Checkered start/finish stripe directly on the planks near s = 0
    const distFromStart = Math.abs(signedDeltaS(s0, 0, track.totalLength));
    if (distFromStart < segStep * 1.45) {
      const cols = 8;
      for (let c = 0; c < cols; c++) {
        const d0 = -halfW + (c / cols) * track.trackWidth;
        const d1 = -halfW + ((c + 1) / cols) * track.trackWidth;
        const a0 = trackToWorld(track, s0, d0, 0.05);
        const a1 = trackToWorld(track, s0, d1, 0.05);
        const b1 = trackToWorld(track, s1, d1, 0.05);
        const b0 = trackToWorld(track, s1, d0, 0.05);
        const fill = (c + plankParity) % 2 === 0 ? '#FFFDF7' : INK;
        fillQuad(
          ctx,
          projectPoint(cam, a0.x, a0.y, a0.z, width, height),
          projectPoint(cam, a1.x, a1.y, a1.z, width, height),
          projectPoint(cam, b1.x, b1.y, b1.z, width, height),
          projectPoint(cam, b0.x, b0.y, b0.z, width, height),
          fill,
        );
      }
    }

    // Elevated Timber Shortcut Deck rendering when segment overlaps a shortcut
    for (const sc of track.shortcuts) {
      if (s0 >= sc.startS && s0 <= sc.endS) {
        const p0 = (s0 - sc.startS) / Math.max(1, sc.endS - sc.startS);
        const p1 = Math.min(1, (s1 - sc.startS) / Math.max(1, sc.endS - sc.startS));
        const y0 = Math.sin(p0 * Math.PI) * sc.elevation + 0.12;
        const y1 = Math.sin(p1 * Math.PI) * sc.elevation + 0.12;
        const hw = sc.width * 0.5;
        const sc0L = trackToWorld(track, s0, sc.offset - hw, y0);
        const sc0R = trackToWorld(track, s0, sc.offset + hw, y0);
        const sc1L = trackToWorld(track, s1, sc.offset - hw, y1);
        const sc1R = trackToWorld(track, s1, sc.offset + hw, y1);
        const deckColor = plankParity === 0 ? '#FFCE3A' : '#F4A226';
        fillQuad(
          ctx,
          projectPoint(cam, sc0L.x, sc0L.y, sc0L.z, width, height),
          projectPoint(cam, sc0R.x, sc0R.y, sc0R.z, width, height),
          projectPoint(cam, sc1R.x, sc1R.y, sc1R.z, width, height),
          projectPoint(cam, sc1L.x, sc1L.y, sc1L.z, width, height),
          deckColor, INK, 1.8,
        );
        // Cyan boost chevron inside shortcut deck
        if (plankParity === 0) {
          const m0L = trackToWorld(track, s0, sc.offset - hw * 0.45, y0 + 0.04);
          const m0R = trackToWorld(track, s0, sc.offset + hw * 0.45, y0 + 0.04);
          const m1C = trackToWorld(track, s1, sc.offset, y1 + 0.04);
          const pm0L = projectPoint(cam, m0L.x, m0L.y, m0L.z, width, height);
          const pm0R = projectPoint(cam, m0R.x, m0R.y, m0R.z, width, height);
          const pm1C = projectPoint(cam, m1C.x, m1C.y, m1C.z, width, height);
          if (pm0L && pm0R && pm1C) {
            ctx.beginPath();
            ctx.moveTo(pm0L.sx, pm0L.sy);
            ctx.lineTo(pm1C.sx, pm1C.sy);
            ctx.lineTo(pm0R.sx, pm0R.sy);
            ctx.strokeStyle = '#00E5FF';
            ctx.lineWidth = Math.max(2, pm1C.scale * 0.25);
            ctx.stroke();
          }
        }
      }
    }
  }

  // Persistent tire skidmarks drawn directly on top of planks (only link adjacent points in same track)
  ctx.save();
  for (let i = 1; i < fx.skidmarks.length; i++) {
    const prev = fx.skidmarks[i - 1];
    const curr = fx.skidmarks[i];
    if (Math.abs(signedDeltaS(prev.s, curr.s, track.totalLength)) > 5.5) continue;
    if (Math.abs(prev.d - curr.d) > 1.8) continue;
    const pL0 = projectPoint(cam, prev.lx, prev.ly, prev.lz, width, height);
    const pL1 = projectPoint(cam, curr.lx, curr.ly, curr.lz, width, height);
    const pR0 = projectPoint(cam, prev.rx, prev.ry, prev.rz, width, height);
    const pR1 = projectPoint(cam, curr.rx, curr.ry, curr.rz, width, height);
    if (!pL0 || !pL1 || pL0.depth > 165) continue;
    ctx.strokeStyle = `rgba(38, 26, 16, ${curr.alpha * 0.65})`;
    ctx.lineWidth = Math.max(1.5, Math.min(7, pL0.scale * 0.16));
    ctx.beginPath();
    ctx.moveTo(pL0.sx, pL0.sy);
    ctx.lineTo(pL1.sx, pL1.sy);
    ctx.stroke();
    if (pR0 && pR1) {
      ctx.beginPath();
      ctx.moveTo(pR0.sx, pR0.sy);
      ctx.lineTo(pR1.sx, pR1.sy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawStartFinishGantry(ctx, track, cam, state, width, height) {
  const ds = signedDeltaS(cam.s, 0, track.totalLength);
  if (ds < 1.5 || ds > 180) return;

  const halfW = track.halfWidth + 2.4;
  const h = 11.2;
  const baseL = trackToWorld(track, 0, -halfW, 0);
  const topL = trackToWorld(track, 0, -halfW, h);
  const baseR = trackToWorld(track, 0, halfW, 0);
  const topR = trackToWorld(track, 0, halfW, h);
  const bannerBotL = trackToWorld(track, 0, -halfW, h - 3.0);
  const bannerBotR = trackToWorld(track, 0, halfW, h - 3.0);

  const pBL = projectPoint(cam, baseL.x, baseL.y, baseL.z, width, height);
  const pTL = projectPoint(cam, topL.x, topL.y, topL.z, width, height);
  const pBR = projectPoint(cam, baseR.x, baseR.y, baseR.z, width, height);
  const pTR = projectPoint(cam, topR.x, topR.y, topR.z, width, height);
  const pBBL = projectPoint(cam, bannerBotL.x, bannerBotL.y, bannerBotL.z, width, height);
  const pBBR = projectPoint(cam, bannerBotR.x, bannerBotR.y, bannerBotR.z, width, height);
  if (!pBL || !pTL || !pBR || !pTR || !pBBL || !pBBR) return;

  // Steel gantry towers
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(4, pBL.scale * 1.15);
  ctx.beginPath();
  ctx.moveTo(pBL.sx, pBL.sy); ctx.lineTo(pTL.sx, pTL.sy);
  ctx.moveTo(pBR.sx, pBR.sy); ctx.lineTo(pTR.sx, pTR.sy);
  ctx.stroke();

  ctx.strokeStyle = '#16304A';
  ctx.lineWidth = Math.max(2, pBL.scale * 0.72);
  ctx.beginPath();
  ctx.moveTo(pBL.sx, pBL.sy); ctx.lineTo(pTL.sx, pTL.sy);
  ctx.moveTo(pBR.sx, pBR.sy); ctx.lineTo(pTR.sx, pTR.sy);
  ctx.stroke();

  // Checkered banner beam
  fillQuad(ctx, pTL, pTR, pBBR, pBBL, '#FFFDF7', INK, 3);
  const squares = 10;
  for (let i = 0; i < squares; i++) {
    const t0 = i / squares;
    const t1 = (i + 1) / squares;
    const x0Top = pTL.sx + (pTR.sx - pTL.sx) * t0;
    const y0Top = pTL.sy + (pTR.sy - pTL.sy) * t0;
    const x1Top = pTL.sx + (pTR.sx - pTL.sx) * t1;
    const y1Top = pTL.sy + (pTR.sy - pTL.sy) * t1;
    const x0Bot = pBBL.sx + (pBBR.sx - pBBL.sx) * t0;
    const y0Bot = pBBL.sy + (pBBR.sy - pBBL.sy) * t0;
    const x1Bot = pBBL.sx + (pBBR.sx - pBBL.sx) * t1;
    const y1Bot = pBBL.sy + (pBBR.sy - pBBL.sy) * t1;

    ctx.fillStyle = i % 2 === 0 ? INK : '#E5383B';
    ctx.beginPath();
    ctx.moveTo(x0Top, y0Top);
    ctx.lineTo(x1Top, y1Top);
    ctx.lineTo((x1Top + x1Bot) * 0.5, (y1Top + y1Bot) * 0.5);
    ctx.lineTo((x0Top + x0Bot) * 0.5, (y0Top + y0Bot) * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Bold SNAPWIRE or FINISH header on gantry beam
  const midX = (pTL.sx + pTR.sx + pBBL.sx + pBBR.sx) * 0.25;
  const midY = (pTL.sy + pTR.sy + pBBL.sy + pBBR.sy) * 0.25;
  const fontSize = Math.max(12, Math.min(44, Math.hypot(pTR.sx - pTL.sx, pTR.sy - pTL.sy) * 0.082));
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(midX - fontSize * 3.1, midY - fontSize * 0.56, fontSize * 6.2, fontSize * 1.15);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(midX - fontSize * 3.1, midY - fontSize * 0.56, fontSize * 6.2, fontSize * 1.15);
  ctx.fillStyle = state.isFinishShot || state.playerFinished ? '#E5383B' : '#141923';
  ctx.font = `900 ${Math.round(fontSize)}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.isFinishShot || state.playerFinished ? 'FINISH' : 'SNAPWIRE', midX, midY + 1);

  // Start grid traffic lights (green GO lamps on grid launch!)
  if (state.showStartLights) {
    const lampR = Math.max(5, fontSize * 0.32);
    const ly = midY + fontSize * 1.05;
    for (let l = -1.5; l <= 1.5; l += 1) {
      const lx = midX + l * lampR * 2.8;
      ctx.beginPath();
      ctx.arc(lx, ly, lampR, 0, Math.PI * 2);
      ctx.fillStyle = state.countdownPhase === 'GO' ? '#25E068' : '#E5383B';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawApexPylon(ctx, pylon, cam, activePlayerCable, width, height) {
  const base = projectPoint(cam, pylon.x, pylon.y, pylon.z, width, height);
  const top = projectPoint(cam, pylon.x, pylon.y + pylon.height, pylon.z, width, height);
  if (!base || !top || base.depth > 210) return;

  const isHooked = activePlayerCable && activePlayerCable.active && activePlayerCable.pylon === pylon;
  const radius = Math.max(5, base.scale * 1.15);

  ctx.save();
  // Ground hook radius ring (diegetic range signal)
  ctx.beginPath();
  ctx.ellipse(base.sx, base.sy, radius * 3.1, radius * 0.95, 0, 0, Math.PI * 2);
  ctx.strokeStyle = isHooked ? getCableColorHex(activePlayerCable.tension) : 'rgba(229, 56, 59, 0.72)';
  ctx.lineWidth = isHooked ? 4.5 : 2.5;
  ctx.stroke();

  // Striped red-and-white vertical pylon body (5 bold stripes)
  const stripes = 5;
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    const y0 = base.sy + (top.sy - base.sy) * t0;
    const y1 = base.sy + (top.sy - base.sy) * t1;
    const x0 = base.sx + (top.sx - base.sx) * t0;
    const x1 = base.sx + (top.sx - base.sx) * t1;
    const w0 = radius * (1.1 - t0 * 0.28);
    const w1 = radius * (1.1 - t1 * 0.28);

    ctx.beginPath();
    ctx.moveTo(x0 - w0, y0);
    ctx.lineTo(x0 + w0, y0);
    ctx.lineTo(x1 + w1, y1);
    ctx.lineTo(x1 - w1, y1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#E5383B' : '#FFFDF7';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Gold spring anchor crown + tension glow ring
  const crownR = Math.max(6, top.scale * 1.45);
  if (isHooked) {
    const glowCol = getCableColorHex(activePlayerCable.tension);
    ctx.beginPath();
    ctx.arc(top.sx, top.sy, crownR * (1.7 + Math.sin(activePlayerCable.pulse) * 0.22), 0, Math.PI * 2);
    ctx.fillStyle = glowCol === '#FF1E27' ? 'rgba(255,30,39,0.45)' : 'rgba(255,224,51,0.42)';
    ctx.fill();
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(top.sx, top.sy, crownR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFB703';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner metallic ring
  ctx.beginPath();
  ctx.arc(top.sx, top.sy, crownR * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();

  // Single diegetic crisis label (ONLY when cable tension approaches snap — kept safely below HUD!)
  if (isHooked && activePlayerCable.tension >= SNAPWIRE_CONFIG.warningThreshold) {
    ctx.font = '900 24px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sideDir = top.sx > width * 0.5 ? -1 : 1;
    const lx = top.sx + sideDir * (crownR + 64);
    const ly = Math.max(88, top.sy + 6);
    ctx.fillStyle = '#FF1E27';
    ctx.fillRect(lx - 50, ly - 18, 100, 36);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(lx - 50, ly - 18, 100, 36);
    ctx.fillStyle = '#FFE033';
    ctx.fillText('SNAP!', lx, ly + 1);
  }
  ctx.restore();
}

function drawItemCapsule(ctx, box, cam, time, width, height) {
  if (box.respawnTimer > 0) return;
  const bob = Math.sin(time * 3.8 + box.phase) * 0.35;
  const p = projectPoint(cam, box.x, box.y + bob, box.z, width, height);
  const sh = projectPoint(cam, box.x, box.y - 1.25, box.z, width, height);
  if (!p || p.depth > 165) return;

  const sz = Math.max(7, p.scale * 1.35);
  ctx.save();
  // Ground shadow
  if (sh) {
    ctx.fillStyle = 'rgba(20, 25, 35, 0.32)';
    ctx.beginPath();
    ctx.ellipse(sh.sx, sh.sy, sz * 0.85, sz * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bold magenta-gold diamond capsule (high contrast on honey timber!)
  ctx.translate(p.sx, p.sy);
  ctx.beginPath();
  ctx.moveTo(0, -sz);
  ctx.lineTo(sz * 0.88, 0);
  ctx.lineTo(0, sz);
  ctx.lineTo(-sz * 0.88, 0);
  ctx.closePath();
  ctx.fillStyle = '#D91E85';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, sz * 0.14);
  ctx.stroke();

  // Inner gold trim
  ctx.beginPath();
  ctx.moveTo(0, -sz * 0.68);
  ctx.lineTo(sz * 0.56, 0);
  ctx.lineTo(0, sz * 0.68);
  ctx.lineTo(-sz * 0.56, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFD60A';
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.font = `900 ${Math.round(sz * 0.95)}px "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 1);
  ctx.restore();
}

function drawKartSprite3D(ctx, kart, cam, width, height) {
  const p = projectPoint(cam, kart.worldX, kart.worldY + 0.5, kart.worldZ, width, height);
  const sh = projectPoint(cam, kart.worldX, kart.worldY - kart.y + 0.06, kart.worldZ, width, height);
  if (!p || p.depth > 210) return;

  const s = Math.max(0.22, p.scale / 22);
  const w = 68 * s;
  const h = 42 * s;

  ctx.save();
  // Contact shadow on timber deck
  if (sh) {
    ctx.fillStyle = 'rgba(20, 25, 35, 0.36)';
    ctx.beginPath();
    ctx.ellipse(sh.sx, sh.sy + 6 * s, w * 0.66, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(p.sx, p.sy);
  const visualTilt = (kart.driftAngle || 0) * 0.42 + (kart.bank || 0) * 0.35;
  ctx.rotate(visualTilt);

  // Spin-out 360-degree visual wobble + shock rings
  if (kart.spinTimer > 0) {
    const spinSquash = Math.cos(kart.spinAngle);
    ctx.scale(Math.sign(spinSquash) * Math.max(0.35, Math.abs(spinSquash)), 1);
  }

  const lw = Math.max(2, 2.8 * s);

  // Dual exhaust boost flames (reads clearly in thumbnail!)
  if (kart.boostTimer > 0 || kart.overwindTimer > 0) {
    const flameLen = (24 + (kart.overwindTimer > 0 ? 14 : 0)) * s;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.22 - 5 * s, h * 0.24);
      ctx.lineTo(side * w * 0.22, h * 0.24 + flameLen);
      ctx.lineTo(side * w * 0.22 + 5 * s, h * 0.24);
      ctx.closePath();
      ctx.fillStyle = '#FFE033';
      ctx.fill();
      ctx.strokeStyle = '#FF6B00';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.stroke();
    }
  }

  // Rear oversized slick tires
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1E242B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    const tx = side * w * 0.46 - 9 * s;
    const ty = -2 * s;
    ctx.fillRect(tx, ty, 18 * s, 26 * s);
    ctx.strokeRect(tx, ty, 18 * s, 26 * s);
    // White rim stripe
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(tx + 4 * s, ty + 6 * s, 10 * s, 4 * s);
  }

  // Main cel-shaded kart chassis
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, 16 * s);
  ctx.lineTo(-w * 0.36, -12 * s);
  ctx.lineTo(w * 0.36, -12 * s);
  ctx.lineTo(w * 0.42, 16 * s);
  ctx.closePath();
  ctx.fillStyle = kart.primary;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Center Bauhaus racing stripe
  ctx.fillStyle = kart.trim;
  ctx.fillRect(-w * 0.14, -11 * s, w * 0.28, 26 * s);

  // Rear spoiler wing with race number
  ctx.fillStyle = kart.primary;
  ctx.fillRect(-w * 0.44, -18 * s, w * 0.88, 12 * s);
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.strokeRect(-w * 0.44, -18 * s, w * 0.88, 12 * s);

  // Driver shoulders + bold cel-shaded helmet
  ctx.fillStyle = kart.accent;
  ctx.beginPath();
  ctx.ellipse(0, -14 * s, 16 * s, 11 * s, 0, Math.PI, 0);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -24 * s, 13.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = kart.helmet;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Helmet visor band
  ctx.fillStyle = '#16304A';
  ctx.fillRect(-10 * s, -28 * s, 20 * s, 5.5 * s);

  // Crisp race number plate on rear deck
  if (s > 0.32) {
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(-10 * s, -3 * s, 20 * s, 14 * s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.2, 1.8 * s);
    ctx.strokeRect(-10 * s, -3 * s, 20 * s, 14 * s);
    ctx.fillStyle = INK;
    ctx.font = `900 ${Math.max(8, Math.round(12 * s))}px "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(kart.number), 0, 4.5 * s);
  }

  // Spinning shock-ring halo when hit/snapped
  if (kart.spinTimer > 0) {
    ctx.strokeStyle = kart.lastSpinReason === 'cable_snap' ? '#FF1E27' : '#00E5FF';
    ctx.lineWidth = Math.max(3, 4.5 * s);
    ctx.beginPath();
    ctx.ellipse(0, -8 * s, w * 0.72, h * 0.42, 0.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSnapwireCables(ctx, karts, cam, width, height) {
  for (const kart of karts) {
    if (!kart.cable.active || !kart.cable.pylon) continue;
    const pylon = kart.cable.pylon;
    const pKart = projectPoint(cam, kart.worldX, kart.worldY + 1.0, kart.worldZ, width, height);
    const pPylon = projectPoint(cam, pylon.x, pylon.y + pylon.height * 0.88, pylon.z, width, height);
    if (!pKart || !pPylon) continue;

    const col = getCableColorHex(kart.cable.tension);
    const vib = kart.cable.tension >= SNAPWIRE_CONFIG.warningThreshold
      ? Math.sin(kart.cable.pulse * 4) * 14
      : Math.sin(kart.cable.pulse * 2) * 5;
    const midX = (pKart.sx + pPylon.sx) * 0.5 + vib;
    const midY = (pKart.sy + pPylon.sy) * 0.5 + 24 - kart.cable.tension * 18;

    ctx.save();
    ctx.lineCap = 'round';
    // Thick ink outer outline for 320px thumbnail punch
    ctx.strokeStyle = INK;
    ctx.lineWidth = kart.isPlayer ? 15 : 9;
    ctx.beginPath();
    ctx.moveTo(pKart.sx, pKart.sy);
    ctx.quadraticCurveTo(midX, midY, pPylon.sx, pPylon.sy);
    ctx.stroke();

    // Glowing tension color body (yellow -> orange -> red)
    ctx.strokeStyle = col;
    ctx.lineWidth = kart.isPlayer ? 10 : 6;
    ctx.beginPath();
    ctx.moveTo(pKart.sx, pKart.sy);
    ctx.quadraticCurveTo(midX, midY, pPylon.sx, pPylon.sy);
    ctx.stroke();

    // White hot core wire
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = kart.isPlayer ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(pKart.sx, pKart.sy);
    ctx.quadraticCurveTo(midX, midY, pPylon.sx, pPylon.sy);
    ctx.stroke();

    // Electric anchor node star at kart nose
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(pKart.sx, pKart.sy, kart.isPlayer ? 10 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawProjectilesAndHazards(ctx, itemWorld, cam, width, height) {
  // Draft magnet beams
  for (const t of itemWorld.tethers) {
    const a = projectPoint(cam, t.from.worldX, t.from.worldY + 1.2, t.from.worldZ, width, height);
    const b = projectPoint(cam, t.to.worldX, t.to.worldY + 1.2, t.to.worldZ, width, height);
    if (!a || !b) continue;
    ctx.save();
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
    ctx.restore();
  }

  // Dropped Anchor Snares & Oil Splices
  for (const h of itemWorld.hazards) {
    const p = projectPoint(cam, h.worldX, h.worldY + 0.3, h.worldZ, width, height);
    if (!p || p.depth > 160) continue;
    const r = Math.max(6, p.scale * 1.15);
    ctx.save();
    if (h.kind === 'OIL_SPLICE') {
      ctx.fillStyle = '#2B2D42';
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, r * 1.4, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFE033';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#E5383B';
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - r * 1.2);
      ctx.lineTo(p.sx + r, p.sy + r * 0.6);
      ctx.lineTo(p.sx - r, p.sy + r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Shock Coil projectiles (highly readable cyan-magenta bolts)
  for (const pr of itemWorld.projectiles) {
    const p = projectPoint(cam, pr.worldX, pr.worldY, pr.worldZ, width, height);
    if (!p || p.depth > 180) continue;
    const r = Math.max(6, Math.min(22, p.scale * 0.72));
    ctx.save();
    ctx.fillStyle = pr.trim;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticlesAndRings(ctx, fx, cam, width, height) {
  for (const r of fx.rings) {
    const p = projectPoint(cam, r.x, r.y, r.z, width, height);
    if (!p || p.depth > 180) continue;
    const rad = Math.max(4, r.radius * p.scale * 0.55);
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pt of fx.particles) {
    const p = projectPoint(cam, pt.x, pt.y, pt.z, width, height);
    if (!p || p.depth > 180) continue;
    const sz = Math.max(2.5, pt.size * (p.scale / 28));
    ctx.save();
    ctx.globalAlpha = Math.max(0.2, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'smoke') {
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, sz, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'confetti') {
      ctx.fillRect(p.sx - sz * 0.6, p.sy - sz * 0.4, sz * 1.2, sz * 0.8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(p.sx - sz * 0.6, p.sy - sz * 0.4, sz * 1.2, sz * 0.8);
    } else {
      // Crisp cel-shaded spark diamond
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - sz);
      ctx.lineTo(p.sx + sz * 0.7, p.sy);
      ctx.lineTo(p.sx, p.sy + sz);
      ctx.lineTo(p.sx - sz * 0.7, p.sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSpeedLines(ctx, playerKart, width, height) {
  if (playerKart.boostTimer <= 0 && !playerKart.cable.active) return;
  const strength = playerKart.boostTimer > 0 ? 1.0 : 0.45;
  ctx.save();
  ctx.strokeStyle = playerKart.boostTimer > 0 ? 'rgba(255, 224, 51, 0.65)' : 'rgba(255, 253, 247, 0.35)';
  ctx.lineWidth = 3;
  const cx = width * 0.5;
  const cy = height * 0.46;
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + 0.12;
    const r0 = 360 + (i % 3) * 40;
    const r1 = r0 + 180 * strength;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0 * 0.62);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1 * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderVelodromeScene(ctx, state, width, height) {
  const { track, karts, itemWorld, fx, time, cameraOverride } = state;
  const player = karts[0];
  const cam = buildChaseCamera(track, player, cameraOverride);

  drawSkyAndStadiumBackdrop(ctx, track, cam, width, height);
  drawTimberRoadAndShortcuts(ctx, track, cam, fx, width, height);

  // Gather depth-sorted 3D actors (pylons, item boxes, karts)
  const drawables = [];

  for (const pylon of track.pylons) {
    const p = projectPoint(cam, pylon.x, pylon.y, pylon.z, width, height);
    if (p && p.depth < 210) {
      drawables.push({ depth: p.depth, kind: 'pylon', data: pylon });
    }
  }
  for (const box of track.itemBoxes) {
    if (box.respawnTimer > 0) continue;
    const p = projectPoint(cam, box.x, box.y, box.z, width, height);
    if (p && p.depth < 165) {
      drawables.push({ depth: p.depth, kind: 'box', data: box });
    }
  }
  for (const kart of karts) {
    const p = projectPoint(cam, kart.worldX, kart.worldY, kart.worldZ, width, height);
    if (p && p.depth < 210) {
      drawables.push({ depth: p.depth, kind: 'kart', data: kart });
    }
  }

  // Far-to-near painter sort
  drawables.sort((a, b) => b.depth - a.depth);

  // Draw start/finish gantry at its approximate depth before closer karts
  drawStartFinishGantry(ctx, track, cam, state, width, height);
  drawProjectilesAndHazards(ctx, itemWorld, cam, width, height);

  for (const item of drawables) {
    if (item.kind === 'pylon') {
      drawApexPylon(ctx, item.data, cam, player.cable, width, height);
    } else if (item.kind === 'box') {
      drawItemCapsule(ctx, item.data, cam, time, width, height);
    } else if (item.kind === 'kart') {
      drawKartSprite3D(ctx, item.data, cam, width, height);
    }
  }

  // Snapwire cables always stay crisp and unoccluded on top of karts & pylons
  drawSnapwireCables(ctx, karts, cam, width, height);
  drawParticlesAndRings(ctx, fx, cam, width, height);
  drawSpeedLines(ctx, player, width, height);
}
