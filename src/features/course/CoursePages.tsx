import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useData, type StudyRef } from '../../data/store';
import type { AnatomyLesson, Level } from '../../data/types';
import { BRICK_POS, KANA_SET_BY_ID, STAGES, STAGE_OF_UNIT, UNITS, UNIT_BY_ID, kanaSetItems, type Unit } from '../../course/curriculum';
import { COURSE_QUIZ, brickHref, unitLabel, useCourse, type CourseQuiz, type CourseState } from '../../course/progress';
import { indexVocab, seeded, type FreeQ } from '../../quiz/free';
import { sweepMark, STATUS_LABEL, STATUS_STYLE } from '../../srs/study';
import { patchSetting } from '../../game/state';
import { Button, Card, Empty, LinkButton, PageTitle, Progress, cx } from '../../components/ui';
import { TierBadge, rankTier, TIERS } from '../../components/Tier';
import { Marked } from '../grammar/GrammarViews';
import { QuizRunner, makeQs, parseCfg, type QuizResult } from '../quiz/QuizPages';

function useAnatomyList() {
  const lessons = useData((d) => d.anatomy);
  const load = useData((d) => d.loadAnatomy);
  useEffect(() => { void load(); }, [load]);
  return lessons;
}

/** A brick's name: lesson title, grammar pattern, or kana set. */
export function useBrickName() {
  const grammarById = useData((d) => d.grammarById);
  const anatomy = useAnatomyList();
  return (b: string, long = false): string => {
    const id = b.slice(2);
    if (b.startsWith('a:')) return `${long ? 'Lesson: ' : ''}${anatomy?.find((l) => l.id === id)?.title ?? 'lesson'}`;
    if (b.startsWith('g:')) { const g = grammarById.get(id); return g ? (long ? `${g.p} — ${g.m}` : g.p) : id; }
    return KANA_SET_BY_ID.get(id)?.title ?? id;
  };
}
/** Where "back" goes: the brick's own page (never starts a lesson batch). */
const pageHref = (b: string) => (b.startsWith('a:') ? `/anatomy/${b.slice(2)}` : b.startsWith('g:') ? `/grammar/${b.slice(2)}` : '/kana');

