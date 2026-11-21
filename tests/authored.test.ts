import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { IkItem, VocabEntry, VocabQData, YhItem } from '../src/data/types';
import { buildIikae, buildYouhou, pickAuthored } from '../src/quiz/authored';

const data = JSON.parse(fs.readFileSync('public/data/vocabq.json', 'utf8')) as VocabQData;
// list words and the optional extra words: the app looks both up by id
const vocab = ['vocab.json', 'vocab-extra.json'].flatMap((f) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8')) as VocabEntry[]);
const byId = new Map(vocab.map((v) => [v.id, v]));

describe('hand-written 言い換え / 用法 data', () => {
  it('has items at every level, with 用法 at N4 and N3 too', () => {
    for (const l of [5, 4, 3]) expect(data.iikae.filter((x) => x.l === l).length).toBeGreaterThanOrEqual(40);
    for (const l of [4, 3]) expect(data.youhou.filter((x) => x.l === l).length).toBeGreaterThanOrEqual(40);
  });
  it('every item has 4 distinct options, glosses or fixes, and a resolvable word', () => {
    for (const it of data.iikae) {
      expect(new Set(it.o.map((o) => o.text)).size).toBe(4);
      expect(it.o.every((o) => o.g && o.t.length)).toBe(true);
      expect(it.target.length).toBeGreaterThan(0);
      if (it.v) expect(byId.has(it.v)).toBe(true);
    }
    for (const it of data.youhou) {
      expect(new Set(it.o.map((o) => o.text)).size).toBe(4);
      expect(it.o[0].fix).toBeUndefined();
      expect(it.o.slice(1).every((o) => !!o.fix)).toBe(true);
      expect(it.o.every((o) => o.word.length > 0)).toBe(true);
      if (it.v) expect(byId.has(it.v)).toBe(true);
    }
  });
  it('ids are unique', () => {
    const ids = [...data.iikae, ...data.youhou].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('building questions', () => {
  it('言い換え: the answer is the first authored option, wherever it lands', () => {
    for (const it of data.iikae.slice(0, 30)) {
      const q = buildIikae(it, byId);
      expect(q.options).toHaveLength(4);
      expect(q.options[q.answer].text).toBe(it.o[0].text);
      expect(q.kind).toBe('iikae');
      expect(q.l).toBe(it.l);
    }
  });
  it('用法: only the wrong sentences carry a fix', () => {
    for (const it of data.youhou.slice(0, 30)) {
      const q = buildYouhou(it, byId);
      expect(q.options[q.answer].text).toBe(it.o[0].text);
      expect(q.options[q.answer].why).toBeUndefined();
      expect(q.options.filter((o) => o.why)).toHaveLength(3);
      expect(q.options.every((o) => o.parts?.length === 3)).toBe(true);
    }
  });
  it('words missing from the lists get a stand-in entry with a w: id', () => {
    const off = data.iikae.find((x) => !x.v) as IkItem;
    expect(off).toBeTruthy();
    const q = buildIikae(off, byId);
    expect(q.v.id.startsWith('w:')).toBe(true);
    expect(q.v.w).toBe(off.w);
  });
});

describe('pickAuthored', () => {
  const pool = [{ id: 'a' }, { id: 'b' }, { id: 'c' }] as (IkItem | YhItem)[];
  it('serves unseen items before seen ones', () => {
    for (let i = 0; i < 20; i++) expect(pickAuthored(pool, { a: [1, 1], b: [1, 1] }, [])?.id).toBe('c');
  });
  it('serves missed items before ones you got right', () => {
    for (let i = 0; i < 20; i++) expect(pickAuthored(pool, { a: [2, 2], b: [0, 1], c: [3, 3] }, [])?.id).toBe('b');
  });
  it('avoids recent items while others remain', () => {
    for (let i = 0; i < 20; i++) expect(pickAuthored(pool, {}, ['a', 'b'])?.id).toBe('c');
    expect(pickAuthored(pool, {}, ['a', 'b', 'c'])).not.toBeNull();
    expect(pickAuthored([], {}, [])).toBeNull();
  });
});
