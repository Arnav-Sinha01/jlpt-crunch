import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type MistakeRow } from '../../db/db';
import { itemHref, itemLabel, kanjiItemId, useData } from '../../data/store';
import { dayKey, fmtDay } from '../../lib/dates';
import { isTyping } from '../../lib/current';
import { buildKanjiPairQ, buildWordPairQ, collectPairs, kanjiMeanings, TRAP_INFO, trapOf, type Pair, type PairQ, type Trap } from '../../quiz/pairs';
import type { MondaiData } from '../../quiz/vocabMondai';
import { AudioBtn, Furi } from '../../components/jp';
import { Badge, Button, Card, Empty, LinkButton, PageTitle, Progress, Segmented, cx } from '../../components/ui';
import { answered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { Toks } from '../practice/VocabMondai';

const KIND_LABEL: Record<string, string> = {
  review: 'SRS review', conjugation: '活用 conjugation', 'mondai-yomi': '漢字読み', 'mondai-hyouki': '表記', 'mondai-bunmyaku': '文脈規定', 'mondai-iikae': '言い換え', 'mondai-youhou': '用法',
  'grammar-choice': '文法形式', 'grammar-order': '★ order', 'kana-speed': 'kana speed', 'pair-word': 'pair drill', 'pair-kanji': 'pair drill', anatomy: 'anatomy check', 'quiz-kana': 'kana quiz', 'quiz-meaning': 'word → meaning', 'quiz-word': 'meaning → word', 'quiz-reading': 'reading (typed)', 'quiz-listen': 'listening quiz', 'quiz-kanji': 'meaning → kanji', 'quiz-kanji-meaning': 'kanji → meaning', 'quiz-kanji-reading': 'kanji reading', 'quiz-build': 'sentence building',
  'reading-short': '読解 短文', 'reading-mid': '読解 中文', 'reading-long': '読解 長文', 'reading-info': '情報検索',
  bunsho: '文章の文法',
  'listening-kadai': '聴解 課題理解', 'listening-point': '聴解 ポイント理解', 'listening-gaiyo': '聴解 概要理解', 'listening-hatsuwa': '聴解 発話表現', 'listening-sokuji': '聴解 即時応答',
};
const PAIR_STATS = 'pairStats';
type PairStats = Record<string, { ok: number; n: number; streak: number }>;
/** right this many times in a row in the pair drill = mastered */
const MASTERED = 3;

type Period = 'today' | 'week' | 'all';
const inPeriod = (ts: number, p: Period) => p === 'all' || (p === 'today' ? dayKey(ts) === dayKey() : Date.now() - ts < 7 * 864e5);

interface Group { itemId: string; track: string; rows: MistakeRow[]; last: number; fixed: boolean }

export function MistakesPage() {
  const ready = useData((d) => d.ready);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'pairs' ? 'pairs' : 'notebook';
  const rows = useLiveQuery(() => db.mistakes.toArray(), [], [] as MistakeRow[]);
  const pairStats = useLiveQuery(async () => ((await db.settings.get(PAIR_STATS))?.value ?? {}) as PairStats, [], {} as PairStats);
  const pairs = useMemo(() => collectPairs(rows), [rows]);
  const openPairs = pairs.filter((p) => (pairStats[p.key]?.streak ?? 0) < MASTERED);
  const open = new Set(rows.filter((r) => !r.resolved).map((r) => r.itemId));
  const today = rows.filter((r) => inPeriod(r.ts, 'today')).length;
  const week = rows.filter((r) => inPeriod(r.ts, 'week')).length;
  const setTab = (t: string) => { const p = new URLSearchParams(params); if (t === 'notebook') p.delete('tab'); else p.set('tab', t); setParams(p, { replace: true }); };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageTitle sub="Every wrong answer from reviews, drills and quizzes lands here, so you can see your patterns and fix them before the exam.">間違いノート Mistake notebook</PageTitle>
      <div className="grid grid-cols-3 gap-3">
        <Stat n={open.size} label="items to fix" />
        <Stat n={today} label="mistakes today" />
        <Stat n={openPairs.length} label="confusion pairs" />
      </div>
      <Card title="Re-drill">
        <div className="flex flex-wrap gap-2">
          <LinkButton to="/practice/vocab?set=weak&l=0" variant="primary">Vocab questions on missed words</LinkButton>
          <LinkButton to="/grammar/practice?l=0&set=missed">Grammar on missed points</LinkButton>
          <LinkButton to="/practice/conjugation?preset=weak">Your weakest conjugations</LinkButton>
          {openPairs.length > 0 && <LinkButton to="/mistakes/drill">Confusion pair drill ({openPairs.length})</LinkButton>}
        </div>
        <p className="mt-2 text-xs text-muted">{week} mistakes in the last 7 days. Mark an item fixed once you've drilled it and it stops coming up in the "missed" sets.</p>
      </Card>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'notebook', label: 'Notebook' }, { value: 'pairs', label: `Confusions (${pairs.length})` }]} />
      {!ready ? <p className="text-muted">Loading…</p> : tab === 'notebook' ? <Notebook rows={rows} /> : <Pairs pairs={pairs} stats={pairStats} />}
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return <div className="rounded-2xl border border-line bg-panel p-3 text-center"><div className="text-2xl font-semibold">{n}</div><div className="text-xs text-muted">{label}</div></div>;
}

