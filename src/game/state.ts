/**
 * Builds the game state (XP, level, streak, daily goal, quests, trophies, boss) from the study data.
 *
 * Almost everything is derived from rows that already sync (reviews, cards, knowledge-check marks, mock
 * results), so PC and phone always agree and nothing is counted twice. Only what can't be derived is
 * stored, in three settings records that sync with the per-entry merge:
 *   gameLog  { "<day>|<device>": { n: XP, k: answered per kind, o: right per kind, c: best combo } }
 *            each device only grows its own entries, so the bigger n is always the newer copy
 *   gameDays { "<day>|goal" | "<day>|q:<quest>" | "<day>|qall": { ts }, "<day>|xp": { n: that day's XP } }
 *   gameSeen [ "init", "lv:12", "<trophy id>", … ] (lists merge as a union)
 */
import { db } from '../db/db';
import { allStudyRefs, useData, type ItemTrack } from '../data/store';
import { COST, planDates, trackStatsFrom } from '../srs/study';
import { dayKey, startOfStudyDay } from '../lib/dates';
import { getSettings } from '../lib/settings';
import { isMockDay, phaseOf } from '../planner/quota';
import { PASSAGE_GRAMMAR_TOTAL, READING_TOTAL } from '../data/practiceCounts';
import {
  goalPct, levelOf, mockXp, nextRank, pickQuests, questValue, rankOf, streaks, trophyProgress, TROPHIES, XP,
  type DayView, type GoalPart, type LifeView, type PracticeKind, type Quest, type QuestCtx, type Rank, type TrophyDef,
} from './rules';

export const GAME_LOG = 'gameLog';
export const GAME_DAYS = 'gameDays';
export const GAME_SEEN = 'gameSeen';

export interface LogEntry { n: number; k?: Partial<Record<PracticeKind, number>>; o?: Partial<Record<PracticeKind, number>>; c?: number }
export type GameLog = Record<string, LogEntry>;
export type GameDays = Record<string, { ts?: number; n?: number }>;

export interface QuestState extends Quest { value: number; done: boolean }
export interface TrophyState { def: TrophyDef; value: number; p: number; done: boolean }
export interface GameState {
  day: string;
  xp: number;
  level: number;
  into: number;
  span: number;
  rank: Rank;
  next?: Rank;
  todayXp: number;
  todayXpStored: number;
  bestDayXp: number;
  streak: number;
  streakBest: number;
  studiedToday: boolean;
  goal: { pct: number; parts: GoalPart[]; met: boolean; marked: boolean };
  goalDays: number;
  quests: QuestState[];
  questsMarked: string[];
  allMarked: boolean;
  trophies: TrophyState[];
  boss: { hp: number; today: number };
  seen: string[];
  comboToday: number;
  /** total XP from each source, for the Trophies page */
  sources: { label: string; xp: number }[];
}

type MockLite = { ts: number; l: number; type: string; total: number; pass: boolean };
type StatLite = { ts: number; tries?: number };

const QKEY = 'jlpt-quests';
/** Quests are picked once a day and kept on this device, so they don't change while you work on them. */
function questsFor(day: string, ctx: QuestCtx): Quest[] {
  try {
    const v = JSON.parse(localStorage.getItem(QKEY) ?? 'null') as { day: string; quests: Quest[] } | null;
    if (v?.day === day && Array.isArray(v.quests) && v.quests.length) return v.quests;
  } catch { /* storage blocked */ }
  const q = pickQuests(day, ctx);
  try { localStorage.setItem(QKEY, JSON.stringify({ day, quests: q })); } catch { /* storage blocked */ }
  return q;
}

/** Today's plan, in the order Today shows it (focus areas first). */
const RECOMMENDED = ['vocab', 'grammar', 'listening', 'reading', 'kanji', 'kana'];
const NAMES: Record<ItemTrack, string> = { vocab: 'words', kanji: 'kanji', grammar: 'grammar points', kana: 'kana' };

