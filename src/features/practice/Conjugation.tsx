import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as wanakana from 'wanakana';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useData } from '../../data/store';
import type { VocabEntry } from '../../data/types';
import { ADJ_FORMS, FORM_INFO, VERB_FORMS, answerMatches, classLabel, conjugate, distractors, ruleFor, toConjugable, type Conjugable, type Form, type Result } from '../../lang/conjugate';
import { AudioBtn, Furi } from '../../components/jp';
import { Button, Card, PageTitle, Progress, Segmented, cx } from '../../components/ui';
import { answered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { isTyping } from '../../lib/current';
import { useStatusMap } from '../vocab/VocabPages';

// ---------------------------------------------------------------- table (vocab detail pages)

const TABLE_GROUPS: { title: string; forms: Form[] }[] = [
  { title: 'Polite', forms: ['masu', 'masen', 'mashita', 'masendeshita', 'mashou'] },
  { title: 'Plain', forms: ['dict', 'nai', 'ta', 'nakatta'] },
  { title: 'て-form family', forms: ['te', 'naide', 'nakute', 'tai'] },
  { title: 'Conditionals', forms: ['ba', 'nakereba', 'tara'] },
  { title: 'Will, commands', forms: ['volitional', 'imperative', 'prohibitive'] },
  { title: 'Voice', forms: ['potential', 'passive', 'causative', 'caus-passive'] },
  { title: 'Adjective forms', forms: ['a-plain', 'a-polite', 'a-attr', 'a-neg', 'a-past', 'a-past-neg', 'a-te', 'a-adv', 'a-naru', 'a-ba', 'a-sou'] },
];

/** Full conjugation table for a verb/adjective; renders nothing for other words. */
export function ConjugationTable({ v }: { v: VocabEntry }) {
  const c = useMemo(() => toConjugable(v, { suruNouns: true }), [v]);
  if (!c) return null;
  const isSuruNoun = !!v.p?.includes('vs') && !v.p.some((p) => /^v[15k]|vs-i|vs-s/.test(p)) && !v.p.some((p) => p.startsWith('adj'));
  const head = c.cls.k === 'i-adj' || c.cls.k === 'na-adj' ? ['a-neg', 'a-past', 'a-te', 'a-adv'] as Form[] : ['masu', 'nai', 'ta', 'te'] as Form[];
  return (
    <Card title={<span>活用 Conjugation <span className="text-xs font-normal text-muted">· {classLabel(c.cls)}{isSuruNoun && ' (as ' + c.base.w + ')'}</span></span>}
      right={<Link to={`/practice/conjugation?w=${encodeURIComponent(v.id)}`} className="text-sm text-accent hover:underline">Drill this word →</Link>}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {head.map((f) => <FormCell key={f} c={c} f={f} />)}
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm text-accent">All forms</summary>
        <div className="mt-2 space-y-3">
          {TABLE_GROUPS.map((g) => {
            const cells = g.forms.filter((f) => conjugate(c, f));
            if (!cells.length) return null;
            return (
              <div key={g.title}>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{cells.map((f) => <FormCell key={f} c={c} f={f} />)}</div>
              </div>
            );
          })}
        </div>
      </details>
    </Card>
  );
}

function FormCell({ c, f }: { c: Conjugable; f: Form }) {
  const res = conjugate(c, f);
  if (!res) return null;
  return (
    <div className="rounded-lg bg-panel2 px-2 py-1.5" title={ruleFor(c.cls, f)}>
      <div className="text-[11px] text-muted"><span className="jp">{FORM_INFO[f].jp}</span> · {FORM_INFO[f].en}</div>
      <Furi w={res.w} r={res.r} mode="always" className="text-lg" />
      {res.alt?.map((a) => <div key={a.w} className="jp text-xs text-muted">also {a.w}</div>)}
    </div>
  );
}

// ---------------------------------------------------------------- drill

type Kind = 'verb' | 'adj' | 'both';
const PRESETS: { id: string; label: string; forms: Form[]; kind?: Kind; hint: string }[] = [
  { id: 'n5', label: 'N5 core', forms: ['masu', 'masen', 'mashita', 'masendeshita', 'nai', 'ta', 'nakatta', 'te', 'tai', 'mashou', 'naide'], kind: 'verb', hint: 'ます / ない / た / て. These must be instant.' },
  { id: 'te', label: 'て / た only', forms: ['te', 'ta'], kind: 'verb', hint: 'The sound-change rules (って / んで / いて / いで / して).' },
  { id: 'n4', label: 'N4 forms', forms: ['potential', 'volitional', 'imperative', 'prohibitive', 'ba', 'nakereba', 'tara', 'nakute'], kind: 'verb', hint: 'Potential, volitional, commands and conditionals.' },
  { id: 'voice', label: 'Voice', forms: ['potential', 'passive', 'causative', 'caus-passive'], kind: 'verb', hint: 'The JLPT\'s favourite trap: られる vs させる vs させられる.' },
  { id: 'adj', label: 'Adjectives', forms: ['a-neg', 'a-past', 'a-past-neg', 'a-te', 'a-adv', 'a-ba', 'a-sou', 'a-naru', 'a-attr'], kind: 'adj', hint: 'い vs な adjectives, including いい → よくない.' },
  { id: 'all', label: 'Everything', forms: [...VERB_FORMS.filter((f) => f !== 'dict'), ...ADJ_FORMS.filter((f) => f !== 'a-plain' && f !== 'a-polite')], kind: 'both', hint: 'Mixed, exam-style.' },
  { id: 'weak', label: 'My weak forms', forms: [], kind: 'both', hint: 'The forms you get wrong most often (from your history).' },
];

type Stats = Partial<Record<Form, [number, number]>>; // [correct, attempts]
const STATS_KEY = 'conjStats';

interface Q { c: Conjugable; f: Form; ans: Result; opts?: string[] }

function pickWeighted<T>(arr: T[]): T {
  // bias towards the front (higher-frequency words) without ignoring the tail
  const i = Math.floor(Math.pow(Math.random(), 1.8) * arr.length);
  return arr[Math.min(i, arr.length - 1)];
}

export function ConjugationDrill() {
  const vocab = useData((d) => d.vocab);
  const vocabById = useData((d) => d.vocabById);
  const sm = useStatusMap('vocab');
  const [params, setParams] = useSearchParams();
  const only = params.get('w');
  const preset = params.get('preset') ?? 'n5';
  const level = Number(params.get('l') ?? 0);
  const mode = (params.get('mode') ?? 'type') as 'type' | 'choose';
  const started = params.get('set') === 'started';
  const total = Number(params.get('n') ?? 20);
  const stats = useLiveQuery(async () => ((await db.settings.get(STATS_KEY))?.value ?? {}) as Stats, [], {} as Stats);

  const P = PRESETS.find((p) => p.id === preset) ?? PRESETS[0];
  const forms: Form[] = useMemo(() => {
    if (P.id !== 'weak') return P.forms;
    const scored = [...VERB_FORMS, ...ADJ_FORMS].filter((f) => f !== 'dict' && f !== 'a-plain' && f !== 'a-polite')
      .map((f) => { const [ok, n] = stats[f] ?? [0, 0]; return { f, acc: n ? ok / n : 0.5, n }; })
      .sort((a, b) => a.acc - b.acc || a.n - b.n);
    return scored.slice(0, 6).map((x) => x.f);
  }, [P, stats]);

  const pool = useMemo(() => {
    if (only) { const v = vocabById.get(only); const c = v && toConjugable(v, { suruNouns: true }); return c ? [c] : []; }
    const kinds = new Set(forms.map((f) => (FORM_INFO[f].verb ? 'verb' : 'adj')));
    return [...vocab].sort((a, b) => b.l - a.l || a.rank - b.rank)
      .filter((v) => (!level || v.l === level) && (!started || (sm && !['new', 'unknown'].includes(sm.status(v.id)))))
      .map((v) => toConjugable(v))
      .filter((c): c is Conjugable => !!c && kinds.has(c.cls.k === 'i-adj' || c.cls.k === 'na-adj' ? 'adj' : 'verb'));
  }, [vocab, vocabById, only, level, started, sm, forms]);

  const [run, setRun] = useState(0);
  const [q, setQ] = useState<Q | null>(null);
  const [val, setVal] = useState('');
  const [verdict, setVerdict] = useState<null | { ok: boolean; given: string }>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const [misses, setMisses] = useState<Q[]>([]);
  const [retry, setRetry] = useState<Q[] | null>(null);
  const recent = useRef<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const makeQ = useCallback((): Q | null => {
    if (retry?.length) return retry[0];
    if (!pool.length || !forms.length) return null;
    for (let tries = 0; tries < 60; tries++) {
      const c = only ? pool[0] : pickWeighted(pool);
      const f = forms[Math.floor(Math.random() * forms.length)];
      const ans = conjugate(c, f);
      if (!ans) continue;
      const key = c.id + f;
      if (recent.current.includes(key) && tries < 50) continue;
      recent.current = [...recent.current.slice(-12), key];
      const opts = mode === 'choose' ? [ans.r, ...distractors(c, f)].sort(() => Math.random() - 0.5) : undefined;
      return { c, f, ans, opts };
    }
    return null;
  }, [pool, forms, only, mode, retry]);

  // new question set whenever settings change
  useEffect(() => { setScore({ ok: 0, n: 0 }); setMisses([]); setRetry(null); setVerdict(null); setVal(''); recent.current = []; }, [preset, level, mode, started, only, total, run]);
  useEffect(() => { if (!verdict) setQ(makeQ()); }, [preset, level, mode, started, only, run, pool.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // the last answer's feedback stays up until Next
  const done = !verdict && (score.n >= (retry ? Infinity : total) || (retry !== null && retry.length === 0));

  const answer = useCallback((given: string) => {
    if (!q || verdict) return;
    const ok = answerMatches(given, q.ans, (s) => wanakana.toHiragana(s, { passRomaji: false }));
    setVerdict({ ok, given });
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 }));
    answered('conj', ok);
    if (!ok) {
      setMisses((m) => [...m, q]);
      void db.mistakes.add({ itemId: q.c.id, track: 'vocab', kind: 'conjugation', prompt: `${q.c.base.w} → ${FORM_INFO[q.f].jp}`, chosen: given || '(blank)', correct: q.ans.w, ts: Date.now() });
    }
    void (async () => {
      const cur = ((await db.settings.get(STATS_KEY))?.value ?? {}) as Stats;
      const [a, n] = cur[q.f] ?? [0, 0];
      await db.settings.put({ key: STATS_KEY, value: { ...cur, [q.f]: [a + (ok ? 1 : 0), n + 1] } });
    })();
  }, [q, verdict]);

  const next = useCallback(() => {
    if (retry) setRetry((r) => (r ? r.slice(1) : r));
    setVerdict(null); setVal('');
    setTimeout(() => { setQ(makeQ()); inputRef.current?.focus(); }, 0);
  }, [makeQ, retry]);
  // makeQ reads `retry` from the closure; after slicing, compute the next one from the updated state
  useEffect(() => { if (retry && !verdict) setQ(retry[0] ?? null); }, [retry]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (verdict && e.key === 'Enter') { e.preventDefault(); next(); return; }
      if (!verdict && q?.opts && /^[1-4]$/.test(e.key) && !isTyping(e)) { e.preventDefault(); answer(q.opts[Number(e.key) - 1]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [verdict, q, next, answer]);

  const upd = (k: string, v: string | null) => { const p = new URLSearchParams(params); if (v === null) p.delete(k); else p.set(k, v); setParams(p, { replace: true }); };
  const onlyWord = only ? vocabById.get(only) : undefined;
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="Type the form (romaji turns into kana, or use a Japanese keyboard) or pick from 4. Wrong answers come with the rule and go to your mistake notebook.">活用ドリル Conjugation drill</PageTitle>
      <Card>
        {onlyWord ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">Drilling every form of <Furi w={onlyWord.w} r={onlyWord.r} mode="always" className="text-lg" /> <Button size="sm" onClick={() => upd('w', null)}>Back to all words</Button></div>
        ) : (
          <div className="space-y-2">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
              {PRESETS.map((p) => (
                <button key={p.id} onClick={() => upd('preset', p.id)} className={cx('shrink-0 rounded-lg border px-3 py-1.5 text-sm', preset === p.id ? 'border-accent bg-accent/10 font-semibold' : 'border-line hover:bg-panel2')}>{p.label}</button>
              ))}
            </div>
            <div className="text-xs text-muted">{P.hint} {P.id === 'weak' && <>Now drilling: <span className="jp">{forms.map((f) => FORM_INFO[f].jp).join('・')}</span></>}</div>
            <details open={wide} className="group">
            <summary className="cursor-pointer text-sm text-accent sm:hidden">Options: {level ? `N${level}` : 'N5–N3'} · {mode === 'type' ? 'type' : 'choose'} · {total > 1000 ? '∞' : total}{started ? ' · started words' : ''}</summary>
            <div className="mt-2 flex flex-wrap items-center gap-2 sm:mt-0">
              <Segmented value={level} onChange={(v) => upd('l', String(v))} options={[{ value: 0, label: 'N5–N3' }, { value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
              <Segmented value={mode} onChange={(v) => upd('mode', v)} options={[{ value: 'type', label: 'Type' }, { value: 'choose', label: 'Choose' }]} />
              <Segmented value={started ? 'started' : 'all'} onChange={(v) => upd('set', v === 'all' ? null : v)} options={[{ value: 'all', label: 'All words' }, { value: 'started', label: 'Words I\'ve started' }]} />
              <Segmented value={total} onChange={(v) => upd('n', String(v))} options={[{ value: 20, label: '20' }, { value: 50, label: '50' }, { value: 100000, label: '∞' }]} />
            </div>
            </details>
            <div className="text-xs text-muted">{pool.length} words in the pool</div>
          </div>
        )}
      </Card>

      <Card>
        {!q && !done && <p className="text-muted">No words match. Try "All words" or another level.</p>}
        {q && !done && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-muted">
              <span>{retry ? `Retrying misses · ${retry.length} left` : total < 100000 ? `${score.n + (verdict ? 0 : 1)} / ${total}` : `${score.n} answered`}</span>
              <span>{score.ok}/{score.n} correct</span>
            </div>
            {!retry && total < 100000 && <Progress value={score.n} max={total} />}
            <div className="text-center">
              <div className="mb-1 text-sm text-muted">Make the <span className="jp font-semibold text-ink">{FORM_INFO[q.f].jp}</span> · {FORM_INFO[q.f].en} · of</div>
              <Furi w={q.c.base.w} r={q.c.base.r} mode="always" className="text-5xl font-semibold" />
              <div className="mt-1 text-sm text-muted">{q.c.meaning}</div>
            </div>
            {mode === 'type' ? (
              <div className="flex flex-col items-center gap-2">
                <input ref={inputRef} autoFocus value={val} disabled={!!verdict} onChange={(e) => setVal(wanakana.toHiragana(e.target.value, { IMEMode: true }))}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !verdict) { e.preventDefault(); e.stopPropagation(); answer(val); } }}
                  placeholder="type it (romaji → かな)" autoComplete="off" autoCapitalize="off" spellCheck={false} lang="ja"
                  className={cx('jp w-full max-w-sm rounded-xl border bg-panel2 px-4 py-3 text-center text-2xl outline-none focus:border-accent', verdict ? (verdict.ok ? 'border-emerald-500' : 'border-rose-500') : 'border-line')} />
                {!verdict && <div className="flex gap-2"><Button variant="primary" onClick={() => answer(val)}>Check</Button><Button onClick={() => answer('')}>I don't know</Button></div>}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {q.opts!.map((o, i) => {
                  const isRight = o === q.ans.r, picked = verdict?.given === o;
                  return (
                    <button key={o} disabled={!!verdict} onClick={() => answer(o)}
                      className={cx('jp flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-xl', !verdict && 'border-line hover:bg-panel2',
                        verdict && isRight && 'border-emerald-500 bg-emerald-500/10', verdict && picked && !isRight && 'border-rose-500 bg-rose-500/10', verdict && !isRight && !picked && 'border-line opacity-60')}>
                      <span className="text-xs text-muted">{i + 1}</span>{o}
                    </button>
                  );
                })}
              </div>
            )}
            {verdict && (
              <div className={cx('rounded-xl p-3', verdict.ok ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={cx('font-semibold', verdict.ok ? 'text-emerald-600' : 'text-rose-600')}>{verdict.ok ? 'Correct ✓' : 'Not quite'}</span>
                  <Furi w={q.ans.w} r={q.ans.r} mode="always" className="text-3xl" />
                  <AudioBtn w={q.ans.w} r={q.ans.r} />
                  {q.ans.alt?.map((a) => <span key={a.w} className="jp text-sm text-muted">also OK: {a.w}</span>)}
                </div>
                {!verdict.ok && verdict.given && <div className="jp mt-1 text-sm text-muted">You wrote: {verdict.given}</div>}
                <div className="mt-2 text-sm"><span className="text-muted">{classLabel(q.c.cls)}:</span> {ruleFor(q.c.cls, q.f)}</div>
                {q.ans.note && <div className="mt-1 text-sm text-amber-700 dark:text-amber-400">⚑ {q.ans.note}</div>}
                <div className="mt-3 flex items-center gap-2"><Button variant="primary" onClick={next}>Next ↵</Button><Link to={`/vocab/${q.c.id}`} target="_blank" className="text-sm text-accent hover:underline">Word page ↗</Link></div>
              </div>
            )}
          </div>
        )}
        {done && (
          <div className="space-y-3 text-center">
            <div className="jp text-3xl">おつかれさま！</div>
            <div className="text-lg">{score.ok}/{score.n} correct ({score.n ? Math.round((score.ok / score.n) * 100) : 0}%)</div>
            {score.n >= 5 && <Loot />}
            {misses.length > 0 && (
              <div className="mx-auto max-w-md text-left">
                <div className="mb-1 text-sm font-semibold text-muted">Missed</div>
                <ul className="space-y-1">{misses.map((m, i) => <li key={i} className="jp flex justify-between rounded bg-panel2 px-2 py-1 text-sm"><span>{m.c.base.w} → {FORM_INFO[m.f].jp}</span><span className="font-semibold">{m.ans.w}</span></li>)}</ul>
              </div>
            )}
            <div className="flex justify-center gap-2">
              {misses.length > 0 && <Button variant="primary" onClick={() => { const r = [...misses]; setScore({ ok: 0, n: 0 }); setMisses([]); setVerdict(null); setRetry(r); setQ(r[0]); }}>Retry the {misses.length} missed</Button>}
              <Button onClick={() => setRun((r) => r + 1)}>New set</Button>
            </div>
          </div>
        )}
      </Card>
      <FormAccuracy stats={stats} />
    </div>
  );
}

function FormAccuracy({ stats }: { stats: Stats }) {
  const rows = Object.entries(stats).filter(([, v]) => v && v[1] > 0) as [Form, [number, number]][];
  if (!rows.length) return null;
  rows.sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  return (
    <Card title="Your accuracy by form">
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {rows.map(([f, [ok, n]]) => {
          const pct = Math.round((ok / n) * 100);
          return (
            <div key={f} className="flex items-center gap-2 text-sm">
              <span className="jp w-28 shrink-0">{FORM_INFO[f]?.jp ?? f}</span>
              <Progress value={ok} max={n} className="flex-1" color={pct >= 85 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-rose-500'} />
              <span className="w-16 text-right text-xs text-muted">{pct}% · {n}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
