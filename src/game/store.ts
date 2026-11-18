/**
 * Live game state and the hooks every study screen calls: a checked answer (combo + sound), a review
 * (XP pop-up), a practice answer (XP logged), a chest. Also the watcher that recomputes the state after
 * you study and celebrates goals, quests, trophies and level-ups the moment they happen.
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useData } from '../data/store';
import { dayKey } from '../lib/dates';
import { getSettings, useSettings } from '../lib/settings';
import { deviceId } from '../sync/engine';
import { confetti } from './confetti';
import { buzz, sfx } from './sfx';
import { comboBonus, practiceXp, rankOf, rollLoot, XP, type Loot, type PracticeKind } from './rules';
import { GAME_DAYS, GAME_LOG, GAME_SEEN, legacyPracticeXp, loadGame, patchSetting, type GameDays, type GameLog, type GameState } from './state';

export interface Toast { id: number; icon: string; title: string; sub?: string; xp?: number; big?: boolean; to?: string }
interface Float { id: number; text: string; boost?: boolean }
interface GameStore {
  state?: GameState;
  combo: number;
  comboAt: number;
  floats: Float[];
  toasts: Toast[];
  boostUntil: number;
}

const BOOST_KEY = 'jlpt-xp-boost';
const readBoost = () => { try { return Number(localStorage.getItem(BOOST_KEY)) || 0; } catch { return 0; } };

export const useGame = create<GameStore>(() => ({ combo: 0, comboAt: 0, floats: [], toasts: [], boostUntil: readBoost() }));

export const gameOn = () => getSettings().game !== false;
const boosted = () => useGame.getState().boostUntil > Date.now();
let uid = 0;

export function toast(t: Omit<Toast, 'id'>) {
  if (!gameOn()) return;
  const id = ++uid;
  useGame.setState((s) => ({ toasts: [...s.toasts.slice(-3), { ...t, id }] }));
  setTimeout(() => dismiss(id), t.big ? 6500 : 4200);
}
export const dismiss = (id: number) => useGame.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));

function float(xp: number) {
  if (!xp || !gameOn()) return;
  const id = ++uid;
  const boost = boosted();
  useGame.setState((s) => ({ floats: [...s.floats.slice(-4), { id, text: `+${xp} XP`, boost }] }));
  setTimeout(() => useGame.setState((s) => ({ floats: s.floats.filter((f) => f.id !== id) })), 1000);
}

/** Adds XP (and answer counts) to this device's entry for today. */
async function logXp(xp: number, kind?: PracticeKind, n = 0, ok = 0, combo = 0) {
  const key = `${dayKey()}|${deviceId()}`;
  await patchSetting<GameLog>(GAME_LOG, (v) => {
    const e = { ...(v[key] ?? { n: 0 }) };
    e.n = (e.n ?? 0) + xp;
    if (kind) {
      e.k = { ...e.k, [kind]: (e.k?.[kind] ?? 0) + n };
      e.o = { ...e.o, [kind]: (e.o?.[kind] ?? 0) + ok };
    }
    if (combo > (e.c ?? 0)) e.c = combo;
    return { ...v, [key]: e };
  }, {});
}

let bestCombo = { day: '', c: 0 };

/** An answer the app checked itself: grows or breaks the combo, plays the chime. Returns the new combo. */
export function checked(ok: boolean): number {
  if (!gameOn()) return 0;
  const g = useGame.getState();
  const now = Date.now();
  if (!ok) {
    useGame.setState({ combo: 0, comboAt: now });
    sfx.wrong();
    return 0;
  }
  // a combo survives short breaks, not a ten-minute pause
  const combo = (now - g.comboAt < 10 * 60_000 ? g.combo : 0) + 1;
  useGame.setState({ combo, comboAt: now });
  sfx.correct(combo);
  const bonus = comboBonus(combo);
  if (bonus) { sfx.milestone(); buzz(25); toast({ icon: '🔥', title: `${combo} in a row!`, sub: 'Combo bonus', xp: bonus }); }
  const day = dayKey();
  if (bestCombo.day !== day) bestCombo = { day, c: g.state?.day === day ? g.state.comboToday : 0 };
  if (bonus || combo > bestCombo.c) {
    bestCombo.c = Math.max(bestCombo.c, combo);
    void logXp(bonus, undefined, 0, 0, combo);
  }
  return combo;
}

/** A flashcard review was graded. Its XP is counted from the review log; this only shows it (and adds the boost). */
export function reviewed(isNew: boolean, selfGraded: boolean): number {
  if (!gameOn()) return 0;
  const base = isNew ? XP.learn : XP.review;
  if (selfGraded) sfx.tick();
  const extra = boosted() ? base : 0;
  if (extra) void logXp(extra);
  float(base + extra);
  return base + extra;
}

