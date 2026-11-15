import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../../db/db';
import { trackStats, planDates, type TrackStats } from '../../srs/study';
import { feasibility, phaseOf, PHASE_INFO, planCalendar } from '../../planner/quota';
import { daysBetween, dayKey, fmtDay, fmtDuration } from '../../lib/dates';
import { useSettings } from '../../lib/settings';
import { Badge, Card, LinkButton, Progress, cx } from '../../components/ui';
import { NOTE_COLORS } from '../../components/NoteQuickAdd';

const TRACK_LABEL: Record<string, { name: string; jp: string }> = { kana: { name: 'Kana', jp: 'かな' }, vocab: { name: 'Vocabulary', jp: '語彙' }, kanji: { name: 'Kanji', jp: '漢字' }, grammar: { name: 'Grammar', jp: '文法' } };
const PHASE_COLOR: Record<string, string> = { learn: 'bg-sky-500', consolidate: 'bg-amber-500', taper: 'bg-violet-500', exam: 'bg-accent', after: 'bg-line' };

export function TodayPage() {
  const s = useSettings((x) => x.s);
  const stats = useLiveQuery(() => trackStats(), [s.examDate, s.newCutoff]);
  const daily = useLiveQuery(() => db.daily.get(dayKey()), []);
  const pinned = useLiveQuery(() => db.notes.where('pinned').equals(1).reverse().sortBy('updatedAt'), []);
  const reviewsToday = useLiveQuery(() => db.reviews.where('day').equals(dayKey()).count(), [], 0);
  const d = planDates();
  const phase = phaseOf(d);
  const toExam = daysBetween(d.today, d.examDay);
  const cal = planCalendar(d);
  if (!stats) return <div className="text-muted">Loading…</div>;
  const totalDue = stats.reduce((a, x) => a + x.q.dueNow, 0);
  const feas = feasibility(stats.map((x) => ({ q: x.q, t: x.input })), s.dailyMinutes);
  const sweepPct = (() => { const v = stats.find((x) => x.track === 'vocab')!; const n5n4 = (v.byLevel[5]?.total ?? 0) + (v.byLevel[4]?.total ?? 0); const sw = (v.byLevel[5]?.swept ?? 0) + (v.byLevel[4]?.swept ?? 0); return n5n4 ? sw / n5n4 : 1; })();
  const gate = s.gateNewBehindReviews && totalDue > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted">{fmtDay(d.today, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <h1 className="text-3xl font-bold tracking-tight">{toExam > 0 ? <><span className="text-accent">{toExam}</span> days to N3</> : PHASE_INFO[phase].label}</h1>
          <div className="mt-1 text-sm text-muted">Exam: {fmtDay(d.examDay, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · {PHASE_INFO[phase].label}</div>
        </div>
        <div className="text-right text-sm">
          <div className="text-muted">Studied today</div>
          <div className="text-2xl font-semibold">{fmtDuration(daily?.activeSec ?? 0)}</div>
          <div className="text-muted">{reviewsToday} answers</div>
        </div>
      </div>

      {/* 21-day timeline */}
      <div className="flex gap-1" title="Plan timeline">
        {cal.map((c) => (
          <div key={c.day} className="flex-1" title={`${fmtDay(c.day)} — ${PHASE_INFO[c.phase].label}`}>
            <div className={cx('h-2 rounded-full', PHASE_COLOR[c.phase], c.day < d.today && 'opacity-30', c.day === d.today && 'ring-2 ring-ink ring-offset-2 ring-offset-bg')} />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted">
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-sky-500" />learn new</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-amber-500" />consolidate + mocks</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-violet-500" />taper</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-accent" />exam</span>
      </div>

      <Card className="border-accent/40">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Today’s mission</div>
            <p className="text-sm text-muted">{PHASE_INFO[phase].advice}</p>
            {!feas.ok && phase === 'learn' && (
              <p className="mt-2 rounded-lg bg-amber-500/15 p-2 text-sm text-amber-800 dark:text-amber-200">
                Today’s minimum needs about <b>{fmtDuration(feas.totalSecNeeded)}</b>, but your daily budget is {fmtDuration(feas.budgetSec)}. At your budget you’d cover about <b>{Math.round(feas.coverage * 100)}%</b> of the remaining new items by {fmtDay(d.newCutoff)}. Items are ordered most-frequent first, so what gets cut is the least likely to be tested. Raise the budget in Settings or sweep the items you already know.
              </p>
            )}
            {sweepPct < 0.95 && (
              <p className="mt-2 rounded-lg bg-sky-500/15 p-2 text-sm text-sky-800 dark:text-sky-200">
                Run the <Link to="/sweep" className="font-semibold underline">diagnostic sweep</Link> first: N5/N4 is {Math.round(sweepPct * 100)}% swept. Marking what you already know stops it inflating your daily quota. Known items still get verification reviews before the exam.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:w-64">
            <LinkButton to="/review" variant="primary" size="lg" className={cx(!totalDue && 'opacity-60')}>Reviews · {totalDue}</LinkButton>
            <LinkButton to="/learn" size="lg" className={cx(gate && 'opacity-50')}>{gate ? 'Learn new (clear reviews first)' : 'Learn new items'}</LinkButton>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((t) => <TrackCard key={t.track} t={t} gate={gate} />)}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Coverage by level">
          <div className="space-y-3">
            {[5, 4, 3].map((l) => {
              const by = (t: string) => stats.find((x) => x.track === t)?.byLevel[l];
              const v = by('vocab'), k = by('kanji'), g = by('grammar');
              return (
                <div key={l}>
                  <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-sm"><span className="font-semibold">N{l}</span><span className="text-muted">vocab {v?.withCard ?? 0}/{v?.total ?? 0} · kanji {k?.withCard ?? 0}/{k?.total ?? 0} · grammar {g?.withCard ?? 0}/{g?.total ?? 0}</span></div>
                  <Progress value={(v?.withCard ?? 0) + (k?.withCard ?? 0) + (g?.withCard ?? 0)} max={(v?.total ?? 0) + (k?.total ?? 0) + (g?.total ?? 0)} color={l === 5 ? 'bg-emerald-500' : l === 4 ? 'bg-sky-500' : 'bg-violet-500'} />
                </div>
              );
            })}
            <p className="text-xs text-muted">“Covered” = introduced or swept-known. Reading, listening and mock tests join this dashboard as each module comes online.</p>
          </div>
        </Card>
        <Card title="Pinned notes" right={<Link to="/notes" className="text-sm text-accent">all notes →</Link>}>
          {pinned?.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {pinned.slice(0, 6).map((n) => (
                <div key={n.id} className={cx('rounded-lg p-2 text-sm shadow-sm', NOTE_COLORS[n.color])}>
                  {n.itemLabel && <div className="jp mb-1 text-xs font-semibold opacity-70">{n.itemLabel}</div>}
                  <div className="jp whitespace-pre-wrap">{n.text}</div>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-muted">Press <b>N</b> anywhere to write a sticky note. Pin it and it shows up here.</p>}
        </Card>
      </div>
    </div>
  );
}

function TrackCard({ t, gate }: { t: TrackStats; gate: boolean }) {
  const L = TRACK_LABEL[t.track];
  const q = t.q;
  const done = q.minNew > 0 && q.doneNew >= q.minNew;
  return (
    <Card>
      <div className="mb-2 flex items-baseline justify-between">
        <div className="font-semibold">{L.name} <span className="jp text-muted">{L.jp}</span></div>
        {done ? <Badge className="border-emerald-500/40 text-emerald-600">minimum met ✓</Badge> : q.learningDaysLeft === 0 ? <Badge>no new items</Badge> : null}
      </div>
      <div className="mb-1 flex justify-between text-sm"><span className="text-muted">New today</span><span><b>{q.doneNew}</b> / {q.minNew} <span className="text-muted">(stretch {q.stretchNew})</span></span></div>
      <Progress value={q.doneNew} max={q.minNew || 1} color={done ? 'bg-emerald-500' : 'bg-accent'} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-lg bg-panel2 p-2"><div className="text-lg font-semibold">{q.dueNow}</div><div className="text-xs text-muted">due today</div></div>
        <div className="rounded-lg bg-panel2 p-2"><div className="text-lg font-semibold">{t.input.remaining}</div><div className="text-xs text-muted">not started</div></div>
        <div className="rounded-lg bg-panel2 p-2"><div className="text-lg font-semibold">{t.mature}</div><div className="text-xs text-muted">mature</div></div>
      </div>
      <div className="mt-3 flex gap-2">
        <LinkButton size="sm" to={`/review?track=${t.track}`} className="flex-1">Review</LinkButton>
        <LinkButton size="sm" to={`/learn?track=${t.track}`} className={cx('flex-1', gate && 'opacity-50')}>Learn</LinkButton>
        <LinkButton size="sm" to={`/sweep?track=${t.track}`} className="flex-1">Sweep</LinkButton>
      </div>
    </Card>
  );
}
