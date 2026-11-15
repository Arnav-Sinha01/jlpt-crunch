/**
 * Mock test format, building and scoring. Question counts and section times follow the current papers
 * (checked against jlpt.jp and the July 2026 N3 test): N3 30/70/40 min, N4 25/55/35, N5 20/40/30.
 * Scores are estimated proportionally per scoring section; the real test uses scaled scores.
 */
import type { Bunsho, GrammarPoint, GrammarQuiz, Level, ListenItem, ListenKind, Passage, PassageKind } from '../../data/types';
import type { MondaiKind, MondaiQ } from '../../quiz/vocabMondai';

export type Paper = 'moji' | 'bunpo' | 'chokai';
export type MockType = 'full' | 'mini';

export type MUnit =
  | { k: 'v'; q: MondaiQ }
  | { k: 'gc'; g: GrammarPoint; q: Extract<GrammarQuiz, { k: 'c' }>; ord: number[] }
  | { k: 'go'; g: GrammarPoint; q: Extract<GrammarQuiz, { k: 'o' }>; ord: number[] }
  | { k: 'b'; p: Bunsho; orders: number[][] }
  | { k: 'r'; p: Passage; orders: number[][] }
  | { k: 'l'; item: ListenItem };

/** one 問題 on the paper */
export interface MBlock { no: number; part: string; jp: string; units: MUnit[] }
export interface MSection { key: Paper; jp: string; en: string; min: number; blocks: MBlock[] }

type Part =
  | { t: 'v'; kind: MondaiKind; n: number }
  | { t: 'gc' | 'go' | 'b'; n: number }
  | { t: 'r'; kind: PassageKind; n: number }
  | { t: 'l'; kind: ListenKind; n: number };
interface SecSpec { key: Paper; min: number; parts: Part[] }

const v = (kind: MondaiKind, n: number): Part => ({ t: 'v', kind, n });
const r = (kind: PassageKind, n: number): Part => ({ t: 'r', kind, n });
const ls = (kind: ListenKind, n: number): Part => ({ t: 'l', kind, n });

export const FORMAT: Record<MockType, Record<Level, SecSpec[]>> = {
  full: {
    3: [
      { key: 'moji', min: 30, parts: [v('yomi', 8), v('hyouki', 6), v('bunmyaku', 11), v('iikae', 5), v('youhou', 5)] },
      { key: 'bunpo', min: 70, parts: [{ t: 'gc', n: 13 }, { t: 'go', n: 5 }, { t: 'b', n: 1 }, r('short', 4), r('mid', 2), r('long', 1), r('info', 1)] },
      { key: 'chokai', min: 40, parts: [ls('kadai', 6), ls('point', 6), ls('gaiyo', 3), ls('hatsuwa', 4), ls('sokuji', 9)] },
    ],
    4: [
      { key: 'moji', min: 25, parts: [v('yomi', 7), v('hyouki', 5), v('bunmyaku', 8), v('iikae', 4), v('youhou', 4)] },
      { key: 'bunpo', min: 55, parts: [{ t: 'gc', n: 13 }, { t: 'go', n: 4 }, { t: 'b', n: 1 }, r('short', 3), r('mid', 1), r('info', 1)] },
      { key: 'chokai', min: 35, parts: [ls('kadai', 8), ls('point', 7), ls('hatsuwa', 5), ls('sokuji', 8)] },
    ],
    5: [
      { key: 'moji', min: 20, parts: [v('yomi', 7), v('hyouki', 5), v('bunmyaku', 6), v('iikae', 3)] },
      { key: 'bunpo', min: 40, parts: [{ t: 'gc', n: 9 }, { t: 'go', n: 4 }, { t: 'b', n: 1 }, r('short', 2), r('mid', 1), r('info', 1)] },
      { key: 'chokai', min: 30, parts: [ls('kadai', 7), ls('point', 6), ls('hatsuwa', 5), ls('sokuji', 6)] },
    ],
  },
  // about 20 minutes: a slice of every paper
  mini: {
    3: [
      { key: 'moji', min: 6, parts: [v('yomi', 2), v('hyouki', 2), v('bunmyaku', 3), v('iikae', 1), v('youhou', 1)] },
      { key: 'bunpo', min: 9, parts: [{ t: 'gc', n: 4 }, { t: 'go', n: 2 }, r('short', 1)] },
      { key: 'chokai', min: 8, parts: [ls('kadai', 1), ls('point', 1), ls('hatsuwa', 1), ls('sokuji', 2)] },
    ],
    4: [
      { key: 'moji', min: 5, parts: [v('yomi', 2), v('hyouki', 1), v('bunmyaku', 2), v('iikae', 1), v('youhou', 1)] },
      { key: 'bunpo', min: 8, parts: [{ t: 'gc', n: 4 }, { t: 'go', n: 1 }, r('short', 1)] },
      { key: 'chokai', min: 7, parts: [ls('kadai', 1), ls('point', 1), ls('hatsuwa', 1), ls('sokuji', 2)] },
    ],
    5: [
      { key: 'moji', min: 4, parts: [v('yomi', 2), v('hyouki', 1), v('bunmyaku', 2), v('iikae', 1)] },
      { key: 'bunpo', min: 7, parts: [{ t: 'gc', n: 3 }, { t: 'go', n: 1 }, r('short', 1)] },
      { key: 'chokai', min: 7, parts: [ls('kadai', 1), ls('point', 1), ls('hatsuwa', 1), ls('sokuji', 2)] },
    ],
  },
};

