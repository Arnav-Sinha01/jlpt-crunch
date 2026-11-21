import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { anatomyItemId, useData } from '../../data/store';
import type { ABlock, AnatomyLesson } from '../../data/types';
import { SentenceView } from '../../components/jp';
import { Card, Empty, LevelBadge, PageTitle, cx } from '../../components/ui';
import { answered as gameAnswered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { useCurrentItem } from '../../lib/current';
import { Marked, QuizItem } from '../grammar/GrammarViews';
import { ItemNotes } from '../../components/ItemPanels';
import { CourseNav } from '../course/CoursePages';

const DONE_KEY = 'anatomyDone';
type Done = Record<string, { ok: number; n: number; ts: number }>;
const ROUTE_LABEL: Record<string, string> = { '/practice/conjugation': 'Conjugation drill', '/practice/vocab': 'Vocab questions' };

function useAnatomy() {
  const lessons = useData((d) => d.anatomy);
  const load = useData((d) => d.loadAnatomy);
  useEffect(() => { void load(); }, [load]);
  return lessons;
}
const useDone = () => useLiveQuery(async () => ((await db.settings.get(DONE_KEY))?.value ?? {}) as Done, [], {} as Done);

/** Authored text: **bold** plus {漢字|よみ} furigana. */
function Rich({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {text.split('**').map((part, i) => (i % 2 ? <b key={i}><Marked text={part} /></b> : <Marked key={i} text={part} />))}
    </span>
  );
}

export function AnatomyHome() {
  const lessons = useAnatomy();
  const done = useDone();
  const n = lessons ? lessons.filter((l) => done[l.id]).length : 0;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageTitle sub="How Japanese sentences are put together: word order, particles, verb forms, clauses, keigo, and a method for long N3 sentences. Short lessons, each ending with a quick check.">文の仕組み Sentence anatomy</PageTitle>
      {lessons && <p className="text-sm text-muted">{n} of {lessons.length} lessons checked. Going in order works best: each lesson uses the ones before it. The <Link className="text-accent underline" to="/course">Course</Link> goes one step further and puts each lesson just before the grammar points that use it. If you passed N4, skim the N5 lessons and do their checks; anything you miss goes to your mistake notebook.</p>}
      {!lessons && <p className="text-muted">Loading…</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {lessons?.map((l) => {
          const d = done[l.id];
          return (
            <Link key={l.id} to={`/anatomy/${l.id}`} className="group flex gap-3 rounded-2xl border border-line bg-panel p-4 hover:border-accent">
              <span className="mt-0.5 w-6 shrink-0 text-right text-sm tabular-nums text-muted">{l.n}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold group-hover:text-accent">{l.title}</span>
                  <LevelBadge l={l.lv} />
                  {d && <span className={cx('text-xs font-semibold', d.ok === d.n ? 'text-emerald-600' : 'text-amber-600')}>✓ {d.ok}/{d.n}</span>}
                </div>
                <div className="jp text-sm text-muted">{l.jp}</div>
                <p className="mt-1 text-sm text-muted">{l.why}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function AnatomyLessonPage() {
  const { id } = useParams();
  const lessons = useAnatomy();
  const l = lessons?.find((x) => x.id === id);
  const setItem = useCurrentItem((s) => s.setItem);
  useEffect(() => { if (l) setItem(anatomyItemId(l.id), l.title); return () => setItem(undefined); }, [l, setItem]);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!lessons) return <p className="text-muted">Loading…</p>;
  if (!l) return <Empty>Lesson not found. <Link className="text-accent" to="/anatomy">All lessons</Link></Empty>;
  const prev = lessons[l.n - 2], next = lessons[l.n];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="text-sm"><Link to="/anatomy" className="text-accent hover:underline">← Sentence anatomy</Link> <span className="text-muted">· lesson {l.n} of {lessons.length}</span></div>
      <PageTitle sub={l.why}><span className="flex flex-wrap items-center gap-2">{l.title} <LevelBadge l={l.lv} /></span></PageTitle>
      <div className="jp -mt-2 text-lg text-muted">{l.jp}</div>
      <Card>
        <div className="space-y-4">{l.b.map((b, i) => <BlockView key={i} b={b} />)}</div>
      </Card>
      <LessonCheck key={l.id} l={l} />
      <CourseNav brick={`a:${l.id}`} />
      {!!l.see?.length && <SeeAlso ids={l.see} />}
      <ItemNotes itemId={anatomyItemId(l.id)} />
      <div className="flex justify-between gap-2 text-sm">
        {prev ? <Link to={`/anatomy/${prev.id}`} className="text-accent hover:underline">← {prev.title}</Link> : <span />}
        {next ? <Link to={`/anatomy/${next.id}`} className="text-right text-accent hover:underline">{next.title} →</Link> : <Link to="/anatomy" className="text-accent hover:underline">All lessons</Link>}
      </div>
    </div>
  );
}

function BlockView({ b }: { b: ABlock }) {
  switch (b.k) {
    case 'h': return <h3 className="pt-2 text-lg font-semibold"><Rich text={b.t} /></h3>;
    case 'p': return <p className="leading-relaxed"><Rich text={b.t} /></p>;
    case 'tip': return <div className="rounded-lg border-l-4 border-accent bg-accent/10 px-3 py-2 leading-relaxed"><span className="text-xs font-semibold uppercase text-accent">Hook · </span><Rich text={b.t} /></div>;
    case 'list': return <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">{b.items.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>;
    case 'ex': return (
      <div className="space-y-2">
        {b.e.map((x, i) => (
          <div key={i}>
            <SentenceView s={{ id: -1 - i, j: x.j, e: x.e, t: x.t }} showEnglish />
            {x.lit && <div className="ml-3 mt-0.5 text-xs text-muted">literally: {x.lit}</div>}
          </div>
        ))}
      </div>
    );
    case 'table': return (
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead><tr>{b.head.map((h, i) => <th key={i} className="border-b border-line px-2 py-1.5 text-left font-semibold text-muted"><Rich text={h} /></th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i} className="border-b border-line/60 align-top">{r.map((c, j) => <td key={j} className={cx('px-2 py-1.5 leading-relaxed', j === 0 && 'font-medium')}><Rich text={c} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    case 'parse': return <ParseView parts={b.parts} en={b.en} />;
  }
}

const ROLE_COLORS = ['bg-sky-500/10 border-sky-500/40', 'bg-amber-500/10 border-amber-500/40', 'bg-emerald-500/10 border-emerald-500/40', 'bg-violet-500/10 border-violet-500/40', 'bg-rose-500/10 border-rose-500/40'];

/** A sentence cut into its parts, each with the job it does. */
function ParseView({ parts, en }: { parts: [string, string][]; en: string }) {
  const [hideRoles, setHide] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-panel2/40 p-3">
      <div className="flex flex-wrap items-stretch gap-1.5">
        {parts.map(([chunk, role], i) => {
          const main = /MAIN|TOPIC/.test(role);
          return (
            <div key={i} className={cx('flex flex-col rounded-lg border px-2 py-1', ROLE_COLORS[i % ROLE_COLORS.length], main && 'ring-2 ring-accent/60')}>
              <Marked text={chunk} className="text-xl leading-loose" />
              {!hideRoles && <span className="max-w-[11rem] text-[11px] leading-tight text-muted">{role}</span>}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm text-muted">{en}</span>
        <button onClick={() => setHide((x) => !x)} className="text-xs text-accent hover:underline">{hideRoles ? 'Show the jobs' : 'Hide the jobs (test yourself)'}</button>
      </div>
    </div>
  );
}

function LessonCheck({ l }: { l: AnatomyLesson }) {
  const [res, setRes] = useState<(boolean | null)[]>(() => l.q.map(() => null));
  const answered = res.filter((r) => r !== null).length;
  const ok = res.filter(Boolean).length;
  const onAnswer = (i: number, good: boolean, chosen: string) => {
    if (res[i] !== null) return;
    const nextRes = res.map((r, j) => (j === i ? good : r));
    setRes(nextRes);
    gameAnswered('anatomy', good);
    const q = l.q[i];
    if (!good && q.k === 'c') void db.mistakes.add({ itemId: anatomyItemId(l.id), track: 'grammar', kind: 'anatomy', prompt: q.s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1'), chosen, correct: q.o[q.a].replace(/\{([^|}]+)\|[^}]+\}/g, '$1'), why: q.x, ts: Date.now() });
    if (nextRes.every((r) => r !== null)) {
      void (async () => {
        const cur = ((await db.settings.get(DONE_KEY))?.value ?? {}) as Done;
        await db.settings.put({ key: DONE_KEY, value: { ...cur, [l.id]: { ok: nextRes.filter(Boolean).length, n: nextRes.length, ts: Date.now() } } });
      })();
    }
  };
  return (
    <Card title="Check yourself" right={answered > 0 ? <span className="text-sm text-muted">{ok}/{answered} right</span> : undefined}>
      <div className="space-y-5">
        {l.q.map((q, i) => (
          <Fragment key={i}>
            {i > 0 && <hr className="border-line" />}
            <QuizItem q={q} keys={false} onAnswer={(good, chosen) => onAnswer(i, good, chosen)} />
          </Fragment>
        ))}
      </div>
      {answered === l.q.length && l.q.length >= 3 && <Loot className="mt-4" />}
      {answered === l.q.length && <p className={cx('mt-4 text-sm font-semibold', ok === l.q.length ? 'text-emerald-600' : 'text-amber-600')}>{ok === l.q.length ? 'All right. On to the next lesson.' : 'Re-read the parts you missed; they\'re saved in your mistake notebook.'}</p>}
    </Card>
  );
}

function SeeAlso({ ids }: { ids: string[] }) {
  const byId = useData((d) => d.grammarById);
  const items = useMemo(() => ids.map((id): { to: string; label: ReactNode } | null => {
    if (id.startsWith('/')) return { to: id, label: ROUTE_LABEL[id] ?? id };
    const g = byId.get(id);
    return g ? { to: `/grammar/${id}`, label: <><span className="jp">{g.p}</span> <span className="text-xs text-muted">N{g.l}</span></> } : null;
  }).filter((x): x is { to: string; label: ReactNode } => !!x), [ids, byId]);
  return (
    <Card title="Grammar points and drills for this">
      <div className="flex flex-wrap gap-2">
        {items.map((x) => <Link key={x.to} to={x.to} className="rounded-lg border border-line px-2.5 py-1 text-sm hover:border-accent">{x.label}</Link>)}
      </div>
    </Card>
  );
}
