/**
 * Where you are in the course: which bricks are done, each unit's progress, and the next brick.
 *  - a grammar brick is done once it has a card (learned, or marked known in the knowledge check)
 *  - a lesson is done once its check has been taken
 *  - a kana set is done once every kana in it is learned or known
 * B ("if you have time") grammar points are optional: units count as complete without them.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type CardRow, type ProgressRow } from '../db/db';
import { useData } from '../data/store';
import type { GrammarPoint } from '../data/types';
import { statusOf, type ItemStatus } from '../srs/study';
import { KANA_SET_BY_ID, STAGES, UNITS, UNIT_BY_ID, BRICK_POS, kanaSetItems, type Unit } from './curriculum';

export const COURSE_QUIZ = 'courseQuiz';
export type CourseQuiz = Record<string, { best: number; n: number; ts: number }>;

export interface UnitProgress { done: number; total: number; optDone: number; optTotal: number; complete: boolean; started: boolean; next?: string }
export interface CourseState {
  status: (itemId: string) => ItemStatus;
  done: (brick: string) => boolean;
  optional: (brick: string) => boolean;
  /** kana sets: [done, total] */
  part: (brick: string) => [number, number];
  unit: (u: Unit) => UnitProgress;
  next: { unit: Unit; brick: string } | null;
  quiz: CourseQuiz;
  lessons: Record<string, { ok: number; n: number }>;
  total: { done: number; all: number };
}

const isDone = (s: ItemStatus) => s !== 'new' && s !== 'unknown';

export function courseStateFrom(cards: CardRow[], progress: ProgressRow[], lessons: Record<string, { ok: number; n: number }>, quiz: CourseQuiz, grammarById: Map<string, GrammarPoint>): CourseState {
  const c = new Map(cards.map((x) => [x.itemId, x]));
  const p = new Map(progress.map((x) => [x.itemId, x]));
  const status = (id: string) => statusOf(c.get(id), p.get(id));
  const part = (b: string): [number, number] => {
    if (!b.startsWith('k:')) return [0, 0];
    const s = KANA_SET_BY_ID.get(b.slice(2));
    const items = s ? kanaSetItems(s) : [];
    return [items.filter((k) => isDone(status(k.id))).length, items.length];
  };
  const done = (b: string) => {
    if (b.startsWith('g:')) return isDone(status(b));
    if (b.startsWith('a:')) return !!lessons[b.slice(2)];
    const [d, t] = part(b);
    return t > 0 && d === t;
  };
  const optional = (b: string) => b.startsWith('g:') && grammarById.get(b.slice(2))?.tier === 'B';
  const memo = new Map<string, UnitProgress>();
  const unit = (u: Unit): UnitProgress => {
    let r = memo.get(u.id);
    if (r) return r;
    const req = u.bricks.filter((b) => !optional(b)), opt = u.bricks.filter(optional);
    const d = req.filter(done).length, od = opt.filter(done).length;
    const next = req.find((b) => !done(b)) ?? opt.find((b) => !done(b));
    r = { done: d, total: req.length, optDone: od, optTotal: opt.length, complete: d === req.length, started: d + od > 0 || u.bricks.some((b) => part(b)[0] > 0), next };
    memo.set(u.id, r);
    return r;
  };
  let next: CourseState['next'] = null;
  for (const u of UNITS) { const r = unit(u); if (!r.complete && r.next) { next = { unit: u, brick: r.next }; break; } }
  if (!next) for (const u of UNITS) { const r = unit(u); if (r.next) { next = { unit: u, brick: r.next }; break; } }
  const total = UNITS.reduce((a, u) => { const r = unit(u); return { done: a.done + r.done, all: a.all + r.total }; }, { done: 0, all: 0 });
  return { status, done, optional, part, unit, next, quiz, lessons, total };
}

export async function loadCourseState(grammarById: Map<string, GrammarPoint>): Promise<CourseState> {
  const [cards, progress, lessons, quiz] = await Promise.all([
    db.cards.where('track').anyOf(['grammar', 'kana']).toArray(),
    db.progress.where('track').anyOf(['grammar', 'kana']).toArray(),
    db.settings.get('anatomyDone').then((r) => (r?.value ?? {}) as Record<string, { ok: number; n: number }>),
    db.settings.get(COURSE_QUIZ).then((r) => (r?.value ?? {}) as CourseQuiz),
  ]);
  return courseStateFrom(cards, progress, lessons, quiz, grammarById);
}

export function useCourse(): CourseState | undefined {
  const grammarById = useData((d) => d.grammarById);
  const ready = useData((d) => d.ready);
  return useLiveQuery(() => (ready ? loadCourseState(grammarById) : undefined), [ready, grammarById]);
}

/**
 * Up to `n` grammar points of a unit to learn next, in course order: starting at `from` if given (that one
 * even if optional), otherwise the first required one not done. Stops before a lesson that hasn't been
 * taken, so each lesson comes before the points that build on it.
 */
export function unitBatch(u: Unit, st: CourseState, n: number, from?: string): string[] {
  const start = from ? u.bricks.indexOf(`g:${from}`) : -1;
  const out: string[] = [];
  const scan = (allowOptional: boolean, i0: number) => {
    for (let i = i0; i < u.bricks.length && out.length < n; i++) {
      const b = u.bricks[i];
      if (b.startsWith('a:') && !st.done(b)) { if (out.length) return; continue; }
      if (!b.startsWith('g:') || st.done(b) || out.includes(b)) continue;
      if (st.optional(b) && !allowOptional && !(from && i === start)) continue;
      out.push(b);
    }
  };
  scan(false, Math.max(0, start));
  if (!out.length) scan(true, Math.max(0, start));
  return out.map((b) => b.slice(2));
}

/** Where tapping a brick goes: lessons open, unlearned grammar starts a lesson batch, kana sets learn or quiz. */
export function brickHref(b: string, st: CourseState | undefined): string {
  const id = b.slice(2);
  const pos = BRICK_POS.get(b);
  if (b.startsWith('a:')) return `/anatomy/${id}`;
  if (b.startsWith('g:')) return st?.done(b) || !pos ? `/grammar/${id}` : `/learn?track=grammar&unit=${pos.unit.id}&from=${id}&go=1`;
  return st?.done(b) ? `/quiz/play?src=kana&set=${id}&mode=mix&n=0` : `/learn?track=kana&set=${id}&go=1`;
}

/** The lesson that should come before this grammar point and hasn't been taken yet, if any. */
export function lessonBefore(gid: string, st: CourseState): string | undefined {
  const pos = BRICK_POS.get(`g:${gid}`);
  if (!pos) return;
  return pos.unit.bricks.slice(0, pos.i).find((b) => b.startsWith('a:') && !st.done(b))?.slice(2);
}

export const unitLabel = (u: Unit) => {
  const s = STAGES.find((x) => x.units.includes(u))!;
  return `${s.level ? `N${s.level}` : 'Kana'} · unit ${s.units.indexOf(u) + 1}`;
};
export const unitById = (id: string | null | undefined) => (id ? UNIT_BY_ID.get(id) : undefined);
