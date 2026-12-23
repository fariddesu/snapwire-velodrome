// Strict single-strip HUD (THAW LINE display limits):
// - ONE top bar only (52px out of 800px = 6.5% height -> 93.5% physical racing scene!)
// - Max 3 big HUD numbers: Rank (P2/8), Lap (LAP 2/3), Speed (168 KM/H)
// - Zero minimap, zero side panels, zero timers/scores/leaderboards.

import { ITEM_CATALOG } from './items.js';

export const HUD_STRIP_HEIGHT = 52;

export function renderSingleStripHud(ctx, state, width) {
  const player = state.karts[0];
  const totalLaps = state.track.laps;
  const speedKmh = Math.round(player.speed * 2.65);

  ctx.save();
  // Single compact top Bauhaus bar
  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, width, HUD_STRIP_HEIGHT);
  ctx.fillStyle = '#FFE033';
  ctx.fillRect(0, HUD_STRIP_HEIGHT - 4, width, 4);

  // Number 1: Race Position (big, bold, readable at 320px thumbnail)
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 32px "Arial Black", Impact, sans-serif';
  ctx.fillStyle = player.rank === 1 ? '#FFE033' : '#FFFDF7';
  ctx.fillText(`P${player.rank}/${state.karts.length}`, 26, HUD_STRIP_HEIGHT * 0.5);

  // Number 2: Lap Counter (center)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFDF7';
  ctx.fillText(`LAP ${player.lap}/${totalLaps}`, width * 0.48, HUD_STRIP_HEIGHT * 0.5);

  // Number 3: Speed readout (right-center)
  ctx.textAlign = 'right';
  ctx.fillStyle = player.boostTimer > 0 ? '#FFE033' : '#7ED4E6';
  ctx.fillText(`${speedKmh} KM/H`, width - 118, HUD_STRIP_HEIGHT * 0.5);

  // Single held-item icon slot integrated inside the same top strip
  const slotX = width - 84;
  const slotY = 6;
  const slotSize = 38;
  const itemSpec = player.heldItem ? ITEM_CATALOG[player.heldItem] : null;
  ctx.fillStyle = itemSpec ? itemSpec.color : '#222B3A';
  ctx.fillRect(slotX, slotY, slotSize, slotSize);
  ctx.strokeStyle = itemSpec ? '#FFFDF7' : '#4C5C73';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(slotX, slotY, slotSize, slotSize);

  if (itemSpec) {
    ctx.fillStyle = '#141923';
    ctx.font = '900 22px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(itemSpec.glyph, slotX + slotSize * 0.5, slotY + slotSize * 0.52);
  }

  // Compact finish ribbon cue ONLY once player crosses finish (never a dark modal hiding the race!)
  if (state.isFinishShot || player.finished) {
    const placeText = player.rank === 1 ? 'FINISH · 1ST' : `FINISH · P${player.rank}`;
    const bannerW = 360;
    const bannerH = 56;
    const bx = (width - bannerW) * 0.5;
    const by = HUD_STRIP_HEIGHT + 22;

    ctx.fillStyle = '#E5383B';
    ctx.fillRect(bx, by, bannerW, bannerH);
    ctx.strokeStyle = '#141923';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, by, bannerW, bannerH);

    ctx.fillStyle = '#FFE033';
    ctx.font = '900 34px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(placeText, width * 0.5, by + bannerH * 0.52);
  }

  ctx.restore();
}
