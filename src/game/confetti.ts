import { getSettings } from '../lib/settings';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#0ea5e9', '#a855f7', '#f472b6'];

/** A short burst of confetti on a throwaway canvas that removes itself. Off with reduced motion or the setting. */
export function confetti(big = false) {
  const s = getSettings();
  if (s.game === false || s.gameFx === false) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const g = c.getContext('2d');
  if (!g) { c.remove(); return; }
  g.scale(dpr, dpr);
  const n = big ? 140 : 70;
  const ps = Array.from({ length: n }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? innerWidth * 0.15 : innerWidth * 0.85, y: innerHeight * 0.75,
      vx: (fromLeft ? 1 : -1) * (2 + Math.random() * 6), vy: -(9 + Math.random() * 7),
      r: 3 + Math.random() * 4, a: Math.random() * Math.PI, va: (Math.random() - 0.5) * 0.3,
      col: COLORS[i % COLORS.length],
    };
  });
  const t0 = performance.now(), life = big ? 2200 : 1600;
  const frame = (t: number) => {
    const k = (t - t0) / life;
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (k >= 1) { c.remove(); return; }
    g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
    for (const p of ps) {
      p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.col; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