// ------------------------------------------------------------------ continue card (Course, Today, Study)
export function CourseContinue({ compact = false }: { compact?: boolean }) {
  const st = useCourse();
  const name = useBrickName();
  if (!st) return null;
  const nx = st.next;
  return (
    <Card className="border-accent/50">
      <div className="flex flex-wrap items-center gap-3">
        <div className="jp flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-2xl text-accent">道</div>
        <div className="min-w-0 flex-1">
          <div className="text-xs uppercase tracking-wide text-muted">Course{nx ? ` · ${unitLabel(nx.unit)} · ${nx.unit.title}` : ''}</div>
          <div className="jp truncate font-semibold">{nx ? <>Next: {name(nx.brick, true)}</> : 'Every brick is done. 🎉'}</div>
          <div className="mt-1 flex items-center gap-2"><Progress value={st.total.done} max={st.total.all} className="flex-1" /><span className="text-xs text-muted">{st.total.done}/{st.total.all}</span></div>
        </div>
        <div className="flex gap-2">
          {nx && <LinkButton variant="primary" to={brickHref(nx.brick, st)}>Continue →</LinkButton>}
          {!compact && nx && <LinkButton to={`/course/${nx.unit.id}`}>Unit</LinkButton>}
          {compact && <LinkButton to="/course">Course</LinkButton>}
        </div>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ the course page
export function CourseHome() {
  const st = useCourse();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageTitle sub="Everything in the order it builds up, brick by brick: kana → your first sentence → N5 → N4 → N3. Each unit is a few bricks: a short “how sentences work” lesson, then the grammar points that use it, then a unit quiz you can replay. Words and kanji run alongside each level.">道 Course: step by step</PageTitle>
      <CourseContinue />
      <Card>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div><span className="jp mr-1 rounded bg-panel2 px-1.5">構</span><b>Lesson</b>: how a part of the sentence works. Done when you take its check.</div>
          <div><span className="jp mr-1 rounded bg-panel2 px-1.5">文</span><b>Grammar point</b>: learned a few at a time (lesson, then a first review), then it comes back in Review.</div>
          <div><span className="jp mr-1 rounded bg-panel2 px-1.5">あ</span><b>Kana set</b>: a few rows of the chart, learned the same way.</div>
        </div>
        <p className="mt-3 text-xs text-muted">Already know the early units (you passed N4)? Open a unit and take its quiz: at 85% or more you can mark the rest of it as known. Known points still come back for a quick check before the exam. <Link to="/sweep" className="text-accent hover:underline">The knowledge check</Link> does the same for whole levels.</p>
      </Card>
      {STAGES.map((s) => {
        const done = st ? s.units.every((u) => st.unit(u).complete) : false;
        const show = !done || open[s.id];
        return (
          <section key={s.id} className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-xl font-bold">{s.title}</h2>
              <span className="jp text-muted">{s.jp}</span>
              {st && <span className="ml-auto text-sm text-muted">{s.units.reduce((a, u) => a + st.unit(u).done, 0)}/{s.units.reduce((a, u) => a + st.unit(u).total, 0)} bricks{done && ' · ✓ complete'}</span>}
              {done && <button className="text-sm text-accent hover:underline" onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}>{open[s.id] ? 'Hide units' : 'Show units'}</button>}
            </div>
            {show && <>
              <p className="text-sm text-muted">{s.intro}</p>
              {s.level > 0 && <Alongside level={s.level as Level} />}
              <div className="grid gap-3 md:grid-cols-2">{s.units.map((u, i) => <UnitCard key={u.id} u={u} n={i + 1} st={st} />)}</div>
            </>}
          </section>
        );
      })}
    </div>
  );
}

function UnitCard({ u, n, st }: { u: Unit; n: number; st?: CourseState }) {
  const p = st?.unit(u);
  const isNext = st?.next?.unit.id === u.id;
  const q = st?.quiz[u.id];
  return (
    <Link to={`/course/${u.id}`} className={cx('group flex flex-col rounded-2xl border bg-panel p-4 hover:border-accent', isNext ? 'border-accent ring-1 ring-accent/40' : 'border-line')}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>Unit {n}</span>
        {p?.complete && <span className="font-semibold text-emerald-600 dark:text-emerald-300">✓ complete</span>}
        {isNext && <span className="font-semibold text-accent">▶ next up</span>}
        {q && <span>quiz best {q.best}%</span>}
      </div>
      <div className="mt-0.5 font-semibold group-hover:text-accent">{u.title}</div>
      <div className="jp text-sm text-muted">{u.jp}</div>
      <p className="mt-1 flex-1 text-sm text-muted">{u.goal}</p>
      {p && <>
        <Progress value={p.done} max={p.total || 1} className="mt-2" color={p.complete ? 'bg-emerald-500' : 'bg-accent'} />
        <div className="mt-1 text-xs text-muted">{p.done}/{p.total} bricks{p.optTotal ? ` · ${p.optDone}/${p.optTotal} optional` : ''}</div>
      </>}
    </Link>
  );
}

