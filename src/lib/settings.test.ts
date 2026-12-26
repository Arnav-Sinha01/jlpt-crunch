import { describe, expect, it, vi } from 'vitest';

vi.mock('../db/db', () => ({ db: {} }));
import { nextSitting } from './settings';

describe('nextSitting', () => {
  it.each([
    [new Date(2026, 10, 15), '2026-12-06', '2026-12-03'],
    [new Date(2026, 11, 6, 23), '2026-12-06', '2026-12-03'], // still the exam on exam day
    [new Date(2026, 11, 7), '2027-07-04', '2027-07-01'], // the day after, over the new year
    [new Date(2027, 6, 5), '2027-12-05', '2027-12-02'],
    [new Date(2029, 5, 1), '2029-07-01', '2029-06-28'], // the 1st is a Sunday, and the cutoff falls in June
  ])('from %s', (now, examDate, newCutoff) => expect(nextSitting(now)).toEqual({ examDate, newCutoff }));
});
