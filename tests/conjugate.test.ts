import { describe, expect, it } from 'vitest';
import * as wanakana from 'wanakana';
import { answerMatches, classify, conjugate, distractors, toConjugable, type Conjugable, type Form } from '../src/lang/conjugate';
import type { VocabEntry } from '../src/data/types';

const mk = (w: string, r: string, p: string[], extra: Partial<VocabEntry> = {}): Conjugable => {
  const c = toConjugable({ id: w, l: 5, w, r, m: '', f: 0, rank: 0, p, ...extra } as VocabEntry, { suruNouns: true });
  if (!c) throw new Error('not conjugable: ' + w);
  return c;
};
const W = (c: Conjugable, f: Form) => conjugate(c, f)?.w;
const R = (c: Conjugable, f: Form) => conjugate(c, f)?.r;

describe('godan verbs', () => {
  const kaku = mk('書く', 'かく', ['v5k', 'vt']);
  it('core forms', () => {
    expect(W(kaku, 'masu')).toBe('書きます');
    expect(W(kaku, 'nai')).toBe('書かない');
    expect(W(kaku, 'te')).toBe('書いて');
    expect(W(kaku, 'ta')).toBe('書いた');
    expect(W(kaku, 'tara')).toBe('書いたら');
    expect(W(kaku, 'potential')).toBe('書ける');
    expect(W(kaku, 'passive')).toBe('書かれる');
    expect(W(kaku, 'causative')).toBe('書かせる');
    expect(W(kaku, 'caus-passive')).toBe('書かされる');
    expect(conjugate(kaku, 'caus-passive')?.alt?.[0].w).toBe('書かせられる');
    expect(W(kaku, 'volitional')).toBe('書こう');
    expect(W(kaku, 'imperative')).toBe('書け');
    expect(W(kaku, 'prohibitive')).toBe('書くな');
    expect(W(kaku, 'ba')).toBe('書けば');
    expect(R(kaku, 'nakereba')).toBe('かかなければ');
  });
  it('te-form by ending', () => {
    const cases: [string, string, string, string][] = [
      ['泳ぐ', 'およぐ', 'v5g', '泳いで'], ['話す', 'はなす', 'v5s', '話して'], ['待つ', 'まつ', 'v5t', '待って'],
      ['死ぬ', 'しぬ', 'v5n', '死んで'], ['遊ぶ', 'あそぶ', 'v5b', '遊んで'], ['飲む', 'のむ', 'v5m', '飲んで'],
      ['帰る', 'かえる', 'v5r', '帰って'], ['買う', 'かう', 'v5u', '買って'],
    ];
    for (const [w, r, p, te] of cases) expect(W(mk(w, r, [p]), 'te')).toBe(te);
  });
  it('う-verbs negate with わ', () => {
    const kau = mk('買う', 'かう', ['v5u']);
    expect(W(kau, 'nai')).toBe('買わない');
    expect(W(kau, 'passive')).toBe('買われる');
  });
  it('す-verbs causative-passive is long only', () => {
    const hanasu = mk('話す', 'はなす', ['v5s']);
    expect(W(hanasu, 'caus-passive')).toBe('話させられる');
    expect(conjugate(hanasu, 'caus-passive')?.alt).toBeUndefined();
  });
  it('行く irregular te/ta', () => {
    const iku = mk('行く', 'いく', ['v5k-s']);
    expect(W(iku, 'te')).toBe('行って');
    expect(W(iku, 'ta')).toBe('行った');
    expect(W(iku, 'tara')).toBe('行ったら');
    expect(W(iku, 'nai')).toBe('行かない');
    expect(W(iku, 'masu')).toBe('行きます');
  });
  it('ある negative is ない; no potential', () => {
    const aru = mk('ある', 'ある', ['v5r-i']);
    expect(W(aru, 'nai')).toBe('ない');
    expect(W(aru, 'nakatta')).toBe('なかった');
    expect(W(aru, 'masu')).toBe('あります');
    expect(W(aru, 'te')).toBe('あって');
    expect(conjugate(aru, 'potential')).toBeNull();
  });
  it('honorific -aru verbs', () => {
    const irassharu = mk('いらっしゃる', 'いらっしゃる', ['v5aru']);
    expect(W(irassharu, 'masu')).toBe('いらっしゃいます');
    expect(W(irassharu, 'imperative')).toBe('いらっしゃい');
    expect(W(irassharu, 'nai')).toBe('いらっしゃらない');
    expect(W(irassharu, 'te')).toBe('いらっしゃって');
    const kudasaru = mk('下さる', 'くださる', ['v5aru']);
    expect(W(kudasaru, 'imperative')).toBe('下さい');
  });
  it('問う te-form', () => { expect(W(mk('問う', 'とう', ['v5u-s']), 'te')).toBe('問うて'); });
});

describe('ichidan verbs', () => {
  const taberu = mk('食べる', 'たべる', ['v1', 'vt']);
  it('forms', () => {
    expect(W(taberu, 'te')).toBe('食べて');
    expect(W(taberu, 'nai')).toBe('食べない');
    expect(W(taberu, 'potential')).toBe('食べられる');
    expect(W(taberu, 'passive')).toBe('食べられる');
    expect(W(taberu, 'causative')).toBe('食べさせる');
    expect(W(taberu, 'caus-passive')).toBe('食べさせられる');
    expect(W(taberu, 'volitional')).toBe('食べよう');
    expect(W(taberu, 'imperative')).toBe('食べろ');
    expect(W(taberu, 'ba')).toBe('食べれば');
  });
  it('くれる imperative', () => { expect(W(mk('くれる', 'くれる', ['v1-s']), 'imperative')).toBe('くれ'); });
});

