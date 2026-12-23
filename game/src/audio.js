// Procedural Web Audio synthesizer (100% offline, zero external audio assets).
// Engine hum, rising cable tension whine, sling boost whoosh, cable snap crack, item chimes.

export function createAudioEngine() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let cableOsc = null;
  let cableGain = null;
  let unlocked = false;

  function unlock() {
    if (unlocked) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 65;
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineGain).connect(ctx.destination);
      engineOsc.start();

      cableOsc = ctx.createOscillator();
      cableGain = ctx.createGain();
      cableOsc.type = 'triangle';
      cableOsc.frequency.value = 220;
      cableGain.gain.value = 0.0;
      cableOsc.connect(cableGain).connect(ctx.destination);
      cableOsc.start();

      unlocked = true;
    } catch {
      unlocked = false;
    }
  }

  function playTone(freqStart, freqEnd, duration, type = 'square', volume = 0.09) {
    if (!unlocked || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function update(player, events) {
    if (!unlocked || !ctx) return;
    const now = ctx.currentTime;

    // Continuous kart engine pitch tracks speed
    const targetFreq = 60 + player.speed * 1.9 + (player.boostTimer > 0 ? 45 : 0);
    engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
    engineGain.gain.setTargetAtTime(player.finished ? 0.015 : 0.032, now, 0.08);

    // Rising tension pitch when snapwire cable is taut
    if (player.cable.active) {
      cableOsc.frequency.setTargetAtTime(240 + player.cable.tension * 620, now, 0.03);
      cableGain.gain.setTargetAtTime(0.055, now, 0.04);
    } else {
      cableGain.gain.setTargetAtTime(0.0, now, 0.04);
    }

    for (const ev of events) {
      if (ev.type === 'hook_latch' && ev.kart.isPlayer) {
        playTone(320, 560, 0.09, 'triangle', 0.08);
      } else if (ev.type === 'sling_release' && ev.kart.isPlayer) {
        playTone(360, 980, 0.24, 'sawtooth', 0.09);
      } else if (ev.type === 'cable_snap' && ev.kart.isPlayer) {
        playTone(680, 90, 0.32, 'sawtooth', 0.13);
      } else if (ev.type === 'item_pickup' && ev.kart.isPlayer) {
        playTone(520, 880, 0.14, 'square', 0.07);
      } else if (ev.type === 'item_hit' && (ev.target.isPlayer || ev.owner.isPlayer)) {
        playTone(440, 120, 0.22, 'sawtooth', 0.1);
      } else if (ev.type === 'race_finish' && ev.kart.isPlayer) {
        playTone(523, 784, 0.35, 'triangle', 0.11);
      }
    }
  }

  return { unlock, update };
}
