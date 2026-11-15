/**
 * Hand-written 言い換え類義 and 用法 items (content/vocabq → public/data/vocabq.json) turned into the same
 * question shape the generated mondai use, so one page can run them all.
 */
import type { IkItem, Level, VocabEntry, YhItem } from '../data/types';
import { extraWordId } from '../data/store';
import type { MondaiQ, Opt } from './vocabMondai';

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/** The list word an item tests, or a stand-in entry for words the JLPT lists leave out. */
export function itemWord(it: IkItem | YhItem, byId: Map<string, VocabEntry>, meaning: string): VocabEntry {
  const v = it.v ? byId.get(it.v) : undefined;
  return v ?? { id: extraWordId(it.w, it.wr), l: it.l as Level, w: it.w, r: it.wr, m: meaning, f: 0, rank: 0 };
}

export function buildIikae(it: IkItem, byId: Map<string, VocabEntry>): MondaiQ {
  const options: Opt[] = it.o.map((o) => ({ text: o.text, t: o.t, why: o.g, ...(o.vid ? { vocabId: o.vid } : {}) }));
  const right = options[0];
  const shuffled = shuffle(options);
  return {
    kind: 'iikae', l: it.l, v: itemWord(it, byId, it.o[0].g), aid: it.id, whole: it.whole, note: it.x,
    before: it.before, targetT: it.target, after: it.after,
    target: { surface: it.target.map((t) => t[0]).join(''), reading: it.target.map((t) => t[2]).join('') },
    options: shuffled, answer: shuffled.indexOf(right),
  };
}

export function buildYouhou(it: YhItem, byId: Map<string, VocabEntry>): MondaiQ {
  const options: Opt[] = it.o.map((o) => ({ text: o.text, parts: [o.before, o.word, o.after], why: o.fix }));
  const right = options[0];
  const shuffled = shuffle(options);
  return {
    kind: 'youhou', l: it.l, v: itemWord(it, byId, it.x), aid: it.id, note: it.x,
    before: [], targetT: it.wt, after: [],
    target: { surface: it.wt.map((t) => t[0]).join(''), reading: it.wr },
    options: shuffled, answer: shuffled.indexOf(right),
  };
}

export type AuthoredStats = Record<string, [ok: number, n: number]>;

/** Next item: never one of the recent ones if avoidable; unseen first, then ones you got wrong, then the rest. */
export function pickAuthored<T extends { id: string }>(pool: T[], stats: AuthoredStats, recent: string[]): T | null {
  if (!pool.length) return null;
  const fresh = pool.filter((x) => !recent.includes(x.id));
  const cands = fresh.length ? fresh : pool;
  const score = (x: T) => { const [ok, n] = stats[x.id] ?? [0, 0]; return n === 0 ? 0 : ok < n ? 1 + ok / n : 2 + ok; };
  const best = Math.min(...cands.map(score));
  const top = cands.filter((x) => score(x) <= best + 0.5);
  return top[Math.floor(Math.random() * top.length)];
}