export const PAPER: Record<Paper, { jp: string; en: string }> = {
  moji: { jp: '言語知識（文字・語彙）', en: 'Vocabulary' },
  bunpo: { jp: '言語知識（文法）・読解', en: 'Grammar & reading' },
  chokai: { jp: '聴解', en: 'Listening' },
};
export const PART_JP: Record<string, string> = {
  yomi: '漢字読み', hyouki: '表記', bunmyaku: '文脈規定', iikae: '言い換え類義', youhou: '用法',
  gc: '文法形式の判断', go: '文の組み立て', b: '文章の文法',
  short: '内容理解（短文）', mid: '内容理解（中文）', long: '内容理解（長文）', info: '情報検索',
  kadai: '課題理解', point: 'ポイント理解', gaiyo: '概要理解', hatsuwa: '発話表現', sokuji: '即時応答',
};

/** questions in a unit */
export const nQ = (u: MUnit) => (u.k === 'b' || u.k === 'r' ? u.p.qs.length : 1);
export const sectionQs = (s: MSection) => s.blocks.reduce((a, b) => a + b.units.reduce((x, u) => x + nQ(u), 0), 0);
/** questions per passage on each paper (文章の文法 always has 4 blanks) */
const READ_QS: Record<Level, Record<PassageKind, number>> = { 3: { short: 1, mid: 3, long: 4, info: 2 }, 4: { short: 1, mid: 3, long: 4, info: 2 }, 5: { short: 1, mid: 2, long: 4, info: 1 } };
const partQs = (l: Level, p: Part) => (p.t === 'r' ? READ_QS[l][p.kind] * p.n : p.t === 'b' ? 4 * p.n : p.n);
/** question count per section before building (what the home page shows) */
export const specQs = (l: Level, type: MockType) => FORMAT[type][l].map((s) => ({ key: s.key, min: s.min, n: s.parts.reduce((a, p) => a + partQs(l, p), 0) }));

/** right / wrong for each question of a unit; picks index the shown options */
export function unitResults(u: MUnit, picks: (number | null)[] = []): boolean[] {
  const p0 = picks[0];
  switch (u.k) {
    case 'v': return [p0 === u.q.answer];
    case 'gc': return [p0 != null && u.ord[p0] === u.q.a];
    case 'go': return [p0 != null && u.ord[p0] === u.q.star];
    case 'l': return [p0 === u.item.a];
    default: return u.p.qs.map((_, i) => picks[i] != null && u.orders[i][picks[i]!] === 0);
  }
}

// ---------------------------------------------------------------- scoring

export interface Group { key: string; jp: string; en: string; max: number; min: number; has: (u: MUnit) => boolean }
export function groups(l: Level): Group[] {
  if (l === 3) {
    return [
      { key: 'gengo', jp: '言語知識（文字・語彙・文法）', en: 'Vocabulary & grammar', max: 60, min: 19, has: (u) => u.k !== 'r' && u.k !== 'l' },
      { key: 'dokkai', jp: '読解', en: 'Reading', max: 60, min: 19, has: (u) => u.k === 'r' },
      { key: 'chokai', jp: '聴解', en: 'Listening', max: 60, min: 19, has: (u) => u.k === 'l' },
    ];
  }
  return [
    { key: 'gd', jp: '言語知識（文字・語彙・文法）・読解', en: 'Vocabulary, grammar & reading', max: 120, min: 38, has: (u) => u.k !== 'l' },
    { key: 'chokai', jp: '聴解', en: 'Listening', max: 60, min: 19, has: (u) => u.k === 'l' },
  ];
}
export const PASS: Record<Level, number> = { 3: 95, 4: 90, 5: 80 };

