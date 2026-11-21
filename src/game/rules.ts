/**
 * The motivation layer: XP, levels, streaks, the daily goal, quests, trophies, the exam boss and loot.
 * Pure functions (no IndexedDB, no React), so they can be unit-tested.
 *
 * Rules that keep the game pushing toward learning, not away from it:
 *  - Self-graded cards earn the same XP whatever you press, so honest grading never costs you anything.
 *  - Combos only count answers the app checks itself (typed readings, kana, quiz questions).
 *  - XP per minute is roughly the same in every activity; the most exam-relevant work (new items,
 *    listening, reading, mock tests) pays a little more. Idle time earns nothing.
 */
import { addDays } from '../lib/dates';

export const XP = {
  review: 3,
  learn: 12, // first review of a new item (instead of 3)
  check: 1, // one item in the knowledge check (about 2 seconds)
  quiz: 2, quizOk: 2, // exam-format vocab, grammar questions, conjugation, look-alike duels, sentence lessons
  kana: 1, // each kana in the 60-second speed drill
  listen: 6, listenOk: 6,
  read: 15, readOk: 8, // per passage, plus per right answer
  bunsho: 10, bunshoOk: 5,
  mockFull: 1500, mockFullPt: 5, // plus 5 per point scored
  mockMini: 300, mockMiniPt: 1,
  goal: 250, quest: 60, allQuests: 120,
  comboCap: 50,
} as const;

export type PracticeKind = 'mondai' | 'grammar' | 'conj' | 'pair' | 'anatomy' | 'kana' | 'listen' | 'read' | 'bunsho' | 'quiz';

/** XP for practice: `ok` right out of `n` answered (a passage counts as one unit with several questions). */
export function practiceXp(kind: PracticeKind, ok: number, n = 1): number {
  switch (kind) {
    case 'kana': return ok * XP.kana;
    case 'listen': return n * XP.listen + ok * XP.listenOk;
    case 'read': return XP.read + ok * XP.readOk;
    case 'bunsho': return XP.bunsho + ok * XP.bunshoOk;
    default: return n * XP.quiz + ok * XP.quizOk;
  }
}

export const mockXp = (m: { type: string; total: number }) => (m.type === 'full' ? XP.mockFull + XP.mockFullPt * m.total : XP.mockMini + XP.mockMiniPt * m.total);

/** Bonus for reaching a combo milestone (every 10 in a row). */
export const comboBonus = (combo: number) => (combo > 0 && combo % 10 === 0 ? Math.min(XP.comboCap, combo) : 0);

// ---------------------------------------------------------------- levels and ranks

/** Total XP needed to reach level `l` (level 1 = 0 XP; each level costs 100 more than the last). */
export const xpForLevel = (l: number) => 50 * l * (l - 1);

export function levelOf(xp: number): { level: number; into: number; span: number } {
  let level = Math.max(1, Math.floor((1 + Math.sqrt(1 + 0.08 * Math.max(0, xp))) / 2));
  while (xpForLevel(level + 1) <= xp) level++;
  while (level > 1 && xpForLevel(level) > xp) level--;
  return { level, into: xp - xpForLevel(level), span: xpForLevel(level + 1) - xpForLevel(level) };
}

export interface Rank { at: number; jp: string; r: string; en: string }
/** Rank titles are real words, so each new rank is also a word to learn. */
export const RANKS: Rank[] = [
  { at: 1, jp: '入門', r: 'にゅうもん', en: 'newcomer' },
  { at: 4, jp: '見習い', r: 'みならい', en: 'apprentice' },
  { at: 8, jp: '学生', r: 'がくせい', en: 'student' },
  { at: 12, jp: '努力家', r: 'どりょくか', en: 'hard worker' },
  { at: 16, jp: '挑戦者', r: 'ちょうせんしゃ', en: 'challenger' },
  { at: 20, jp: '実力者', r: 'じつりょくしゃ', en: 'the real deal' },
  { at: 25, jp: '上級者', r: 'じょうきゅうしゃ', en: 'advanced learner' },
  { at: 30, jp: '達人', r: 'たつじん', en: 'expert' },
  { at: 35, jp: '名人', r: 'めいじん', en: 'master' },
  { at: 40, jp: '師範', r: 'しはん', en: 'grand master' },
  { at: 50, jp: '伝説', r: 'でんせつ', en: 'legend' },
];
export const rankOf = (level: number): Rank => [...RANKS].reverse().find((r) => level >= r.at) ?? RANKS[0];
export const nextRank = (level: number): Rank | undefined => RANKS.find((r) => r.at > level);

// ---------------------------------------------------------------- streaks