/** Words and kanji of a level by tier: the material the grammar is built with. */
function Alongside({ level }: { level: Level }) {
  const { vocab, studyKanji } = useData();
  const started = useLiveQuery(async () => {
    const [ids, known] = await Promise.all([db.cards.where('track').anyOf(['vocab', 'kanji']).primaryKeys(), db.progress.where('sweep').equals('known').primaryKeys()]);
    return new Set([...ids.map((x) => String(x).split('#')[0]), ...known.map(String)]);
  }, []);
  const rows = useMemo(() => {
    const count = <T extends { l: number; rank: number }>(list: T[], id: (x: T) => string) => TIERS.map((t) => {
      const items = list.filter((x) => x.l === level && rankTier(x, list) === t);
      return { t, total: items.length, done: started ? items.filter((x) => started.has(id(x))).length : 0 };
    });
    return { words: count(vocab, (v) => v.id), kanji: count(studyKanji, (k) => `k:${k.c}`) };
  }, [vocab, studyKanji, level, started]);
  const line = (label: string, r: typeof rows.words, track: string, deck: string) => (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="w-14 text-sm font-semibold">{label}</span>
      {r.map((x) => <span key={x.t} className="flex items-center gap-1 text-xs"><TierBadge t={x.t} short /> {x.done}/{x.total}</span>)}
      <span className="ml-auto flex gap-2">
        <LinkButton size="sm" to={`/learn?track=${track}&l=${level}`}>Learn next</LinkButton>
        <LinkButton size="sm" to={`/quiz/play?src=${track}&l=${level}&tier=S&mode=meaning&n=20`}>Quiz S core</LinkButton>
        <LinkButton size="sm" variant="ghost" to={`/sweep?deck=${deck}`}>Check</LinkButton>
      </span>
    </div>
  );
  return (
    <div className="space-y-2 rounded-xl border border-line bg-panel2/40 p-3">
      <div className="text-xs text-muted">Alongside N{level}: the words and kanji, core first (learned or known / total). Do some every day next to the grammar units.</div>
      {line('Words', rows.words, 'vocab', `v${level}`)}
      {line('Kanji', rows.kanji, 'kanji', `k${level}`)}
    </div>
  );
}

// ------------------------------------------------------------------ one unit
export function CourseUnitPage() {
  const { id = '' } = useParams();
  const u = UNIT_BY_ID.get(id);
  const st = useCourse();
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!u) return <Empty>Unit not found. <Link className="text-accent" to="/course">The course</Link></Empty>;
  const stage = STAGE_OF_UNIT.get(u.id)!;
  const k = UNITS.indexOf(u);
  const prev = UNITS[k - 1], next = UNITS[k + 1];
  const p = st?.unit(u);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="text-sm"><Link to="/course" className="text-accent hover:underline">← Course</Link> <span className="text-muted">· {stage.title} · unit {stage.units.indexOf(u) + 1} of {stage.units.length}</span></div>
      <PageTitle sub={u.goal}><span className="flex flex-wrap items-baseline gap-2">{u.title} <span className="jp text-base font-normal text-muted">{u.jp}</span></span></PageTitle>
      {u.sample && (
        <Card>
          <div className="text-xs uppercase tracking-wide text-muted">After this unit you can say</div>
          <div className="mt-1 text-xl leading-loose"><Marked text={u.sample[0]} /></div>
          <div className="text-sm text-muted">{u.sample[1]}</div>
        </Card>
      )}
      <Card title={p ? `Bricks · ${p.done}/${p.total} done` : 'Bricks'} right={p?.next && <LinkButton variant="primary" to={brickHref(p.next, st)}>{p.complete ? 'Optional next' : p.started ? 'Continue' : 'Start'} →</LinkButton>}>
        <ol className="divide-y divide-line">{u.bricks.map((b, i) => <BrickRow key={b} b={b} n={i + 1} st={st} isNext={p?.next === b} />)}</ol>
        <p className="mt-3 text-xs text-muted">Go top to bottom: each brick uses the ones above it. “Learn” teaches grammar points a few at a time (a short lesson, then a first review) and adds them to your daily reviews. Points marked <TierBadge t="B" short /> are optional: the unit counts as complete without them.</p>
      </Card>
      <UnitQuiz u={u} st={st} />
      <div className="flex justify-between gap-2 text-sm">
        {prev ? <Link to={`/course/${prev.id}`} className="text-accent hover:underline">← {prev.title}</Link> : <span />}
        {next ? <Link to={`/course/${next.id}`} className="text-right text-accent hover:underline">{next.title} →</Link> : <Link to="/course" className="text-accent hover:underline">The course</Link>}
      </div>
    </div>
  );
}

