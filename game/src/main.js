// Main SNAPWIRE entry point: deterministic loop, keyboard + mouse controls, track selector,
// live race simulation, and ?shot= screenshot mode.

import { VELODROME_PRESETS, buildVelodromeTrack } from './tracks.js';
import { createRaceKarts, resolveKartCollisions, stepKartPhysics, updateRaceStandings } from './kartPhysics.js';
import { checkItemBoxPickups, createItemWorld, updateItemWorld, useHeldItem } from './items.js';
import { computeAiControl } from './aiRacers.js';
import { createEffectsState, updateEffects } from './effects.js';
import { renderVelodromeScene } from './renderer3d.js';
import { renderSingleStripHud } from './hud.js';
import { createAudioEngine } from './audio.js';
import { applyDeterministicShot } from './shots.js';

const CANVAS_W = 1280;
const CANVAS_H = 800;

function makeRng(seed = 42) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menuOverlay = document.getElementById('menuOverlay');
const trackButtonsEl = document.getElementById('trackButtons');
const startRaceBtn = document.getElementById('startRaceBtn');

const audio = createAudioEngine();

const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  hookKey: false,
  hookMouse: false,
  itemPressed: false,
  mouseSteerActive: false,
  mouseSteerVal: 0,
};

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') || '1') || 1;
const trackParam = Number(params.get('track') || '0') || 0;

let selectedTrackIndex = Math.max(0, Math.min(VELODROME_PRESETS.length - 1, trackParam));
let rng = makeRng(seedParam);

const state = {
  mode: 'menu', // 'menu' | 'countdown' | 'racing' | 'shot'
  track: buildVelodromeTrack(selectedTrackIndex),
  karts: [],
  itemWorld: createItemWorld(),
  fx: createEffectsState(),
  time: 0,
  countdownTimer: 0,
  countdownPhase: 'GO',
  showStartLights: false,
  isFinishShot: false,
  playerFinished: false,
  cameraOverride: null,
};

function resetRace(trackIdx = selectedTrackIndex, autoStart = true) {
  selectedTrackIndex = trackIdx;
  rng = makeRng(seedParam + trackIdx * 17);
  state.track = buildVelodromeTrack(selectedTrackIndex);
  state.karts = createRaceKarts(state.track);
  state.itemWorld = createItemWorld();
  state.fx = createEffectsState();
  state.time = 0;
  state.cameraOverride = null;
  state.isFinishShot = false;
  state.playerFinished = false;

  if (autoStart) {
    state.mode = 'countdown';
    state.countdownTimer = 1.25;
    state.countdownPhase = 'READY';
    state.showStartLights = true;
    menuOverlay.classList.add('hidden');
  } else {
    state.mode = 'menu';
    state.showStartLights = true;
    state.countdownPhase = 'GO';
    menuOverlay.classList.remove('hidden');
  }
  updateRaceStandings(state.karts);
}

function buildMenuButtons() {
  trackButtonsEl.innerHTML = '';
  VELODROME_PRESETS.forEach((preset, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'track-btn' + (idx === selectedTrackIndex ? ' active' : '');
    btn.textContent = `${idx + 1}. ${preset.name}`;
    btn.addEventListener('click', () => {
      audio.unlock();
      selectedTrackIndex = idx;
      buildMenuButtons();
      resetRace(idx, false);
    });
    trackButtonsEl.appendChild(btn);
  });
}

startRaceBtn.addEventListener('click', () => {
  audio.unlock();
  resetRace(selectedTrackIndex, true);
});

window.addEventListener('keydown', (e) => {
  audio.unlock();
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  if (code === 'KeyW' || code === 'ArrowUp') input.up = true;
  if (code === 'KeyS' || code === 'ArrowDown') input.down = true;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = true;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = true;
  if (code === 'Space') {
    if (state.mode === 'menu') {
      resetRace(selectedTrackIndex, true);
      return;
    }
    input.hookKey = true;
  }
  if (code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') {
    input.itemPressed = true;
  }
  if (code === 'KeyR' && state.mode !== 'shot') {
    resetRace(selectedTrackIndex, true);
  }
  if (code === 'Escape' && state.mode !== 'shot') {
    resetRace(selectedTrackIndex, false);
  }
  if (code === 'Enter' && state.mode === 'menu') {
    resetRace(selectedTrackIndex, true);
  }
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'KeyW' || code === 'ArrowUp') input.up = false;
  if (code === 'KeyS' || code === 'ArrowDown') input.down = false;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = false;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = false;
  if (code === 'Space') input.hookKey = false;
});

