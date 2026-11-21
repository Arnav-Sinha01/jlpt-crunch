/**
 * Free quizzes: replayable question sets over anything (kana rows, words, kanji, grammar, course units).
 * They never touch the review schedule; wrong answers still go to the mistake notebook.
 *
 * Every builder is pure and takes a random source, so the same set can be rebuilt and tested.
 */
import { CONFUSABLE_SETS, KANA, type KanaItem } from '../data/kana';
import type { AnatomyLesson, GrammarPoint, GrammarQuiz, KanjiEntry, Token, VocabEntry } from '../data/types';
import { hasKanji, stripAffix, stripMarks } from '../lang/jp';
import { kindOf, yomiDistractors } from './vocabMondai';
import { kanjiMeanings } from './pairs';
import { capChunks, chunkText, chunkTokens } from '../lang/explain';

export type QTrack = 'kana' | 'vocab' | 'kanji' | 'grammar';
export interface QInfo { link?: string; w?: string; r?: string; m?: string; note?: string }
export interface QPrompt {
  /** the instruction line */
  label: string;
  jp?: string;
  en?: string;
  /** audio to play (and replay) for listening questions */
  say?: { text?: string; w?: string; r?: string };
  size?: 'xl' | 'lg';
}
export interface QOpt { text: string; jp?: boolean; why?: string }
interface QBase { key: string; itemId: string; track: QTrack; kind: string; info?: QInfo }
export type FreeQ =
  | (QBase & { k: 'mc'; p: QPrompt; opts: QOpt[]; a: number })
  | (QBase & { k: 'type'; p: QPrompt; accept: string[]; ime: 'romaji' | 'kana'; answer: string })
  | (QBase & { k: 'gram'; q: GrammarQuiz; title: string; sub: string })
  | (QBase & { k: 'build'; en: string; chunks: Token[][]; order: number[]; j: string; t: Token[] });

