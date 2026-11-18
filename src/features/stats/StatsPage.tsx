import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { trackStats } from '../../srs/study';
import { addDays, dayKey, fmtDay, fmtDuration } from '../../lib/dates';
import { Card, PageTitle, Progress, cx } from '../../components/ui';
import { ReadinessCard } from './ReadinessCard';
import { useGame } from '../../game/store';

export function StatsPage() {
  const stats = useLiveQuery(() => trackStats(), []);
  // the same streak as the sidebar (it also counts days with only practice answers)
  const gameStreak = useGame((g) => g.state?.streak);
  const data = useLiveQuery(async () => {
    const today = dayKey();
    const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
    const [reviews, daily, cards] = await Promise.all([db.reviews.where('day').aboveOrEqual(days[0]).toArray(), db.daily.where('day').aboveOrEqual(days[0]).toArray(), db.cards.toArray()]);
    const per = days.map((d) => {
      const r = reviews.filter((x) => x.day === d);
      return { d, n: r.length, newN: r.filter((x) => x.isNew).length, sec: daily.find((x) => x.day === d)?.activeSec ?? 0 };
    });
    const mature = reviews.filter((r) => r.prevState === 2);
    const retention = mature.length ? mature.filter((r) => r.rating > 1).length / mature.length : null;
    // forecast: cards due per day, next 14 days
    const forecast = Array.from({ length: 14 }, (_, i) => { const d = addDays(today, i); return { d, n: cards.filter((c) => dayKey(c.due) === d || (i === 0 && c.due < Date.now())).length }; });
    let streak = 0;
    for (let i = per.length - 1; i >= 0; i--) { if (per[i].n > 0 || per[i].sec > 300) streak++; else if (i !== per.length - 1) break; }
    const leeches = cards.filter((c) => c.lapses >= 6).length;
    return { per, retention, forecast, streak, leeches };
  }, []);
  if (!stats || !data) return <div className="text-muted">Loading…</div>;
  const maxN = Math.max(1, ...data.per.map((p) => p.n));
  const maxF = Math.max(1, ...data.forecast.map((p) => p.n));
  return (
    <div className="space-y-4">
      <PageTitle>Stats</PageTitle>
      <ReadinessCard />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card><div className="text-3xl font-bold">{gameStreak ?? data.streak}</div><div className="text-sm text-muted">day streak 🔥</div></Card>
        <Card><div className="text-3xl font-bold">{data.retention === null ? '—' : `${Math.round(data.retention * 100)}%`}</div><div className="text-sm text-muted">review retention (28d)</div></Card>
        <Card><div className="text-3xl font-bold">{fmtDuration(data.per.reduce((a, p) => a + p.sec, 0))}</div><div className="text-sm text-muted">study time (28d)</div></Card>
        <Card><div className="text-3xl font-bold">{data.leeches}</div><div className="text-sm text-muted">leeches (6+ lapses)</div></Card>
      </div>
      <Card title="Answers per day (last 28 days)">
        <div className="flex h-36 items-end gap-1">
          {data.per.map((p) => (
            <div key={p.d} className="group relative flex flex-1 flex-col justify-end" title={`${fmtDay(p.d)}: ${p.n} answers (${p.newN} new) · ${fmtDuration(p.sec)}`}>
              <div className="rounded-t bg-accent/80" style={{ height: `${(p.n / maxN) * 100}%` }} />
            </div>
          ))}
        </div>
      </Card>
      <Card title="Review forecast (next 14 days)">
        <div className="flex h-28 items-end gap-1">
          {data.forecast.map((p, i) => (
            <div key={p.d} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${fmtDay(p.d)}: ${p.n}`}>
              <span className="text-[10px] text-muted">{p.n || ''}</span>
              <div className={cx('w-full rounded-t', i === 0 ? 'bg-accent' : 'bg-sky-500/70')} style={{ height: `${(p.n / maxF) * 80}%` }} />
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((t) => (
          <Card key={t.track} title={t.track}>
            {Object.entries(t.byLevel).sort((a, b) => Number(b[0]) - Number(a[0])).map(([l, b]) => (
              <div key={l} className="mb-3">
                <div className="mb-1 flex justify-between text-sm"><span>{Number(l) ? `N${l}` : 'all'}</span><span className="text-muted">{b.mature} mature · {b.withCard}/{b.total} started</span></div>
                <Progress value={b.withCard} max={b.total} />
                <Progress value={b.mature} max={b.total} className="mt-1" color="bg-emerald-500" />
              </div>
            ))}
            <div className="text-xs text-muted">Swept: {t.sweptKnown} known · {t.sweptUnknown} unknown</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
