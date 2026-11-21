import { db, type CardRow, type ProgressRow, type ReviewRow, type Track } from '../db/db';
import { allStudyRefs, resolveItem, useData, type ItemTrack, type StudyRef } from '../data/store';
import { addDays, dayKey, endOfStudyDay, startOfStudyDay } from '../lib/dates';
import { getSettings } from '../lib/settings';
import { grade, newCardRow, sweepKnownCard, type Grade } from './scheduler';
import { trackQuota, type TrackInput, type TrackQuota, type PlanDates } from '../planner/quota';

export const CARD_TYPE: Record<ItemTrack, string> = { vocab: 'word', kanji: 'kanji', kana: 'kana', grammar: 'grammar' };
export const STUDY_TRACKS: ItemTrack[] = ['kana', 'vocab', 'kanji', 'grammar'];

// rough time costs used for the time estimates (seconds)
export const COST: Record<ItemTrack, { newSec: number; reviewSec: number }> = {
  kana: { newSec: 12, reviewSec: 4 },
  vocab: { newSec: 40, reviewSec: 10 },
  kanji: { newSec: 45, reviewSec: 10 },
  grammar: { newSec: 240, reviewSec: 30 },
};

export function planDates(now = Date.now()): PlanDates {
  const s = getSettings();
  return { today: dayKey(now), examDay: s.examDate, newCutoff: s.newCutoff };
}

/** Cards due now (or by `until`), most overdue first, interleaving tracks. */
export async function dueCards(tracks: Track[] = ['kana', 'vocab', 'kanji', 'grammar'], until = Date.now()): Promise<CardRow[]> {
  const rows = await db.cards.where('due').belowOrEqual(until).toArray();
  // a card whose item left the data (merged duplicate word) is skipped rather than shown blank
  const ready = useData.getState().ready;
  return rows.filter((c) => tracks.includes(c.track) && !c.suspended && (!ready || !!resolveItem(c.itemId))).sort((a, b) => a.due - b.due);
}

/** Next items to introduce, in priority order: sweep-unknown first, then N5 → N4 → N3 by frequency rank. */
export async function nextNewRefs(track: ItemTrack, n: number, levels?: number[]): Promise<StudyRef[]> {
  const [cardIds, progress] = await Promise.all([
    db.cards.where('track').equals(track).primaryKeys(),
    db.progress.where('track').equals(track).toArray(),
  ]);
  const hasCard = new Set(cardIds.map((id) => String(id).split('#')[0]));
  const prog = new Map(progress.map((p) => [p.itemId, p]));
  const focus = getSettings().levelFocus;
  const refs = allStudyRefs(track).filter((r) => !hasCard.has(r.itemId) && prog.get(r.itemId)?.sweep !== 'known' && (!levels || levels.includes(r.level)));
  refs.sort((a, b) => {
    const ua = prog.get(a.itemId)?.sweep === 'unknown' ? 0 : 1, ub = prog.get(b.itemId)?.sweep === 'unknown' ? 0 : 1;
    if (ua !== ub) return ua - ub;
    if (focus === 'interleave') return a.rank / levelSize(track, a.level) - b.rank / levelSize(track, b.level);
    return b.level - a.level || a.rank - b.rank;
  });
  return refs.slice(0, n);
}
const sizeCache = new Map<string, number>();
function levelSize(track: ItemTrack, level: number) {
  const k = track + level;
  if (!sizeCache.has(k)) sizeCache.set(k, allStudyRefs(track).filter((r) => r.level === level).length || 1);
  return sizeCache.get(k)!;
}

/** Creates new (unreviewed) cards for items being introduced in a lesson. */
export async function introduce(refs: StudyRef[]): Promise<CardRow[]> {
  const now = Date.now();
  const rows = refs.map((r) => newCardRow(r.itemId, r.track, CARD_TYPE[r.track], r.level, 'learn', now));
  await db.cards.bulkPut(rows);
  return rows;
}

export async function recordReview(card: CardRow, rating: Grade, ms: number): Promise<CardRow> {
  const now = Date.now();
  const next = grade(card, rating, getSettings().examDate, now);
  await db.transaction('rw', db.cards, db.reviews, async () => {
    await db.cards.put(next);
    await db.reviews.add({ cardId: card.id, itemId: card.itemId, track: card.track, ts: now, day: dayKey(now), rating, prevState: card.state, ms, isNew: card.state === 0 ? 1 : 0 });
  });
  return next;
}

/** Diagnostic sweep: known → graduated card with a spaced verification review; unknown → front of the new queue. */
export async function sweepMark(ref: StudyRef, known: boolean): Promise<void> {
  const now = Date.now();
  const p: ProgressRow = { ...((await db.progress.get(ref.itemId)) ?? { itemId: ref.itemId, track: ref.track, level: ref.level }), sweep: known ? 'known' : 'unknown', sweptAt: now };
  await db.transaction('rw', db.cards, db.progress, async () => {
    await db.progress.put(p);
    const id = `${ref.itemId}#${CARD_TYPE[ref.track]}`;
    const existing = await db.cards.get(id);
    if (known && !existing) await db.cards.put(sweepKnownCard(ref.itemId, ref.track, CARD_TYPE[ref.track], ref.level, getSettings().examDate, now));
    if (!known && existing?.origin === 'sweep-known') await db.cards.delete(id);
  });
}

