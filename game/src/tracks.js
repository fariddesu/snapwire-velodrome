// 4 sunlit Bauhaus timber velodromes with high-banked corners, red-white apex pylons,
// elevated plank shortcuts, item capsule rows, and 8 distinct-color karts.

export const KART_ROSTER = [
  { id: 'nova',    name: 'NOVA-01',    number: 1, primary: '#E5383B', trim: '#FFFDF7', helmet: '#FFE033', accent: '#141923' },
  { id: 'cobalt',  name: 'COBALT-02',  number: 2, primary: '#1D63D8', trim: '#7ED4E6', helmet: '#FFFDF7', accent: '#141923' },
  { id: 'verdant', name: 'VERDANT-03', number: 3, primary: '#1BA664', trim: '#D8F878', helmet: '#FFE033', accent: '#141923' },
  { id: 'plum',    name: 'PLUM-04',    number: 4, primary: '#8C2FC7', trim: '#FF9AE2', helmet: '#FFFDF7', accent: '#141923' },
  { id: 'amber',   name: 'AMBER-05',   number: 5, primary: '#FF7A00', trim: '#FFF3B0', helmet: '#141923', accent: '#141923' },
  { id: 'citron',  name: 'CITRON-06',  number: 6, primary: '#E8B800', trim: '#FFFDF7', helmet: '#E5383B', accent: '#141923' },
  { id: 'teal',    name: 'TEAL-07',    number: 7, primary: '#00A6B8', trim: '#E0FBFC', helmet: '#FF7A00', accent: '#141923' },
  { id: 'ivory',   name: 'IVORY-08',   number: 8, primary: '#F4F1E8', trim: '#E5383B', helmet: '#1D63D8', accent: '#141923' },
];