// Mouse support: Left-Click holds Snapwire cable, Right-Click fires item, horizontal drag steers gently
canvas.addEventListener('mousedown', (e) => {
  audio.unlock();
  if (state.mode === 'menu') {
    resetRace(selectedTrackIndex, true);
    return;
  }
  if (e.button === 0) input.hookMouse = true;
  if (e.button === 2) input.itemPressed = true;
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) input.hookMouse = false;
});

canvas.addEventListener('mousemove', (e) => {
  if (state.mode !== 'racing') return;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  const norm = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  if (input.hookMouse) {
    input.mouseSteerActive = true;
    input.mouseSteerVal = Math.max(-1, Math.min(1, norm * 1.4));
  } else {
    input.mouseSteerActive = false;
  }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function stepSimulation(dt) {
  if (state.mode === 'countdown') {
    state.countdownTimer -= dt;
    if (state.countdownTimer <= 0.35) {
      state.countdownPhase = 'GO';
    }
    if (state.countdownTimer <= 0) {
      state.mode = 'racing';
      state.showStartLights = false;
    }
    return;
  }
  if (state.mode !== 'racing') return;

  state.time += dt;
  const events = [];
  const player = state.karts[0];

  // Player controls: keyboard + mouse steering & Snapwire cable
  const keySteer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const steer = keySteer !== 0 ? keySteer : (input.mouseSteerActive ? input.mouseSteerVal : 0);
  const playerCtrl = {
    throttle: input.down ? 0 : (input.up ? 1 : 0.86), // responsive forward drive + full W boost
    brake: input.down ? 1 : 0,
    steer,
    hook: input.hookKey || input.hookMouse,
  };

  if (input.itemPressed) {
    input.itemPressed = false;
    useHeldItem(state.track, state.itemWorld, player, state.karts, events);
  }

  stepKartPhysics(state.track, player, playerCtrl, dt, state.time, events);

  // Step 7 AI rivals
  for (let i = 1; i < state.karts.length; i++) {
    const rival = state.karts[i];
    const aiCtrl = computeAiControl(state.track, rival, state.karts, state.itemWorld, dt, rng);
    if (aiCtrl.useItem) {
      useHeldItem(state.track, state.itemWorld, rival, state.karts, events);
    }
    stepKartPhysics(state.track, rival, aiCtrl, dt, state.time, events);
  }

  resolveKartCollisions(state.track, state.karts, events);
  checkItemBoxPickups(state.track, state.karts, rng, dt, events);
  updateItemWorld(state.track, state.itemWorld, state.karts, dt, events);
  updateRaceStandings(state.karts);

  if (player.finished) {
    state.playerFinished = true;
  }

  updateEffects(state.fx, state.track, state.karts, events, dt, rng);
  audio.update(player, events);
}

function renderFrame() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  renderVelodromeScene(ctx, state, CANVAS_W, CANVAS_H);
  renderSingleStripHud(ctx, state, CANVAS_W);
}

// Expose deterministic inspection hook for automated playtest verification
window.__SNAPWIRE__ = {
  getState: () => ({
    mode: state.mode,
    track: state.track.id,
    time: state.time,
    player: state.karts[0] ? {
      rank: state.karts[0].rank,
      lap: state.karts[0].lap,
      speed: state.karts[0].speed,
      s: state.karts[0].s,
      d: state.karts[0].d,
      y: state.karts[0].y,
      heldItem: state.karts[0].heldItem,
      cableActive: state.karts[0].cable.active,
      cableTension: state.karts[0].cable.tension,
      boostTimer: state.karts[0].boostTimer,
      spinTimer: state.karts[0].spinTimer,
      slingCount: state.karts[0].slingCount,
      snapCount: state.karts[0].snapCount,
      onShortcut: state.karts[0].onShortcut,
      finished: state.karts[0].finished,
    } : null,
    kartCount: state.karts.length,
    pylonCount: state.track.pylons.length,
    itemBoxCount: state.track.itemBoxes.length,
  }),
  startRace: (trackIdx = 0) => resetRace(trackIdx, true),
  stepFixed: (steps = 1, dt = 1 / 60) => {
    for (let i = 0; i < steps; i++) stepSimulation(dt);
    renderFrame();
  },
};

// Boot sequence
buildMenuButtons();
if (shotParam) {
  resetRace(selectedTrackIndex, false);
  state.mode = 'shot';
  menuOverlay.classList.add('hidden');
  applyDeterministicShot(shotParam, state, seedParam);
  renderFrame();
} else {
  // Start live in playable race immediately on load (or menu accessible via Esc)
  resetRace(selectedTrackIndex, false);
  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    stepSimulation(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