export async function loadGame(now = Date.now()): Promise<GameState> {
  const day = dayKey(now), sod = startOfStudyDay(day);
  const s = getSettings();
  const d = planDates(now);
  const phase = phaseOf(d);
  const [cards, progress, reviewsToday, reviewCount, reviewDays, daily, set, fixed, pairOne] = await Promise.all([
    db.cards.toArray(),
    db.progress.toArray(),
    db.reviews.where('day').equals(day).toArray(),
    db.reviews.count(),
    db.reviews.orderBy('day').uniqueKeys(),
    db.daily.toArray(),
    db.settings.bulkGet([GAME_LOG, GAME_DAYS, GAME_SEEN, 'mockResults', 'readingStats', 'listeningStats', 'bunshoStats']),
    db.mistakes.filter((m) => m.resolved === 1).count(),
    db.mistakes.filter((m) => !!m.chosenId || !!m.kanjiPair).first(),
  ]);
  const val = <T,>(i: number, def: T) => (set[i]?.value ?? def) as T;
  const log = val<GameLog>(0, {}), days = val<GameDays>(1, {}), seen = val<string[]>(2, []);
  const mocks = Object.values(val<Record<string, MockLite>>(3, {}));
  const rs = val<Record<string, StatLite>>(4, {}), ls = val<Record<string, StatLite>>(5, {}), bs = val<Record<string, StatLite>>(6, {});
  const ts = trackStatsFrom(cards, progress, reviewsToday, now);
  const tstat = (t: ItemTrack) => ts.find((x) => x.track === t)!;

  // ---- today, across devices
  const dv: DayView = {
    reviews: reviewsToday.length,
    learned: reviewsToday.filter((r) => r.isNew).length,
    checked: progress.filter((p) => p.sweep && (p.sweptAt ?? 0) >= sod).length,
    activeMin: Math.floor((daily.find((x) => x.day === day)?.activeSec ?? 0) / 60),
    combo: 0, mocksFull: 0, k: {}, ok: {},
  };
  let logged = 0, loggedToday = 0, comboBest = 0;
  for (const [key, e] of Object.entries(log)) {
    logged += e.n ?? 0;
    comboBest = Math.max(comboBest, e.c ?? 0);
    if (!key.startsWith(`${day}|`)) continue;
    loggedToday += e.n ?? 0;
    dv.combo = Math.max(dv.combo, e.c ?? 0);
    for (const [k, v] of Object.entries(e.k ?? {})) dv.k[k as PracticeKind] = (dv.k[k as PracticeKind] ?? 0) + v;
    for (const [k, v] of Object.entries(e.o ?? {})) dv.ok[k as PracticeKind] = (dv.ok[k as PracticeKind] ?? 0) + v;
  }
  const mocksToday = mocks.filter((m) => dayKey(m.ts) === day);
  dv.mocksFull = mocksToday.filter((m) => m.type === 'full').length;

  // ---- bonuses from goal and quest marks
  let bonus = 0, bonusToday = 0, goalDays = 0, bestDayXp = 0;
  const questsMarked: string[] = [];
  for (const [key, v] of Object.entries(days)) {
    const dk = key.slice(0, 10), what = key.slice(11);
    const b = what === 'goal' ? XP.goal : what === 'qall' ? XP.allQuests : what.startsWith('q:') ? XP.quest : 0;
    if (what === 'goal') goalDays++;
    if (what === 'xp') bestDayXp = Math.max(bestDayXp, v.n ?? 0);
    if (dk === day && what.startsWith('q:')) questsMarked.push(what.slice(2));
    bonus += b;
    if (dk === day) bonusToday += b;
  }

  // ---- XP
  const learnedAll = cards.filter((c) => c.origin !== 'sweep-known' && c.reps > 0).length;
  const checkedAll = progress.filter((p) => p.sweep).length;
  const mockAll = mocks.reduce((a, m) => a + mockXp(m), 0);
  const sources = [
    { label: 'Reviews', xp: reviewCount * XP.review },
    { label: 'New items learned', xp: learnedAll * (XP.learn - XP.review) },
    { label: 'Knowledge check', xp: checkedAll * XP.check },
    { label: 'Practice, combos and chests', xp: logged },
    { label: 'Mock tests', xp: mockAll },
    { label: 'Daily goals and quests', xp: bonus },
  ];
  const xp = sources.reduce((a, x) => a + x.xp, 0);
  const todayXp = dv.reviews * XP.review + dv.learned * (XP.learn - XP.review) + dv.checked * XP.check + loggedToday + mocksToday.reduce((a, m) => a + mockXp(m), 0) + bonusToday;
  const lv = levelOf(xp);

  // ---- streak: a day counts with any review, a logged practice answer, or 5+ active minutes
  const active = new Set<string>(reviewDays as string[]);
  for (const x of daily) if (x.activeSec > 300) active.add(x.day);
  for (const [key, e] of Object.entries(log)) if (key[4] === '-' && (e.n ?? 0) > 0) active.add(key.slice(0, 10));
  const st = streaks(active, day);

  // ---- daily goal = today's plan
  const area: Record<string, GoalPart> = {};
  const dueLeft = ts.reduce((a, t) => a + t.q.dueNow, 0);
  const revDone = reviewsToday.filter((r) => !r.isNew).length;
  if (phase === 'learn') {
    for (const t of ['vocab', 'grammar', 'kanji', 'kana'] as ItemTrack[]) {
      const x = tstat(t);
      const need = Math.min(x.q.minNew, x.input.remaining + x.q.doneNew);
      if (x.q.learningDaysLeft > 0 && need > 0) {
        area[t] = { key: t, label: `new ${NAMES[t]}`, done: x.q.doneNew, need, sec: COST[t].newSec, to: `/learn?track=${t}`, cta: `Learn ${Math.max(0, need - x.q.doneNew)} new ${NAMES[t]}` };
      }
    }
  }
  if (phase === 'learn' || phase === 'consolidate') {
    const readToday = Math.max(Object.values(rs).filter((r) => dayKey(r.ts) === day).length, dv.k.read ?? 0);
    const listenToday = Math.max(Object.values(ls).filter((r) => dayKey(r.ts) === day).length, dv.k.listen ?? 0);
    area.listening = { key: 'listening', label: 'listening questions', done: listenToday, need: 6, sec: 75, to: '/practice/listening', cta: `Answer ${Math.max(0, 6 - listenToday)} listening questions` };
    area.reading = { key: 'reading', label: 'reading passages', done: readToday, need: 2, sec: 360, to: '/practice/reading', cta: `Read ${Math.max(0, 2 - readToday)} passage${2 - readToday === 1 ? '' : 's'}` };
  }
  const focus = (s.focus ?? []).filter((a) => RECOMMENDED.includes(a));
  const parts: GoalPart[] = [];
  if (revDone + dueLeft > 0) parts.push({ key: 'reviews', label: 'reviews', done: revDone, need: revDone + dueLeft, sec: 10, to: '/review', cta: `Do your ${dueLeft} reviews` });
  for (const a of [...focus, ...RECOMMENDED.filter((x) => !focus.includes(x))]) if (area[a]) parts.push(area[a]);
  if (isMockDay(d, day)) parts.push({ key: 'mock', label: 'full mock test', done: dv.mocksFull, need: 1, sec: 8400, to: '/practice/mock', cta: 'Take today’s full mock test' });
  const pct = goalPct(parts, s.dailyMinutes * 60);
  const anyWork = dv.reviews + dv.checked + loggedToday + mocksToday.length > 0;

  // ---- quests
  let foundTotal = 0, foundDone = 0;
  for (const t of ['vocab', 'kanji', 'grammar'] as ItemTrack[]) {
    for (const l of [5, 4]) {
      const b = tstat(t).byLevel[l];
      if (b) { foundTotal += b.total; foundDone += Math.min(b.total, Math.max(b.swept, b.withCard)); }
    }
  }
  const kanaT = tstat('kana');
  const ctx: QuestCtx = {
    foundationsLeft: foundTotal - foundDone,
    mockDay: isMockDay(d, day),
    learnPhase: phase === 'learn',
    stretchNew: (['vocab', 'kanji', 'grammar'] as ItemTrack[]).reduce((a, t) => { const x = tstat(t); return a + (x.q.learningDaysLeft > 0 ? Math.min(x.q.stretchNew, x.input.remaining + x.q.doneNew) : 0); }, 0),
    hasPairs: !!pairOne,
    readingLeft: READING_TOTAL[3] - Object.keys(rs).filter((id) => id.startsWith('n3-')).length,
    bunshoLeft: PASSAGE_GRAMMAR_TOTAL[3] - Object.keys(bs).filter((id) => id.startsWith('n3-')).length,
  };
  const quests = questsFor(day, ctx).map((q) => { const value = questValue(q.id, dv); return { ...q, value, done: value >= q.target }; });

  // ---- coverage: started (has a card) or confirmed known in the check
  const covered = new Set<string>(cards.map((c) => c.itemId));
  for (const p of progress) if (p.sweep === 'known') covered.add(p.itemId);
  const introducedToday = new Set<string>();
  for (const c of cards) if (c.createdAt >= sod && c.origin !== 'sweep-known') introducedToday.add(c.itemId);
  for (const p of progress) if (p.sweep === 'known' && (p.sweptAt ?? 0) >= sod) introducedToday.add(p.itemId);
  const gTier = new Map(useData.getState().grammar.map((g) => [`g:${g.id}`, g.tier]));
  let bossTot = 0, bossLeft = 0, bossToday = 0;
  const core: Record<string, [number, number]> = {};
  for (const t of ['vocab', 'kanji', 'grammar'] as ItemTrack[]) {
    const refs = allStudyRefs(t);
    const size = new Map<number, number>();
    for (const r of refs) size.set(r.level, (size.get(r.level) ?? 0) + 1);
    let cn = 0, cd = 0;
    for (const r of refs) {
      if (r.level < 3 || r.level > 5) continue;
      const p = r.rank / (size.get(r.level) || 1);
      const tier = t === 'grammar' ? gTier.get(r.itemId) ?? 'B' : p <= 0.3 ? 'S' : p <= 0.7 ? 'A' : 'B';
      const w = tier === 'S' ? 3 : tier === 'A' ? 2 : 1;
      const has = covered.has(r.itemId);
      bossTot += w;
      if (!has) bossLeft += w;
      else if (introducedToday.has(r.itemId)) bossToday += w;
      if (r.level === 3 && tier === 'S') { cn++; if (has) cd++; }
    }
    core[t] = [cd, cn];
  }
  const frac = ([a, b]: [number, number]) => (b ? a / b : 0);

  // ---- trophies
  const n3 = mocks.filter((m) => m.l === 3);
  const life: LifeView = {
    streakBest: st.best,
    goalDays,
    learned: learnedAll,
    reviews: reviewCount,
    comboBest,
    listened: Object.values(ls).reduce((a, x) => a + (x.tries ?? 1), 0),
    read: Object.values(rs).reduce((a, x) => a + (x.tries ?? 1), 0),
    mocks: mocks.length,
    mockPass: n3.filter((m) => m.pass).length,
    mockBest: Math.max(0, ...n3.map((m) => m.total)),
    fixed,
    foundations: foundTotal ? foundDone / foundTotal : 0,
    kana: kanaT.total ? Math.min(kanaT.total, Math.max(kanaT.swept, kanaT.withCard)) / kanaT.total : 0,
    coreV: frac(core.vocab), coreK: frac(core.kanji), coreG: frac(core.grammar),
    level: lv.level,
  };
  const trophies = TROPHIES.map((def) => { const v = def.value(life); const p = trophyProgress(def, life); return { def, value: v, p, done: p >= 1 }; });

  return {
    day, xp, ...lv, rank: rankOf(lv.level), next: nextRank(lv.level),
    todayXp, todayXpStored: days[`${day}|xp`]?.n ?? 0, bestDayXp: Math.max(bestDayXp, todayXp),
    streak: st.current, streakBest: st.best, studiedToday: st.todayDone,
    goal: { pct, parts, met: pct >= 1 && anyWork, marked: !!days[`${day}|goal`] },
    goalDays, quests, questsMarked, allMarked: !!days[`${day}|qall`],
    trophies,
    boss: { hp: bossTot ? bossLeft / bossTot : 1, today: bossTot ? bossToday / bossTot : 0 },
    seen, comboToday: dv.combo, sources,
  };
}

