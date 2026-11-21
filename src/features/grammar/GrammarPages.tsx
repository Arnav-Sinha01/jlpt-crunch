import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as wanakana from 'wanakana';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { grammarItemId, useData } from '../../data/store';
import type { GrammarPoint } from '../../data/types';
import { introduce, STATUS_LABEL, STATUS_STYLE, type ItemStatus } from '../../srs/study';
import { fmtInterval } from '../../srs/scheduler';
import { useCurrentItem } from '../../lib/current';
import { useStatusMap } from '../vocab/VocabPages';
import { Button, Card, LinkButton, PageTitle, Segmented, cx } from '../../components/ui';
import { GrammarLesson, GrammarPractice, TierBadge, buildPractice, TIER_LABEL } from './GrammarViews';
import { TIER_HINT } from '../../components/Tier';
import { STAGES } from '../../course/curriculum';
import { unitLabel } from '../../course/progress';
import { CourseNav } from '../course/CoursePages';

type LevelSel = 5 | 4 | 3;

export function GrammarHome() {
  const grammar = useData((d) => d.grammar);
  const sm = useStatusMap('grammar');
  const [params, setParams] = useSearchParams();
  const level = (Number(params.get('l')) || 5) as LevelSel;
  const view = params.get('view') === 'tier' ? 'tier' : 'course';
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | ItemStatus>('all');
  const counts = useMemo(() => ({ 5: 0, 4: 0, 3: 0, ...Object.fromEntries([5, 4, 3].map((l) => [l, grammar.filter((g) => g.l === l).length])) }), [grammar]) as Record<number, number>;
  const list = useMemo(() => {
    const raw = q.trim().toLowerCase();
    const kana = raw ? wanakana.toHiragana(raw, { passRomaji: true }) : '';
    return grammar.filter((g) => g.l === level
      && (!raw || g.p.toLowerCase().includes(raw) || g.p.includes(kana) || g.m.toLowerCase().includes(raw) || g.ex.some((x) => x.j.includes(kana)))
      && (status === 'all' || sm?.status(grammarItemId(g.id)) === status));
  }, [grammar, level, q, status, sm]);
  const lv = grammar.filter((g) => g.l === level);
  const started = sm ? lv.filter((g) => sm.status(grammarItemId(g.id)) !== 'new' && sm.status(grammarItemId(g.id)) !== 'unknown').length : 0;

  return (
    <div className="space-y-4">
      <PageTitle sub="Every level gets the same treatment: formation, explanation, memory hook, 4+ examples, pitfalls, comparisons and JLPT-style quizzes." right={<LinkButton to="/learn?track=grammar" variant="primary">Learn new grammar</LinkButton>}>文法 Grammar</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={level} onChange={(v) => setParams(view === 'tier' ? { l: String(v), view } : { l: String(v) })} options={[5, 4, 3].map((l) => ({ value: l as LevelSel, label: <>N{l} <span className="text-xs opacity-70">{counts[l]}</span></> }))} />
          <Segmented value={view} onChange={(v) => setParams(v === 'tier' ? { l: String(level), view: v } : { l: String(level) })} options={[{ value: 'course', label: 'Course order' }, { value: 'tier', label: 'By tier' }]} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pattern, meaning (romaji ok)" className="jp min-w-0 flex-1 rounded-lg border border-line bg-panel2 px-3 py-1.5 outline-none focus:border-accent" />
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="rounded-lg border border-line bg-panel2 px-2 py-1.5 text-sm">
            <option value="all">All statuses</option>
            {(Object.keys(STATUS_LABEL) as ItemStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>N{level}: {started}/{lv.length} started</span>
          <span>·</span>
          <Link className="text-accent hover:underline" to={`/grammar/practice?l=${level}`}>Quiz all N{level} ({lv.reduce((a, g) => a + g.q.length, 0)} items)</Link>
          <span>·</span>
          <Link className="text-accent hover:underline" to={`/grammar/practice?l=${level}&set=started`}>Quiz only what I've started</Link>
          <span>·</span>
          <Link className="text-accent hover:underline" to="/practice/bunsho">Passage grammar 文章の文法</Link>
        </div>
      </Card>
      {!lv.length && <Card><p className="text-muted">N{level} grammar content is being written; check back after the next update.</p></Card>}
      {view === 'course' && <CourseOrder level={level} list={list} status={(id) => sm?.status(grammarItemId(id)) ?? 'new'} />}
      {view === 'tier' && (['S', 'A', 'B'] as const).map((t) => {
        const tl = list.filter((g) => g.tier === t);
        if (!tl.length) return null;
        return (
          <div key={t}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted"><TierBadge t={t} /> {tl.length} points · {TIER_HINT[t]}</h2>
            <div className="grid gap-2 md:grid-cols-2">
              {tl.map((g) => <GrammarRow key={g.id} g={g} status={sm?.status(grammarItemId(g.id)) ?? 'new'} />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The level's grammar grouped by course unit, in the order the points build on each other. */
function CourseOrder({ level, list, status }: { level: LevelSel; list: GrammarPoint[]; status: (id: string) => ItemStatus }) {
  const byId = new Map(list.map((g) => [g.id, g]));
  const stage = STAGES.find((s) => s.level === level);
  if (!stage) return null;
  return (
    <>
      <p className="text-sm text-muted">In the order the <Link className="text-accent underline" to="/course">Course</Link> teaches them: each point after the ones it builds on, with the short sentence lessons in between. <TierBadge t="B" /> points are “if you have time”.</p>
      {stage.units.map((u) => {
        const gs = u.bricks.filter((b) => b.startsWith('g:')).map((b) => byId.get(b.slice(2))).filter((g): g is GrammarPoint => !!g);
        if (!gs.length) return null;
        return (
          <div key={u.id}>
            <h2 className="mb-2 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold"><Link to={`/course/${u.id}`} className="text-accent hover:underline">{unitLabel(u)}: {u.title}</Link><span className="font-normal text-muted">{u.goal}</span></h2>
            <div className="grid gap-2 md:grid-cols-2">{gs.map((g) => <GrammarRow key={g.id} g={g} status={status(g.id)} tier />)}</div>
          </div>
        );
      })}
    </>
  );
}

function GrammarRow({ g, status, tier = false }: { g: GrammarPoint; status: ItemStatus; tier?: boolean }) {
  return (
    <Link to={`/grammar/${g.id}`} className="flex items-center gap-3 rounded-xl border border-line bg-panel px-3 py-2.5 hover:border-accent">
      <span className={cx('h-8 w-1.5 shrink-0 rounded-full border', STATUS_STYLE[status])} title={STATUS_LABEL[status]} />
      <span className="min-w-0 flex-1">
        <span className="jp block truncate font-medium">{g.p}</span>
        <span className="block truncate text-sm text-muted">{g.m}</span>
      </span>
      {tier && g.tier !== 'S' && <TierBadge t={g.tier} />}
      <span className="text-xs text-muted">{g.ex.length} ex · {g.q.length} q</span>
    </Link>
  );
}

export function GrammarDetail() {
  const { id = '' } = useParams();
  const g = useData((d) => d.grammarById.get(id));
  const grammar = useData((d) => d.grammar);
  const sm = useStatusMap('grammar');
  const setItem = useCurrentItem((x) => x.setItem);
  const nav = useNavigate();
  const [practice, setPractice] = useState(false);
  const testRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setPractice(false); window.scrollTo(0, 0); }, [id]);
  useEffect(() => { if (practice) testRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [practice]);
  useEffect(() => { if (g) setItem(grammarItemId(g.id), g.p); return () => setItem(undefined); }, [g, setItem]);
  const items = useMemo(() => (g ? buildPractice([g]) : []), [g, practice]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g) return <Card><p className="text-muted">Grammar point not found.</p><LinkButton to="/grammar">All grammar</LinkButton></Card>;
  // course order (rank), so ‹ › step through the points the way they build up
  const same = grammar.filter((x) => x.l === g.l).sort((a, b) => a.rank - b.rank);
  const idx = same.findIndex((x) => x.id === g.id);
  const prev = same[idx - 1], next = same[idx + 1];
  const card = sm?.card(grammarItemId(g.id));
  const status = sm?.status(grammarItemId(g.id)) ?? 'new';
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between text-sm">
        <Link to={`/grammar?l=${g.l}`} className="text-muted hover:text-ink">← N{g.l} grammar</Link>
        <span className="flex gap-3">
          {prev && <Link className="text-muted hover:text-ink" to={`/grammar/${prev.id}`}>‹ <span className="jp">{prev.p}</span></Link>}
          {next && <Link className="text-muted hover:text-ink" to={`/grammar/${next.id}`}><span className="jp">{next.p}</span> ›</Link>}
        </span>
      </div>
      <CourseNav brick={`g:${g.id}`} />
      <Card>
        <GrammarLesson g={g} />
      </Card>
      <div ref={testRef} className="scroll-mt-4" />
      <Card title="Test yourself" right={<span className={cx('rounded border px-2 py-0.5 text-xs', STATUS_STYLE[status])}>{STATUS_LABEL[status]}{card && card.state === 2 ? ` · next in ${fmtInterval(Math.max(0, card.due - Date.now()))}` : ''}</span>}>
        {practice ? <GrammarPractice items={items} showPoint={false} onExit={() => setPractice(false)} /> : (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => setPractice(true)}>Practice {g.q.length} JLPT-style items</Button>
            {!card && <Button onClick={async () => { await introduce([{ itemId: grammarItemId(g.id), track: 'grammar', level: g.l, rank: g.rank }]); }}>Add to my reviews</Button>}
            {next && <Button variant="ghost" onClick={() => nav(`/grammar/${next.id}`)}>Next point →</Button>}
          </div>
        )}
      </Card>
    </div>
  );
}

export function GrammarPracticePage() {
  const grammar = useData((d) => d.grammar);
  const sm = useStatusMap('grammar');
  const [params, setParams] = useSearchParams();
  const level = Number(params.get('l')) || 5;
  const set = params.get('set') ?? 'all';
  const tier = params.get('tier') ?? 'all';
  const [count, setCount] = useState(20);
  const [run, setRun] = useState(0);
  const missed = useLiveQuery(async () => new Set((await db.mistakes.where('track').equals('grammar').toArray()).filter((m) => !m.resolved).map((m) => m.itemId)), [], new Set<string>());
  const pool = useMemo(() => grammar.filter((g) => (level === 0 || g.l === level) && (tier === 'all' || g.tier === tier)
    && (set !== 'started' || (sm && !['new', 'unknown'].includes(sm.status(grammarItemId(g.id)))))
    && (set !== 'missed' || missed.has(grammarItemId(g.id)))), [grammar, level, tier, set, sm, missed]);
  const items = useMemo(() => buildPractice(pool, count), [pool, count, run]); // eslint-disable-line react-hooks/exhaustive-deps
  const upd = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p); setRun((r) => r + 1); };
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="文法形式 and ★ ordering items, shuffled. Wrong answers are saved to your mistake notebook.">Grammar quiz</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={level} onChange={(v) => upd('l', String(v))} options={[{ value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }, { value: 0, label: 'All' }]} />
          <Segmented value={tier} onChange={(v) => upd('tier', v)} options={[{ value: 'all', label: 'All tiers' }, ...(['S', 'A', 'B'].map((t) => ({ value: t, label: `${t} ${TIER_LABEL[t]}` })))]} />
          <Segmented value={set} onChange={(v) => upd('set', v)} options={[{ value: 'all', label: 'Everything' }, { value: 'started', label: 'Started only' }, { value: 'missed', label: 'Missed before' }]} />
          <Segmented value={count} onChange={(v) => { setCount(v); setRun((r) => r + 1); }} options={[10, 20, 50, 9999].map((n) => ({ value: n, label: n === 9999 ? 'All' : String(n) }))} />
        </div>
        <div className="mt-2 text-xs text-muted">{pool.length} points · {pool.reduce((a, g) => a + g.q.length, 0)} items in this pool</div>
      </Card>
      <Card><GrammarPractice key={run} items={items} /></Card>
      <p className="text-center text-xs text-muted">Tip: “All” levels mixes N5–N3 the way the exam does. Keys 1–4 answer, Enter goes on.</p>
    </div>
  );
}