function BrickRow({ b, n, st, isNext }: { b: string; n: number; st?: CourseState; isNext: boolean }) {
  const grammarById = useData((d) => d.grammarById);
  const anatomy = useAnatomyList();
  const id = b.slice(2);
  const done = st?.done(b) ?? false;
  let icon = '文', title: ReactNode = id, sub = '', badge: ReactNode = null, chip: ReactNode = null, actions: ReactNode = null;
  if (b.startsWith('a:')) {
    const l = anatomy?.find((x) => x.id === id);
    icon = '構'; title = <>Lesson: {l?.title ?? id}</>; sub = l?.why ?? '';
    const r = st?.lessons[id];
    chip = r ? <span className={cx('text-xs font-semibold', r.ok === r.n ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600')}>✓ check {r.ok}/{r.n}</span> : <span className="text-xs text-muted">not taken</span>;
    actions = <LinkButton size="sm" variant={done ? 'ghost' : 'primary'} to={`/anatomy/${id}`}>{done ? 'Reread' : 'Read'}</LinkButton>;
  } else if (b.startsWith('g:')) {
    const g = grammarById.get(id);
    title = <span className="jp">{g?.p ?? id}</span>; sub = g?.m ?? '';
    badge = g && <TierBadge t={g.tier} short />;
    const s = st?.status(b) ?? 'new';
    chip = <span className={cx('rounded border px-1.5 py-0.5 text-[11px]', STATUS_STYLE[s])}>{STATUS_LABEL[s]}</span>;
    actions = done ? <LinkButton size="sm" variant="ghost" to={`/grammar/${id}`}>Open</LinkButton>
      : <><LinkButton size="sm" variant={isNext ? 'primary' : 'secondary'} to={brickHref(b, st)}>Learn</LinkButton><Link to={`/grammar/${id}`} className="text-xs text-muted hover:text-ink">read only</Link></>;
  } else {
    const set = KANA_SET_BY_ID.get(id)!;
    icon = 'あ'; title = <span className="jp">{set.title}</span>; sub = set.note;
    const [d, t] = st?.part(b) ?? [0, kanaSetItems(set).length];
    chip = <span className="text-xs text-muted">{d}/{t} learned</span>;
    actions = <><LinkButton size="sm" variant={!done && isNext ? 'primary' : 'secondary'} to={`/learn?track=kana&set=${id}&go=1`}>{done ? 'More' : 'Learn'}</LinkButton><LinkButton size="sm" variant="ghost" to={`/quiz/play?src=kana&set=${id}&mode=mix&n=0`}>Quiz</LinkButton></>;
  }
  return (
    <li className={cx('flex items-start gap-3 py-2.5', isNext && '-mx-2 rounded-lg bg-accent/5 px-2')}>
      <span className="mt-1 w-5 shrink-0 text-right text-xs tabular-nums text-muted">{n}</span>
      <span className={cx('jp mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm', done ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-panel2')}>{done ? '✓' : icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{title}</span>{badge}{chip}</div>
        {sub && <div className="text-sm text-muted">{sub}</div>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2">{actions}</div>
    </li>
  );
}

function UnitQuiz({ u, st }: { u: Unit; st?: CourseState }) {
  const d = useData();
  const ix = useMemo(() => indexVocab(d.vocab), [d.vocab]);
  const [run, setRun] = useState(0);
  const [qs, setQs] = useState<FreeQ[] | null>(null);
  const [marked, setMarked] = useState(0);
  const best = st?.quiz[u.id];
  useEffect(() => {
    if (!run || !d.ready) return;
    let live = true;
    void (async () => {
      const anatomy: AnatomyLesson[] = await d.loadAnatomy();
      if (live) setQs(makeQs(parseCfg(new URLSearchParams({ src: 'unit', unit: u.id, n: '20' })), d, ix, undefined, anatomy, seeded(run * 7919 + Date.now() % 1000)));
    })();
    return () => { live = false; };
  }, [run, u.id, d.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setRun(0); setQs(null); setMarked(0); }, [u.id]);
  const save = (r: QuizResult) => {
    if (r.round > 0 || !r.n) return;
    const pct = Math.round((r.ok / r.n) * 100);
    void patchSetting<CourseQuiz>(COURSE_QUIZ, (v) => ((v[u.id]?.best ?? -1) < pct ? { ...v, [u.id]: { best: pct, n: r.n, ts: Date.now() } } : v), {});
  };
  // what "test out" would mark as known: grammar points and kana not started yet
  const open: StudyRef[] = st ? u.bricks.flatMap((b): StudyRef[] => {
    if (b.startsWith('g:')) { const g = d.grammarById.get(b.slice(2)); return g && !st.done(b) ? [{ itemId: b, track: 'grammar' as const, level: g.l, rank: g.rank }] : []; }
    if (b.startsWith('k:')) return kanaSetItems(KANA_SET_BY_ID.get(b.slice(2))!).filter((k) => ['new', 'unknown'].includes(st.status(k.id))).map((k) => ({ itemId: k.id, track: 'kana' as const, level: 0, rank: 0 }));
    return [];
  }) : [];
  const testOut = (r: QuizResult) => {
    const pct = Math.round((r.ok / (r.n || 1)) * 100);
    if (r.round > 0 || pct < 85 || !open.length) return null;
    return (
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
        {marked ? <p>✓ Marked {marked} as known. They’ll come back once for a quick check before the exam.</p> : <>
          <p><b>{pct}%: you know this unit.</b> Mark the {open.length} {u.id.startsWith('kana') ? 'kana' : 'points'} you haven’t started as known, so “Continue” moves on? They still come back for a quick check before the exam.</p>
          <Button className="mt-2" variant="primary" size="sm" onClick={async () => { for (const ref of open) await sweepMark(ref, true); setMarked(open.length); }}>Mark {open.length} as known</Button>
        </>}
      </div>
    );
  };
  return (
    <Card title="Unit quiz" right={best && <span className="text-sm text-muted">best {best.best}%</span>}>
      {!run ? (
        <div className="space-y-2">
          <p className="text-sm text-muted">{u.id.startsWith('kana') ? 'Every kana in this unit, mixed: read, pick and listen.' : 'Up to 20 questions from this unit: exam-style items, sentences to build from English, and the lesson checks.'} Replay it as often as you like; it doesn’t change your reviews.</p>
          <Button variant="primary" onClick={() => setRun(1)}>▶ Start the unit quiz</Button>
          {st && !st.unit(u).started && <p className="text-xs text-muted">Think you already know this unit? Score 85% or more to skip it.</p>}
        </div>
      ) : !qs ? <p className="text-muted">Loading…</p>
        : <QuizRunner qs={qs} onceKey={`unit:${u.id}`} onFinish={save} onNew={() => { setQs(null); setRun((r) => r + 1); }} after={testOut} />}
    </Card>
  );
}

// ------------------------------------------------------------------ where am I (on lesson and grammar pages)
export function CourseNav({ brick }: { brick: string }) {
  const st = useCourse();
  const name = useBrickName();
  const pos = BRICK_POS.get(brick);
  if (!pos) return null;
  const { unit, i } = pos;
  const prev = unit.bricks[i - 1], next = unit.bricks[i + 1];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-panel px-3 py-2 text-sm">
      <span className="jp text-accent">道</span>
      <Link to={`/course/${unit.id}`} className="min-w-0 truncate text-accent hover:underline">{unitLabel(unit)}: {unit.title}</Link>
      <span className="text-muted">brick {i + 1} of {unit.bricks.length}</span>
      <span className="ml-auto flex min-w-0 gap-3">
        {prev && <Link to={pageHref(prev)} className="jp max-w-[9rem] truncate text-muted hover:text-ink">← {name(prev)}</Link>}
        {next ? <Link to={brickHref(next, st)} className="jp max-w-[14rem] truncate font-semibold text-accent hover:underline">Next: {name(next)} →</Link>
          : <Link to={`/course/${unit.id}`} className="font-semibold text-accent hover:underline">Unit quiz →</Link>}
      </span>
    </div>
  );
}

