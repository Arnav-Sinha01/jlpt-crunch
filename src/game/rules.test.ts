import { describe, expect, it } from 'vitest';
import { comboBonus, goalPct, levelOf, mockXp, nextPart, pickQuests, practiceXp, rankOf, rollLoot, seeded, streaks, xpForLevel, XP, type GoalPart, type QuestCtx } from './rules';

describe('levels', () => {
  it('each level costs 100 XP more than the last', () => {
    expect([1, 2, 3, 4, 10].map(xpForLevel)).toEqual([0, 100, 300, 600, 4500]);
    expect(levelOf(0)).toEqual({ level: 1, into: 0, span: 100 });
    expect(levelOf(99).level).toBe(1);
    expect(levelOf(100)).toEqual({ level: 2, into: 0, span: 200 });
    expect(levelOf(4499).level).toBe(9);
    expect(levelOf(4500).level).toBe(10);
    for (let xp = 0; xp < 200_000; xp += 777) {
      const l = levelOf(xp);
      expect(xpForLevel(l.level)).toBeLessThanOrEqual(xp);
      expect(xpForLevel(l.level + 1)).toBeGreaterThan(xp);
    }
  });
  it('rank titles', () => {
    expect(rankOf(1).jp).toBe('入門');
    expect(rankOf(11).jp).toBe('学生');
    expect(rankOf(12).jp).toBe('努力家');
    expect(rankOf(99).jp).toBe('伝説');
  });
});

describe('xp', () => {
  it('practice pays for trying and more for being right', () => {
    expect(practiceXp('mondai', 0)).toBe(XP.quiz);
    expect(practiceXp('mondai', 1)).toBe(XP.quiz + XP.quizOk);
    expect(practiceXp('listen', 1)).toBe(12);
    expect(practiceXp('read', 3, 3)).toBe(XP.read + 3 * XP.readOk);
    expect(practiceXp('kana', 0)).toBe(0);
  });
  it('mock tests', () => {
    expect(mockXp({ type: 'full', total: 100 })).toBe(2000);
    expect(mockXp({ type: 'mini', total: 90 })).toBe(390);
  });
  it('combo bonus every 10, capped', () => {
    expect([9, 10, 11, 20, 50, 70].map(comboBonus)).toEqual([0, 10, 0, 20, 50, 50]);
  });
});

describe('streaks', () => {
  it('counts back from today, or from yesterday if today has no study yet', () => {
    const days = ['2026-11-14', '2026-11-15', '2026-11-16', '2026-11-17'];
    expect(streaks(days, '2026-11-17')).toEqual({ current: 4, best: 4, todayDone: true });
    expect(streaks(days, '2026-11-18')).toEqual({ current: 4, best: 4, todayDone: false });
    expect(streaks(days, '2026-11-19').current).toBe(0);
  });
  it('keeps the best run', () => {
    expect(streaks(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10'], '2026-11-10')).toEqual({ current: 1, best: 3, todayDone: true });
  });
});

describe('daily goal', () => {
  const part = (key: string, done: number, need: number, sec: number): GoalPart => ({ key, label: key, done, need, sec, to: '/', cta: key });
  it('weights the parts by time', () => {
    const parts = [part('reviews', 50, 100, 10), part('vocab', 10, 10, 40)];
    expect(goalPct(parts, 99_999)).toBeCloseTo((500 + 400) / (1000 + 400));
    expect(nextPart(parts)?.key).toBe('reviews');
  });
  it('a done part cannot make up for an unfinished one', () => {
    expect(goalPct([part('a', 50, 10, 10), part('b', 0, 10, 10)], 99_999)).toBe(0.5);
  });
  it('a plan longer than the daily budget is done once a budget’s worth is', () => {
    const parts = [part('reviews', 600, 1000, 10)]; // 10 000 s needed, 6 000 s done
    expect(goalPct(parts, 6000)).toBe(1);
    expect(goalPct(parts, 12_000)).toBeCloseTo(0.6);
  });
});

describe('quests', () => {
  const ctx: QuestCtx = { foundationsLeft: 0, mockDay: false, learnPhase: true, stretchNew: 40, hasPairs: true, readingLeft: 10, bunshoLeft: 5 };
  it('three different quests, the same on every device for the same day', () => {
    const a = pickQuests('2026-11-18', ctx);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((q) => q.id)).size).toBe(3);
    expect(pickQuests('2026-11-18', ctx)).toEqual(a);
  });
  it('a mock test on mock days and the knowledge check while N5/N4 are unchecked come first', () => {
    const q = pickQuests('2026-12-02', { ...ctx, mockDay: true, foundationsLeft: 900 });
    expect(q.slice(0, 2).map((x) => x.id)).toEqual(['mock', 'check']);
    expect(q[1].target).toBe(150);
  });
  it('quests that need something you have none of are not picked', () => {
    for (let i = 1; i <= 28; i++) {
      const ids = pickQuests(`2026-11-${String(i).padStart(2, '0')}`, { ...ctx, hasPairs: false, readingLeft: 0, learnPhase: false }).map((q) => q.id);
      expect(ids).not.toContain('pair');
      expect(ids).not.toContain('read');
      expect(ids).not.toContain('stretch');
    }
  });
});

describe('loot', () => {
  it('mostly small, sometimes big, a few boosts', () => {
    const r = seeded(42);
    const n = 4000;
    const c = { small: 0, medium: 0, big: 0, boost: 0 };
    for (let i = 0; i < n; i++) { const l = rollLoot(r); c[l.kind === 'boost' ? 'boost' : l.size]++; }
    expect(c.small / n).toBeGreaterThan(0.5);
    expect(c.big / n).toBeGreaterThan(0.08);
    expect(c.boost / n).toBeGreaterThan(0.05);
    expect(c.boost / n).toBeLessThan(0.11);
  });
  it('a mock test chest is never a small one', () => {
    const r = seeded(7);
    for (let i = 0; i < 500; i++) { const l = rollLoot(r, 'medium'); expect(l.kind === 'boost' || l.size !== 'small').toBe(true); }
  });
});
