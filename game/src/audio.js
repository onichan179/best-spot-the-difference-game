// TWIN HARBOR — tiny synthesized sound kit. No audio files, no network:
// every pop, chime and fanfare is a few WebAudio oscillators, so the game
// stays a self-contained folder that plays offline.
(function (global) {
  'use strict';
  let ctx = null, muted = false;
  function ac() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, t0, dur, type, gain, slideTo) {
    const a = ac(); if (!a || muted) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, a.currentTime + t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.16, a.currentTime + t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
  }
  const SFX = {
    // a find: bright two-note pop, pitch climbs with the combo
    find(combo) {
      const base = 620 + Math.min(combo || 1, 8) * 55;
      tone(base, 0, 0.16, 'triangle', 0.2, base * 1.5);
      tone(base * 1.5, 0.07, 0.22, 'sine', 0.18);
      tone(base * 2, 0.13, 0.18, 'sine', 0.1);
    },
    wrong() { tone(180, 0, 0.22, 'square', 0.07, 110); tone(120, 0.02, 0.24, 'triangle', 0.12, 80); },
    hint() { tone(1180, 0, 0.3, 'sine', 0.12); tone(1560, 0.1, 0.34, 'sine', 0.1); },
    tick() { tone(980, 0, 0.07, 'square', 0.045); },
    click() { tone(520, 0, 0.08, 'triangle', 0.1, 700); },
    win() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
        tone(f, i * 0.11, 0.34, 'triangle', 0.17));
      tone(1568, 0.82, 0.6, 'sine', 0.14);
    },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.34, 'triangle', 0.15)); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
  global.TWIN_SFX = SFX;
})(typeof window !== 'undefined' ? window : globalThis);