export interface MockResult {
  ts: number; l: Level; type: MockType; sec: number;
  groups: { key: string; ok: number; n: number; score: number; max: number; min: number }[];
  total: number; pass: boolean;
  parts: { part: string; ok: number; n: number }[];
}
export const MOCK_RESULTS = 'mockResults';

export function scoreMock(l: Level, type: MockType, sections: MSection[], ans: Record<string, (number | null)[]>, sec: number): MockResult {
  const units: { u: MUnit; part: string; res: boolean[] }[] = [];
  sections.forEach((s, si) => s.blocks.forEach((b, bi) => b.units.forEach((u, ui) => units.push({ u, part: b.part, res: unitResults(u, ans[unitKey(si, bi, ui)]) }))));
  const gs = groups(l).map((g) => {
    const mine = units.filter((x) => g.has(x.u)).flatMap((x) => x.res);
    const ok = mine.filter(Boolean).length, n = mine.length;
    return { key: g.key, ok, n, score: n ? Math.round((ok / n) * g.max) : 0, max: g.max, min: g.min };
  });
  const total = gs.reduce((a, g) => a + g.score, 0);
  const parts: MockResult['parts'] = [];
  for (const x of units) {
    let p = parts.find((y) => y.part === x.part);
    if (!p) parts.push((p = { part: x.part, ok: 0, n: 0 }));
    p.ok += x.res.filter(Boolean).length; p.n += x.res.length;
  }
  return { ts: Date.now(), l, type, sec, groups: gs, total, pass: total >= PASS[l] && gs.every((g) => g.score >= g.min), parts };
}

export const unitKey = (si: number, bi: number, ui: number) => `${si}.${bi}.${ui}`;

// ---------------------------------------------------------------- building

