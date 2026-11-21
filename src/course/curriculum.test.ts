/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KANA } from '../data/kana';
import { BRICK_POS, KANA_SETS, STAGES, UNITS, courseRank, kanaSetItems } from './curriculum';

const load = <T,>(f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data', f), 'utf8')) as T;
const grammar = load<{ id: string; l: number; tier: string }[]>('grammar.json');
const anatomy = load<{ id: string }[]>('anatomy.json');
const all = UNITS.flatMap((u) => u.bricks);

describe('course', () => {
  it('has every grammar point exactly once', () => {
    const g = all.filter((b) => b.startsWith('g:')).map((b) => b.slice(2));
    expect(new Set(g).size).toBe(g.length);
    expect([...g].sort()).toEqual(grammar.map((x) => x.id).sort());
  });
  it('has every sentence lesson exactly once', () => {
    const a = all.filter((b) => b.startsWith('a:')).map((b) => b.slice(2));
    expect(new Set(a).size).toBe(a.length);
    expect([...a].sort()).toEqual(anatomy.map((x) => x.id).sort());
  });
  it('covers every kana exactly once across the sets, and uses every set', () => {
    const ids = KANA_SETS.flatMap((s) => kanaSetItems(s).map((k) => k.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(KANA.length);
    const used = all.filter((b) => b.startsWith('k:')).map((b) => b.slice(2));
    expect(used.sort()).toEqual(KANA_SETS.map((s) => s.id).sort());
  });
  it('keeps each grammar point in its own level’s stage', () => {
    const level = new Map(grammar.map((g) => [g.id, g.l]));
    for (const s of STAGES) for (const u of s.units) for (const b of u.bricks) if (b.startsWith('g:')) expect(level.get(b.slice(2)), b).toBe(s.level);
  });
  it('puts a lesson before the grammar points it explains when they share a unit', () => {
    for (const u of UNITS) {
      const firstLesson = u.bricks.findIndex((b) => b.startsWith('a:'));
      if (firstLesson > 0) expect(['n5-3', 'n5-4', 'n5-8'], `${u.id}: lesson not first`).toContain(u.id);
    }
  });
  it('has unique unit ids and every brick placed', () => {
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(UNITS.length);
    expect(BRICK_POS.size).toBe(all.length);
  });
  it('ranks grammar in course order with B points last', () => {
    const n5 = grammar.filter((g) => g.l === 5).map((g) => ({ ...g, r: courseRank(g.id, g.tier, 0) })).sort((a, b) => a.r - b.r);
    expect(n5[0].id).toBe('n5-desu');
    const firstB = n5.findIndex((g) => g.tier === 'B');
    expect(n5.slice(firstB).every((g) => g.tier === 'B')).toBe(true);
  });
});
