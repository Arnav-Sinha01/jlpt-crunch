import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { CardRow, Track } from '../db/db';
import { daysBetween, dayKey } from '../lib/dates';

export { Rating, State };
export type { Grade };

/**
 * Exam-aware FSRS: the maximum interval is capped so that every card comes back before the exam.
 * When the exam is very close, the cap shrinks: 1 day out means everything is reviewed tomorrow.
 */
export function makeScheduler(examDay: string, now = Date.now()) {
  const daysLeft = daysBetween(dayKey(now), examDay);
  const cap = Math.max(1, daysLeft - 1);
  return fsrs({ request_retention: 0.9, maximum_interval: cap, enable_fuzz: true, enable_short_term: true });
}

export function toFsrs(c: CardRow): Card {
  return {
    due: new Date(c.due), stability: c.stability, difficulty: c.difficulty, scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state as State,
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}

export function fromFsrs(card: Card, base: Omit<CardRow, 'due' | 'stability' | 'difficulty' | 'scheduled_days' | 'learning_steps' | 'reps' | 'lapses' | 'state' | 'last_review'>): CardRow {
  return {
    ...base,
    due: card.due.getTime(), stability: card.stability, difficulty: card.difficulty, scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps, reps: card.reps, lapses: card.lapses, state: card.state,
    last_review: card.last_review ? card.last_review.getTime() : undefined,
  };
}

export function newCardRow(itemId: string, track: Track, type: string, level: number, origin: CardRow['origin'], now = Date.now()): CardRow {
  return fromFsrs(createEmptyCard(new Date(now)), { id: `${itemId}#${type}`, itemId, track, type, level, createdAt: now, origin });
}

export function grade(row: CardRow, rating: Grade, examDay: string, now = Date.now()): CardRow {
  const f = makeScheduler(examDay, now);
  const { card } = f.next(toFsrs(row), new Date(now), rating);
  const { id, itemId, track, type, level, createdAt, origin, suspended } = row;
  return fromFsrs(card, { id, itemId, track, type, level, createdAt, origin, suspended });
}

/** Preview the next interval for each grade (shown on the grade buttons). */
export function previewIntervals(row: CardRow, examDay: string, now = Date.now()): Record<number, number> {
  const f = makeScheduler(examDay, now);
  const prev = f.repeat(toFsrs(row), new Date(now));
  const out: Record<number, number> = {};
  for (const g of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as Grade[]) out[g] = prev[g].card.due.getTime() - now;
  return out;
}

/**
 * A "known" item from the diagnostic sweep: graduate it as if answered Easy, then spread its first
 * verification review over the next 2–9 days so the sweep doesn't create a review spike.
 * The sweep sets the starting strength only; the item still gets reviewed before the exam.
 */
export function sweepKnownCard(itemId: string, track: Track, type: string, level: number, examDay: string, now = Date.now()): CardRow {
  const base = newCardRow(itemId, track, type, level, 'sweep-known', now);
  const g = grade(base, Rating.Easy, examDay, now);
  const daysLeft = Math.max(2, daysBetween(dayKey(now), examDay) - 1);
  const spread = 2 + Math.floor(Math.random() * Math.min(8, daysLeft - 1));
  const due = now + spread * 86_400_000;
  return { ...g, due, scheduled_days: spread };
}

export function fmtInterval(ms: number): string {
  const m = ms / 60000;
  if (m < 60) return `${Math.max(1, Math.round(m))}m`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)}h`;
  const d = h / 24;
  return d < 30 ? `${Math.round(d)}d` : `${(d / 30).toFixed(1)}mo`;
}