function Notebook({ rows }: { rows: MistakeRow[] }) {
  // lesson titles for anatomy checks (subscribing re-renders once they arrive)
  const anatomy = useData((d) => d.anatomy);
  const reading = useData((d) => d.reading);
  useEffect(() => { if (!anatomy && rows.some((r) => r.itemId.startsWith('a:'))) void useData.getState().loadAnatomy(); }, [anatomy, rows]);
  useEffect(() => { if (!reading && rows.some((r) => r.itemId.startsWith('r:'))) void useData.getState().loadReading(); }, [reading, rows]);
  const [track, setTrack] = useState('all');
  const [period, setPeriod] = useState<Period>('all');
  const [showFixed, setShowFixed] = useState(false);
  const [limit, setLimit] = useState(40);
  const shown = rows.filter((r) => (track === 'all' || r.track === track) && inPeriod(r.ts, period));
  const traps = useMemo(() => {
    const c = new Map<Trap, number>();
    for (const r of shown) { const t = trapOf(r.kind, r.why); if (t) c.set(t, (c.get(t) ?? 0) + 1); }
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [shown]);
  const groups = useMemo(() => {
    const m = new Map<string, Group>();
    for (const r of shown) {
      const g = m.get(r.itemId) ?? { itemId: r.itemId, track: r.track, rows: [], last: 0, fixed: true };
      g.rows.push(r); g.last = Math.max(g.last, r.ts); if (!r.resolved) g.fixed = false;
      m.set(r.itemId, g);
    }
    return [...m.values()].filter((g) => showFixed || !g.fixed).sort((a, b) => b.rows.length - a.rows.length || b.last - a.last);
  }, [shown, showFixed]);
  const setFixed = (id: string, fixed: boolean) => db.mistakes.where('itemId').equals(id).modify(fixed ? { resolved: 1 } : { resolved: undefined });

  if (!rows.length) return <Empty>No mistakes yet. Wrong answers from reviews, drills and quizzes are collected here automatically.</Empty>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={track} onChange={setTrack} options={[{ value: 'all', label: 'All' }, { value: 'vocab', label: 'Vocab' }, { value: 'kanji', label: 'Kanji' }, { value: 'grammar', label: 'Grammar' }, { value: 'reading', label: 'Reading' }, { value: 'listening', label: 'Listening' }, { value: 'kana', label: 'Kana' }]} />
        <Segmented value={period} onChange={setPeriod} options={[{ value: 'today', label: 'Today' }, { value: 'week', label: '7 days' }, { value: 'all', label: 'All time' }]} />
        <label className="flex items-center gap-1.5 text-sm text-muted"><input type="checkbox" checked={showFixed} onChange={(e) => setShowFixed(e.target.checked)} /> show fixed</label>
      </div>

      {traps.length > 0 && (
        <Card title="Traps you fall for (文字・語彙 questions)">
          <div className="space-y-2">
            {traps.map(([t, n]) => (
              <details key={t} className="group">
                <summary className="flex cursor-pointer items-center gap-3 text-sm">
                  <span className="w-56 shrink-0 sm:w-72">{TRAP_INFO[t].label}</span>
                  <Progress value={n} max={traps[0][1]} className="flex-1" />
                  <span className="w-8 text-right tabular-nums text-muted">{n}</span>
                </summary>
                <p className="mt-1 rounded-lg bg-panel2 p-2 text-sm">{TRAP_INFO[t].tip}</p>
              </details>
            ))}
          </div>
        </Card>
      )}

      {!groups.length && <Empty>Nothing here for this filter{showFixed ? '' : ' (fixed items are hidden)'}.</Empty>}
      <div className="space-y-2">
        {groups.slice(0, limit).map((g) => {
          const latest = [...g.rows].sort((a, b) => b.ts - a.ts);
          const kinds = [...new Set(g.rows.map((r) => KIND_LABEL[r.kind] ?? r.kind))];
          return (
            <div key={g.itemId} className={cx('rounded-2xl border border-line bg-panel p-3', g.fixed && 'opacity-60')}>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={itemHref(g.itemId)} className="jp text-lg font-semibold hover:text-accent">{itemLabel(g.itemId)}</Link>
                <Badge>{g.track}</Badge>
                <span className={cx('text-sm font-semibold', g.rows.length >= 3 ? 'text-rose-600' : 'text-muted')}>×{g.rows.length}</span>
                <span className="text-xs text-muted">{kinds.join(' · ')} · last {fmtDay(dayKey(g.last))}</span>
                <span className="flex-1" />
                <Button size="sm" onClick={() => void setFixed(g.itemId, !g.fixed)}>{g.fixed ? 'Unmark' : 'Fixed ✓'}</Button>
              </div>
              <ul className="mt-2 space-y-1">
                {latest.slice(0, 2).map((r) => (
                  <li key={r.id} className="rounded-lg bg-panel2/60 px-2 py-1 text-sm">
                    <div className="jp">{r.prompt}</div>
                    <div className="flex flex-wrap gap-x-4 text-xs">
                      <span>you: <span className="jp font-semibold text-rose-600">{r.chosen}</span></span>
                      <span>answer: <span className="jp font-semibold text-emerald-600">{r.correct}</span></span>
                      {r.why && <span className="text-muted">{r.why}</span>}
                    </div>
                  </li>
                ))}
                {latest.length > 2 && <li className="text-xs text-muted">+{latest.length - 2} earlier</li>}
              </ul>
            </div>
          );
        })}
      </div>
      {groups.length > limit && <div className="text-center"><Button onClick={() => setLimit((l) => l + 40)}>Show more ({groups.length - limit})</Button></div>}
    </div>
  );
}

