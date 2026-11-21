/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Sentence, VocabEntry } from './types';

const load = <T,>(f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data', f), 'utf8')) as T;
const vocab = load<VocabEntry[]>('vocab.json');
const extra = load<VocabEntry[]>('vocab-extra.json');
const sentences = new Set(load<Sentence[]>('sentences.json').map((s) => s.id));

describe('optional N3+ extra words', () => {
  it('are a separate set with their own ids, flagged as extra', () => {
    expect(extra.length).toBeGreaterThanOrEqual(400);
    expect(extra.every((v) => v.x === 1 && v.l === 3 && /^vx-\d{4}$/.test(v.id))).toBe(true);
    expect(new Set(extra.map((v) => v.id)).size).toBe(extra.length);
    expect(vocab.some((v) => v.x)).toBe(false);
  });
  it('never repeat a list word (same spelling, or same word and reading)', () => {
    const forms = new Set(vocab.flatMap((v) => [v.w, ...(v.alt ?? [])]));
    const wr = new Set(vocab.map((v) => `${v.w}|${v.r}`));
    expect(extra.filter((v) => forms.has(v.w) || wr.has(`${v.w}|${v.r}`)).map((v) => v.w)).toEqual([]);
  });
  it('are ranked by frequency and each has example sentences that exist', () => {
    expect(extra.map((v) => v.rank)).toEqual(extra.map((_, i) => i + 1));
    for (let i = 1; i < extra.length; i++) expect(extra[i].f).toBeLessThanOrEqual(extra[i - 1].f);
    expect(extra.filter((v) => !v.s?.length).length).toBe(0);
    expect(extra.flatMap((v) => v.s ?? []).every((id) => sentences.has(id))).toBe(true);
  });
  it('include the common words the official N3 sample tested that the lists file under N2', () => {
    const have = new Set(extra.map((v) => v.w));
    for (const w of ['出張', '余る', '曲げる', '慰める', '姿勢', '工事']) expect(have.has(w), w).toBe(true);
  });
});