export function shuffledIdx(n: number): number[] {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** unseen first (in random order), then the ones seen longest ago */
function freshFirst<T extends { id: string }>(pool: T[], seen: Record<string, { ts: number }>): T[] {
  const rnd = new Map(pool.map((x) => [x.id, Math.random()]));
  return [...pool].sort((a, b) => {
    const sa = seen[a.id]?.ts, sb = seen[b.id]?.ts;
    if (!sa !== !sb) return sa ? 1 : -1;
    if (sa && sb) return sa - sb;
    return rnd.get(a.id)! - rnd.get(b.id)!;
  });
}
/** weighted random order: core (S) points come up more often, like on the paper */
function weighted<T>(items: T[], w: (x: T) => number): T[] {
  return items.map((x) => ({ x, k: Math.random() ** (1 / w(x)) })).sort((a, b) => b.k - a.k).map((y) => y.x);
}
const TIER_W: Record<string, number> = { S: 3, A: 2, B: 1 };

export interface BuildInput {
  l: Level;
  type: MockType;
  makeVocab: (kind: MondaiKind, used: Set<string>) => MondaiQ | null;
  grammar: GrammarPoint[];
  bunsho: Bunsho[];
  reading: Passage[];
  listening: ListenItem[];
  seen: { b: Record<string, { ts: number }>; r: Record<string, { ts: number }>; l: Record<string, { ts: number }> };
}

export function buildMock(x: BuildInput): MSection[] {
  const usedWords = new Set<string>();
  const usedPoints = new Set<string>();
  // the paper's own level, plus a few points from the level below (the real test reuses them as building blocks)
  const gpts = x.grammar.filter((g) => g.l === x.l || g.l === x.l + 1);
  const gw = (g: GrammarPoint) => (TIER_W[g.tier] ?? 1) * (g.l === x.l ? 1 : 0.25);
  const choiceItems = weighted(gpts.flatMap((g) => g.q.filter((q): q is Extract<GrammarQuiz, { k: 'c' }> => q.k === 'c').map((q) => ({ g, q }))), (y) => gw(y.g));
  const orderItems = weighted(gpts.flatMap((g) => g.q.filter((q): q is Extract<GrammarQuiz, { k: 'o' }> => q.k === 'o').map((q) => ({ g, q }))), (y) => gw(y.g));
  const take = <T extends { g: GrammarPoint }>(list: T[], n: number) => {
    const out: T[] = [];
    for (const y of list) { if (out.length >= n) break; if (usedPoints.has(y.g.id)) continue; usedPoints.add(y.g.id); out.push(y); }
    return out;
  };
  const passages = (kind: PassageKind, n: number) => freshFirst(x.reading.filter((p) => p.l === x.l && p.kind === kind), x.seen.r).slice(0, n);
  const listen = (kind: ListenKind, n: number) => freshFirst(x.listening.filter((i) => i.l === x.l && i.kind === kind && i.audio), x.seen.l).slice(0, n);

  return FORMAT[x.type][x.l].map((spec) => ({
    key: spec.key, jp: PAPER[spec.key].jp, en: PAPER[spec.key].en, min: spec.min,
    blocks: spec.parts.map((p, i): MBlock => {
      const partKey = p.t === 'v' || p.t === 'r' || p.t === 'l' ? p.kind : p.t;
      let units: MUnit[] = [];
      if (p.t === 'v') {
        for (let k = 0; k < p.n; k++) { const q = x.makeVocab(p.kind, usedWords); if (q) { usedWords.add(q.v.id); units.push({ k: 'v', q }); } }
      } else if (p.t === 'gc') units = take(choiceItems, p.n).map(({ g, q }) => ({ k: 'gc', g, q, ord: shuffledIdx(q.o.length) }));
      else if (p.t === 'go') units = take(orderItems, p.n).map(({ g, q }) => ({ k: 'go', g, q, ord: shuffledIdx(q.parts.length) }));
      else if (p.t === 'b') units = freshFirst(x.bunsho.filter((b) => b.l === x.l), x.seen.b).slice(0, p.n).map((b) => ({ k: 'b', p: b, orders: b.qs.map(() => shuffledIdx(4)) }));
      else if (p.t === 'r') units = passages(p.kind, p.n).map((ps) => ({ k: 'r', p: ps, orders: ps.qs.map(() => shuffledIdx(4)) }));
      else if (p.t === 'l') units = listen(p.kind, p.n).map((item) => ({ k: 'l', item }));
      return { no: i + 1, part: partKey, jp: PART_JP[partKey], units };
    }).filter((b) => b.units.length),
  }));
}

// ---------------------------------------------------------------- advice per part

export const VOCAB_KINDS = ['yomi', 'hyouki', 'bunmyaku', 'iikae', 'youhou'];
const READ_KINDS = ['short', 'mid', 'long', 'info'];
/** where to practise each part */
export function practiceLink(part: string, l: Level) {
  if (VOCAB_KINDS.includes(part)) return `/practice/vocab?kind=${part}&l=${l}`;
  if (part === 'gc' || part === 'go') return `/grammar/practice?l=${l}`;
  if (part === 'b') return '/practice/bunsho';
  if (READ_KINDS.includes(part)) return '/practice/reading';
  return `/practice/listening/play?l=${l}&kind=${part}&n=5`;
}
export const PART_TIP: Record<string, string> = {
  yomi: 'Say the word in your head before you look at the options; the traps are voicing (か/が), long vowels (こう/こ) and small っ.',
  hyouki: 'The wrong options are look-alike or same-sound kanji. Picture the word in a sentence you know.',
  bunmyaku: 'Read the whole sentence first and decide the meaning of the blank before checking the options.',
  iikae: 'Replace the underlined part with each option and keep the one that keeps the meaning.',
  youhou: 'Most wrong options use the word with the wrong partner (wrong object, wrong situation). Check what usually goes with it.',
  gc: 'Look at what comes right after the blank: it decides the form (ます-stem, て-form, dictionary form, noun + の).',
  go: 'Join the two pieces that obviously belong together first (noun + particle, verb + ように), then place the rest. Only the ★ slot counts.',
  b: 'Read the sentences around each blank: linking words and こそあ depend on the sentence before.',
  short: 'Read the question first, then find the one sentence that answers it.',
  mid: 'Questions follow the text order. The answer is usually near the underlined part, in the sentence after it.',
  long: 'The last question asks for the writer’s main point; it is usually in the final paragraph.',
  info: 'Read the question first and note its conditions (day, age, price), then scan only the matching rows.',
  kadai: 'Listen for the final decision after every change of plan (じゃあ / それなら / 〜にします).',
  point: 'Use the reading time to see what the options differ in, then listen only for that point.',
  gaiyo: 'Listen for the speaker’s overall opinion near the end (つまり, ですから, 〜と思います).',
  hatsuwa: 'Work out who speaks to whom and why: offer, request, permission or apology.',
  sokuji: 'Decide what kind of line it is before the replies start. Replies repeating its words are often traps.',
};
