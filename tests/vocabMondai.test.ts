import { describe, expect, it } from 'vitest';
import type { KanjiEntry, Sentence, Token, VocabEntry } from '../src/data/types';
import { buildMondai, hyoukiDistractors, indexContexts, indexMondaiData, kanaMutations, locate, yomiDistractors, type MondaiData } from '../src/quiz/vocabMondai';

const V = (id: string, w: string, r: string, p: string[], extra: Partial<VocabEntry> = {}): VocabEntry => ({ id, l: 5, w, r, m: id, f: 0, rank: 0, p, ...extra } as VocabEntry);
const K = (c: string, on: string[], kun: string[], m: string, extra: Partial<KanjiEntry> = {}): KanjiEntry => ({ c, l: 5, m: [m], on, kun, st: 9, parts: [], comp: [], fam: [], look: [], v: [], ...extra } as unknown as KanjiEntry);

// 私はパンを食べています。
const tabete: Token[] = [
  ['私', '私', 'わたし', 'n', '代名詞'], ['は', 'は', 'は', 'prt', '係助詞'], ['パン', 'パン', 'ぱん', 'n', '一般'], ['を', 'を', 'を', 'prt', '格助詞'],
  ['食べ', '食べる', 'たべ', 'v', '自立', '連用形'], ['て', 'て', 'て', 'prt', '接続助詞'], ['い', 'いる', 'い', 'v', '非自立', '連用形'], ['ます', 'ます', 'ます', 'aux', '', '基本形'], ['。', '。', '。', 'sym', '句点'],
];
// 私の学校はとても大きいです。
const gakkou: Token[] = [
  ['私', '私', 'わたし', 'n', '代名詞'], ['の', 'の', 'の', 'prt', '連体化'], ['学校', '学校', 'がっこう', 'n', '一般'], ['は', 'は', 'は', 'prt', '係助詞'],
  ['とても', 'とても', 'とても', 'adv', '助詞類接続'], ['大きい', '大きい', 'おおきい', 'adj', '自立', '基本形'], ['です', 'です', 'です', 'aux', '', '基本形'], ['。', '。', '。', 'sym', '句点'],
];
const S1: Sentence = { id: 1, j: '私はパンを食べています。', e: 'I am eating bread.', t: tabete };
const S2: Sentence = { id: 2, j: '私の学校はとても大きいです。', e: 'My school is very big.', t: gakkou };

const vocab = [
  V('taberu', '食べる', 'たべる', ['v1', 'vt'], { s: [1] }),
  V('kaku', '書く', 'かく', ['v5k', 'vt']), V('yomu', '読む', 'よむ', ['v5m', 'vt']), V('miru', '見る', 'みる', ['v1', 'vt']), V('nomu', '飲む', 'のむ', ['v5m', 'vt']),
  V('gakkou', '学校', 'がっこう', ['n'], { s: [2] }), V('eki', '駅', 'えき', ['n']), V('heya', '部屋', 'へや', ['n']), V('mise', '店', 'みせ', ['n']),
];
const kanji = [
  K('食', ['ショク', 'ジキ'], ['く.う', 'た.べる'], 'eat'), K('学', ['ガク'], ['まな.ぶ'], 'study', { look: ['字'] }), K('校', ['コウ', 'キョウ'], [], 'school', { look: ['枚'] }),
  K('字', ['ジ'], ['あざ'], 'character'), K('枚', ['マイ'], [], 'sheet'), K('交', ['コウ'], ['まじ.わる'], 'mix'), K('啇', ['テキ'], [], '', { l: 0 }),
];
const data = (): MondaiData => ({ vocab, kanjiByChar: new Map(kanji.map((k) => [k.c, k])), sentences: new Map([[1, S1], [2, S2]]), ...indexMondaiData(vocab, kanji), ctx: indexContexts([S1, S2]) });

describe('kana mutations (漢字読み traps)', () => {
  it('produces the classic exam mistakes and never the original', () => {
    const m = kanaMutations('がっこう').map((x) => x.s);
    expect(m).toContain('かっこう'); // voicing
    expect(m).toContain('がこう'); // small っ dropped
    expect(m).toContain('がっこ'); // long vowel shortened
    expect(m).not.toContain('がっこう');
  });
  it('rejects impossible kana strings', () => {
    for (const r of ['しょう', 'きゅう', 'せんせい', 'ちょっと']) for (const { s } of kanaMutations(r)) {
      expect(s).not.toMatch(/^[んっゃゅょ]/);
      expect(s).not.toMatch(/っ$/);
      expect(s).not.toMatch(/(.)\1\1/);
    }
  });
});

describe('distractors', () => {
  const byChar = new Map(kanji.map((k) => [k.c, k]));
  it('yomi gives three distinct wrong readings', () => {
    const d = yomiDistractors('学校', 'がっこう', byChar, new Set(['がっこう']));
    expect(d).toHaveLength(3);
    expect(new Set(d.map((x) => x.text)).size).toBe(3);
    expect(d.map((x) => x.text)).not.toContain('がっこう');
    for (const x of d) expect(x.why).toBeTruthy();
  });
  it('hyouki swaps in look-alikes and same-sound kanji but never unlisted ones', () => {
    const d = hyoukiDistractors('学校', 'がっこう', vocab[5], byChar, [], indexMondaiData(vocab, kanji).studyKanjiByOn);
    const texts = d.map((x) => x.text);
    expect(texts).not.toContain('学校');
    expect(texts.join('')).not.toContain('啇');
    expect(texts.some((t) => t === '字校' || t === '学枚' || t === '学交')).toBe(true);
  });
});

describe('locating the word', () => {
  it('takes て into the span for verbs, since the stem differs by verb group', () => {
    const loc = locate(S1, vocab[0])!;
    expect(loc.surface).toBe('食べて');
    expect(loc.reading).toBe('たべて');
    expect(loc.slot?.f).toBe('te');
    expect(loc.after[0][0]).toBe('い');
  });
  it('refuses a token whose part of speech does not match', () => {
    const fake: Sentence = { id: 3, j: '学校。', e: '', t: [['学校', '学校', 'がっこう', 'v', '自立', '基本形'], ['。', '。', '。', 'sym']] };
    expect(locate(fake, vocab[5])).toBeNull();
  });
});

describe('buildMondai', () => {
  it('文脈規定: verb distractors are conjugated into the same slot', () => {
    for (let i = 0; i < 10; i++) {
      const q = buildMondai('bunmyaku', vocab[0], data())!;
      expect(q).toBeTruthy();
      expect(q.options[q.answer].text).toBe('食べて');
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      for (const o of q.options) expect(o.text).toMatch(/[てで]$/);
    }
  });
  it('漢字読み and 表記 mark the right answer', () => {
    const y = buildMondai('yomi', vocab[5], data())!;
    expect(y.options[y.answer].text).toBe('がっこう');
    expect(y.target.surface).toBe('学校');
    const h = buildMondai('hyouki', vocab[5], data());
    if (h) expect(h.options[h.answer].text).toBe('学校');
  });
  it('skips kana-only words for reading questions', () => {
    const kana = V('totemo', 'とても', 'とても', ['adv']);
    expect(buildMondai('yomi', kana, data())).toBeNull();
  });
});
