import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSettings } from '../lib/settings';
import { Card, LinkButton, PageTitle, Progress, cx } from '../components/ui';
import { claimLoot, dismiss, refreshGame, useGame, type Toast } from './store';
import { nextPart, RANKS, rollLoot, XP, type Loot as LootT } from './rules';
import type { GameState, TrophyState } from './state';
import { sfx } from './sfx';

const fmt = (n: number) => Math.round(n).toLocaleString();
const useOn = () => useSettings((s) => s.s.game !== false);

// ---------------------------------------------------------------- small pieces

export function GoalRing({ pct, size = 44, stroke = 5, children, className }: { pct: number; size?: number; stroke?: number; children?: ReactNode; className?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <span className={cx('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" className={pct >= 1 ? 'stroke-emerald-500' : 'stroke-accent'}
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))} style={{ transition: 'stroke-dashoffset .5s ease' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

function Streak({ st, long }: { st: GameState; long?: boolean }) {
  const risk = st.streak > 0 && !st.studiedToday;
  const title = risk ? `${st.streak}-day streak: study today to keep it` : `${st.streak}-day study streak (best ${st.streakBest})`;
  if (!long) return <span title={title} className={cx('shrink-0 text-sm font-semibold tabular-nums', risk && 'opacity-50')}>🔥{st.streak}</span>;
  return (
    <span title={title} className="text-sm">
      <span className={cx('font-semibold', risk && 'opacity-60')}>🔥 {st.streak}-day streak</span>
      {risk ? <span className="ml-1 text-xs font-semibold text-amber-700 dark:text-amber-300">study today to keep it</span> : <span className="ml-1 text-xs text-muted">best {st.streakBest}</span>}
    </span>
  );
}

const XpBar = ({ st, className }: { st: GameState; className?: string }) => <Progress value={st.into} max={st.span} color="bg-amber-500" className={cx('h-1.5', className)} />;

// ---------------------------------------------------------------- overlay: toasts, combo, XP pop-ups, boost

function ToastView({ t }: { t: Toast }) {
  const nav = useNavigate();
  return (
    <button type="button" onClick={() => { dismiss(t.id); if (t.to) nav(t.to); }}
      className={cx('animate-toast pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border bg-panel px-4 py-2.5 text-left shadow-lg', t.big ? 'border-amber-500/70' : 'border-line')}>
      <span className="jp text-2xl leading-none">{t.icon}</span>
      <span className="min-w-0 flex-1"><span className="jp block text-sm font-semibold">{t.title}</span>{t.sub && <span className="jp block text-xs text-muted">{t.sub}</span>}</span>
      {t.xp ? <span className="shrink-0 rounded-md bg-amber-400 px-2 py-0.5 text-sm font-bold text-amber-950">+{t.xp} XP</span> : null}
    </button>
  );
}

function BoostPill() {
  const until = useGame((s) => s.boostUntil);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (until <= Date.now()) return;
    const t = setInterval(() => { setNow(Date.now()); if (Date.now() > until) clearInterval(t); }, 1000);
    return () => clearInterval(t);
  }, [until]);
  const left = Math.max(0, until - now);
  if (!left) return null;
  const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
  return <div className="rounded-full bg-violet-600 px-3 py-1 text-sm font-bold tabular-nums text-white shadow-lg">⚡ 2× XP {m}:{String(s).padStart(2, '0')}</div>;
}

export function GameFx() {
  const on = useOn();
  const combo = useGame((s) => s.combo);
  const floats = useGame((s) => s.floats);
  const toasts = useGame((s) => s.toasts);
  if (!on) return null;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-2 z-50 flex flex-col items-center gap-2 px-3 print:hidden" aria-live="polite">
        {toasts.map((t) => <ToastView key={t.id} t={t} />)}
      </div>
      <div className="pointer-events-none fixed right-3 top-14 z-40 flex flex-col items-end gap-1 md:right-5 md:top-4 print:hidden" aria-hidden>
        <BoostPill />
        {combo >= 3 && (
          <div key={combo} className={cx('animate-bump rounded-full px-3 py-1 text-sm font-bold shadow-lg', combo >= 30 ? 'bg-rose-600 text-white' : combo >= 10 ? 'bg-orange-600 text-white' : 'bg-amber-400 text-amber-950')}>🔥 {combo} combo</div>
        )}
        <div className="relative h-0 w-28">
          {floats.map((f) => <span key={f.id} className={cx('animate-float absolute right-0 top-0 whitespace-nowrap text-sm font-bold', f.boost ? 'text-violet-700 dark:text-violet-300' : 'text-amber-700 dark:text-amber-300')}>{f.text}{f.boost ? ' ⚡' : ''}</span>)}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- always-visible summary

/** Desktop sidebar block: today's goal ring, level, XP bar, streak. */
export function GameSidebar() {
  const on = useOn();
  const st = useGame((s) => s.state);
  if (!on || !st) return null;
  const pct = Math.floor(st.goal.pct * 100);
  return (
    <Link to="/trophies" className="mb-3 block rounded-lg border border-line p-2.5 transition hover:border-accent" title="Today’s goal, level and streak">
      <div className="flex items-center gap-2.5">
        <GoalRing pct={st.goal.pct} size={42}><span className="text-[10px] font-bold tabular-nums">{st.goal.met ? '✓' : `${pct}%`}</span></GoalRing>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-1 text-sm"><span className="truncate font-semibold">Lv {st.level} <span className="jp text-xs font-normal text-muted">{st.rank.jp}</span></span><Streak st={st} /></div>
          <XpBar st={st} className="mt-1" />
          <div className="mt-0.5 text-[11px] tabular-nums text-muted">{fmt(st.todayXp)} XP today · goal {st.goal.met ? 'done ✓' : `${pct}%`}</div>
        </div>
      </div>
    </Link>
  );
}

/** Phone: a slim strip at the top of every page. */
export function GameStrip() {
  const on = useOn();
  const st = useGame((s) => s.state);
  if (!on || !st) return null;
  const pct = Math.floor(st.goal.pct * 100);
  return (
    <div className="sticky top-0 z-20 -mx-4 -mt-4 mb-3 flex items-center gap-3 border-b border-line bg-bg/90 px-4 py-1.5 backdrop-blur md:hidden print:hidden">
      <Link to="/" className="flex items-center gap-1.5" aria-label={`Today’s goal: ${pct}%`}>
        <GoalRing pct={st.goal.pct} size={28} stroke={4} />
        <span className="text-xs font-semibold tabular-nums">{st.goal.met ? 'Goal ✓' : `${pct}%`}</span>
      </Link>
      <Link to="/trophies" className="flex min-w-0 flex-1 items-center gap-2" aria-label={`Level ${st.level}`}>
        <span className="shrink-0 text-xs font-semibold">Lv {st.level}</span>
        <XpBar st={st} className="flex-1" />
      </Link>
      <Streak st={st} />
    </div>
  );
}

// ---------------------------------------------------------------- Today

export function TodayGoalCard() {
  const on = useOn();
  const st = useGame((s) => s.state);
  useEffect(() => { void refreshGame(); }, []);
  if (!on || !st) return null;
  const g = st.goal, pct = Math.floor(g.pct * 100), next = nextPart(g.parts);
  const left = g.parts.filter((p) => p.done < p.need).map((p) => `${fmt(p.need - p.done)} ${p.label}`);
  return (
    <Card className={g.met ? 'border-emerald-500/50' : 'border-amber-500/40'}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <div className="flex items-center gap-4">
            <GoalRing pct={g.pct} size={88} stroke={9}><span className="text-xl font-bold tabular-nums">{g.met ? '✓' : `${pct}%`}</span></GoalRing>
            <div className="min-w-0 flex-1">
              <div className="text-lg font-semibold">{g.met ? <><span className="jp">目標達成！</span> <span className="font-normal text-muted">Today’s goal is done</span></> : 'Today’s goal'}</div>
              <div className="mt-0.5 text-sm text-muted">{left.length ? `${g.met ? 'Bonus if you keep going' : 'Left'}: ${left.join(' · ')}` : 'Everything on today’s plan is done.'}</div>
              {next && <LinkButton to={next.to} variant={g.met ? 'secondary' : 'primary'} size="sm" className="mt-2">{g.met ? 'Bonus' : 'Next'}: {next.cta} →</LinkButton>}
            </div>
          </div>
          <Quests st={st} />
        </div>
        <div className="space-y-4">
          <LevelBlock st={st} />
          <Boss st={st} />
          <NextTrophies st={st} />
        </div>
      </div>
    </Card>
  );
}

function Quests({ st }: { st: GameState }) {
  const done = st.quests.filter((q) => q.done).length;
  return (
    <div className="mt-4">
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Daily quests · {done}/{st.quests.length}</span>
        <span className="text-[11px] text-muted">+{XP.quest} XP each · all {st.quests.length}: +{XP.allQuests} more</span>
      </div>
      <ul className="space-y-1.5">
        {st.quests.map((q) => (
          <li key={q.id}>
            <Link to={q.to} className={cx('flex items-center gap-2.5 rounded-lg border px-2.5 py-2 transition hover:border-accent', q.done ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-line')}>
              <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', q.done ? 'bg-emerald-500 text-white' : 'border border-line')}>{q.done ? '✓' : ''}</span>
              <span className="min-w-0 flex-1">
                <span className={cx('block text-sm', q.done && 'text-muted')}>{q.text}</span>
                {!q.done && <Progress value={q.value} max={q.target} className="mt-1 h-1" color="bg-amber-500" />}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted">{Math.min(q.value, q.target)}/{q.target}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LevelBlock({ st }: { st: GameState }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div><span className="text-2xl font-bold">Lv {st.level}</span> <span className="jp text-lg">{st.rank.jp}</span> <span className="text-sm text-muted"><span className="jp">{st.rank.r}</span> · {st.rank.en}</span></div>
        <Streak st={st} long />
      </div>
      <Progress value={st.into} max={st.span} color="bg-amber-500" className="mt-1.5 h-2.5" />
      <div className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs tabular-nums text-muted">
        <span>{fmt(st.span - st.into)} XP to level {st.level + 1}{st.next ? <> · <span className="jp">{st.next.jp}</span> at level {st.next.at}</> : ''}</span>
        <span>today {fmt(st.todayXp)} XP · best day {fmt(st.bestDayXp)}</span>
      </div>
    </div>
  );
}

function Boss({ st }: { st: GameState }) {
  const hp = st.boss.hp, dmg = Math.min(st.boss.today, 1 - hp);
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
        <span className="font-semibold">👹 Exam boss <span className="jp font-normal text-muted">試験</span></span>
        <span className="tabular-nums text-muted">{hp <= 0 ? 'defeated!' : `${(hp * 100).toFixed(1)}% HP left`}{dmg > 0 ? ` · −${(dmg * 100).toFixed(1)}% today` : ''}</span>
      </div>
      <div className="relative mt-1 h-2.5 overflow-hidden rounded-full bg-panel2" role="img" aria-label={`Boss health ${(hp * 100).toFixed(1)}%`}>
        <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${hp * 100}%` }} />
        {dmg > 0 && <div className="absolute inset-y-0 bg-amber-400" style={{ left: `${hp * 100}%`, width: `${dmg * 100}%` }} title="damage dealt today" />}
      </div>
      <p className="mt-1 text-[11px] leading-snug text-muted">Its HP is the N5–N3 material you haven’t started. Every word, kanji and grammar point you learn, or confirm in the knowledge check, hits it; core items hit 3×, important ones 2×.</p>
    </div>
  );
}

const trophyVal = (t: TrophyState) => (t.def.pct ? `${Math.floor(Math.min(t.value, t.def.target) * 100)}%` : `${fmt(Math.min(t.value, t.def.target))}/${fmt(t.def.target)}`);

function NextTrophies({ st }: { st: GameState }) {
  const next = st.trophies.filter((t) => !t.done).sort((a, b) => b.p - a.p).slice(0, 3);
  const done = st.trophies.filter((t) => t.done).length;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm"><span className="font-semibold">Closest trophies</span><Link to="/trophies" className="text-xs text-accent hover:underline">all trophies ({done}/{st.trophies.length}) →</Link></div>
      <ul className="space-y-1.5">
        {next.map((t) => (
          <li key={t.def.id} className="flex items-center gap-2">
            <span className="jp w-6 shrink-0 text-center text-lg">{t.def.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-2 text-xs"><span className="min-w-0 truncate"><b className="jp">{t.def.jp}</b> {t.def.desc}</span><span className="shrink-0 tabular-nums text-muted">{trophyVal(t)}</span></span>
              <Progress value={t.p} max={1} className="mt-0.5 h-1" color="bg-amber-500" />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- chest

const ONCE_KEY = 'jlpt-loot-once';
const onceList = (): string[] => { try { return JSON.parse(localStorage.getItem(ONCE_KEY) ?? '[]') as string[]; } catch { return []; } };
const markOnce = (k: string) => { try { localStorage.setItem(ONCE_KEY, JSON.stringify([...onceList().slice(-60), k])); } catch { /* storage blocked */ } };

/** A reward chest at the end of a session. `once` stops a re-opened page (a mock report) from handing out another one. */
export function Loot({ min = 'small', once, className }: { min?: 'small' | 'medium'; once?: string; className?: string }) {
  const on = useOn();
  const [loot] = useState<LootT>(() => rollLoot(Math.random, min));
  const [stage, setStage] = useState<'closed' | 'opening' | 'open' | 'gone'>(() => (once && onceList().includes(once) ? 'gone' : 'closed'));
  if (!on || stage === 'gone') return null;
  const open = () => {
    if (stage !== 'closed') return;
    setStage('opening');
    sfx.shake();
    if (once) markOnce(once);
    setTimeout(() => { setStage('open'); void claimLoot(loot); }, 650);
  };
  if (stage !== 'open') {
    return (
      <button type="button" onClick={open} className={cx('mx-auto flex items-center gap-3 rounded-xl border-2 border-dashed border-amber-500/60 bg-amber-500/10 px-4 py-2.5 text-left transition hover:bg-amber-500/20', className)}>
        <span className={cx('text-3xl', stage === 'opening' ? 'animate-wiggle' : 'animate-wiggle-loop')} aria-hidden>🎁</span>
        <span><span className="block text-sm font-semibold">Reward chest</span><span className="block text-xs text-muted">{stage === 'opening' ? 'Opening…' : 'Tap to open'}</span></span>
      </button>
    );
  }
  return (
    <div className={cx('animate-pop mx-auto flex w-fit items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left', loot.kind === 'boost' ? 'border-violet-500/60 bg-violet-500/10' : 'border-amber-500/60 bg-amber-500/10', className)} role="status">
      <span className="text-3xl" aria-hidden>{loot.kind === 'boost' ? '⚡' : loot.size === 'big' ? '💎' : loot.size === 'medium' ? '💰' : '🪙'}</span>
      {loot.kind === 'xp'
        ? <span><span className="block text-sm font-bold">{loot.size === 'big' ? <><span className="jp">大当たり！</span> Jackpot: </> : ''}+{loot.xp} XP</span><span className="block text-xs text-muted">Every finished session has a chest. Some are much bigger.</span></span>
        : <span><span className="block text-sm font-bold">Double XP for {loot.min} minutes, starting now</span><span className="block text-xs text-muted">Everything you answer counts twice until the timer runs out.</span></span>}
    </div>
  );
}

// ---------------------------------------------------------------- Trophies page

export function TrophiesPage() {
  const on = useOn();
  const st = useGame((s) => s.state);
  useEffect(() => { void refreshGame(); }, []);
  if (!on) return <Card><p className="text-sm">The game layer (XP, quests, trophies) is off. Turn it on in <Link to="/settings" className="text-accent underline">Settings → Motivation</Link>.</p></Card>;
  if (!st) return <div className="text-muted">Loading…</div>;
  const done = st.trophies.filter((t) => t.done).length;
  const sorted = [...st.trophies].sort((a, b) => Number(b.done) - Number(a.done) || b.p - a.p);
  return (
    <div className="space-y-4">
      <PageTitle sub="Everything here comes from your real study data, so it’s the same on your PC and your phone.">Trophies &amp; XP <span className="jp text-muted">賞</span></PageTitle>
      <Card>
        <LevelBlock st={st} />
        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          <div className="rounded-lg bg-panel2 p-3"><div className="text-2xl font-bold tabular-nums">{fmt(st.xp)}</div><div className="text-xs text-muted">total XP</div></div>
          <div className="rounded-lg bg-panel2 p-3"><div className="text-2xl font-bold tabular-nums">{st.goalDays}</div><div className="text-xs text-muted">daily goals completed</div></div>
          <div className="rounded-lg bg-panel2 p-3"><div className="text-2xl font-bold tabular-nums">{st.streakBest}</div><div className="text-xs text-muted">longest streak (days)</div></div>
        </div>
        <details className="mt-3 text-sm"><summary className="cursor-pointer text-muted">Where your XP came from</summary>
          <table className="mt-2 w-full max-w-md text-sm"><tbody>{st.sources.map((x) => <tr key={x.label} className="border-b border-line last:border-0"><td className="py-1">{x.label}</td><td className="py-1 text-right tabular-nums">{fmt(x.xp)}</td></tr>)}</tbody></table>
        </details>
      </Card>
      <Card title={`Trophies · ${done}/${st.trophies.length}`}>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((t) => (
            <li key={t.def.id} className={cx('flex gap-3 rounded-lg border p-3', t.done ? 'border-amber-500/50 bg-amber-500/10' : 'border-line')}>
              <span className={cx('jp text-3xl leading-none', !t.done && 'opacity-40 grayscale')} aria-hidden>{t.def.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="jp block font-semibold">{t.def.jp} <span className="font-sans text-xs font-normal text-muted">{t.def.en}</span></span>
                <span className="jp block text-[11px] text-muted">{t.def.r}</span>
                <span className="block text-xs">{t.def.desc}</span>
                {t.done ? <span className="mt-1 block text-xs font-semibold text-amber-700 dark:text-amber-300">✓ unlocked</span> : <><Progress value={t.p} max={1} className="mt-1.5 h-1" color="bg-amber-500" /><span className="mt-0.5 block text-[11px] tabular-nums text-muted">{trophyVal(t)}</span></>}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Ranks">
        <p className="mb-2 text-sm text-muted">Each rank title is a real Japanese word, so it’s one more word you’ll know.</p>
        <ol className="grid gap-1.5 sm:grid-cols-2">
          {RANKS.map((r) => {
            const reached = st.level >= r.at, cur = st.rank.at === r.at;
            return (
              <li key={r.at} className={cx('flex items-center gap-3 rounded-lg border px-3 py-1.5 text-sm', cur ? 'border-amber-500 bg-amber-500/10' : 'border-line', !reached && 'opacity-60')}>
                <span className="w-12 shrink-0 text-xs tabular-nums text-muted">Lv {r.at}</span>
                <span className="jp font-semibold">{r.jp}</span><span className="jp text-xs text-muted">{r.r}</span><span className="ml-auto text-xs">{r.en}{cur ? ' · you' : reached ? ' ✓' : ''}</span>
              </li>
            );
          })}
        </ol>
      </Card>
      <Card title="How XP works">
        <table className="w-full text-sm">
          <tbody>
            {[
              ['Review a card', `${XP.review} XP, whatever you press: grade honestly, it never costs you`],
              ['Learn a new item (its first review)', `${XP.learn} XP`],
              ['Knowledge check, per item', `${XP.check} XP`],
              ['Practice question (vocabulary, grammar, conjugation, look-alikes)', `${XP.quiz} XP, +${XP.quizOk} if right`],
              ['Listening question', `${XP.listen} XP, +${XP.listenOk} if right`],
              ['Reading passage', `${XP.read} XP, +${XP.readOk} per right answer`],
              ['Passage grammar', `${XP.bunsho} XP, +${XP.bunshoOk} per right blank`],
              ['Mock test', `full: ${fmt(XP.mockFull)} + ${XP.mockFullPt} per point · mini: ${XP.mockMini} + ${XP.mockMiniPt} per point`],
              ['Every 10 right in a row (combo)', `+10, +20, … up to +${XP.comboCap}`],
              ['Daily goal · each quest · all three quests', `+${XP.goal} · +${XP.quest} · +${XP.allQuests}`],
              ['Reward chest after a session', 'random: usually 20–40, sometimes 150+, sometimes double XP for 10 minutes'],
            ].map(([a, b]) => <tr key={a} className="border-b border-line last:border-0"><td className="py-1.5 pr-3">{a}</td><td className="py-1.5 text-muted">{b}</td></tr>)}
          </tbody>
        </table>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted">
          <li>XP per minute is about the same whatever you study, so the game never pulls you away from what matters. New items, listening, reading and mock tests pay a little more.</li>
          <li>Combos only count answers the app checks itself (typed readings, kana, quiz questions) and break on a wrong one. Self-graded flashcards never touch your combo, so there’s no reason to press “Good” on a card you missed.</li>
          <li>A day counts for your streak with any review, any practice answer, or 5 active minutes. The study day changes at 4am, so a late session still counts for that day; sleep is when memories set, so don’t stay up for the streak.</li>
          <li>Today’s goal is today’s plan: due reviews, the daily minimum of new items, 6 listening questions, 2 reading passages (and the mock test on mock days). If that is more than your daily study time in Settings, finishing your daily time’s worth of it counts as done.</li>
        </ul>
      </Card>
    </div>
  );
}