/** Current and best run of consecutive study days. Today not studied yet doesn't break the run. */
export function streaks(active: Iterable<string>, today: string): { current: number; best: number; todayDone: boolean } {
  const set = new Set(active);
  const todayDone = set.has(today);
  let current = 0;
  for (let d = todayDone ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) current++;
  let best = 0, run = 0, prev = '';
  for (const x of [...set].sort()) {
    run = prev && addDays(prev, 1) === x ? run + 1 : 1;
    best = Math.max(best, run);
    prev = x;
  }
  return { current, best: Math.max(best, current), todayDone };
}

// ---------------------------------------------------------------- daily goal

export interface GoalPart {
  key: string;
  label: string; // "reviews", "N3 words"…
  done: number;
  need: number;
  /** seconds one unit takes (weights the parts by time) */
  sec: number;
  to: string;
  cta: string;
}

/**
 * Share of today's plan done, weighted by time. When the plan needs more than the daily time budget,
 * finishing a budget's worth of it counts as 100%, so the goal is always reachable.
 */
export function goalPct(parts: GoalPart[], budgetSec: number): number {
  const need = parts.reduce((a, p) => a + p.need * p.sec, 0);
  const done = parts.reduce((a, p) => a + Math.min(p.done, p.need) * p.sec, 0);
  const denom = Math.min(need, Math.max(budgetSec, 60));
  return denom <= 0 ? 1 : Math.min(1, done / denom);
}
export const nextPart = (parts: GoalPart[]) => parts.find((p) => p.done < p.need);

// ---------------------------------------------------------------- quests

/** Today's totals across devices. */
export interface DayView {
  reviews: number;
  learned: number;
  checked: number;
  activeMin: number;
  combo: number;
  mocksFull: number;
  k: Partial<Record<PracticeKind, number>>; // answered
  ok: Partial<Record<PracticeKind, number>>; // right
}
export interface QuestCtx {
  foundationsLeft: number; // N5/N4 items not checked or learned yet
  mockDay: boolean;
  learnPhase: boolean;
  stretchNew: number;
  hasPairs: boolean;
  readingLeft: number;
  bunshoLeft: number;
}
export interface Quest { id: string; text: string; target: number; to: string }
interface QuestDef {
  id: string;
  w: number; // pick weight (0 = only when forced)
  forced?: (c: QuestCtx) => boolean;
  when?: (c: QuestCtx) => boolean;
  make: (c: QuestCtx) => Omit<Quest, 'id'>;
  value: (d: DayView) => number;
}
export const QUEST_DEFS: QuestDef[] = [
  { id: 'mock', w: 0, forced: (c) => c.mockDay, make: () => ({ text: 'Take today’s full timed N3 mock test', target: 1, to: '/practice/mock' }), value: (d) => d.mocksFull },
  { id: 'check', w: 0, forced: (c) => c.foundationsLeft >= 30, make: (c) => ({ text: `Check ${Math.min(150, c.foundationsLeft)} N5/N4 items in the knowledge check`, target: Math.min(150, c.foundationsLeft), to: '/sweep' }), value: (d) => d.checked },
  { id: 'listen', w: 3, make: () => ({ text: 'Answer 10 listening questions', target: 10, to: '/practice/listening' }), value: (d) => d.k.listen ?? 0 },
  { id: 'combo', w: 2, make: () => ({ text: 'Get 15 checked answers right in a row (a 15 combo)', target: 15, to: '/practice/vocab' }), value: (d) => d.combo },
  { id: 'mondai', w: 2, make: () => ({ text: 'Answer 25 exam-format vocabulary questions', target: 25, to: '/practice/vocab' }), value: (d) => d.k.mondai ?? 0 },
  { id: 'grammar', w: 2, make: () => ({ text: 'Answer 12 grammar questions', target: 12, to: '/grammar/practice?l=3' }), value: (d) => d.k.grammar ?? 0 },
  { id: 'stretch', w: 2, when: (c) => c.learnPhase && c.stretchNew > 0, make: (c) => ({ text: `Learn ${c.stretchNew} new items (today’s stretch target)`, target: c.stretchNew, to: '/learn' }), value: (d) => d.learned },
  { id: 'read', w: 2, when: (c) => c.readingLeft > 0, make: () => ({ text: 'Read 3 passages', target: 3, to: '/practice/reading' }), value: (d) => d.k.read ?? 0 },
  { id: 'bunsho', w: 1, when: (c) => c.bunshoLeft > 0, make: () => ({ text: 'Finish 2 passage-grammar texts', target: 2, to: '/practice/bunsho' }), value: (d) => d.k.bunsho ?? 0 },
  { id: 'conj', w: 1, make: () => ({ text: 'Drill 20 conjugations', target: 20, to: '/practice/conjugation' }), value: (d) => d.k.conj ?? 0 },
  { id: 'pair', w: 1.5, when: (c) => c.hasPairs, make: () => ({ text: 'Win 10 look-alike duels from your mistakes', target: 10, to: '/mistakes/drill' }), value: (d) => d.ok.pair ?? 0 },
  { id: 'focus', w: 1, make: () => ({ text: 'Study 90 focused minutes', target: 90, to: '/review' }), value: (d) => d.activeMin },
  { id: 'accurate', w: 1, make: () => ({ text: 'Get 20 vocabulary questions right', target: 20, to: '/practice/vocab' }), value: (d) => d.ok.mondai ?? 0 },
];
export const questValue = (id: string, d: DayView) => QUEST_DEFS.find((q) => q.id === id)?.value(d) ?? 0;

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Three quests for the day: the forced ones (mock day, unchecked foundations), then a weighted draw seeded by the date. */
export function pickQuests(day: string, c: QuestCtx, n = 3): Quest[] {
  const rnd = seeded(hashStr(day));
  const out = QUEST_DEFS.filter((q) => q.forced?.(c)).slice(0, n);
  const pool = QUEST_DEFS.filter((q) => q.w > 0 && (!q.when || q.when(c)));
  while (out.length < n && pool.length) {
    let x = rnd() * pool.reduce((a, q) => a + q.w, 0);
    const i = Math.max(0, pool.findIndex((q) => (x -= q.w) < 0));
    out.push(pool.splice(i === -1 ? 0 : i, 1)[0]);
  }
  return out.map((q) => ({ id: q.id, ...q.make(c) }));
}

