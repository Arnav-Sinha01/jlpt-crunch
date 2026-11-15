import { describe, expect, it } from 'vitest';
import { grade, newCardRow, sweepKnownCard, Rating } from '../src/srs/scheduler';

const EXAM = '2026-12-06';
const now = new Date(2026, 10, 15, 12).getTime();

describe('exam-aware scheduler', () => {
  it('never schedules a review after the exam', () => {
    const exam = new Date(2026, 11, 6, 23, 59).getTime();
    let c = newCardRow('v5-0001', 'vocab', 'word', 5, 'learn', now);
    let t = now, n = 0;
    while (t < exam - 86400000 && n++ < 30) {
      c = grade(c, Rating.Easy, EXAM, t);
      expect(c.due).toBeLessThanOrEqual(exam); // every review before the exam lands on/before exam day
      t = Math.max(c.due, t + 3600000);
    }
    expect(n).toBeGreaterThan(2);
  });
  it('sweep-known cards get a 2–9 day first verification', () => {
    for (let i = 0; i < 20; i++) {
      const c = sweepKnownCard('v5-0001', 'vocab', 'word', 5, EXAM, now);
      const days = (c.due - now) / 86400000;
      expect(days).toBeGreaterThanOrEqual(2);
      expect(days).toBeLessThanOrEqual(10);
      expect(c.state).toBe(2);
    }
  });
  it('again on a new card stays in learning', () => {
    const c = grade(newCardRow('x', 'vocab', 'word', 5, 'learn', now), Rating.Again, EXAM, now);
    expect(c.due - now).toBeLessThan(15 * 60000);
  });
});
