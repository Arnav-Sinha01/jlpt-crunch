/**
 * Confusion pairs: two words or two kanji you have mixed up in a question, collected from the
 * mistake log, and a two-option drill that makes you tell them apart in context.
 */
import type { KanjiEntry, Token, VocabEntry } from '../data/types';
import type { MistakeRow } from '../db/db';
import { toHira } from '../lang/jp';
import { fillSlot, kindOf, pickSentence, wordGloss, type MondaiData } from './vocabMondai';

export interface Pair { key: string; kind: 'word' | 'kanji'; a: string; b: string; n: number; last: number }

/** Merge A-picked-for-B and B-picked-for-A into one pair, most-confused first. */
export function collectPairs(rows: MistakeRow[]): Pair[] {
  const m = new Map<string, Pair>();
  for (const r of rows) {
    let kind: Pair['kind'], a: string, b: string;
    if (r.chosenId && r.chosenId !== r.itemId) { kind = 'word'; a = r.itemId; b = r.chosenId; }
    else if (r.kanjiPair && r.kanjiPair[0] !== r.kanjiPair[1]) { kind = 'kanji'; [a, b] = r.kanjiPair; }
    else continue;
    const [x, y] = [a, b].sort();
    const key = `${kind}:${x}|${y}`;
    const p = m.get(key) ?? { key, kind, a: x, b: y, n: 0, last: 0 };
    p.n++;
    p.last = Math.max(p.last, r.ts);
    m.set(key, p);
  }
  return [...m.values()].sort((p, q) => q.n - p.n || q.last - p.last);
}

export interface PairOpt { text: string; id: string; gloss: string }
export interface PairQ {
  pair: Pair;
  prompt: 'sentence' | 'meaning' | 'kanji';
  /** sentence prompt: tokens around the blank, and the translation */
  before: Token[];
  after: Token[];
  en?: string;
  /** kanji prompt: the word with a blank where the kanji goes */
  word?: { pre: string; post: string; r: string; m: string; id: string };
  /** meaning prompt */
  meaning?: string;
  options: PairOpt[];
  answer: number;
}

const coin = () => Math.random() < 0.5;
/** kanji meanings without dictionary placeholders like "-" */
export const kanjiMeanings = (k: KanjiEntry, n = 3) => k.m.filter((x) => /[a-z]/i.test(x)).slice(0, n);
const kanjiGloss = (k: KanjiEntry) => `${kanjiMeanings(k).join(', ')} · ${[...k.on.slice(0, 2).map(toHira), ...k.kun.slice(0, 2).map((x) => x.replace(/^-|-$/g, ''))].join('、')}`;

function finish(q: Omit<PairQ, 'answer'>): PairQ {
  const flip = coin();
  return { ...q, options: flip ? [q.options[1], q.options[0]] : q.options, answer: flip ? 1 : 0 };
}

/** A question whose right answer is one word of the pair and whose only wrong answer is the other. */
export function buildWordPairQ(pair: Pair, d: MondaiData, byId: Map<string, VocabEntry>): PairQ | null {
  const [x, y] = coin() ? [pair.a, pair.b] : [pair.b, pair.a];
  const right = byId.get(x), wrong = byId.get(y);
  if (!right || !wrong) return null;
  const found = pickSentence(right, d.sentences, true);
  if (found) {
    const other = fillSlot(wrong, kindOf(right), found.loc.slot);
    if (other && other !== found.loc.surface) {
      return finish({
        pair, prompt: 'sentence', before: found.loc.before, after: found.loc.after, en: found.s.e,
        options: [{ text: found.loc.surface, id: right.id, gloss: wordGloss(right) }, { text: other, id: wrong.id, gloss: wordGloss(wrong) }],
      });
    }
  }
  // no usable sentence: pick the word for a meaning (spelled the same? then the readings are the question)
  const same = right.w === wrong.w;
  return finish({
    pair, prompt: 'meaning', before: [], after: [], meaning: right.m,
    options: [{ text: same ? right.r : right.w, id: right.id, gloss: wordGloss(right) }, { text: same ? wrong.r : wrong.w, id: wrong.id, gloss: wordGloss(wrong) }],
  });
}

