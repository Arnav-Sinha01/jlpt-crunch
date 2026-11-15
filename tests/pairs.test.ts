import { describe, expect, it } from 'vitest';
import type { KanjiEntry, Sentence, Token, VocabEntry } from '../src/data/types';
import type { MistakeRow } from '../src/db/db';
import { buildKanjiPairQ, buildWordPairQ, collectPairs, trapOf } from '../src/quiz/pairs';
import { kanaMutations, type MondaiData } from '../src/quiz/vocabMondai';

const V = (id: string, w: string, r: string, p: string[], extra: Partial<VocabEntry> = {}): VocabEntry => ({ id, l: 4, w, r, m: id, f: 0, rank: 0, p, ...extra } as VocabEntry);
const K = (c: string, v: string[]): KanjiEntry => ({ c, l: 4, m: [c + '-meaning'], on: ['フ'], kun: [], st: 9, parts: [], comp: [], fam: [], look: [], v } as unknown as KanjiEntry);
const row = (x: Partial<MistakeRow>): MistakeRow => ({ itemId: 'x', track: 'vocab', kind: 'mondai-bunmyaku', prompt: '', chosen: '', correct: '', ts: 1, ...x });

describe('collectPairs', () => {
  it('merges both directions of a confusion and counts them', () => {
    const pairs = collectPairs([
      row({ itemId: 'a', chosenId: 'b', ts: 5 }), row({ itemId: 'b', chosenId: 'a', ts: 9 }), row({ itemId: 'c', chosenId: 'a' }),
      row({ itemId: 'w', kind: 'mondai-hyouki', kanjiPair: ['負', '員'] }), row({ itemId: 'z' }),
    ]);
    expect(pairs.map((p) => p.key)).toEqual(['word:a|b', 'word:a|c', 'kanji:員|負']);
    expect(pairs[0].n).toBe(2);
    expect(pairs[0].last).toBe(9);
  });
});

describe('trapOf', () => {
  it('maps every distractor explanation to a trap type', () => {
    for (const m of kanaMutations('しゅっぱつ').concat(kanaMutations('せんせい'), kanaMutations('がっこう'))) expect(trapOf('mondai-yomi', m.why)).not.toBeNull();
    expect(trapOf('mondai-hyouki', '員 looks like 負 (員 = employee)')).toBe('lookalike');
    expect(trapOf('mondai-hyouki', '合う is a different word (to fit)')).toBe('homophone');
    expect(trapOf('mondai-bunmyaku')).toBe('context');
    expect(trapOf('review', 'whatever')).toBeNull();
  });
});

describe('pair questions', () => {
  const makeru = V('makeru', '負ける', 'まける', ['v1', 'vi']);
  const kaku = V('kaku', '書く', 'かく', ['v5k', 'vt'], { s: [1] });
  const yomu = V('yomu', '読む', 'よむ', ['v5m', 'vt']);
  const byId = new Map([makeru, kaku, yomu].map((v) => [v.id, v]));
  it('kanji pair blanks the kanji of a real word and offers both', () => {
    const kanji = new Map([['負', K('負', ['makeru'])], ['員', K('員', [])]]);
    for (let i = 0; i < 10; i++) {
      const q = buildKanjiPairQ({ key: 'kanji:員|負', kind: 'kanji', a: '員', b: '負', n: 1, last: 0 }, kanji, byId)!;
      expect(q.word).toMatchObject({ pre: '', post: 'ける', r: 'まける' });
      expect(q.options[q.answer].text).toBe('負');
      expect(q.options.map((o) => o.text).sort()).toEqual(['負', '員'].sort());
    }
  });
  it('word pair conjugates the other word into the sentence slot, or falls back to meaning', () => {
    const t: Token[] = [['昨日', '昨日', 'きのう', 'n'], ['友達', '友達', 'ともだち', 'n'], ['に', 'に', 'に', 'prt'], ['長い', '長い', 'ながい', 'adj', '自立', '基本形'], ['手紙', '手紙', 'てがみ', 'n'], ['を', 'を', 'を', 'prt'], ['書い', '書く', 'かい', 'v', '自立', '連用タ接続'], ['た', 'た', 'た', 'aux', '', '基本形'], ['。', '。', '。', 'sym']];
    const s: Sentence = { id: 1, j: '昨日友達に長い手紙を書いた。', e: 'I wrote a letter.', t };
    const d = { vocab: [...byId.values()], kanjiByChar: new Map(), sentences: new Map([[1, s]]), byReading: new Map(), studyKanjiByOn: new Map() } as MondaiData;
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const q = buildWordPairQ({ key: 'word:kaku|yomu', kind: 'word', a: 'kaku', b: 'yomu', n: 1, last: 0 }, d, byId)!;
      seen.add(q.prompt);
      if (q.prompt === 'sentence') expect(q.options.map((o) => o.text).sort()).toEqual(['書いた', '読んだ'].sort());
      else expect(q.meaning).toBe('yomu');
    }
    // 書く has a sentence (cloze); 読む has none (meaning question)
    expect(seen).toEqual(new Set(['sentence', 'meaning']));
  });
});