export async function undoSweep(ref: StudyRef): Promise<void> {
  await db.transaction('rw', db.cards, db.progress, async () => {
    const id = `${ref.itemId}#${CARD_TYPE[ref.track]}`;
    const existing = await db.cards.get(id);
    if (existing?.origin === 'sweep-known' && existing.reps <= 1) await db.cards.delete(id);
    const p = await db.progress.get(ref.itemId);
    if (p) { delete p.sweep; delete p.sweptAt; await db.progress.put(p); }
  });
}

export interface TrackStats {
  track: ItemTrack;
  total: number;
  withCard: number;
  sweptKnown: number;
  sweptUnknown: number;
  swept: number;
  mature: number; // review state with stability >= 7 days
  input: TrackInput;
  q: TrackQuota;
  byLevel: Record<number, { total: number; withCard: number; mature: number; swept: number }>;
}

export async function trackStats(now = Date.now()): Promise<TrackStats[]> {
  const [cards, progress, reviewsToday] = await Promise.all([
    db.cards.toArray(),
    db.progress.toArray(),
    db.reviews.where('day').equals(dayKey(now)).toArray(),
  ]);
  return trackStatsFrom(cards, progress, reviewsToday, now);
}

/** The same from rows already loaded (the game layer loads them once for everything it computes). */
export function trackStatsFrom(cards: CardRow[], progress: ProgressRow[], reviewsToday: ReviewRow[], now = Date.now()): TrackStats[] {
  const today = dayKey(now);
  const sod = startOfStudyDay(today), eod = endOfStudyDay(today);
  const d = planDates(now);
  return STUDY_TRACKS.map((track) => {
    const refs = allStudyRefs(track);
    const tc = cards.filter((c) => c.track === track);
    const tp = progress.filter((p) => p.track === track);
    const cardItems = new Set(tc.map((c) => c.itemId));
    const known = new Set(tp.filter((p) => p.sweep === 'known').map((p) => p.itemId));
    const lvlOf = new Map(refs.map((r) => [r.itemId, r.level]));
    const remaining = refs.filter((r) => !cardItems.has(r.itemId) && !known.has(r.itemId)).length;
    // only list items count toward today's new minimum: optional extra words don't replace it
    const introducedToday = tc.filter((c) => c.origin === 'learn' && c.createdAt >= sod && lvlOf.has(c.itemId)).length;
    const dueNow = tc.filter((c) => !c.suspended && c.due <= eod).length;
    const reviewedToday = reviewsToday.filter((r) => r.track === track).length;
    const input: TrackInput = { remaining, introducedToday, dueNow, reviewedToday, secPerNew: COST[track].newSec, secPerReview: COST[track].reviewSec };
    const byLevel: TrackStats['byLevel'] = {};
    for (const r of refs) { (byLevel[r.level] ??= { total: 0, withCard: 0, mature: 0, swept: 0 }).total++; }
    for (const c of tc) { const l = lvlOf.get(c.itemId); if (l === undefined) continue; byLevel[l].withCard++; if (isMature(c)) byLevel[l].mature++; }
    for (const p of tp) { const l = lvlOf.get(p.itemId); if (l !== undefined && p.sweep) byLevel[l].swept++; }
    return {
      track, total: refs.length, withCard: refs.filter((r) => cardItems.has(r.itemId)).length,
      sweptKnown: known.size, sweptUnknown: tp.filter((p) => p.sweep === 'unknown').length, swept: tp.filter((p) => p.sweep).length,
      mature: tc.filter((c) => lvlOf.has(c.itemId) && isMature(c)).length,
      // kana is foundational: whatever is left must be finished within 2 days
      input, q: trackQuota(input, track === 'kana' && addDays(d.today, 1) < d.newCutoff ? { ...d, newCutoff: addDays(d.today, 1) } : d), byLevel,
    };
  });
}

/** Mature = proven over time; sweep-known cards only count once they've passed a verification review. */
export function isMature(c: CardRow): boolean {
  return c.state === 2 && c.stability >= 7 && (c.origin !== 'sweep-known' || c.reps > 1);
}

/** Card status per item, for list colouring. */
export type ItemStatus = 'new' | 'learning' | 'young' | 'mature' | 'known' | 'unknown';
export function statusOf(card: CardRow | undefined, p?: ProgressRow): ItemStatus {
  if (!card) return p?.sweep === 'unknown' ? 'unknown' : 'new';
  if (card.origin === 'sweep-known' && card.reps <= 1) return 'known';
  if (card.state === 0 || card.state === 1 || card.state === 3) return 'learning';
  return card.stability >= 7 ? 'mature' : 'young';
}
export const STATUS_STYLE: Record<ItemStatus, string> = {
  new: 'bg-panel border-line text-muted',
  unknown: 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300',
  learning: 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300',
  young: 'bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300',
  mature: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
  known: 'bg-violet-500/15 border-violet-500/40 text-violet-700 dark:text-violet-300',
};
export const STATUS_LABEL: Record<ItemStatus, string> = {
  new: 'not started', unknown: 'swept: unknown', learning: 'learning', young: 'young', mature: 'mature (7d+)', known: 'swept: known (to verify)',
};