/** A word that uses one kanji of the pair, with that kanji blanked out. Reading and meaning are shown. */
export function buildKanjiPairQ(pair: Pair, kanjiByChar: Map<string, KanjiEntry>, byId: Map<string, VocabEntry>): PairQ | null {
  for (const [x, y] of coin() ? [[pair.a, pair.b], [pair.b, pair.a]] : [[pair.b, pair.a], [pair.a, pair.b]]) {
    const kx = kanjiByChar.get(x), ky = kanjiByChar.get(y);
    if (!kx || !ky) continue;
    const words = (kx.v ?? []).map((id) => byId.get(id)).filter((v): v is VocabEntry => !!v && v.w.includes(x) && !v.w.includes(y) && !v.uk).slice(0, 8);
    if (!words.length) continue;
    const v = words[Math.floor(Math.random() * words.length)];
    const i = v.w.indexOf(x);
    return finish({
      pair, prompt: 'kanji', before: [], after: [],
      word: { pre: v.w.slice(0, i), post: v.w.slice(i + 1), r: v.r, m: v.m, id: v.id },
      options: [{ text: x, id: x, gloss: kanjiGloss(kx) }, { text: y, id: y, gloss: kanjiGloss(ky) }],
    });
  }
  return null;
}

// ---------------------------------------------------------------- trap profile

export type Trap = 'voicing' | 'long' | 'sokuon' | 'youon' | 'n' | 'reading' | 'lookalike' | 'component' | 'samesound' | 'homophone' | 'context' | 'paraphrase' | 'usage';

/** Which kind of trap a wrong 文字・語彙 option was, from its explanation. */
export function trapOf(kind: string, why?: string): Trap | null {
  if (kind === 'mondai-bunmyaku') return 'context';
  if (kind === 'mondai-iikae') return 'paraphrase';
  if (kind === 'mondai-youhou') return 'usage';
  if (!why) return null;
  if (/^(voiced|plain where|ぱ-row)/.test(why)) return 'voicing';
  if (why.startsWith('long vowel')) return 'long';
  if (why.startsWith('small っ')) return 'sokuon';
  if (why.startsWith('ゅ / ょ')) return 'youon';
  if (why.startsWith('ん dropped')) return 'n';
  if (/^(another reading|reads each kanji)/.test(why)) return 'reading';
  if (why.includes(' looks like ')) return 'lookalike';
  if (why.includes(' shares the ')) return 'component';
  if (why.includes(' is also read ')) return 'samesound';
  if (why.includes(' is a different word')) return 'homophone';
  return null;
}

export const TRAP_INFO: Record<Trap, { label: string; tip: string }> = {
  voicing: { label: 'Voicing: か↔が, た↔だ, は↔ば/ぱ', tip: 'Compounds of native words often voice the start of the second part (手紙 てがみ, 本棚 ほんだな). Two-on\'yomi words rarely change. Say the word from memory before you read the options.' },
  long: { label: 'Long vowels: こう/こ, せい/せ', tip: 'Many on\'yomi end in a long う or い (高 こう, 生 せい, 東 とう), while others are short (場所 ばしょ, 図 ず). Check every option for an added or missing う/い.' },
  sokuon: { label: 'Small っ', tip: 'っ appears where an on\'yomi ending in く, つ or ち meets a k/s/t/p sound: 学校 がっこう, 一回 いっかい, 出発 しゅっぱつ. Otherwise there is none.' },
  youon: { label: 'ゅ vs ょ', tip: 'Learn on\'yomi with their small kana: ちゅう 中 注 駐, しゅう 週 終 習, しょう 小 少 正, じょう 上 場 乗.' },
  n: { label: 'Dropped ん', tip: 'Count the beats: ん is a full beat (せ・ん・せ・い). Saying the word slowly makes a missing ん obvious.' },
  reading: { label: 'Wrong reading of a kanji', tip: 'Kanji have several readings and the word decides which one. Learn kanji through the words that use them, not on their own.' },
  lookalike: { label: 'Look-alike kanji', tip: 'Put the two side by side (Confusions tab) and name the part that differs. Then drill the pair until you pick the right one without thinking.' },
  component: { label: 'Kanji that share a part', tip: 'The shared part often gives the sound. The other part usually gives the meaning: 氵 water, 扌 hand, 言 speech, 糸 thread, 木 tree.' },
  samesound: { label: 'Same-sound kanji', tip: 'Many kanji share a sound. Think about what the word means, then pick the kanji whose meaning fits.' },
  homophone: { label: 'Same-sound words', tip: 'Words like 会う/合う or 意志/意思 each go with their own kanji. Learn them as pairs with an example for each.' },
  paraphrase: { label: 'Paraphrase (言い換え)', tip: 'Say the underlined part in your own easy Japanese before reading the options. Watch for near-misses: 好き is not 得意, あとで is not すぐに, and 中止 is not 延期.' },
  usage: { label: 'Usage (用法)', tip: 'Ask of each sentence whether a native speaker would put the word there. Most wrong options swap in a look-alike (迷惑/迷う), a same-sound word (住む/済む) or the other half of a pair (集める/集まる). The note under each option names the word that belongs.' },
  context: { label: 'Wrong word in context', tip: 'Read the whole sentence and predict the word before looking at the options. Check what goes together: which verb takes which noun or particle.' },
};
