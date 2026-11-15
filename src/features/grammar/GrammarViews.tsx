import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { GrammarPoint, GrammarQuiz, Sentence } from '../../data/types';
import { grammarItemId, useData } from '../../data/store';
import { db } from '../../db/db';
import { useSettings } from '../../lib/settings';
import { isTyping } from '../../lib/current';
import { useHideReading, type FuriMode } from '../../lib/known';
import { parseMarks, stripMarks } from '../../lang/jp';
import { SentenceView } from '../../components/jp';
import { ItemNotes, MnemonicEditor } from '../../components/ItemPanels';
import { Badge, Button, Kbd, LevelBadge, Progress, cx } from '../../components/ui';

export const TIER_LABEL: Record<string, string> = { S: 'core', A: 'important', B: 'good to know' };
export const TIER_STYLE: Record<string, string> = {
  S: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  A: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  B: 'bg-slate-500/15 text-muted',
};

export function TierBadge({ t }: { t: string }) {
  return <Badge className={TIER_STYLE[t]}>{t} · {TIER_LABEL[t]}</Badge>;
}

/** Renders authored text with {漢字|よみ} furigana markup, honouring the furigana setting. */
export function Marked({ text, className, furi }: { text: string; className?: string; furi?: FuriMode }) {
  const global = useSettings((s) => s.s.furigana);
  const m = furi ?? global;
  const hideReading = useHideReading(m);
  const [show, setShow] = useState(false);
  return (
    <span className={cx('jp', m === 'never' && 'furi-never', m === 'hover' && 'furi-hover', className)} onClick={() => m !== 'always' && m !== 'never' && setShow((x) => !x)}>
      {parseMarks(text).map((s, i) => (s.rt
        ? <ruby key={i} className={cx(show && 'show-rt', m === 'smart' && hideReading(s.text, s.rt) && 'rt-off')}>{s.text}<rt>{s.rt}</rt></ruby>
        : <span key={i}>{s.text}</span>))}
    </span>
  );
}

function shuffled(n: number, avoidIdentity = false): number[] {
  const a = [...Array(n).keys()];
  for (let tries = 0; tries < 10; tries++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (!avoidIdentity || a.some((x, i) => x !== i)) break;
  }
  return a;
}

const sentenceOf = (q: GrammarQuiz) => (q.k === 'c' ? q.s.replace('＿＿', `［${q.o[q.a]}］`) : `${q.b}${q.parts.join('')}${q.af}`);
export const quizPrompt = (q: GrammarQuiz) => stripMarks(q.k === 'c' ? q.s : `${q.b}＿＿＿＿★＿＿${q.af}`);
export const quizAnswer = (q: GrammarQuiz) => stripMarks(q.k === 'c' ? q.o[q.a] : `★ = ${q.parts[q.star]} · ${q.parts.join(' ')}`);

/** One JLPT-style item: 文法形式 (choose the form) or ★ 並べ替え (arrange; scored on the ★ slot like the exam). */
export function QuizItem({ q, onAnswer, keys = true }: { q: GrammarQuiz; onAnswer: (ok: boolean, chosen: string) => void; keys?: boolean }) {
  return q.k === 'c' ? <ChoiceQuiz q={q} onAnswer={onAnswer} keys={keys} /> : <OrderQuiz q={q} onAnswer={onAnswer} keys={keys} />;
}

