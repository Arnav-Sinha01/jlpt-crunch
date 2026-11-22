/**
 * Short synthesized sounds (Web Audio, no files) and phone vibration for the game layer.
 * The correct-answer chime climbs a pentatonic scale as the combo grows, so a streak of right answers
 * literally sounds like it's building. Wrong answers get a soft low note, never a buzzer.
 */
import { getSettings } from '../lib/settings';

type Ctx = AudioContext;
let ctx: Ctx | null = null;

function ac(): Ctx | null {
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    // 'suspended' before a tap, 'interrupted' on iPhone after a call or another app's audio
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
}

const on = () => { const s = getSettings(); return s.game !== false && s.gameSound !== false; };

function tone(freq: number, at: number, dur: number, opts: { type?: OscillatorType; vol?: number; to?: number } = {}) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  const v = opts.vol ?? 0.07;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// major pentatonic from C5: each combo step one note higher
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const note = (i: number) => 523.25 * 2 ** (STEPS[Math.min(STEPS.length - 1, Math.max(0, i))] / 12);
const arp = (semis: number[], gap = 0.07, dur = 0.16, vol = 0.07, type: OscillatorType = 'triangle') =>
  semis.forEach((s, i) => tone(523.25 * 2 ** (s / 12), i * gap, dur, { vol, type }));

export const sfx = {
  correct(combo: number) {
    if (!on()) return;
    const f = note(combo - 1);
    tone(f, 0, 0.09, { type: 'triangle', vol: 0.06 });
    tone(f * 1.5, 0.055, 0.13, { vol: 0.05 });
  },
  wrong() { if (on()) tone(196, 0, 0.18, { type: 'triangle', vol: 0.05, to: 147 }); },
  tick() { if (on()) tone(880, 0, 0.04, { vol: 0.025 }); },
  milestone() { if (on()) arp([0, 4, 7, 12, 16], 0.06, 0.14, 0.06); },
  quest() { if (on()) { arp([7, 12], 0.09, 0.2, 0.07); } },
  levelUp() { if (on()) { arp([0, 4, 7, 12, 16, 19, 24], 0.07, 0.22, 0.06); tone(1046.5, 0.5, 0.6, { vol: 0.04 }); } },
  goal() { if (on()) { arp([0, 7, 12, 16, 19, 24], 0.09, 0.3, 0.07); tone(523.25, 0.55, 0.7, { vol: 0.04, type: 'triangle' }); } },
  shake() { if (on()) [0, 0.09, 0.18].forEach((t) => tone(150, t, 0.05, { type: 'square', vol: 0.025 })); },
  chest(big: boolean) { if (on()) arp(big ? [0, 4, 7, 12, 16, 19, 24, 28] : [7, 12, 16, 19], 0.05, 0.18, 0.06); },
};

export function buzz(pattern: number | number[]) {
  const s = getSettings();
  if (s.game === false || s.gameVibrate === false) return;
  // browsers refuse (and log an error) before the first tap on the page
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (ua && !ua.hasBeenActive) return;
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}