// ---------------------------------------------------------------- trophies

export interface LifeView {
  streakBest: number;
  goalDays: number;
  learned: number;
  reviews: number;
  comboBest: number;
  listened: number;
  read: number;
  mocks: number;
  mockPass: number; // N3 mocks passed
  mockBest: number; // best N3 total
  fixed: number; // mistakes marked fixed
  foundations: number; // 0..1 of N5/N4 checked or learned
  kana: number; // 0..1
  coreV: number; coreK: number; coreG: number; // 0..1 of N3 S-core started
  level: number;
}
export interface TrophyDef { id: string; icon: string; jp: string; r: string; en: string; desc: string; target: number; pct?: boolean; value: (l: LifeView) => number }
export const TROPHIES: TrophyDef[] = [
  { id: 'kana', icon: 'あ', jp: '仮名完璧', r: 'かなかんぺき', en: 'Kana down', desc: 'Finish the kana check', target: 0.95, pct: true, value: (l) => l.kana },
  { id: 'learn50', icon: '🌱', jp: '第一歩', r: 'だいいっぽ', en: 'First step', desc: 'Learn 50 new items', target: 50, value: (l) => l.learned },
  { id: 'streak3', icon: '🔥', jp: '三日坊主卒業', r: 'みっかぼうずそつぎょう', en: 'No quitter', desc: 'Study 3 days in a row (三日坊主 is someone who gives up after three days)', target: 3, value: (l) => l.streakBest },
  { id: 'goal1', icon: '🎯', jp: '目標達成', r: 'もくひょうたっせい', en: 'Goal reached', desc: 'Complete a daily goal', target: 1, value: (l) => l.goalDays },
  { id: 'combo20', icon: '⚡', jp: '連続', r: 'れんぞく', en: 'On a roll', desc: 'Reach a 20 combo', target: 20, value: (l) => l.comboBest },
  { id: 'found', icon: '🧱', jp: '基礎固め', r: 'きそがため', en: 'Solid foundations', desc: 'Check or learn 95% of N5 and N4', target: 0.95, pct: true, value: (l) => l.foundations },
  { id: 'mock1', icon: '⚔️', jp: '初陣', r: 'ういじん', en: 'First battle', desc: 'Finish a mock test', target: 1, value: (l) => l.mocks },
  { id: 'ear50', icon: '👂', jp: '聞き上手', r: 'ききじょうず', en: 'Good listener', desc: 'Answer 50 listening questions', target: 50, value: (l) => l.listened },
  { id: 'read10', icon: '📖', jp: '読書家', r: 'どくしょか', en: 'Bookworm', desc: 'Read 10 passages', target: 10, value: (l) => l.read },
  { id: 'learn250', icon: '🌿', jp: '前進', r: 'ぜんしん', en: 'Moving forward', desc: 'Learn 250 new items', target: 250, value: (l) => l.learned },
  { id: 'rev1000', icon: '👹', jp: '復習の鬼', r: 'ふくしゅうのおに', en: 'Review demon', desc: 'Answer 1,000 reviews', target: 1000, value: (l) => l.reviews },
  { id: 'streak7', icon: '📅', jp: '一週間', r: 'いっしゅうかん', en: 'One full week', desc: 'Study 7 days in a row', target: 7, value: (l) => l.streakBest },
  { id: 'goal5', icon: '🏹', jp: '有言実行', r: 'ゆうげんじっこう', en: 'Said it, did it', desc: 'Complete 5 daily goals', target: 5, value: (l) => l.goalDays },
  { id: 'coreG', icon: '🧩', jp: '文法の核', r: 'ぶんぽうのかく', en: 'Grammar core', desc: 'Start every N3 S-core grammar point', target: 1, pct: true, value: (l) => l.coreG },
  { id: 'coreK', icon: '漢', jp: '漢字の核', r: 'かんじのかく', en: 'Kanji core', desc: 'Start every N3 S-core kanji', target: 1, pct: true, value: (l) => l.coreK },
  { id: 'coreV', icon: '語', jp: '語彙の核', r: 'ごいのかく', en: 'Vocabulary core', desc: 'Start every N3 S-core word', target: 1, pct: true, value: (l) => l.coreV },
  { id: 'fix25', icon: '🛠️', jp: '弱点克服', r: 'じゃくてんこくふく', en: 'Weak spots fixed', desc: 'Mark 25 mistakes as fixed', target: 25, value: (l) => l.fixed },
  { id: 'combo50', icon: '🌟', jp: '絶好調', r: 'ぜっこうちょう', en: 'In top form', desc: 'Reach a 50 combo', target: 50, value: (l) => l.comboBest },
  { id: 'learn500', icon: '🌳', jp: '五百', r: 'ごひゃく', en: 'Five hundred', desc: 'Learn 500 new items', target: 500, value: (l) => l.learned },
  { id: 'ear150', icon: '🎧', jp: '耳が良い', r: 'みみがいい', en: 'Sharp ears', desc: 'Answer 150 listening questions', target: 150, value: (l) => l.listened },
  { id: 'pass', icon: '🎌', jp: '合格圏', r: 'ごうかくけん', en: 'Pass zone', desc: 'Pass an N3 mock (95+ and every section 19+)', target: 1, value: (l) => l.mockPass },
  { id: 'read40', icon: '📚', jp: '多読', r: 'たどく', en: 'Read a lot', desc: 'Read 40 passages', target: 40, value: (l) => l.read },
  { id: 'streak14', icon: '🗓️', jp: '継続は力なり', r: 'けいぞくはちからなり', en: 'Persistence is power', desc: 'Study 14 days in a row', target: 14, value: (l) => l.streakBest },
  { id: 'learn1000', icon: '🏔️', jp: '千里の道', r: 'せんりのみち', en: 'A thousand-mile road', desc: 'Learn 1,000 new items', target: 1000, value: (l) => l.learned },
  { id: 'rev5000', icon: '🐉', jp: '復習の竜', r: 'ふくしゅうのりゅう', en: 'Review dragon', desc: 'Answer 5,000 reviews', target: 5000, value: (l) => l.reviews },
  { id: 'combo100', icon: '🛡️', jp: '無敵', r: 'むてき', en: 'Invincible', desc: 'Reach a 100 combo', target: 100, value: (l) => l.comboBest },
  { id: 'mock120', icon: '🏆', jp: '余裕', r: 'よゆう', en: 'Room to spare', desc: 'Score 120+ on an N3 mock', target: 120, value: (l) => l.mockBest },
  { id: 'goal14', icon: '👑', jp: '皆勤賞', r: 'かいきんしょう', en: 'Perfect attendance', desc: 'Complete 14 daily goals', target: 14, value: (l) => l.goalDays },
  { id: 'lv30', icon: '🥋', jp: '達人', r: 'たつじん', en: 'Expert', desc: 'Reach level 30', target: 30, value: (l) => l.level },
];
export const trophyProgress = (t: TrophyDef, l: LifeView) => Math.max(0, Math.min(1, t.value(l) / t.target));

// ---------------------------------------------------------------- loot

export type Loot = { kind: 'xp'; xp: number; size: 'small' | 'medium' | 'big' } | { kind: 'boost'; min: number };

/** The chest after a session. Unpredictable on purpose: most are small, some are big, a few double your XP for a while. */
export function rollLoot(r: () => number = Math.random, min: 'small' | 'medium' = 'small'): Loot {
  const x = r();
  const xp = (size: 'small' | 'medium' | 'big'): Loot => ({ kind: 'xp', size, xp: size === 'small' ? 20 + Math.round(r() * 20) : size === 'medium' ? 60 + Math.round(r() * 40) : 150 + Math.round(r() * 100) });
  if (min === 'medium') return x < 0.6 ? xp('medium') : x < 0.85 ? xp('big') : { kind: 'boost', min: 20 };
  return x < 0.55 ? xp('small') : x < 0.8 ? xp('medium') : x < 0.92 ? xp('big') : { kind: 'boost', min: 10 };
}
