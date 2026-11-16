/**
 * Priority tiers, the same three everywhere: S core → A important → B if you have time.
 * Grammar tiers are assigned by hand (how often a pattern is tested); words and kanji are tiered by how
 * common they are within their level (rank = frequency order): the top 30% core, the next 40% important,
 * the last 30% if you have time. "Learn new" teaches in exactly this order.
 */
import { Badge, LevelBadge, cx } from './ui';

export type Tier = 'S' | 'A' | 'B';
export const TIERS: Tier[] = ['S', 'A', 'B'];
export const TIER_LABEL: Record<string, string> = { S: 'core', A: 'important', B: 'if you have time' };
export const TIER_HINT: Record<string, string> = { S: 'learn these first', A: 'learn next', B: 'leave for last' };
export const TIER_STYLE: Record<string, string> = {
  S: 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  A: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  B: 'bg-slate-500/15 text-muted',
};

export function TierBadge({ t, short }: { t: string; short?: boolean }) {
  return <Badge className={TIER_STYLE[t]}>{short ? t : `${t} · ${TIER_LABEL[t]}`}</Badge>;
}

const sizeCache = new WeakMap<object, Map<number, number>>();
function levelSizes(items: readonly { l: number }[]) {
  let m = sizeCache.get(items);
  if (!m) { m = new Map(); for (const x of items) m.set(x.l, (m.get(x.l) ?? 0) + 1); sizeCache.set(items, m); }
  return m;
}
/** Tier of a word or kanji from its frequency rank within its level (`items` = the whole list it belongs to). */
export function rankTier(item: { l: number; rank: number }, items: readonly { l: number }[]): Tier {
  const p = item.rank / (levelSizes(items).get(item.l) || 1);
  return p <= 0.3 ? 'S' : p <= 0.7 ? 'A' : 'B';
}

/** Section heading inside a list: [N3] [S · core] 623 words · learn these first */
export function TierHeading({ l, t, n, unit, showLevel }: { l: number; t: Tier; n: number; unit: string; showLevel?: boolean }) {
  return (
    <h2 className={cx('col-span-full flex flex-wrap items-center gap-2 pt-3 text-sm font-semibold text-muted first:pt-0')}>
      {showLevel && <LevelBadge l={l} />}<TierBadge t={t} /> {n} {unit} · {TIER_HINT[t]}
    </h2>
  );
}

/** One line under a list's filters explaining the order. */
export function TierNote({ unit }: { unit: string }) {
  return (
    <p className="text-xs leading-relaxed text-muted">
      Each level is split by how common the {unit} are: <TierBadge t="S" /> the most common 30%, learn these first → <TierBadge t="A" /> the next 40% → <TierBadge t="B" /> the least common 30%, last.
      “Learn new” teaches them in this order.
    </p>
  );
}