describe('irregular verbs', () => {
  it('する', () => {
    const suru = mk('する', 'する', ['vs-i']);
    expect(W(suru, 'nai')).toBe('しない');
    expect(W(suru, 'potential')).toBe('できる');
    expect(W(suru, 'passive')).toBe('される');
    expect(W(suru, 'causative')).toBe('させる');
    expect(W(suru, 'volitional')).toBe('しよう');
    expect(W(suru, 'ba')).toBe('すれば');
  });
  it('noun + する', () => {
    const benkyou = mk('勉強', 'べんきょう', ['n', 'vs']);
    expect(W(benkyou, 'masu')).toBe('勉強します');
    expect(R(benkyou, 'potential')).toBe('べんきょうできる');
    expect(W(benkyou, 'caus-passive')).toBe('勉強させられる');
  });
  it('来る', () => {
    const kuru = mk('来る', 'くる', ['vk']);
    expect(conjugate(kuru, 'nai')).toMatchObject({ w: '来ない', r: 'こない' });
    expect(conjugate(kuru, 'masu')).toMatchObject({ w: '来ます', r: 'きます' });
    expect(conjugate(kuru, 'te')).toMatchObject({ w: '来て', r: 'きて' });
    expect(conjugate(kuru, 'potential')).toMatchObject({ w: '来られる', r: 'こられる' });
    expect(conjugate(kuru, 'causative')).toMatchObject({ w: '来させる', r: 'こさせる' });
    expect(conjugate(kuru, 'volitional')).toMatchObject({ w: '来よう', r: 'こよう' });
    expect(conjugate(kuru, 'imperative')).toMatchObject({ w: '来い', r: 'こい' });
    expect(conjugate(kuru, 'ba')).toMatchObject({ w: '来れば', r: 'くれば' });
  });
});

describe('adjectives', () => {
  it('い-adjectives', () => {
    const takai = mk('高い', 'たかい', ['adj-i']);
    expect(W(takai, 'a-neg')).toBe('高くない');
    expect(W(takai, 'a-past')).toBe('高かった');
    expect(W(takai, 'a-past-neg')).toBe('高くなかった');
    expect(W(takai, 'a-te')).toBe('高くて');
    expect(W(takai, 'a-adv')).toBe('高く');
    expect(W(takai, 'a-ba')).toBe('高ければ');
    expect(W(takai, 'a-sou')).toBe('高そう');
    expect(conjugate(takai, 'te')).toBeNull();
  });
  it('いい uses よ-', () => {
    const ii = mk('いい', 'いい', ['adj-ix']);
    expect(W(ii, 'a-neg')).toBe('よくない');
    expect(W(ii, 'a-past')).toBe('よかった');
    expect(W(ii, 'a-te')).toBe('よくて');
    expect(W(ii, 'a-ba')).toBe('よければ');
    expect(W(ii, 'a-sou')).toBe('よさそう');
    expect(W(ii, 'a-plain')).toBe('いい');
  });
  it('な-adjectives', () => {
    const shizuka = mk('静か', 'しずか', ['adj-na']);
    expect(W(shizuka, 'a-neg')).toBe('静かじゃない');
    expect(conjugate(shizuka, 'a-neg')?.alt?.[0].w).toBe('静かではない');
    expect(W(shizuka, 'a-past')).toBe('静かだった');
    expect(W(shizuka, 'a-te')).toBe('静かで');
    expect(W(shizuka, 'a-adv')).toBe('静かに');
    expect(W(shizuka, 'a-attr')).toBe('静かな');
  });
});

describe('classify, answers, distractors', () => {
  it('rejects nouns and mismatched endings', () => {
    expect(classify({ w: '本', r: 'ほん', p: ['n'] })).toBeNull();
    expect(classify({ w: '勉強', r: 'べんきょう', p: ['n', 'vs'] })).toBeNull();
    expect(classify({ w: '勉強', r: 'べんきょう', p: ['n', 'vs'] }, { suruNouns: true })?.base.w).toBe('勉強する');
  });
  it('accepts romaji, kana, kanji and alternative forms', () => {
    const kaku = mk('書く', 'かく', ['v5k']);
    const res = conjugate(kaku, 'caus-passive')!;
    const h = (s: string) => wanakana.toHiragana(s, { passRomaji: false });
    expect(answerMatches('kakasareru', res, h)).toBe(true);
    expect(answerMatches('かかせられる', res, h)).toBe(true);
    expect(answerMatches('書かされる', res, h)).toBe(true);
    expect(answerMatches('かかれる', res, h)).toBe(false);
  });
  it('distractors are unique and never the right answer', () => {
    for (const [w, r, p] of [['書く', 'かく', 'v5k'], ['食べる', 'たべる', 'v1'], ['来る', 'くる', 'vk'], ['する', 'する', 'vs-i'], ['高い', 'たかい', 'adj-i'], ['静か', 'しずか', 'adj-na']] as const) {
      const c = mk(w, r, [p]);
      const forms: Form[] = p.startsWith('adj') ? ['a-neg', 'a-past', 'a-te', 'a-adv'] : ['te', 'nai', 'potential', 'passive', 'causative', 'volitional', 'ba'];
      for (const f of forms) {
        const right = conjugate(c, f)!;
        const d = distractors(c, f);
        expect(d.length).toBe(3);
        expect(new Set(d).size).toBe(3);
        expect(d).not.toContain(right.r);
        for (const a of right.alt ?? []) expect(d).not.toContain(a.r);
      }
    }
  });
});
