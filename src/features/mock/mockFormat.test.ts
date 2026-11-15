import { describe, expect, it } from 'vitest';
import type { ListenItem, Passage } from '../../data/types';
import { scoreMock, specQs, unitKey, type MSection, type MUnit } from './mockFormat';

// official question counts per section (jlpt.jp; N4/N5 from the Dec 2020 revision)
describe('full mock format matches the papers', () => {
  it('N3: 35 / 38 / 28 questions in 30 / 70 / 40 min', () => {
    expect(specQs(3, 'full').map((s) => [s.n, s.min])).toEqual([[35, 30], [38, 70], [28, 40]]);
  });
  it('N4: 28 / 29 / 28 questions in 25 / 55 / 35 min', () => {
    expect(specQs(4, 'full').map((s) => [s.n, s.min])).toEqual([[28, 25], [29, 55], [28, 35]]);
  });
  it('N5: 21 / 22 / 24 questions in 20 / 40 / 30 min', () => {
    expect(specQs(5, 'full').map((s) => [s.n, s.min])).toEqual([[21, 20], [22, 40], [24, 30]]);
  });
  it('mini mocks stay around 20 minutes', () => {
    for (const l of [3, 4, 5] as const) {
      const min = specQs(l, 'mini').reduce((a, s) => a + s.min, 0);
      expect(min).toBeGreaterThanOrEqual(15);
      expect(min).toBeLessThanOrEqual(25);
    }
  });
});

const li = (a: number): ListenItem => ({ id: 'x', l: 3, kind: 'sokuji', setup: [], q: [], lines: [], o: [[], [], []], a, why: '', en: '', spoken: true });
const ps = (n: number): Passage => ({ id: 'p', l: 3, kind: 'mid', title: '', b: [], qs: Array.from({ length: n }, () => ({ q: [], o: [[], [], [], []], why: '' })), en: '', chars: 0, sec: 0 });

function paper(units: MUnit[][]): MSection[] {
  const keys = ['moji', 'bunpo', 'chokai'] as const;
  return units.map((u, i) => ({ key: keys[i], jp: '', en: '', min: 1, blocks: [{ no: 1, part: 'x', jp: '', units: u }] }));
}

describe('scoring', () => {
  // N3: 言語知識 = 10 grammar-choice-like units, 読解 = one 10-question passage, 聴解 = 10 items
  const gc = (): MUnit => ({ k: 'gc', g: {} as never, q: { k: 'c', s: '', o: ['a', 'b', 'c', 'd'], a: 2 }, ord: [0, 1, 2, 3] });
  const sections = paper([Array.from({ length: 10 }, gc), [{ k: 'r', p: ps(10), orders: Array.from({ length: 10 }, () => [0, 1, 2, 3]) }], Array.from({ length: 10 }, () => ({ k: 'l', item: li(1) }) as MUnit)]);
  const answers = (g: number, r: number, l: number) => {
    const a: Record<string, (number | null)[]> = {};
    for (let i = 0; i < 10; i++) a[unitKey(0, 0, i)] = [i < g ? 2 : 0];
    a[unitKey(1, 0, 0)] = Array.from({ length: 10 }, (_, i) => (i < r ? 0 : 1));
    for (let i = 0; i < 10; i++) a[unitKey(2, 0, i)] = [i < l ? 1 : null];
    return a;
  };
  it('all right is 180 and a pass', () => {
    const r = scoreMock(3, 'full', sections, answers(10, 10, 10), 0);
    expect(r.total).toBe(180);
    expect(r.pass).toBe(true);
  });
  it('a high total still fails when one section is under 19', () => {
    const r = scoreMock(3, 'full', sections, answers(10, 10, 3), 0);
    expect(r.groups.map((g) => g.score)).toEqual([60, 60, 18]);
    expect(r.total).toBe(138);
    expect(r.pass).toBe(false);
  });
  it('95 with every section over 19 passes', () => {
    const r = scoreMock(3, 'full', sections, answers(6, 5, 5), 0);
    expect(r.groups.map((g) => g.score)).toEqual([36, 30, 30]);
    expect(r.pass).toBe(true);
  });
  it('blanks count as wrong and per-part tallies add up', () => {
    const r = scoreMock(3, 'full', sections, {}, 0);
    expect(r.total).toBe(0);
    expect(r.parts[0]).toEqual({ part: 'x', ok: 0, n: 30 });
  });
  it('N4 groups 言語知識・読解 together out of 120', () => {
    const r = scoreMock(4, 'full', sections, answers(10, 0, 10), 0);
    expect(r.groups.map((g) => [g.score, g.max])).toEqual([[60, 120], [60, 60]]);
    expect(r.pass).toBe(true);
  });
});