export const VELODROME_PRESETS = [
  {
    id: 'pinecrest',
    name: 'Pinecrest Bowl',
    laps: 3,
    trackWidth: 16.5,
    skyTop: '#1A8CB8',
    skyHorizon: '#8BE0EE',
    plankLight: '#E5A64B',
    plankDark: '#D28E34',
    canopyColor: '#F7F3E9',
    controlPoints: [
      { x: 0, z: 0, y: 0 },
      { x: 0, z: 120, y: 0 },
      { x: 35, z: 225, y: 3.5 },
      { x: 130, z: 265, y: 5.5 },
      { x: 215, z: 215, y: 3.0 },
      { x: 225, z: 110, y: 0.5 },
      { x: 170, z: 25, y: 2.0 },
      { x: 215, z: -85, y: 4.5 },
      { x: 155, z: -175, y: 3.0 },
      { x: 45, z: -170, y: 1.0 },
      { x: -12, z: -95, y: 0 },
    ],
    shortcutSpecs: [
      { startFrac: 0.21, endFrac: 0.30, side: 1, offset: -11.5, elevation: 2.8, label: 'HIGH DECK' },
      { startFrac: 0.67, endFrac: 0.76, side: 1, offset: -11.0, elevation: 2.6, label: 'TIMBER BRIDGE' },
    ],
    itemFracs: [0.09, 0.36, 0.58, 0.84],
  },
  {
    id: 'switchback',
    name: 'Switchback Truss',
    laps: 3,
    trackWidth: 16.0,
    skyTop: '#1D78B8',
    skyHorizon: '#9CE3E8',
    plankLight: '#E09D42',
    plankDark: '#C9842C',
    canopyColor: '#FAF5E8',
    controlPoints: [
      { x: 0, z: 0, y: 0 },
      { x: 0, z: 135, y: 1.0 },
      { x: 80, z: 230, y: 5.0 },
      { x: 195, z: 210, y: 6.0 },
      { x: 210, z: 95, y: 2.5 },
      { x: 115, z: 40, y: 0.5 },
      { x: 185, z: -65, y: 4.0 },
      { x: 245, z: -165, y: 5.5 },
      { x: 130, z: -230, y: 3.5 },
      { x: 15, z: -185, y: 1.5 },
      { x: -15, z: -90, y: 0 },
    ],
    shortcutSpecs: [
      { startFrac: 0.19, endFrac: 0.29, side: 1, offset: -11.5, elevation: 3.0, label: 'TRUSS CUT' },
      { startFrac: 0.64, endFrac: 0.74, side: 1, offset: -11.5, elevation: 3.2, label: 'SKY PLANK' },
    ],
    itemFracs: [0.08, 0.34, 0.56, 0.82],
  },
  {
    id: 'carousel',
    name: 'Carousel Hairpins',
    laps: 3,
    trackWidth: 15.8,
    skyTop: '#2494B5',
    skyHorizon: '#A8E9E2',
    plankLight: '#E7AD52',
    plankDark: '#D39236',
    canopyColor: '#F9F4E6',
    controlPoints: [
      { x: 0, z: 0, y: 0 },
      { x: 0, z: 115, y: 0.5 },
      { x: 95, z: 190, y: 4.0 },
      { x: 185, z: 145, y: 5.5 },
      { x: 135, z: 55, y: 2.5 },
      { x: 225, z: -20, y: 4.5 },
      { x: 220, z: -135, y: 6.0 },
      { x: 110, z: -185, y: 3.0 },
      { x: 90, z: -95, y: 1.5 },
      { x: 15, z: -150, y: 2.0 },
      { x: -20, z: -75, y: 0 },
    ],
    shortcutSpecs: [
      { startFrac: 0.20, endFrac: 0.31, side: 1, offset: -10.8, elevation: 2.8, label: 'INNER ARC' },
      { startFrac: 0.58, endFrac: 0.69, side: 1, offset: -11.2, elevation: 3.0, label: 'PLANK VAULT' },
    ],
    itemFracs: [0.10, 0.37, 0.54, 0.85],
  },
  {
    id: 'canopy',
    name: 'Grand Canopy',
    laps: 3,
    trackWidth: 17.2,
    skyTop: '#1680B2',
    skyHorizon: '#88DBF0',
    plankLight: '#DF9B3E',
    plankDark: '#C88029',
    canopyColor: '#FFFBF0',
    controlPoints: [
      { x: 0, z: 0, y: 0 },
      { x: 0, z: 150, y: 0 },
      { x: 55, z: 265, y: 4.0 },
      { x: 175, z: 295, y: 6.5 },
      { x: 270, z: 215, y: 4.5 },
      { x: 265, z: 75, y: 2.0 },
      { x: 185, z: -15, y: 1.5 },
      { x: 240, z: -125, y: 5.0 },
      { x: 150, z: -215, y: 4.0 },
      { x: 35, z: -190, y: 1.5 },
      { x: -12, z: -105, y: 0 },
    ],
    shortcutSpecs: [
      { startFrac: 0.22, endFrac: 0.32, side: 1, offset: -12.0, elevation: 3.2, label: 'CANOPY DECK' },
      { startFrac: 0.68, endFrac: 0.78, side: 1, offset: -11.5, elevation: 2.9, label: 'APEX BRIDGE' },
    ],
    itemFracs: [0.08, 0.38, 0.59, 0.86],
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

export function buildVelodromeTrack(presetIndex = 0) {
  const preset = VELODROME_PRESETS[presetIndex % VELODROME_PRESETS.length];
  const pts = preset.controlPoints;
  const nCtrl = pts.length;
  const subDivs = 26;
  const raw = [];

  for (let i = 0; i < nCtrl; i++) {
    const p0 = pts[(i - 1 + nCtrl) % nCtrl];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % nCtrl];
    const p3 = pts[(i + 2) % nCtrl];
    for (let j = 0; j < subDivs; j++) {
      const t = j / subDivs;
      raw.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
        z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      });
    }
  }

  const count = raw.length;
  const samples = [];
  let totalLength = 0;

  for (let i = 0; i < count; i++) {
    const prev = raw[(i - 1 + count) % count];
    const curr = raw[i];
    const next = raw[(i + 1) % count];
    if (i > 0) {
      totalLength += Math.hypot(curr.x - prev.x, curr.z - prev.z);
    }
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const dirX = tx / tLen;
    const dirZ = tz / tLen;
    // Right-hand perpendicular vector on XZ plane
    const rightX = dirZ;
    const rightZ = -dirX;

    // Signed curvature from prev->curr vs curr->next
    const v1x = curr.x - prev.x;
    const v1z = curr.z - prev.z;
    const v2x = next.x - curr.x;
    const v2z = next.z - curr.z;
    const l1 = Math.hypot(v1x, v1z) || 1;
    const l2 = Math.hypot(v2x, v2z) || 1;
    const cross = (v1x * v2z - v1z * v2x) / (l1 * l2);
    const curvature = cross / ((l1 + l2) * 0.5);

    samples.push({
      index: i,
      s: totalLength,
      x: curr.x,
      y: curr.y,
      z: curr.z,
      dirX,
      dirZ,
      rightX,
      rightZ,
      curvature,
      bank: 0,
    });
  }

  const last = raw[count - 1];
  const first = raw[0];
  totalLength += Math.hypot(first.x - last.x, first.z - last.z);

  // Smooth curvature and compute high-banked timber velodrome tilt
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let k = -4; k <= 4; k++) {
      sum += samples[(i + k + count) % count].curvature;
    }
    const smoothK = sum / 9;
    samples[i].smoothCurvature = smoothK;
    // Banking rises naturally on the outside of bends
    samples[i].bank = Math.max(-0.32, Math.min(0.32, -smoothK * 22.0));
  }

  // Place red-white apex pylons automatically on strongest bends (with spacing guard)
  const pylons = [];
  const halfW = preset.trackWidth * 0.5;
  const minPylonDist = totalLength / 7.5;
  const candidates = samples
    .map((sp, idx) => ({ idx, absK: Math.abs(sp.smoothCurvature), s: sp.s, k: sp.smoothCurvature }))
    .filter((c) => c.absK > 0.0085 && c.s > 65 && c.s < totalLength - 55)
    .sort((a, b) => b.absK - a.absK);

  for (const cand of candidates) {
    const tooClose = pylons.some((p) => {
      const ds = Math.abs(p.s - cand.s);
      return Math.min(ds, totalLength - ds) < minPylonDist;
    });
    if (tooClose) continue;
    const sp = samples[cand.idx];
    // Inner side of turn: positive curvature turns left (-right), negative turns right (+right)
    const innerSign = sp.smoothCurvature > 0 ? -1 : 1;
    const lat = innerSign * (halfW + 3.4);
    pylons.push({
      id: `pylon-${pylons.length + 1}`,
      s: sp.s,
      sampleIndex: cand.idx,
      side: innerSign,
      d: lat,
      x: sp.x + sp.rightX * lat,
      y: sp.y,
      z: sp.z + sp.rightZ * lat,
      height: 8.4,
      hookRadius: 46,
    });
    if (pylons.length >= 6) break;
  }
  pylons.sort((a, b) => a.s - b.s);

  // Build item capsule rows (4 capsules across track width per row)
  const itemBoxes = [];
  for (let r = 0; r < preset.itemFracs.length; r++) {
    const s = preset.itemFracs[r] * totalLength;
    const sp = sampleAtDistance(samples, totalLength, s);
    const lanes = [-5.4, -1.8, 1.8, 5.4];
    for (let l = 0; l < lanes.length; l++) {
      const d = lanes[l];
      itemBoxes.push({
        id: `box-${r}-${l}`,
        s,
        d,
        x: sp.x + sp.rightX * d,
        y: sp.y + 1.35,
        z: sp.z + sp.rightZ * d,
        respawnTimer: 0,
        phase: (r * 1.1 + l * 0.7),
      });
    }
  }

  // Build elevated timber shortcut zones
  const shortcuts = preset.shortcutSpecs.map((sc, idx) => ({
    id: `shortcut-${idx + 1}`,
    startS: sc.startFrac * totalLength,
    endS: sc.endFrac * totalLength,
    side: sc.side,
    offset: sc.offset,
    width: 6.4,
    elevation: sc.elevation,
    label: sc.label,
  }));

  // Trackside grandstand arches and Bauhaus pennant masts
  const landmarks = [];
  for (let i = 0; i < 18; i++) {
    const s = (i / 18) * totalLength;
    const sp = sampleAtDistance(samples, totalLength, s);
    const outerSign = sp.smoothCurvature >= 0 ? 1 : -1;
    const dist = halfW + 10.5;
    landmarks.push({
      s,
      side: outerSign,
      x: sp.x + sp.rightX * (outerSign * dist),
      y: sp.y,
      z: sp.z + sp.rightZ * (outerSign * dist),
      kind: i % 3 === 0 ? 'grandstand' : 'mast',
      color: i % 2 === 0 ? '#E5383B' : '#FFE033',
    });
  }

  return {
    id: preset.id,
    name: preset.name,
    laps: preset.laps,
    trackWidth: preset.trackWidth,
    halfWidth: halfW,
    totalLength,
    skyTop: preset.skyTop,
    skyHorizon: preset.skyHorizon,
    plankLight: preset.plankLight,
    plankDark: preset.plankDark,
    canopyColor: preset.canopyColor,
    samples,
    pylons,
    itemBoxes,
    shortcuts,
    landmarks,
  };
}