/** One practice question answered (vocab questions, grammar, conjugation, duels, listening, kana). */
export function answered(kind: PracticeKind, ok: boolean, opts: { combo?: boolean } = {}): void {
  if (!gameOn()) { void logXp(practiceXp(kind, ok ? 1 : 0, 1), kind, 1, ok ? 1 : 0); return; }
  if (opts.combo === false) { if (ok) sfx.tick(); else sfx.wrong(); } else checked(ok);
  const xp = practiceXp(kind, ok ? 1 : 0, 1) * (boosted() ? 2 : 1);
  void logXp(xp, kind, 1, ok ? 1 : 0);
  if (kind !== 'kana') float(xp);
}

/** A passage finished (reading, passage grammar): `ok` right out of `n` questions. */
export function finishedSet(kind: PracticeKind, ok: number, n: number): void {
  const xp = practiceXp(kind, ok, n) * (boosted() ? 2 : 1);
  void logXp(xp, kind, 1, ok);
  if (!gameOn()) return;
  if (ok * 2 >= n) sfx.quest(); else sfx.tick();
  float(xp);
}

/** Opening a chest. */
export async function claimLoot(l: Loot): Promise<void> {
  if (l.kind === 'xp') {
    await logXp(l.xp);
    sfx.chest(l.size === 'big');
    if (l.size === 'big') { buzz([30, 40, 30]); confetti(); }
  } else {
    const until = Math.max(Date.now(), useGame.getState().boostUntil) + l.min * 60_000;
    useGame.setState({ boostUntil: until });
    try { localStorage.setItem(BOOST_KEY, String(until)); } catch { /* storage blocked */ }
    sfx.chest(true);
    buzz([30, 40, 30]);
  }
}

/** A chest that opens itself, for quick-fire screens (the knowledge check) where stopping would break the flow. */
export function autoChest(title: string) {
  if (!gameOn()) return;
  const l = rollLoot();
  void claimLoot(l);
  toast({ icon: '🎁', title, sub: l.kind === 'boost' ? `Double XP for ${l.min} minutes!` : l.size === 'big' ? '大当たり！ Jackpot chest' : 'Reward chest', xp: l.kind === 'xp' ? l.xp : undefined, big: l.kind === 'boost' || (l.kind === 'xp' && l.size === 'big') });
}

// ---------------------------------------------------------------- recompute + celebrate

let running = false, again = false;
export async function refreshGame(): Promise<void> {
  if (!useData.getState().ready || !useSettings.getState().loaded) return;
  if (running) { again = true; return; }
  running = true;
  try {
    const st = await loadGame();
    useGame.setState({ state: st });
    if (await celebrate(st)) useGame.setState({ state: await loadGame() });
  } catch (e) {
    console.warn('game state', e);
  } finally {
    running = false;
    if (again) { again = false; void refreshGame(); }
  }
}

const fmt = (n: number) => n.toLocaleString();