type Rnd = () => number;
export function shuffle<T>(a: readonly T[], rnd: Rnd = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const pick = <T,>(a: readonly T[], rnd: Rnd) => a[Math.floor(rnd() * a.length)];
/** Seeded generator, so "replay the same quiz" can rebuild identical questions. */
export function seeded(seed: number): Rnd {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Correct answer + distractors, shuffled; returns the options and where the answer landed. */
function withAnswer(right: QOpt, wrong: QOpt[], rnd: Rnd): { opts: QOpt[]; a: number } {
  const opts = shuffle([right, ...wrong], rnd);
  return { opts, a: opts.indexOf(right) };
}
/** First `n` items of the lists in order, skipping repeats by key. */
function takeUnique<T>(lists: T[][], n: number, key: (x: T) => string, avoid: Set<string>): T[] {
  const out: T[] = [];
  const seen = new Set(avoid);
  for (const l of lists) for (const x of l) {
    if (out.length >= n) return out;
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k); out.push(x);
  }
  return out;
}

// ------------------------------------------------------------------ kana
export type KanaMode = 'read' | 'pick' | 'listen' | 'mix';
const vowel = (k: KanaItem) => k.romaji[0].slice(-1);

/** Look-alikes first, then the same row or vowel: the mistakes people actually make. Never a kana with the same sound. */
export function kanaDistractors(k: KanaItem, n: number, rnd: Rnd = Math.random): KanaItem[] {
  const same = KANA.filter((x) => x.script === k.script && x.id !== k.id && !x.romaji.some((r) => k.romaji.includes(r)));
  const conf = new Set(CONFUSABLE_SETS.filter((s) => s.chars.includes(k.ch)).flatMap((s) => [...s.chars]));
  return takeUnique([
    shuffle(same.filter((x) => conf.has(x.ch)), rnd),
    shuffle(same.filter((x) => x.group === k.group && (x.row === k.row || vowel(x) === vowel(k))), rnd),
    shuffle(same.filter((x) => x.group === k.group), rnd),
    shuffle(same, rnd),
  ], n, (x) => x.ch, new Set());
}

export function kanaQ(k: KanaItem, mode: Exclude<KanaMode, 'mix'>, rnd: Rnd = Math.random): FreeQ {
  const base = { key: `${k.id}|${mode}`, itemId: k.id, track: 'kana' as const, kind: 'quiz-kana', info: { note: k.mnemonic, w: k.ch, m: k.romaji[0] } };
  if (mode === 'read') return { ...base, k: 'type', p: { label: 'Type the romaji', jp: k.ch, size: 'xl' }, accept: k.romaji, ime: 'romaji', answer: k.romaji.join(' / ') };
  const { opts, a } = withAnswer({ text: k.ch, jp: true }, kanaDistractors(k, 3, rnd).map((x) => ({ text: x.ch, jp: true, why: x.romaji[0] })), rnd);
  if (mode === 'listen') return { ...base, k: 'mc', p: { label: 'Which kana do you hear?', say: { text: k.ch } }, opts, a };
  return { ...base, k: 'mc', p: { label: `Which kana is “${k.romaji[0]}”?`, en: k.romaji[0], size: 'xl' }, opts, a };
}

export function kanaQs(items: KanaItem[], mode: KanaMode, rnd: Rnd = Math.random): FreeQ[] {
  return items.map((k) => kanaQ(k, mode === 'mix' ? pick(['read', 'pick', 'listen'] as const, rnd) : mode, rnd));
}

// ------------------------------------------------------------------ words
export type VocabMode = 'meaning' | 'word' | 'reading' | 'listen' | 'mix';
const clean = (w: string) => stripAffix(w);

export interface VocabIndex { byKind: Map<string, VocabEntry[]> }
export function indexVocab(all: VocabEntry[]): VocabIndex {
  const byKind = new Map<string, VocabEntry[]>();
  for (const v of all) { const k = kindOf(v); (byKind.get(k) ?? byKind.set(k, []).get(k)!).push(v); }
  return { byKind };
}
function wordDistractors(v: VocabEntry, ix: VocabIndex, rnd: Rnd): VocabEntry[] {
  const pool = ix.byKind.get(kindOf(v)) ?? [];
  const first = (m: string) => m.split(/[;,(]/)[0].trim().toLowerCase();
  const ok = (x: VocabEntry) => x.id !== v.id && first(x.m) !== first(v.m) && clean(x.w) !== clean(v.w) && x.r !== v.r;
  // sample instead of filtering the whole pool for every question
  const sample = (src: VocabEntry[], n: number) => { const out: VocabEntry[] = []; for (let i = 0; i < n * 6 && out.length < n * 2 && src.length; i++) { const x = pick(src, rnd); if (ok(x)) out.push(x); } return out; };
  const sameLevel = pool.filter((x) => x.l === v.l);
  return takeUnique([sample(sameLevel, 3), sample(pool, 3)], 3, (x) => first(x.m), new Set([first(v.m)]));
}

export function vocabQ(v: VocabEntry, mode: Exclude<VocabMode, 'mix'>, ix: VocabIndex, rnd: Rnd = Math.random): FreeQ | null {
  const w = clean(v.w);
  const info = { link: `/vocab/${v.id}`, w, r: clean(v.r), m: v.m };
  const base = { itemId: v.id, track: 'vocab' as const, info };
  if (mode === 'reading') {
    if (!hasKanji(w) || v.uk) return vocabQ(v, 'meaning', ix, rnd);
    return { ...base, key: `${v.id}|reading`, kind: 'quiz-reading', k: 'type', p: { label: 'Type the reading', jp: w, size: 'lg' }, accept: [v.r], ime: 'kana', answer: clean(v.r) };
  }
  const wrong = wordDistractors(v, ix, rnd);
  if (wrong.length < 3) return null;
  if (mode === 'word') {
    const { opts, a } = withAnswer({ text: w, jp: true }, wrong.map((x) => ({ text: clean(x.w), jp: true, why: x.m })), rnd);
    return { ...base, key: `${v.id}|word`, kind: 'quiz-word', k: 'mc', p: { label: 'Which word means…', en: v.m, size: 'lg' }, opts, a };
  }
  const { opts, a } = withAnswer({ text: v.m }, wrong.map((x) => ({ text: x.m, why: clean(x.w) })), rnd);
  if (mode === 'listen') return { ...base, key: `${v.id}|listen`, kind: 'quiz-listen', k: 'mc', p: { label: 'What does this word mean?', say: { w: v.w, r: v.r } }, opts, a };
  return { ...base, key: `${v.id}|meaning`, kind: 'quiz-meaning', k: 'mc', p: { label: 'What does this mean?', jp: w, size: 'lg' }, opts, a };
}

export function vocabQs(words: VocabEntry[], mode: VocabMode, ix: VocabIndex, rnd: Rnd = Math.random): FreeQ[] {
  return words.map((v) => vocabQ(v, mode === 'mix' ? pick(['meaning', 'word', 'reading', 'listen'] as const, rnd) : mode, ix, rnd)).filter((q): q is FreeQ => !!q);
}

// ------------------------------------------------------------------ kanji
export type KanjiMode = 'meaning' | 'kanji' | 'reading' | 'mix';
const kMeaning = (k: KanjiEntry) => kanjiMeanings(k, 2).join(', ');

function kanjiDistractors(k: KanjiEntry, pool: KanjiEntry[], byChar: Map<string, KanjiEntry>, rnd: Rnd): KanjiEntry[] {
  const look = (k.look ?? []).map((c) => byChar.get(c)).filter((x): x is KanjiEntry => !!x && x.l >= 3 && x.l <= 5 && !!kMeaning(x));
  const sameLevel = pool.filter((x) => x.l === k.l && x.c !== k.c);
  const sample = Array.from({ length: 8 }, () => pick(sameLevel.length ? sameLevel : pool, rnd)).filter((x) => x && x.c !== k.c && !!kMeaning(x));
  return takeUnique([shuffle(look, rnd), sample], 3, (x) => kMeaning(x), new Set([kMeaning(k)]));
}

export function kanjiQ(k: KanjiEntry, mode: Exclude<KanjiMode, 'mix'>, pool: KanjiEntry[], byChar: Map<string, KanjiEntry>, vocabById: Map<string, VocabEntry>, rnd: Rnd = Math.random): FreeQ | null {
  const info = { link: `/kanji/${encodeURIComponent(k.c)}`, w: k.c, m: kMeaning(k), note: [...k.on.slice(0, 3), ...k.kun.slice(0, 3)].join('、') };
  const base = { itemId: `k:${k.c}`, track: 'kanji' as const, info };
  if (mode === 'reading') {
    const words = (k.v ?? []).map((id) => vocabById.get(id)).filter((v): v is VocabEntry => !!v && !v.uk && hasKanji(clean(v.w)))
      .sort((a, b) => b.l - a.l || a.rank - b.rank).slice(0, 4);
    const v = words.length ? pick(words, rnd) : undefined;
    if (v) {
      const w = clean(v.w), r = clean(v.r);
      const wrong = yomiDistractors(w, r, byChar, new Set([r]));
      if (wrong.length >= 3) {
        const { opts, a } = withAnswer({ text: r, jp: true }, wrong.map((x) => ({ text: x.text, jp: true, why: x.why })), rnd);
        return { ...base, key: `${k.c}|reading|${v.id}`, kind: 'quiz-kanji-reading', k: 'mc', p: { label: `How is this word read? (it uses ${k.c})`, jp: w, size: 'lg' }, opts, a, info: { ...info, note: `${w}（${r}）= ${v.m} · ${info.note}` } };
      }
    }
    mode = 'meaning';
  }
  const wrong = kanjiDistractors(k, pool, byChar, rnd);
  if (wrong.length < 3 || !kMeaning(k)) return null;
  if (mode === 'kanji') {
    const { opts, a } = withAnswer({ text: k.c, jp: true }, wrong.map((x) => ({ text: x.c, jp: true, why: kMeaning(x) })), rnd);
    return { ...base, key: `${k.c}|kanji`, kind: 'quiz-kanji', k: 'mc', p: { label: 'Which kanji means…', en: kMeaning(k), size: 'lg' }, opts, a };
  }
  const { opts, a } = withAnswer({ text: kMeaning(k) }, wrong.map((x) => ({ text: kMeaning(x), why: x.c })), rnd);
  return { ...base, key: `${k.c}|meaning`, kind: 'quiz-kanji-meaning', k: 'mc', p: { label: 'What does this kanji mean?', jp: k.c, size: 'xl' }, opts, a };
}

export function kanjiQs(list: KanjiEntry[], mode: KanjiMode, pool: KanjiEntry[], byChar: Map<string, KanjiEntry>, vocabById: Map<string, VocabEntry>, rnd: Rnd = Math.random): FreeQ[] {
  return list.map((k) => kanjiQ(k, mode === 'mix' ? pick(['meaning', 'kanji', 'reading'] as const, rnd) : mode, pool, byChar, vocabById, rnd)).filter((q): q is FreeQ => !!q);
}

// ------------------------------------------------------------------ grammar: exam items and sentence building
export { capChunks, chunkText, chunkTokens };

/** "Build the sentence": English prompt, Japanese chunks shuffled. Null if the sentence is too short to be worth it. */
export function buildQ(ex: { j: string; e: string; t: Token[] }, itemId: string, key: string, link: string | undefined, rnd: Rnd = Math.random): FreeQ | null {
  const chunks = capChunks(chunkTokens(ex.t));
  if (chunks.length < 3) return null;
  const texts = chunks.map(chunkText);
  let order = shuffle(chunks.map((_, i) => i), rnd);
  for (let tries = 0; tries < 6 && order.every((x, i) => texts[x] === texts[i]); tries++) order = shuffle(order, rnd);
  return { key, itemId, track: 'grammar', kind: 'quiz-build', k: 'build', en: ex.e, chunks, order, j: ex.j, t: ex.t, info: { link } };
}
/** A built answer is right when it reads the same as the original (chunks with the same text are interchangeable). */
export const buildIsRight = (q: Extract<FreeQ, { k: 'build' }>, picked: number[]) => picked.map((i) => chunkText(q.chunks[i])).join('') === q.chunks.map(chunkText).join('');

export type GrammarMode = 'exam' | 'build' | 'mix';
const gramQ = (g: GrammarPoint, q: GrammarQuiz, i: number): FreeQ => ({
  key: `${g.id}|q${i}`, itemId: `g:${g.id}`, track: 'grammar', kind: q.k === 'c' ? 'grammar-choice' : 'grammar-order', k: 'gram', q, title: g.p, sub: g.m, info: { link: `/grammar/${g.id}` },
});

/** Exam-style items and/or sentence building for a set of grammar points, mixed so each point shows up. */
export function grammarQs(points: GrammarPoint[], mode: GrammarMode, rnd: Rnd = Math.random): FreeQ[] {
  const exam = mode !== 'build' ? points.flatMap((g) => g.q.map((q, i) => gramQ(g, q, i))) : [];
  const build = mode !== 'exam' ? points.flatMap((g) => g.ex.map((x, i) => buildQ(x, `g:${g.id}`, `${g.id}|b${i}`, `/grammar/${g.id}`, rnd)).filter((q): q is FreeQ => !!q)) : [];
  if (mode === 'mix') {
    // per point: its exam items plus up to two sentences to build
    const byPoint = new Map<string, FreeQ[]>();
    for (const q of exam) (byPoint.get(q.itemId) ?? byPoint.set(q.itemId, []).get(q.itemId)!).push(q);
    const perPoint = new Map<string, number>();
    for (const q of shuffle(build, rnd)) { const n = perPoint.get(q.itemId) ?? 0; if (n < 2) { perPoint.set(q.itemId, n + 1); (byPoint.get(q.itemId) ?? byPoint.set(q.itemId, []).get(q.itemId)!).push(q); } }
    return shuffle([...byPoint.values()].flat(), rnd);
  }
  return shuffle([...exam, ...build], rnd);
}

/** A lesson's check questions as quiz items. */
export function lessonQs(l: AnatomyLesson): FreeQ[] {
  return l.q.map((q, i) => ({ key: `a:${l.id}|q${i}`, itemId: `a:${l.id}`, track: 'grammar', kind: 'anatomy', k: 'gram', q, title: l.title, sub: l.jp, info: { link: `/anatomy/${l.id}` } }));
}

/** Short text for the mistake notebook and the end-of-quiz list. */
export function qPrompt(q: FreeQ): string {
  switch (q.k) {
    case 'mc': case 'type': return q.p.jp ?? q.p.en ?? (q.p.say ? `🔊 ${q.p.say.w ?? q.p.say.text ?? ''}` : q.p.label);
    case 'gram': return stripMarks(q.q.k === 'c' ? q.q.s : `${q.q.b}＿＿★＿＿${q.q.af}`);
    case 'build': return q.en;
  }
}
export function qAnswer(q: FreeQ): string {
  switch (q.k) {
    case 'mc': return q.opts[q.a].text;
    case 'type': return q.answer;
    case 'gram': return stripMarks(q.q.k === 'c' ? q.q.o[q.q.a] : q.q.parts.join(' '));
    case 'build': return q.j;
  }
}