/**
 * Practice done before XP existed, estimated from the practice counters, so the work already done counts
 * from day one. Stored once as gameLog.legacy (a fixed entry, so it can't grow after the first run).
 */
export async function legacyPracticeXp(): Promise<number> {
  const keys = ['mondaiStats', 'conjStats', 'pairStats', 'anatomyDone', 'listeningStats', 'readingStats', 'bunshoStats'];
  const v = (await db.settings.bulkGet(keys)).map((r) => (r?.value ?? {}) as Record<string, unknown>);
  const pair = (x: unknown): [number, number] => (Array.isArray(x) ? [Number(x[0]) || 0, Number(x[1]) || 0] : [Number((x as { ok?: number })?.ok) || 0, Number((x as { n?: number })?.n) || 0]);
  let xp = 0;
  for (const m of v.slice(0, 4)) for (const x of Object.values(m)) { const [ok, n] = pair(x); xp += n * XP.quiz + ok * XP.quizOk; }
  for (const x of Object.values(v[4]) as { ok?: boolean; tries?: number }[]) xp += (x.tries ?? 1) * XP.listen + (x.ok ? XP.listenOk : 0);
  for (const x of Object.values(v[5]) as { ok?: number; tries?: number }[]) xp += (x.tries ?? 1) * XP.read + (x.ok ?? 0) * XP.readOk;
  for (const x of Object.values(v[6]) as { ok?: number; tries?: number }[]) xp += (x.tries ?? 1) * XP.bunsho + (x.ok ?? 0) * XP.bunshoOk;
  return Math.round(xp);
}

/** Read-modify-write of one settings record inside a transaction, so quick answers can't overwrite each other. */
export async function patchSetting<T>(key: string, f: (v: T) => T, init: T): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const r = await db.settings.get(key);
    await db.settings.put({ key, value: f((r?.value as T | undefined) ?? init) });
  });
}