function Pairs({ pairs, stats }: { pairs: Pair[]; stats: PairStats }) {
  const byId = useData((d) => d.vocabById);
  const kanjiByChar = useData((d) => d.kanjiByChar);
  if (!pairs.length) return <Empty>No confusion pairs yet. When you pick one real word or kanji instead of another in a vocab question, the two are paired here so you can learn to tell them apart.</Empty>;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted">Pairs you've mixed up, most often first. A pair counts as mastered after {MASTERED} right in a row in the drill.</p>
        <LinkButton to="/mistakes/drill" variant="primary">Drill all</LinkButton>
      </div>
      {pairs.map((p) => {
        const st = stats[p.key];
        const mastered = (st?.streak ?? 0) >= MASTERED;
        return (
          <div key={p.key} className={cx('rounded-2xl border border-line bg-panel p-3', mastered && 'opacity-60')}>
            <div className="grid grid-cols-2 gap-3">
              {[p.a, p.b].map((x) => {
                if (p.kind === 'kanji') {
                  const k = kanjiByChar.get(x);
                  return (
                    <Link key={x} to={itemHref(kanjiItemId(x))} className="rounded-xl bg-panel2/60 p-2 hover:bg-panel2">
                      <div className="jp text-4xl">{x}</div>
                      <div className="text-sm">{k && kanjiMeanings(k).join(', ')}</div>
                      <div className="jp text-xs text-muted">{k?.on.slice(0, 2).join('・')} {k?.kun.slice(0, 2).join('・')}</div>
                    </Link>
                  );
                }
                const v = byId.get(x);
                if (!v) return <div key={x} />;
                return (
                  <div key={x} className="rounded-xl bg-panel2/60 p-2">
                    <div className="flex items-center gap-2"><Link to={`/vocab/${v.id}`} className="hover:text-accent"><Furi w={v.w} r={v.r} mode="always" className="text-2xl" /></Link><AudioBtn w={v.w} r={v.r} /></div>
                    <div className="text-sm">{v.m}</div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="font-semibold text-rose-600">confused ×{p.n}</span>
              {st && <span>drill: {st.ok}/{st.n} right · streak {st.streak}{mastered ? ' · mastered ✓' : ''}</span>}
              <span className="flex-1" />
              <Link to={`/mistakes/drill?pair=${encodeURIComponent(p.key)}`} className="text-sm text-accent hover:underline">Drill this pair →</Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- pair drill

export function PairDrill() {
  const vocab = useData((d) => d.vocab);
  const byId = useData((d) => d.vocabById);
  const kanjiByChar = useData((d) => d.kanjiByChar);
  const sentences = useData((d) => d.sentences);
  const loadSentences = useData((d) => d.loadSentences);
  useEffect(() => { void loadSentences(); }, [loadSentences]);
  const [params] = useSearchParams();
  const only = params.get('pair');
  const rows = useLiveQuery(() => db.mistakes.toArray(), [], undefined as MistakeRow[] | undefined);
  const stats = useLiveQuery(async () => ((await db.settings.get(PAIR_STATS))?.value ?? {}) as PairStats, [], undefined as PairStats | undefined);
  const total = 20;

  const [run, setRun] = useState(0);
  // the pair set is fixed for a run so mastering a pair mid-run doesn't reshuffle it
  const pairs = useMemo(() => {
    if (!rows || !stats) return null;
    const all = collectPairs(rows);
    if (only) return all.filter((p) => p.key === only);
    const open = all.filter((p) => (stats[p.key]?.streak ?? 0) < MASTERED);
    return open.length ? open : all;
  }, [!!rows, !!stats, only, run]); // eslint-disable-line react-hooks/exhaustive-deps

  const data: MondaiData | null = useMemo(() => (sentences ? { vocab, kanjiByChar, sentences, byReading: new Map(), studyKanjiByOn: new Map() } : null), [vocab, kanjiByChar, sentences]);
  const [q, setQ] = useState<PairQ | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const last = useRef('');

  const makeQ = useCallback((): PairQ | null => {
    if (!pairs?.length || !data) return null;
    // most-confused and least-mastered pairs come up more often
    const w = pairs.map((p) => p.n / (1 + (stats?.[p.key]?.streak ?? 0)));
    for (let tries = 0; tries < 20; tries++) {
      let x = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < pairs.length - 1 && (x -= w[i]) > 0) i++;
      const p = pairs[i];
      if (p.key === last.current && pairs.length > 1 && tries < 10) continue;
      const pq = p.kind === 'word' ? buildWordPairQ(p, data, byId) : buildKanjiPairQ(p, kanjiByChar, byId);
      if (pq) { last.current = p.key; return pq; }
    }
    return null;
  }, [pairs, data, stats, byId, kanjiByChar]);

  useEffect(() => { setScore({ ok: 0, n: 0 }); setPicked(null); last.current = ''; setQ(makeQ()); }, [run, !!data, pairs?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = picked === null && score.n >= total;

  const answer = useCallback((i: number) => {
    if (!q || picked !== null) return;
    const ok = i === q.answer;
    setPicked(i);
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 }));
    answered('pair', ok);
    const right = q.options[q.answer], wrong = q.options[1 - q.answer];
    if (!ok) {
      const prompt = q.prompt === 'kanji' ? `${q.word!.pre}（　）${q.word!.post}（${q.word!.r}）` : q.prompt === 'meaning' ? q.meaning! : q.before.map((t) => t[0]).join('') + '（　）' + q.after.map((t) => t[0]).join('');
      void db.mistakes.add(q.pair.kind === 'kanji'
        ? { itemId: kanjiItemId(right.id), track: 'kanji', kind: 'pair-kanji', prompt, chosen: wrong.text, correct: right.text, kanjiPair: [right.id, wrong.id], ts: Date.now() }
        : { itemId: right.id, track: 'vocab', kind: 'pair-word', prompt, chosen: wrong.text, correct: right.text, chosenId: wrong.id, ts: Date.now() });
    }
    void (async () => {
      const cur = ((await db.settings.get(PAIR_STATS))?.value ?? {}) as PairStats;
      const s = cur[q.pair.key] ?? { ok: 0, n: 0, streak: 0 };
      await db.settings.put({ key: PAIR_STATS, value: { ...cur, [q.pair.key]: { ok: s.ok + (ok ? 1 : 0), n: s.n + 1, streak: ok ? s.streak + 1 : 0 } } });
    })();
  }, [q, picked]);

  const next = useCallback(() => { setPicked(null); setQ(score.n >= total ? null : makeQ()); }, [makeQ, score.n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      if (picked !== null && e.key === 'Enter') { e.preventDefault(); next(); return; }
      if (picked === null && q && /^[12]$/.test(e.key)) { e.preventDefault(); answer(Number(e.key) - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked, q, next, answer]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle sub="Two options, the pair you mixed up. You get the word in a sentence, or a word with the kanji blanked out. Keys 1/2, Enter for next." right={<Link to="/mistakes?tab=pairs" className="text-sm text-accent">all pairs →</Link>}>Confusion pair drill</PageTitle>
      <Card>
        {(!pairs || !data) && <p className="text-muted">Loading…</p>}
        {pairs && data && !pairs.length && <Empty>No confusion pairs yet. They come from vocab questions where you picked a real word or kanji instead of another.</Empty>}
        {pairs && data && pairs.length > 0 && !q && !done && <p className="text-muted">Couldn't build a question for {only ? 'this pair' : 'these pairs'}.</p>}
        {q && !done && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-muted"><span>{score.n + (picked === null ? 1 : 0)} / {total}</span><span>{score.ok}/{score.n} correct</span></div>
            <Progress value={score.n} max={total} />
            {q.prompt === 'sentence' && (
              <div className="jp rounded-xl bg-panel2/60 px-4 py-4 text-xl leading-[2.3] sm:text-2xl">
                <Toks t={q.before} exam={false} />
                {picked === null ? <span className="mx-1 inline-block min-w-[4em] border-b-2 border-ink text-center text-muted">（　　）</span>
                  : <span className="mx-1 rounded bg-emerald-500/15 px-1">{q.options[q.answer].text}</span>}
                <Toks t={q.after} exam={false} />
              </div>
            )}
            {q.prompt === 'kanji' && q.word && (
              <div className="rounded-xl bg-panel2/60 px-4 py-5 text-center">
                <div className="jp text-4xl">{q.word.pre}<span className={cx('mx-1 inline-block min-w-[1.2em] border-b-2', picked === null ? 'border-ink text-transparent' : 'border-emerald-500 text-emerald-600')}>{picked === null ? '口' : q.options[q.answer].text}</span>{q.word.post}</div>
                <div className="jp mt-2 text-lg text-muted">{q.word.r}</div>
                <div className="text-sm">{q.word.m}</div>
              </div>
            )}
            {q.prompt === 'meaning' && <div className="rounded-xl bg-panel2/60 px-4 py-5 text-center"><div className="text-sm text-muted">Which word means</div><div className="text-xl font-semibold">{q.meaning}</div></div>}
            <div className="grid grid-cols-2 gap-2">
              {q.options.map((o, i) => {
                const right = i === q.answer, me = picked === i;
                return (
                  <button key={i} disabled={picked !== null} onClick={() => answer(i)}
                    className={cx('jp rounded-xl border px-3 py-3 text-left', q.prompt === 'kanji' ? 'text-4xl' : 'text-xl', picked === null && 'border-line hover:bg-panel2',
                      picked !== null && right && 'border-emerald-500 bg-emerald-500/10', me && !right && 'border-rose-500 bg-rose-500/10', picked !== null && !right && !me && 'border-line')}>
                    <span className="mr-2 font-sans text-xs text-muted">{i + 1}</span>{o.text}
                    {picked !== null && <div className="mt-1 font-sans text-xs text-muted">{o.gloss}</div>}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className={cx('space-y-2 rounded-xl p-3', picked === q.answer ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
                <span className={cx('font-semibold', picked === q.answer ? 'text-emerald-600' : 'text-rose-600')}>{picked === q.answer ? 'Correct ✓' : 'Not quite'}</span>
                {q.en && <div className="text-sm text-muted">{q.en}</div>}
                <div><Button variant="primary" onClick={next}>Next ↵</Button></div>
              </div>
            )}
          </div>
        )}
        {done && (
          <div className="space-y-3 text-center">
            <div className="jp text-3xl">おつかれさま！</div>
            <div className="text-lg">{score.ok}/{score.n} correct ({score.n ? Math.round((score.ok / score.n) * 100) : 0}%)</div>
            {score.n >= 5 && <Loot />}
            <div className="flex justify-center gap-2"><Button variant="primary" onClick={() => setRun((r) => r + 1)}>Drill again</Button><LinkButton to="/mistakes?tab=pairs">See pairs</LinkButton></div>
          </div>
        )}
      </Card>
    </div>
  );
}