/** Compares the new state with what was already celebrated; marks and announces what's new. True if bonuses were added. */
async function celebrate(st: GameState): Promise<boolean> {
  const marks: GameDays = {};
  const seenAdd: string[] = [];
  const fire: (() => void)[] = [];
  const ts = Date.now();
  if (!st.seen.includes('init')) {
    // first run: what's already done is credited quietly, with one hello
    const log = ((await db.settings.get(GAME_LOG))?.value ?? {}) as GameLog;
    const legacy = log.legacy ? 0 : await legacyPracticeXp();
    if (legacy > 0) await patchSetting<GameLog>(GAME_LOG, (v) => (v.legacy ? v : { ...v, legacy: { n: legacy } }), {});
    const now = legacy ? await loadGame() : st;
    seenAdd.push('init', `lv:${now.level}`, ...now.trophies.filter((t) => t.done).map((t) => t.def.id));
    if (now.xp > 0) {
      fire.push(() => toast({ icon: '🎮', title: `Your study so far is worth ${fmt(now.xp)} XP`, sub: `That makes you level ${now.level}: ${now.rank.jp} (${now.rank.r}, “${now.rank.en}”). From now on every answer earns XP.`, big: true, to: '/trophies' }));
    }
    if (legacy) { await saveMarks(st, marks, seenAdd, false); fire.forEach((f) => f()); return true; }
  } else {
    if (st.goal.met && !st.goal.marked) {
      marks[`${st.day}|goal`] = { ts };
      fire.push(() => { sfx.goal(); buzz([40, 60, 80]); confetti(true); toast({ icon: '🎯', title: '目標達成！ Today’s goal is done', sub: 'You’re on pace for the exam. Anything more today is a bonus.', xp: XP.goal, big: true }); });
    }
    for (const q of st.quests) {
      if (q.done && !st.questsMarked.includes(q.id)) {
        marks[`${st.day}|q:${q.id}`] = { ts };
        fire.push(() => { sfx.quest(); buzz(30); toast({ icon: '✅', title: 'Quest complete', sub: q.text, xp: XP.quest }); });
      }
    }
    if (st.quests.length && st.quests.every((q) => q.done) && !st.allMarked) {
      marks[`${st.day}|qall`] = { ts };
      fire.push(() => { confetti(); toast({ icon: '🏅', title: 'All three quests done!', sub: 'New quests tomorrow.', xp: XP.allQuests, big: true }); });
    }
    const fresh = st.trophies.filter((t) => t.done && !st.seen.includes(t.def.id));
    seenAdd.push(...fresh.map((t) => t.def.id));
    fresh.slice(0, 2).forEach((t) => fire.push(() => { sfx.quest(); toast({ icon: t.def.icon, title: `Trophy: ${t.def.jp} · ${t.def.en}`, sub: `${t.def.r} · ${t.def.desc}`, big: true, to: '/trophies' }); }));
    if (fresh.length > 2) fire.push(() => toast({ icon: '🏆', title: `${fresh.length - 2} more trophies unlocked`, to: '/trophies' }));
    const maxLv = Math.max(1, ...st.seen.filter((x) => x.startsWith('lv:')).map((x) => Number(x.slice(3)) || 1));
    if (st.level > maxLv) {
      seenAdd.push(`lv:${st.level}`);
      const r = st.rank, newRank = rankOf(maxLv).at !== r.at;
      fire.push(() => {
        sfx.levelUp(); buzz([30, 50, 30]); confetti(newRank);
        toast({ icon: '⬆️', title: `Level ${st.level}!${newRank ? ` New rank: ${r.jp}` : ''}`, sub: newRank ? `${r.jp} (${r.r}) means “${r.en}”.` : `${fmt(st.span - st.into)} XP to level ${st.level + 1}.`, big: true, to: '/trophies' });
      });
    }
  }
  const writeXp = st.todayXp > st.todayXpStored;
  const hasMarks = Object.keys(marks).length > 0;
  if (!hasMarks && !seenAdd.length && !writeXp) return false;
  await saveMarks(st, marks, seenAdd, writeXp);
  fire.forEach((f) => f());
  return hasMarks;
}

async function saveMarks(st: GameState, marks: GameDays, seenAdd: string[], writeXp: boolean) {
  await db.transaction('rw', db.settings, async () => {
    if (Object.keys(marks).length || writeXp) {
      const v = { ...(((await db.settings.get(GAME_DAYS))?.value ?? {}) as GameDays), ...marks };
      if (writeXp) v[`${st.day}|xp`] = { n: st.todayXp };
      await db.settings.put({ key: GAME_DAYS, value: v });
    }
    if (seenAdd.length) {
      const cur = ((await db.settings.get(GAME_SEEN))?.value ?? []) as string[];
      await db.settings.put({ key: GAME_SEEN, value: [...new Set([...cur, ...seenAdd])] });
    }
  });
}

/** Mounted once (in the layout): recomputes the game state shortly after anything you study changes. */
export function useGameWatcher() {
  const ready = useData((s) => s.ready);
  const on = useSettings((s) => s.loaded && s.s.game !== false);
  const tick = useLiveQuery(async () => {
    const [r, c, p, log, mk, daily] = await Promise.all([db.reviews.count(), db.cards.count(), db.progress.count(), db.settings.get(GAME_LOG), db.settings.get('mockResults'), db.daily.get(dayKey())]);
    return `${r}|${c}|${p}|${JSON.stringify(log?.value ?? null).length}|${(log as { mt?: number } | undefined)?.mt ?? 0}|${Object.keys((mk?.value ?? {}) as object).length}|${Math.floor((daily?.activeSec ?? 0) / 60)}`;
  }, []);
  useEffect(() => {
    if (!ready || !on || tick === undefined) return;
    const t = setTimeout(() => void refreshGame(), useGame.getState().state ? 1200 : 0);
    return () => clearTimeout(t);
  }, [tick, ready, on]);
  // a new study day starts at 4am: pick it up when the app comes back to the front
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible' && useGame.getState().state?.day !== dayKey()) void refreshGame(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
}
