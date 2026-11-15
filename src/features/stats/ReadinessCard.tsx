import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { Card, cx } from '../../components/ui';
import { fmtDay, dayKey } from '../../lib/dates';
import { groups, MOCK_RESULTS, PART_JP, PART_TIP, PASS, practiceLink, type MockResult } from '../mock/mockFormat';

const LEVEL = 3;
const MAX = 180;
const LAST = 3;

/** Estimated N3 result from the most recent mock tests: section scores against the minimums, a pass verdict, the weakest parts and the trend. */
export function ReadinessCard() {
  const all = useLiveQuery(async () => Object.values(((await db.settings.get(MOCK_RESULTS))?.value ?? {}) as Record<string, MockResult>).sort((a, b) => a.ts - b.ts), []);
  if (!all) return null;
  const n3 = all.filter((m) => m.l === LEVEL);
  if (!n3.length) {
    return (
      <Card title="Exam readiness (N3)">
        <p className="text-sm leading-relaxed">No N3 mock test yet, so there’s nothing to estimate from. A mini mock takes about 25 minutes and gives you a first estimate per section; a full one gives the most accurate one.</p>
        <Link to="/practice/mock" className="mt-3 inline-block rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-accent-ink hover:brightness-110">Take an N3 mock test</Link>
      </Card>
    );
  }
  const recent = n3.slice(-LAST);
  const gs = groups(LEVEL).map((g) => {
    const scores = recent.map((m) => m.groups.find((x) => x.key === g.key)?.score ?? 0);
    return { ...g, score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) };
  });
  const total = gs.reduce((a, g) => a + g.score, 0);
  const below = gs.filter((g) => g.score < g.min);
  const pass = total >= PASS[LEVEL] && !below.length;
  const margin = total - PASS[LEVEL];
  const parts = new Map<string, { ok: number; n: number }>();
  for (const m of recent) for (const p of m.parts) { const c = parts.get(p.part) ?? { ok: 0, n: 0 }; c.ok += p.ok; c.n += p.n; parts.set(p.part, c); }
  const weakest = [...parts].filter(([, c]) => c.n >= 2 && c.ok < c.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).slice(0, 3);
  const minis = recent.filter((m) => m.type === 'mini').length;
  return (
    <Card title="Exam readiness (N3)" right={<Link to="/practice/mock" className="text-xs text-accent hover:underline">Mock tests →</Link>}>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div><span className="text-4xl font-bold tabular-nums">{total}</span><span className="text-lg text-muted"> / {MAX}</span><div className="text-sm text-muted">estimated score</div></div>
        <div className={cx('pb-1 text-sm font-semibold', pass ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400')}>
          {pass ? `✓ On track to pass, ${margin} points above the pass line of ${PASS[LEVEL]}` : below.length && total >= PASS[LEVEL] ? `✗ Total is enough, but ${below.map((g) => g.en.toLowerCase()).join(' and ')} ${below.length > 1 ? 'are' : 'is'} under the 19-point minimum` : `✗ Not yet: ${-margin} points under the pass line of ${PASS[LEVEL]}`}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">
        {recent.length === 1 ? 'From your one N3 mock' : `Average of your last ${recent.length} N3 mocks`} ({recent.map((m) => fmtDay(dayKey(new Date(m.ts)))).join(', ')}).
        {minis ? ' Mini mocks have fewer questions, so their scores swing more than a full one’s.' : ''} To pass you need {PASS[LEVEL]} in total and at least 19 in each section.
      </p>
      <div className="mt-4 space-y-3">
        {gs.map((g) => (
          <div key={g.key}>
            <div className="mb-1 flex justify-between gap-2 text-sm"><span><span className="jp">{g.jp.replace(/（.*）/, '')}</span> <span className="text-muted">{g.en}</span></span><span className="font-medium tabular-nums">{g.score}/{g.max}</span></div>
            <div className="relative h-2.5 w-full rounded-full bg-panel2" title={`${g.en}: ${g.score}/${g.max}, minimum ${g.min}`}>
              <div className="h-full rounded-full bg-[#0284c7] dark:bg-[#2b93d4]" style={{ width: `${(g.score / g.max) * 100}%` }} />
              <div className="absolute -top-1 -bottom-1 w-0.5 bg-ink" style={{ left: `${(g.min / g.max) * 100}%` }} />
            </div>
            <div className="mt-0.5 flex justify-between text-[11px] text-muted">
              <span>{g.score < g.min ? <span className="font-semibold text-rose-600 dark:text-rose-400">⚠ below the {g.min}-point minimum</span> : ''}</span>
              <span>line = {g.min} minimum</span>
            </div>
          </div>
        ))}
      </div>
      {weakest.length > 0 && (
        <div className="mt-4">
          <div className="text-sm font-semibold">Weakest question types</div>
          <ul className="mt-1 space-y-1.5 text-sm">
            {weakest.map(([part, c]) => (
              <li key={part}>
                <b className="jp">{PART_JP[part] ?? part}</b> <span className="tabular-nums text-muted">{c.ok}/{c.n} right</span>: {PART_TIP[part]} <Link className="text-accent hover:underline" to={practiceLink(part, LEVEL)}>Practise →</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {n3.length >= 2 && <Trend mocks={n3} />}
    </Card>
  );
}

/** N3 mock totals over time, with the pass line. One series: no legend, the title names it. */
function Trend({ mocks }: { mocks: MockResult[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const pts = mocks.slice(-12);
  const x = (i: number) => (pts.length === 1 ? 50 : 4 + (i / (pts.length - 1)) * 92);
  const y = (v: number) => 100 - (v / MAX) * 100;
  const h = hover === null ? null : pts[hover];
  return (
    <div className="mt-5">
      <div className="text-sm font-semibold">N3 mock scores over time <span className="font-normal text-xs text-muted">· dashed line = pass mark ({PASS[LEVEL]})</span></div>
      <div className="relative mt-2 ml-8 h-36" onMouseLeave={() => setHover(null)}>
        {[0, PASS[LEVEL], MAX].map((v) => (
          <span key={v} className={cx('absolute -left-8 w-7 -translate-y-1/2 text-right text-[10px] tabular-nums', v === PASS[LEVEL] ? 'font-semibold text-ink' : 'text-muted')} style={{ top: `${y(v)}%` }}>{v}</span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <line x1="0" x2="100" y1={y(MAX)} y2={y(MAX)} className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1={y(0)} y2={y(0)} className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1={y(PASS[LEVEL])} y2={y(PASS[LEVEL])} className="stroke-muted" strokeWidth="1" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
          <polyline points={pts.map((m, i) => `${x(i)},${y(m.total)}`).join(' ')} fill="none" className="stroke-[#0284c7] dark:stroke-[#2b93d4]" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {pts.map((m, i) => (
          <button key={m.ts} type="button" aria-label={`${fmtDay(dayKey(new Date(m.ts)))}: ${m.total} of ${MAX}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)}
            className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${x(i)}%`, top: `${y(m.total)}%` }}>
            <span className={cx('block rounded-full border-2 border-panel bg-[#0284c7] dark:bg-[#2b93d4]', hover === i ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5')} />
          </button>
        ))}
        {h && hover !== null && (
          <div className={cx('pointer-events-none absolute z-10 w-44 rounded-lg border border-line bg-panel p-2 text-xs shadow-lg', y(h.total) < 40 ? 'translate-y-4' : '-translate-y-[calc(100%+12px)]', x(hover) > 60 ? '-translate-x-full' : '')} style={{ left: `${x(hover)}%`, top: `${y(h.total)}%` }}>
            <div className="font-semibold">{fmtDay(dayKey(new Date(h.ts)))} · {h.type === 'full' ? 'full' : 'mini'} mock</div>
            <div className="mt-0.5 tabular-nums">{h.total}/{MAX} {h.pass ? '✓ pass' : '✗ fail'}</div>
            <div className="mt-0.5 text-muted tabular-nums">{h.groups.map((g) => `${g.score}`).join(' · ')} <span className="font-sans">(vocab+grammar · reading · listening)</span></div>
          </div>
        )}
      </div>
      <div className="mt-1 ml-8 flex justify-between text-[10px] text-muted"><span>{fmtDay(dayKey(new Date(pts[0].ts)))}</span><span>{fmtDay(dayKey(new Date(pts[pts.length - 1].ts)))}</span></div>
      <table className="sr-only">
        <caption>N3 mock scores</caption>
        <thead><tr><th>Date</th><th>Type</th><th>Total</th><th>Vocab and grammar</th><th>Reading</th><th>Listening</th></tr></thead>
        <tbody>{pts.map((m) => <tr key={m.ts}><td>{fmtDay(dayKey(new Date(m.ts)))}</td><td>{m.type}</td><td>{m.total}</td>{m.groups.map((g) => <td key={g.key}>{g.score}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
