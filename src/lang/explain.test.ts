/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { GrammarPoint, Sentence } from '../data/types';
import { explainSentence } from './explain';

const load = <T,>(f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data', f), 'utf8')) as T;
const grammar = load<GrammarPoint[]>('grammar.json');
const ex = (id: string, i = 0) => grammar.find((g) => g.id === id)!.ex[i];
const run = (x: { j: string; t: Sentence['t'] }) => explainSentence(x.t, x.j, grammar);

describe('sentence explainer', () => {
  it('labels each phrase by its particle and finds the main verb', () => {
    const r = run(ex('n5-te-kudasai'));
    expect(r.chunks.map((c) => c.label)).toEqual(['target / time / place (に)', 'object (を)', 'MAIN verb: て-form, please (てください)']);
    expect(r.grammar).toEqual(expect.arrayContaining(['n5-te-kudasai', 'n5-wo-object', 'n5-te-form']));
    expect(r.forms[0]).toMatchObject({ surface: '書いてください', base: '書く' });
  });
  it('spots a clause describing the next noun', () => {
    const r = run(ex('n4-relative-clauses', 1));
    expect(r.chunks[1].label).toBe('describes 人 →');
    expect(r.grammar).toEqual(expect.arrayContaining(['n4-relative-clauses', 'n5-te-iru', 'n5-ga-subject']));
  });
  it('reads polite negative and past endings', () => {
    const r = run(ex('n3-wake-dewanai', 1));
    expect(r.chunks[r.chunks.length - 1].tone).toBe('main');
    expect(r.grammar).toContain('n3-wake-dewanai');
  });
  it('finds the point itself in most of its own examples', () => {
    let hit = 0, n = 0;
    for (const g of grammar) for (const x of g.ex) { n++; if (run(x).grammar.includes(g.id)) hit++; }
    expect(hit / n).toBeGreaterThan(0.6);
  });
  it('never throws and labels the last phrase as the main one', () => {
    for (const g of grammar) for (const x of g.ex) {
      const r = run(x);
      const lastLabelled = r.chunks.filter((c) => c.label).pop();
      expect(lastLabelled?.tone, x.j).toBe('main');
    }
  });
});
