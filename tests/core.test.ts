import { describe, expect, it } from 'vitest';
import { trackQuota, feasibility, phaseOf } from '../src/planner/quota';
import { alignFurigana, morae, pitchPattern, readingMatches } from '../src/lang/jp';
import { addDays, daysBetween } from '../src/lib/dates';
import { KANA } from '../src/data/kana';

const D = { today: '2026-11-15', examDay: '2026-12-06', newCutoff: '2026-12-03' };
const T = { remaining: 1900, introducedToday: 0, dueNow: 0, reviewedToday: 0, secPerNew: 40, secPerReview: 10 };

describe('quota engine', () => {
  it('spreads remaining items over learning days including today', () => {
    const q = trackQuota(T, D);
    expect(q.learningDaysLeft).toBe(19);
    expect(q.minNew).toBe(100);
    expect(q.stretchNew).toBe(130);
  });
  it('items introduced today count toward today and do not raise the minimum', () => {
    const q = trackQuota({ ...T, remaining: 1860, introducedToday: 40 }, D);
    expect(q.minNew).toBe(100);
    expect(q.leftNew).toBe(60);
  });
  it('a shortfall is spread across the remaining days, not dumped on tomorrow', () => {
    // did only 20 yesterday out of 100: tomorrow's quota rises modestly
    const q = trackQuota({ ...T, remaining: 1880 }, { ...D, today: '2026-11-16' });
    expect(q.minNew).toBe(Math.ceil(1880 / 18));
    expect(q.minNew).toBeLessThan(110);
  });
  it('no new items after the cutoff', () => {
    const q = trackQuota(T, { ...D, today: '2026-12-04' });
    expect(q.minNew).toBe(0);
  });
  it('feasibility projects coverage when the budget is too small', () => {
    const q = trackQuota({ ...T, dueNow: 200 }, D);
    const f = feasibility([{ q, t: { ...T, dueNow: 200 } }], 60);
    expect(f.ok).toBe(false);
    expect(f.coverage).toBeGreaterThan(0);
    expect(f.coverage).toBeLessThan(1);
  });
  it('phases', () => {
    expect(phaseOf(D)).toBe('learn');
    expect(phaseOf({ ...D, today: '2026-12-04' })).toBe('consolidate');
    expect(phaseOf({ ...D, today: '2026-12-05' })).toBe('taper');
    expect(phaseOf({ ...D, today: '2026-12-06' })).toBe('exam');
  });
});

describe('dates', () => {
  it('daysBetween / addDays', () => {
    expect(daysBetween('2026-11-15', '2026-12-06')).toBe(21);
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
  });
});

describe('japanese helpers', () => {
  it('aligns furigana over kanji only', () => {
    expect(alignFurigana('食べ物', 'たべもの')).toEqual([{ text: '食', rt: 'た' }, { text: 'べ' }, { text: '物', rt: 'もの' }]);
    expect(alignFurigana('お金持ち', 'おかねもち')).toEqual([{ text: 'お' }, { text: '金持', rt: 'かねも' }, { text: 'ち' }]);
    expect(alignFurigana('すし', 'すし')).toEqual([{ text: 'すし' }]);
  });
  it('splits morae', () => {
    expect(morae('きょうしつ')).toEqual(['きょ', 'う', 'し', 'つ']);
    expect(morae('がっこう')).toEqual(['が', 'っ', 'こ', 'う']);
  });
  it('pitch patterns', () => {
    expect(pitchPattern(3, 0)).toEqual({ highs: [false, true, true], particleHigh: true });
    expect(pitchPattern(3, 1).highs).toEqual([true, false, false]);
    expect(pitchPattern(4, 2).highs).toEqual([false, true, false, false]);
  });
  it('reading answers accept romaji, katakana and alternatives', () => {
    expect(readingMatches('taberu', 'たべる')).toBe(true);
    expect(readingMatches('タベル', 'たべる')).toBe(true);
    expect(readingMatches('こうこう', 'こうこう; こうとうがっこう')).toBe(true);
    expect(readingMatches('こうこ', 'こうこう')).toBe(false);
    expect(readingMatches('', 'たべる')).toBe(false);
  });
});

describe('kana data', () => {
  it('has unique ids and full coverage', () => {
    const ids = new Set(KANA.map((k) => k.id));
    expect(ids.size).toBe(KANA.length);
    expect(KANA.filter((k) => k.script === 'hiragana' && k.group === 'basic')).toHaveLength(46);
    expect(KANA.filter((k) => k.script === 'katakana' && k.group === 'basic')).toHaveLength(46);
    expect(KANA.filter((k) => k.group === 'basic').every((k) => k.mnemonic)).toBe(true);
  });
});
