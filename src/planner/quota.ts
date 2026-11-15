import { addDays, daysBetween } from '../lib/dates';

export type Phase = 'learn' | 'consolidate' | 'taper' | 'exam' | 'after';

export interface PlanDates {
  today: string;
  examDay: string;
  newCutoff: string; // last day new items are introduced
}

export function phaseOf({ today, examDay, newCutoff }: PlanDates): Phase {
  const toExam = daysBetween(today, examDay);
  if (toExam < 0) return 'after';
  if (toExam === 0) return 'exam';
  if (toExam === 1) return 'taper';
  if (daysBetween(today, newCutoff) < 0) return 'consolidate';
  return 'learn';
}

export const PHASE_INFO: Record<Phase, { label: string; advice: string }> = {
  learn: { label: 'Learning phase', advice: 'Clear your reviews, hit today’s minimum of new items, and do one practice block.' },
  consolidate: { label: 'Consolidation phase', advice: 'No new items now. Do a mock test, drill your mistakes and weak spots, and clear all reviews.' },
  taper: { label: 'Taper: day before the exam', advice: 'Light review only. Read the exam strategy guide, prepare your documents, and sleep early.' },
  exam: { label: 'Exam day', advice: 'がんばって！ Eat, arrive early, and read the questions before the listening audio plays.' },
  after: { label: 'After the exam', advice: 'Keep reviewing to keep what you learned, or move your exam date to the next sitting.' },
};

export interface TrackInput {
  remaining: number; // items not yet introduced (excluding sweep-known), as of now
  introducedToday: number;
  dueNow: number; // reviews due by end of today (not counting new)
  reviewedToday: number;
  secPerNew: number;
  secPerReview: number;
}

export interface TrackQuota {
  minNew: number; // today's minimum to stay on pace for 100% coverage
  stretchNew: number;
  doneNew: number;
  leftNew: number;
  dueNow: number;
  estSec: number; // estimated seconds to finish today's minimum (new + reviews)
  learningDaysLeft: number;
}

/**
 * min new today = ceil(remaining at the start of today / learning days left including today).
 * The quota is recomputed every time, so any shortfall is spread across all remaining days
 * instead of being dumped on tomorrow, and getting ahead lowers future quotas.
 */
export function trackQuota(t: TrackInput, d: PlanDates): TrackQuota {
  const learningDaysLeft = Math.max(0, daysBetween(d.today, d.newCutoff) + 1);
  const startOfDayRemaining = t.remaining + t.introducedToday;
  const minNew = learningDaysLeft > 0 ? Math.ceil(startOfDayRemaining / learningDaysLeft) : 0;
  const stretchNew = Math.min(startOfDayRemaining, Math.ceil(minNew * 1.3));
  const leftNew = Math.max(0, Math.min(minNew, startOfDayRemaining) - t.introducedToday);
  const estSec = leftNew * t.secPerNew + t.dueNow * t.secPerReview;
  return { minNew, stretchNew, doneNew: t.introducedToday, leftNew, dueNow: t.dueNow, estSec, learningDaysLeft };
}

export interface Feasibility {
  totalSecNeeded: number; // today: reviews + minimum new, all tracks
  budgetSec: number;
  ok: boolean;
  coverage: number; // projected fraction of remaining items covered by the cutoff at the budget pace
}

/** Projects coverage if the daily time budget can't fit the minimum: new items get what's left after reviews. */
export function feasibility(tracks: { q: TrackQuota; t: TrackInput }[], budgetMin: number): Feasibility {
  const budgetSec = budgetMin * 60;
  const totalSecNeeded = tracks.reduce((s, x) => s + x.q.estSec, 0);
  const reviewSec = tracks.reduce((s, x) => s + x.q.dueNow * x.t.secPerReview, 0);
  const newSecNeeded = tracks.reduce((s, x) => s + x.q.leftNew * x.t.secPerNew, 0);
  const coverage = newSecNeeded <= 0 ? 1 : Math.max(0, Math.min(1, (budgetSec - reviewSec) / newSecNeeded));
  return { totalSecNeeded, budgetSec, ok: totalSecNeeded <= budgetSec, coverage };
}

/** One full timed mock test a day for this many days before the eve (1–4 Dec for a 6 Dec exam). */
export const MOCK_DAYS = 4;
/** Is this a full-mock day? (the last MOCK_DAYS days before the eve) */
export const isMockDay = (d: PlanDates, day: string) => { const t = daysBetween(day, d.examDay); return t >= 2 && t <= MOCK_DAYS + 1; };

/** Day-by-day calendar for the plan (used by the timeline and the .ics export). */
export function planCalendar(d: PlanDates): { day: string; phase: Phase }[] {
  const out: { day: string; phase: Phase }[] = [];
  const n = daysBetween(d.today, d.examDay);
  for (let i = 0; i <= Math.max(0, n); i++) {
    const day = addDays(d.today, i);
    out.push({ day, phase: phaseOf({ ...d, today: day }) });
  }
  return out;
}