export function wrapDistance(s, totalLength) {
  let v = s % totalLength;
  if (v < 0) v += totalLength;
  return v;
}

export function signedDeltaS(fromS, toS, totalLength) {
  let diff = toS - fromS;
  if (diff > totalLength * 0.5) diff -= totalLength;
  if (diff < -totalLength * 0.5) diff += totalLength;
  return diff;
}

export function sampleAtDistance(samples, totalLength, s) {
  const wrapped = wrapDistance(s, totalLength);
  const count = samples.length;
  // Binary search on monotonic s
  let lo = 0;
  let hi = count - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].s <= wrapped) lo = mid;
    else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % count];
  const segLen = lo === count - 1 ? totalLength - a.s : b.s - a.s;
  const t = segLen > 0.0001 ? Math.max(0, Math.min(1, (wrapped - a.s) / segLen)) : 0;

  const dirX = a.dirX + (b.dirX - a.dirX) * t;
  const dirZ = a.dirZ + (b.dirZ - a.dirZ) * t;
  const dLen = Math.hypot(dirX, dirZ) || 1;
  const ndx = dirX / dLen;
  const ndz = dirZ / dLen;

  return {
    s: wrapped,
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    dirX: ndx,
    dirZ: ndz,
    rightX: ndz,
    rightZ: -ndx,
    bank: a.bank + (b.bank - a.bank) * t,
    smoothCurvature: a.smoothCurvature + (b.smoothCurvature - a.smoothCurvature) * t,
  };
}

export function trackToWorld(track, s, d, extraY = 0) {
  const sp = sampleAtDistance(track.samples, track.totalLength, s);
  const bankLift = Math.sin(sp.bank) * d;
  return {
    x: sp.x + sp.rightX * d,
    y: sp.y + bankLift + extraY,
    z: sp.z + sp.rightZ * d,
    dirX: sp.dirX,
    dirZ: sp.dirZ,
    rightX: sp.rightX,
    rightZ: sp.rightZ,
    bank: sp.bank,
  };
}

export function getActiveShortcut(track, s, d) {
  const wrapped = wrapDistance(s, track.totalLength);
  for (const sc of track.shortcuts) {
    if (wrapped >= sc.startS && wrapped <= sc.endS) {
      const distFromCenter = Math.abs(d - sc.offset);
      if (distFromCenter <= sc.width * 0.65) {
        const progress = (wrapped - sc.startS) / Math.max(1, sc.endS - sc.startS);
        const rampLift = Math.sin(progress * Math.PI) * sc.elevation;
        return { shortcut: sc, progress, lift: rampLift };
      }
    }
  }
  return null;
}
