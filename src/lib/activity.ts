import { useEffect } from 'react';
import { db } from '../db/db';
import { dayKey } from './dates';

/**
 * Counts study time only while the app is visible and the user interacted in the last 90s.
 * Flushes to the `daily` table every 15 seconds.
 */
export function useActivityTimer() {
  useEffect(() => {
    let last = Date.now();
    let pending = 0;
    const bump = () => { last = Date.now(); };
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const tick = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < 90_000) pending += 5;
    }, 5000);
    const flush = async () => {
      if (!pending) return;
      const add = pending; pending = 0;
      const day = dayKey();
      await db.transaction('rw', db.daily, async () => {
        const row = (await db.daily.get(day)) ?? { day, activeSec: 0 };
        row.activeSec += add;
        await db.daily.put(row);
      });
    };
    const fl = window.setInterval(flush, 15_000);
    const onHide = () => { if (document.visibilityState === 'hidden') void flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { evs.forEach((e) => window.removeEventListener(e, bump)); clearInterval(tick); clearInterval(fl); document.removeEventListener('visibilitychange', onHide); void flush(); };
  }, []);
}