function ChoiceQuiz({ q, onAnswer, keys }: { q: Extract<GrammarQuiz, { k: 'c' }>; onAnswer: (ok: boolean, chosen: string) => void; keys: boolean }) {
  const order = useMemo(() => shuffled(4), [q]);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [q]);
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    onAnswer(i === q.a, stripMarks(q.o[i]));
  };
  useEffect(() => {
    if (!keys || picked !== null) return;
    const on = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) { e.preventDefault(); e.stopImmediatePropagation(); pick(order[n - 1]); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const [before, after = ''] = q.s.split('＿＿');
  return (
    <div>
      <div className="mb-1 text-xs uppercase tracking-wide text-muted">文法形式 · choose what fits ＿＿</div>
      <div className="text-xl leading-[2.4] sm:text-2xl">
        <Marked text={before} />
        <span className={cx('mx-1 inline-block min-w-14 border-b-2 sm:min-w-20 px-2 text-center align-baseline', picked === null ? 'border-accent' : picked === q.a ? 'border-emerald-500 text-emerald-600 dark:text-emerald-300' : 'border-rose-500 text-emerald-600 dark:text-emerald-300')}>
          {picked !== null ? <Marked text={q.o[q.a]} /> : '　'}
        </span>
        <Marked text={after} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {order.map((i, k) => (
          <button key={i} onClick={() => pick(i)} disabled={picked !== null}
            className={cx('flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-lg transition',
              picked === null ? 'border-line bg-panel2/60 hover:border-accent' : i === q.a ? 'border-emerald-500 bg-emerald-500/15' : i === picked ? 'border-rose-500 bg-rose-500/15' : 'border-line opacity-50')}>
            <span className="w-4 text-xs text-muted">{k + 1}</span><Marked text={q.o[i]} />
          </button>
        ))}
      </div>
      {picked !== null && q.x && <p className="mt-3 text-sm text-muted">💡 {q.x}</p>}
    </div>
  );
}

function OrderQuiz({ q, onAnswer, keys }: { q: Extract<GrammarQuiz, { k: 'o' }>; onAnswer: (ok: boolean, chosen: string) => void; keys: boolean }) {
  const order = useMemo(() => shuffled(4, true), [q]);
  const [slots, setSlots] = useState<number[]>([]);
  useEffect(() => setSlots([]), [q]);
  const done = slots.length === 4;
  const place = (i: number) => {
    if (done || slots.includes(i)) return;
    const next = [...slots, i];
    setSlots(next);
    if (next.length === 4) onAnswer(next[q.star] === q.star, next.map((j) => stripMarks(q.parts[j])).join(' / '));
  };
  useEffect(() => {
    if (!keys || done) return;
    const on = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) { e.preventDefault(); e.stopImmediatePropagation(); place(order[n - 1]); }
      if (e.key === 'Backspace') { e.preventDefault(); setSlots((s) => s.slice(0, -1)); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const fullOk = done && slots.every((s, k) => s === k);
  return (
    <div>
      <div className="mb-1 text-xs uppercase tracking-wide text-muted">★ 並べ替え · tap the pieces in order; the exam only scores the ★ slot</div>
      <div className="text-xl leading-[2.6] sm:text-2xl">
        <Marked text={q.b} />
        {[0, 1, 2, 3].map((k) => {
          const v = slots[k];
          return (
            <button key={k} onClick={() => !done && setSlots(slots.slice(0, k))} disabled={done || v === undefined}
              className={cx('relative mx-1 inline-flex min-w-12 justify-center sm:min-w-16 border-b-2 px-1.5 align-baseline',
                !done ? (k === q.star ? 'border-accent' : 'border-line') : v === k ? 'border-emerald-500' : 'border-rose-500')}>
              {k === q.star && <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-sm text-accent">★</span>}
              {v !== undefined ? <Marked text={q.parts[v]} /> : '　'}
            </button>
          );
        })}
        <Marked text={q.af} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {order.map((i, k) => (
          <button key={i} onClick={() => place(i)} disabled={done || slots.includes(i)}
            className={cx('flex items-center justify-center gap-2 rounded-lg border px-2 py-2.5 text-lg transition', slots.includes(i) ? 'border-line opacity-30' : 'border-line bg-panel2/60 hover:border-accent')}>
            <span className="text-xs text-muted">{k + 1}</span><Marked text={q.parts[i]} />
          </button>
        ))}
      </div>
      {!done && slots.length > 0 && <p className="mt-2 text-xs text-muted">Tap a filled slot (or Backspace) to take pieces back.</p>}
      {done && (
        <div className="mt-3 space-y-1 text-sm">
          <div className={cx('font-medium', slots[q.star] === q.star ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300')}>
            ★ = <Marked text={q.parts[q.star]} /> {slots[q.star] === q.star ? '✓' : '✗'}{!fullOk && slots[q.star] === q.star && <span className="ml-2 font-normal text-muted">(★ right, but the full order differs)</span>}
          </div>
          <div className="text-muted">Correct order: <Marked text={`${q.b}${q.parts.join('')}${q.af}`} className="text-ink" /></div>
          {q.en && <div className="text-muted">{q.en}</div>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- lesson

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

export function GrammarHead({ g, size = 'text-3xl' }: { g: GrammarPoint; size?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2"><LevelBadge l={g.l} /><TierBadge t={g.tier} /></div>
      <h2 className={cx('jp mt-1 font-semibold', size)}>{g.p}</h2>
      <p className="mt-0.5 text-lg text-muted">{g.m}</p>
    </div>
  );
}

const normPat = (s: string) => s.replace(/[〜～\s]|V-|N\s?|Adj-|\(.*?\)/g, '');
function useCompareLink(pattern: string, level: number): GrammarPoint | undefined {
  const grammar = useData((d) => d.grammar);
  return useMemo(() => {
    const k = normPat(pattern);
    if (!k) return undefined;
    const hits = grammar.filter((x) => normPat(x.p).split('/').some((p) => p === k || p.includes(k)));
    return hits.sort((a, b) => Math.abs(a.l - level) - Math.abs(b.l - level))[0];
  }, [grammar, pattern, level]);
}

function CompareRow({ c, g }: { c: [string, string]; g: GrammarPoint }) {
  const other = useCompareLink(c[0], g.l);
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-line bg-panel2/50 px-3 py-2 sm:flex-row sm:gap-3">
      <div className="jp min-w-36 font-medium">{other && other.id !== g.id ? <Link className="text-accent hover:underline" to={`/grammar/${other.id}`}>{c[0]}</Link> : c[0]}</div>
      <div className="text-sm text-muted">{c[1]}</div>
    </div>
  );
}

/** Full lesson for one grammar point: formation, explanation, hook, examples, pitfalls, comparisons. */
export function GrammarLesson({ g, compact = false }: { g: GrammarPoint; compact?: boolean }) {
  const loadGs = useData((d) => d.loadGrammarSentences);
  const gs = useData((d) => d.grammarSentences);
  useEffect(() => { if (!compact && g.corpus?.length) void loadGs(); }, [compact, g.corpus, loadGs]);
  const corpus = (g.corpus ?? []).map((id) => gs?.get(id)).filter(Boolean) as Sentence[];
  const exs = compact ? g.ex.slice(0, 2) : g.ex;
  return (
    <div className="space-y-5">
      <GrammarHead g={g} />
      <Section title="How to build it">
        <ul className="space-y-1">{g.f.map((f, i) => <li key={i} className="jp rounded-md bg-panel2 px-3 py-1.5 font-medium">{f}</li>)}</ul>
      </Section>
      <Section title="What it does"><p className="leading-relaxed">{g.x}</p></Section>
      <div className="rounded-lg border-l-4 border-accent bg-accent/10 px-3 py-2"><span className="text-xs font-semibold uppercase text-accent">Memory hook · </span><span className="jp">{g.h}</span></div>
      {g.n && <Section title="Nuance & register"><p className="text-sm leading-relaxed">{g.n}</p></Section>}
      <Section title={`Examples (${g.ex.length})`}>
        <div className="space-y-2">
          {exs.map((x, i) => (
            <div key={i}>
              <SentenceView s={{ id: -1 - i, j: x.j, e: x.e, t: x.t }} showEnglish={!compact} />
              {x.lit && <div className="ml-3 mt-0.5 text-xs text-muted">literally: {x.lit}</div>}
            </div>
          ))}
        </div>
      </Section>
      {!!g.mis?.length && (
        <Section title="Common mistakes">
          <ul className="space-y-1">{g.mis.map((m, i) => <li key={i} className="jp flex gap-2 text-sm"><span className="text-rose-500">⚠</span><span>{m}</span></li>)}</ul>
        </Section>
      )}
      {!!g.cmp?.length && (
        <Section title="Don't confuse with">
          <div className="space-y-1.5">{g.cmp.map((c, i) => <CompareRow key={i} c={c} g={g} />)}</div>
        </Section>
      )}
      {!compact && corpus.length > 0 && (
        <Section title="More real sentences (Tatoeba): try to read them before showing the translation">
          <div className="space-y-2">{corpus.map((s) => <SentenceView key={s.id} s={s} />)}</div>
        </Section>
      )}
      <div className="space-y-2">
        <MnemonicEditor itemId={grammarItemId(g.id)} track="grammar" level={g.l} />
        <ItemNotes itemId={grammarItemId(g.id)} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- practice runner

export interface PracticeItem { g: GrammarPoint; q: GrammarQuiz }

export function buildPractice(points: GrammarPoint[], max = Infinity, shuffle = true): PracticeItem[] {
  const items = points.flatMap((g) => g.q.map((q) => ({ g, q })));
  if (shuffle) for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  return items.slice(0, max);
}

/** Runs a list of quiz items with instant feedback; wrong answers go to the mistake notebook. */
export function GrammarPractice({ items, onExit, showPoint = true }: { items: PracticeItem[]; onExit?: () => void; showPoint?: boolean }) {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<{ ok: boolean; chosen: string } | null>(null);
  const [log, setLog] = useState<{ it: PracticeItem; ok: boolean; chosen: string }[]>([]);
  const [round, setRound] = useState(0);
  const [list, setList] = useState(items);
  useEffect(() => { setList(items); setI(0); setLog([]); setAnswer(null); }, [items]);
  const cur = list[i];
  const next = () => { setAnswer(null); setI((x) => x + 1); };
  useEffect(() => {
    if (!answer) return;
    const on = (e: KeyboardEvent) => { if (isTyping(e)) return; if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); next(); } };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [answer]);

  const onAnswer = (ok: boolean, chosen: string) => {
    setAnswer({ ok, chosen });
    setLog((l) => [...l, { it: cur, ok, chosen }]);
    if (!ok) void db.mistakes.add({ itemId: grammarItemId(cur.g.id), track: 'grammar', kind: cur.q.k === 'c' ? 'grammar-choice' : 'grammar-order', prompt: quizPrompt(cur.q), chosen, correct: quizAnswer(cur.q), ts: Date.now() });
  };

  if (!list.length) return <p className="text-muted">No quiz items in this selection.</p>;
  if (!cur) {
    const right = log.filter((x) => x.ok).length;
    const wrong = log.filter((x) => !x.ok);
    return (
      <div className="space-y-4">
        <div className="text-center">
          <div className="text-4xl font-semibold">{right} / {log.length}</div>
          <div className="text-muted">{Math.round((right / (log.length || 1)) * 100)}% correct{round > 0 ? ` · retry round ${round}` : ''}</div>
        </div>
        {wrong.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase text-muted">Review these</div>
            {wrong.map((w, k) => (
              <Link key={k} to={`/grammar/${w.it.g.id}`} className="block rounded-lg border border-line px-3 py-2 hover:border-accent">
                <div className="jp font-medium">{w.it.g.p} <span className="text-sm font-normal text-muted">— {w.it.g.m}</span></div>
                <div className="jp text-sm text-muted">{stripMarks(sentenceOf(w.it.q))}</div>
              </Link>
            ))}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {wrong.length > 0 && <Button variant="primary" onClick={() => { setList(wrong.map((w) => w.it)); setI(0); setLog([]); setRound((r) => r + 1); }}>Retry the {wrong.length} I missed</Button>}
          <Button onClick={() => { setList(buildPractice([...new Set(items.map((x) => x.g))], items.length)); setI(0); setLog([]); setRound(0); }}>New shuffle</Button>
          {onExit && <Button variant="ghost" onClick={onExit}>Close</Button>}
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="mb-3 flex items-center gap-3 text-sm text-muted">
        <Progress value={i} max={list.length} className="flex-1" /><span>{i + 1}/{list.length}</span>
        <span className="text-emerald-600">{log.filter((x) => x.ok).length}✓</span><span className="text-rose-600">{log.filter((x) => !x.ok).length}✗</span>
      </div>
      <QuizItem key={`${round}-${i}`} q={cur.q} onAnswer={onAnswer} />
      {answer && (
        <div className="mt-4 space-y-3">
          {showPoint && (
            <Link to={`/grammar/${cur.g.id}`} className="block rounded-lg bg-panel2 px-3 py-2 hover:ring-1 hover:ring-accent">
              <span className="jp font-medium">{cur.g.p}</span> <span className="text-sm text-muted">— {cur.g.m}</span>
              <div className="jp mt-0.5 text-xs text-muted">{cur.g.f[0]}</div>
            </Link>
          )}
          <div className="flex justify-end"><Button variant="primary" onClick={next}>Next <Kbd>Enter</Kbd></Button></div>
        </div>
      )}
    </div>
  );
}
