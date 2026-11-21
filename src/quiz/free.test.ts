/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KANA, KANA_BY_ID } from '../data/kana';
import type { GrammarPoint, KanjiEntry, VocabEntry } from '../data/types';
import { buildIsRight, buildQ, capChunks, chunkText, chunkTokens, grammarQs, indexVocab, kanaDistractors, kanaQs, kanjiQs, seeded, vocabQs, type FreeQ } from './free';

const load = <T,>(f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data', f), 'utf8')) as T;
const grammar = load<GrammarPoint[]>('grammar.json');
const vocab = load<VocabEntry[]>('vocab.json');
const kanji = load<KanjiEntry[]>('kanji.json');
const ex = (id: string, i = 0) => grammar.find((g) => g.id === id)!.ex[i];
const texts = (id: string, i = 0) => capChunks(chunkTokens(ex(id, i).t)).map(chunkText);

describe('sentence chunks', () => {
  it('keeps particles, endings and helper verbs with their word', () => {
    expect(texts('n5-te-kudasai')).toEqual(['ここに', '名前を', '書いてください。']);
    expect(texts('n4-relative-clauses', 1)).toEqual(['眼鏡を', 'かけている', '人が', '田中さんです。']);
  });
  it('never loses or reorders text, for every grammar example', () => {
    for (const g of grammar) for (const x of g.ex) {
      const c = capChunks(chunkTokens(x.t));
      expect(c.map(chunkText).join('')).toBe(x.t.map((t) => t[0]).join(''));
      expect(c.length).toBeLessThanOrEqual(6);
    }
  });
  it('builds a shuffled question that checks by text', () => {
    const q = buildQ(ex('n4-relative-clauses', 1), 'g:x', 'k', undefined, seeded(3)) as Extract<FreeQ, { k: 'build' }>;
    expect(q.chunks.length).toBe(4);
    expect(q.order.map((i) => chunkText(q.chunks[i])).join('')).not.toBe(chunkText(q.t));
    expect(buildIsRight(q, [0, 1, 2, 3])).toBe(true);
    expect(buildIsRight(q, [1, 0, 2, 3])).toBe(false);
  });
  it('most grammar points have at least one buildable sentence', () => {
    const n = grammar.filter((g) => g.ex.some((x) => buildQ(x, '', '', undefined, seeded(1)))).length;
    expect(n / grammar.length).toBeGreaterThan(0.9);
  });
});

const opts = (q: FreeQ) => (q.k === 'mc' ? q.opts.map((o) => o.text) : []);
describe('question builders', () => {
  it('kana distractors never sound the same as the answer', () => {
    for (const k of KANA) for (const d of kanaDistractors(k, 3, seeded(7))) expect(d.romaji.some((r) => k.romaji.includes(r)), `${k.ch}/${d.ch}`).toBe(false);
    const ji = kanaDistractors(KANA_BY_ID.get('kana:じ')!, 3, seeded(1)).map((x) => x.ch);
    expect(ji).not.toContain('ぢ');
    const nu = kanaDistractors(KANA_BY_ID.get('kana:ぬ')!, 3, seeded(1)).map((x) => x.ch);
    expect(nu).toContain('め');
  });
  it('every multiple-choice question has 4 distinct options with the answer among them', () => {
    const r = seeded(11);
    const ix = indexVocab(vocab);
    const study = kanji.filter((k) => k.l >= 3 && k.l <= 5);
    const byChar = new Map(kanji.map((k) => [k.c, k]));
    const byId = new Map(vocab.map((v) => [v.id, v]));
    const qs = [
      ...kanaQs(KANA, 'mix', r),
      ...vocabQs(vocab.filter((_, i) => i % 7 === 0), 'mix', ix, r),
      ...kanjiQs(study.filter((_, i) => i % 3 === 0), 'mix', study, byChar, byId, r),
    ];
    expect(qs.length).toBeGreaterThan(900);
    for (const q of qs) if (q.k === 'mc') {
      expect(new Set(opts(q)).size, q.key).toBe(4);
      expect(q.a).toBeGreaterThanOrEqual(0);
    }
  });
  it('replaying with the same seed rebuilds the same quiz', () => {
    const ix = indexVocab(vocab);
    const words = vocab.slice(0, 30);
    const a = vocabQs(words, 'mix', ix, seeded(5)).map((q) => q.key + opts(q).join());
    const b = vocabQs(words, 'mix', ix, seeded(5)).map((q) => q.key + opts(q).join());
    expect(a).toEqual(b);
  });
  it('grammar mix gives each point its exam items plus sentences to build', () => {
    const pts = grammar.filter((g) => g.id.startsWith('n5-')).slice(0, 5);
    const qs = grammarQs(pts, 'mix', seeded(2));
    expect(qs.filter((q) => q.k === 'gram').length).toBe(pts.reduce((a, g) => a + g.q.length, 0));
    expect(qs.some((q) => q.k === 'build')).toBe(true);
  });
});
