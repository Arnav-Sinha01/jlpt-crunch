import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { extraWordId, useData } from '../../data/store';
import type { Token, VocabEntry } from '../../data/types';
import { alignFurigana, hasKanji } from '../../lang/jp';
import { AUTHORED, buildMondai, indexContexts, indexMondaiData, MONDAI_INFO, type MondaiData, type MondaiKind, type MondaiQ } from '../../quiz/vocabMondai';
import { buildIikae, buildYouhou, pickAuthored, type AuthoredStats } from '../../quiz/authored';
import { AudioBtn, Furi, SentenceView } from '../../components/jp';
import { Button, Card, PageTitle, Progress, Segmented, cx } from '../../components/ui';
import { answered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { useSettings } from '../../lib/settings';
import { useHideReading } from '../../lib/known';
import { isTyping } from '../../lib/current';
import { useStatusMap } from '../vocab/VocabPages';

type KindParam = MondaiKind | 'mix';
const KINDS: KindParam[] = ['mix', 'yomi', 'hyouki', 'bunmyaku', 'iikae', 'youhou'];
/** questions per type on each level's paper (N5 has no 用法) */
const MIX: Record<number, [MondaiKind, number][]> = {
  5: [['yomi', 7], ['hyouki', 5], ['bunmyaku', 6], ['iikae', 3]],
  4: [['yomi', 7], ['hyouki', 5], ['bunmyaku', 8], ['iikae', 4], ['youhou', 4]],
  3: [['yomi', 8], ['hyouki', 6], ['bunmyaku', 11], ['iikae', 5], ['youhou', 5]],
};
const STATS_KEY = 'mondaiStats';
const FLAGS_KEY = 'mondaiFlags';
/** per hand-written item: [right, answered] */
const AUTH_KEY = 'vocabqStats';
const isAuthored = (k: string) => AUTHORED.includes(k as MondaiKind);
type Stats = Record<string, [number, number]>;
/** a question with the moment it was shown, for pace */
interface Q extends MondaiQ { shownAt: number }

const flagKey = (q: MondaiQ) => (q.aid ? `${q.kind}|${q.aid}` : `${q.kind}|${q.v.id}|${q.sentence?.id ?? 0}`);

function pickKind(k: KindParam, level: number): MondaiKind {
  if (k !== 'mix') return k;
  const mix = MIX[level] ?? MIX[3];
  let x = Math.random() * mix.reduce((a, [, w]) => a + w, 0);
  for (const [kind, w] of mix) { if ((x -= w) < 0) return kind; }
  return 'bunmyaku';
}
const isReal = (id: string) => !id.startsWith('w:');
const plain = (t: Token[]) => t.map((x) => x[0]).join('');

function reshuffle(q: MondaiQ): Q {
  const right = q.options[q.answer];
  const opts = [...q.options].sort(() => Math.random() - 0.5);
  return { ...q, options: opts, answer: opts.indexOf(right), shownAt: Date.now() };
}

/** Tokens with readings, hidden on known words in smart mode, or none at all in exam style. */
export function Toks({ t, exam }: { t: Token[]; exam: boolean }) {
  const furi = useSettings((s) => s.s.furigana);
  const hide = useHideReading();
  return (
    <>
      {t.map((tk, i) => {
        const [surf, base, read] = tk;
        if (exam || furi === 'never' || !hasKanji(surf)) return <span key={i}>{surf}</span>;
        const off = furi === 'hover' || (furi === 'smart' && hide(surf, read, base));
        return (
          <span key={i} className={cx(off && 'rt-off')}>
            {alignFurigana(surf, read).map((s, j) => (s.rt ? <ruby key={j}>{s.text}<rt>{s.rt}</rt></ruby> : <span key={j}>{s.text}</span>))}
          </span>
        );
      })}
    </>
  );
}

export function VocabMondai() {
  const vocab = useData((d) => d.vocab);
  const kanjiByChar = useData((d) => d.kanjiByChar);
  const kanji = useData((d) => d.kanji);
  const vocabById = useData((d) => d.vocabById);
  const sentences = useData((d) => d.sentences);
  const loadSentences = useData((d) => d.loadSentences);
  const vocabq = useData((d) => d.vocabq);
  const loadVocabQ = useData((d) => d.loadVocabQ);
  useEffect(() => { void loadSentences(); void loadVocabQ(); }, [loadSentences, loadVocabQ]);
  const sm = useStatusMap('vocab');
  const [params, setParams] = useSearchParams();
  const kind = (KINDS.includes(params.get('kind') as KindParam) ? params.get('kind') : 'mix') as KindParam;
  const level = Number(params.get('l') ?? 3);
  const set = (params.get('set') ?? 'all') as 'all' | 'started' | 'weak';
  const total = Number(params.get('n') ?? 20);
  const exam = params.get('furi') === 'off';
  const stats = useLiveQuery(async () => ((await db.settings.get(STATS_KEY))?.value ?? {}) as Stats, [], {} as Stats);
  const flags = useLiveQuery(async () => new Set(((await db.settings.get(FLAGS_KEY))?.value ?? []) as string[]), [], new Set<string>());
  const weakIds = useLiveQuery(async () => new Set((await db.mistakes.where('track').equals('vocab').toArray()).filter((m) => !m.resolved).map((m) => m.itemId)), [], new Set<string>());
  const aStats = useLiveQuery(async () => ((await db.settings.get(AUTH_KEY))?.value ?? {}) as AuthoredStats, [], {} as AuthoredStats);

  const data: MondaiData | null = useMemo(() => {
    if (!sentences || !vocab.length) return null;
    return { vocab, kanjiByChar, sentences, ...indexMondaiData(vocab, kanji), ctx: indexContexts(sentences.values()) };
  }, [vocab, kanjiByChar, kanji, sentences]);

  const inSet = useCallback((id: string) => (set !== 'started' || (!!sm && isReal(id) && !['new', 'unknown'].includes(sm.status(id))))
    && (set !== 'weak' || weakIds.has(id)), [set, sm, weakIds]);
  const pool = useMemo(() => vocab.filter((v) => (!level || v.l === level) && inSet(v.id)), [vocab, level, inSet]);
  const ikPool = useMemo(() => (vocabq?.iikae ?? []).filter((it) => (!level || it.l === level) && inSet(it.v ?? extraWordId(it.w, it.wr))), [vocabq, level, inSet]);
  const yhPool = useMemo(() => (vocabq?.youhou ?? []).filter((it) => (!level || it.l === level) && inSet(it.v ?? extraWordId(it.w, it.wr))), [vocabq, level, inSet]);

  const [run, setRun] = useState(0);
  const [q, setQ] = useState<Q | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0, sec: 0 });
  const [misses, setMisses] = useState<MondaiQ[]>([]);
  const [retry, setRetry] = useState<MondaiQ[] | null>(null);
  const recent = useRef<string[]>([]);

  const makeQ = useCallback((): Q | null => {
    for (let tries = 0; tries < 80; tries++) {
      const k = pickKind(kind, level);
      if (k === 'iikae') {
        const it = pickAuthored(ikPool.filter((x) => !flags.has(`iikae|${x.id}`)), aStats, recent.current);
        if (!it) { if (kind !== 'mix') return null; continue; }
        recent.current = [...recent.current.slice(-30), it.id];
        return { ...buildIikae(it, vocabById), shownAt: Date.now() };
      }
      if (k === 'youhou') {
        const it = pickAuthored(yhPool.filter((x) => !flags.has(`youhou|${x.id}`)), aStats, recent.current);
        if (!it) { if (kind !== 'mix') return null; continue; }
        recent.current = [...recent.current.slice(-30), it.id];
        return { ...buildYouhou(it, vocabById), shownAt: Date.now() };
      }
      if (!data || !pool.length) { if (kind !== 'mix') return null; continue; }
      const v: VocabEntry = pool[Math.floor(Math.random() * pool.length)];
      if (recent.current.includes(v.id) && tries < 60) continue;
      const mq = buildMondai(k, v, data);
      if (!mq || flags.has(flagKey(mq))) continue;
      recent.current = [...recent.current.slice(-30), v.id];
      return { ...mq, shownAt: Date.now() };
    }
    return null;
  }, [data, pool, ikPool, yhPool, kind, level, flags, aStats, vocabById]);

  const loaded = (isAuthored(kind) || !!data) && !!vocabq;
  useEffect(() => { setScore({ ok: 0, n: 0, sec: 0 }); setMisses([]); setRetry(null); setPicked(null); recent.current = []; setQ(loaded ? makeQ() : null); }, [kind, level, set, total, run, loaded, pool.length, ikPool.length, yhPool.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // the last answer's feedback stays up until Next
  const done = picked === null && (retry ? retry.length === 0 : score.n >= total);

  const answer = useCallback((i: number) => {
    if (!q || picked !== null) return;
    const ok = i === q.answer;
    const sec = Math.min(120, (Date.now() - q.shownAt) / 1000);
    setPicked(i);
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1, sec: s.sec + sec }));
    answered('mondai', ok);
    if (!ok) {
      setMisses((m) => [...m, q]);
      const o = q.options[i];
      const marked = q.kind === 'youhou' ? `【${q.target.surface}】の使い方` : q.whole ? `【${q.target.surface}】`
        : plain(q.before) + `【${q.kind === 'hyouki' ? q.target.reading : q.target.surface}】` + plain(q.after);
      void db.mistakes.add({ itemId: q.v.id, track: 'vocab', kind: `mondai-${q.kind}`, prompt: marked, chosen: o.text, correct: q.options[q.answer].text, chosenId: o.vocabId, why: o.why, kanjiPair: o.kanji, ts: Date.now() });
    }
    void (async () => {
      const cur = ((await db.settings.get(STATS_KEY))?.value ?? {}) as Stats;
      const key = `${q.kind}:${q.l}`;
      const [a, n] = cur[key] ?? [0, 0];
      await db.settings.put({ key: STATS_KEY, value: { ...cur, [key]: [a + (ok ? 1 : 0), n + 1] } });
      if (q.aid) {
        const as = ((await db.settings.get(AUTH_KEY))?.value ?? {}) as AuthoredStats;
        const [ra, rn] = as[q.aid] ?? [0, 0];
        await db.settings.put({ key: AUTH_KEY, value: { ...as, [q.aid]: [ra + (ok ? 1 : 0), rn + 1] } });
      }
    })();
  }, [q, picked]);

  const next = useCallback(() => {
    setPicked(null);
    if (retry) {
      const rest = retry.slice(1);
      setRetry(rest);
      setQ(rest.length ? reshuffle(rest[0]) : null);
    } else setQ(score.n >= total ? null : makeQ());
  }, [retry, makeQ, score.n, total]);

  const flag = async () => {
    if (!q) return;
    const cur = ((await db.settings.get(FLAGS_KEY))?.value ?? []) as string[];
    await db.settings.put({ key: FLAGS_KEY, value: [...new Set([...cur, flagKey(q)])] });
    if (picked === null) { setQ(makeQ()); } else next();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      if (picked !== null && e.key === 'Enter') { e.preventDefault(); next(); return; }
      if (picked === null && q && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(Number(e.key) - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked, q, next, answer]);

  const upd = (k: string, v: string | null) => { const p = new URLSearchParams(params); if (v === null) p.delete(k); else p.set(k, v); setParams(p, { replace: true }); };
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches;
  const info = q ? MONDAI_INFO[q.kind] : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="All five JLPT 文字・語彙 question types. Reading, kanji and context questions are built from your word lists and real sentences, with the traps the exam uses (か/が, こう/こ, small っ, look-alike kanji). Paraphrase and usage questions are hand-written, with a note on every option.">語彙問題 Vocab mondai</PageTitle>
      <Card>
        <div className="space-y-2">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
            {KINDS.map((k) => (
              <button key={k} onClick={() => upd('kind', k)} className={cx('shrink-0 rounded-lg border px-3 py-1.5 text-sm', kind === k ? 'border-accent bg-accent/10 font-semibold' : 'border-line hover:bg-panel2')}>
                {k === 'mix' ? <>Mixed <span className="text-muted">(exam ratio)</span></> : <><span className="jp">{MONDAI_INFO[k].jp}</span> <span className="text-muted">{MONDAI_INFO[k].title}</span></>}
              </button>
            ))}
          </div>
          <details open={wide}>
            <summary className="cursor-pointer text-sm text-accent sm:hidden">Options: {level ? `N${level}` : 'N5–N3'} · {set} · {total > 1000 ? '∞' : total}{exam ? ' · no furigana' : ''}</summary>
            <div className="mt-2 flex flex-wrap items-center gap-2 sm:mt-0">
              <Segmented value={level} onChange={(v) => upd('l', String(v))} options={[{ value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }, { value: 0, label: 'All' }]} />
              <Segmented value={set} onChange={(v) => upd('set', v === 'all' ? null : v)} options={[{ value: 'all', label: 'All words' }, { value: 'started', label: 'Started' }, { value: 'weak', label: 'Missed before' }]} />
              <Segmented value={total} onChange={(v) => upd('n', String(v))} options={[{ value: 10, label: '10' }, { value: 25, label: '25' }, { value: 100000, label: '∞' }]} />
              <Segmented value={exam ? 'off' : 'on'} onChange={(v) => upd('furi', v === 'off' ? 'off' : null)} options={[{ value: 'on', label: 'Furigana (your setting)' }, { value: 'off', label: 'Exam style: none' }]} />
            </div>
          </details>
          <div className="text-xs text-muted">
            {kind === 'iikae' ? `${ikPool.length} paraphrase questions` : kind === 'youhou' ? `${yhPool.length} usage questions${level === 5 ? ' (not on the N5 paper, but N4 and N3 test the same habits)' : ''}`
              : kind === 'mix' ? `${pool.length} words + ${ikPool.length + yhPool.length} hand-written questions` : `${pool.length} words in the pool`}
            {set === 'weak' && !pool.length && !ikPool.length && !yhPool.length ? ': nothing missed yet at this level' : ''}
          </div>
        </div>
      </Card>

      <Card>
        {!loaded && <p className="text-muted">Loading questions…</p>}
        {loaded && !q && !done && <p className="text-muted">No questions for this filter. Try "All words" or another level.</p>}
        {q && info && !done && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-muted">
              <span>{retry ? `Retrying misses · ${retry.length} left` : total < 100000 ? `${score.n + (picked === null ? 1 : 0)} / ${total}` : `${score.n} answered`}</span>
              <span>{score.ok}/{score.n} correct{score.n ? ` · ${Math.round(score.sec / score.n)}s each` : ''}</span>
            </div>
            {!retry && total < 100000 && <Progress value={score.n} max={total} />}
            <div>
              <div className="text-xs font-semibold text-accent"><span className="jp">{info.jp}</span> · N{q.l}</div>
              <div className="jp mt-1 text-sm">{q.whole && info.instrWhole ? info.instrWhole : info.instr}</div>
              <div className="text-xs text-muted">{q.whole && info.enWhole ? info.enWhole : info.en}</div>
            </div>
            {q.kind === 'youhou' ? (
              <div className="jp rounded-xl bg-panel2/60 px-4 py-3 text-center text-3xl font-semibold leading-[2.2] sm:text-4xl"><Toks t={q.targetT ?? []} exam={exam} /></div>
            ) : (
              <div className="jp rounded-xl bg-panel2/60 px-4 py-4 text-xl leading-[2.3] sm:py-5 sm:text-2xl sm:leading-[2.4]">
                <Toks t={q.before} exam={exam} />
                {q.kind === 'bunmyaku' ? (
                  picked === null ? <span className="mx-1 inline-block min-w-[4em] rounded border-b-2 border-ink text-center text-muted">（　　）</span>
                    : <span className="mx-1 rounded bg-emerald-500/15 px-1 underline decoration-emerald-500 decoration-2 underline-offset-[6px]">{q.target.surface}</span>
                ) : q.targetT ? (
                  <span className="mx-0.5 underline decoration-2 underline-offset-[6px]"><Toks t={q.targetT} exam={exam} /></span>
                ) : (
                  <span className="mx-0.5 underline decoration-2 underline-offset-[6px]">{q.kind === 'hyouki' ? q.target.reading : q.target.surface}</span>
                )}
                <Toks t={q.after} exam={exam} />
              </div>
            )}
            <div className={cx('grid gap-2', !(q.kind === 'youhou' || q.whole) && 'sm:grid-cols-2')}>
              {q.options.map((o, i) => {
                const right = i === q.answer, me = picked === i;
                const sentence = !!o.parts || !!q.whole;
                return (
                  <button key={o.text + i} disabled={picked !== null} onClick={() => answer(i)}
                    className={cx('jp flex items-start gap-3 rounded-xl border px-3 py-3 text-left', sentence ? 'text-lg leading-[2.1]' : 'text-xl', picked === null && 'border-line hover:bg-panel2',
                      picked !== null && right && 'border-emerald-500 bg-emerald-500/10', me && !right && 'border-rose-500 bg-rose-500/10', picked !== null && !right && !me && 'border-line opacity-75')}>
                    <span className={cx('font-sans text-xs text-muted', sentence ? 'pt-2.5' : 'pt-1.5')}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      {o.parts ? <><Toks t={o.parts[0]} exam={exam} /><b className="underline decoration-dotted underline-offset-4"><Toks t={o.parts[1]} exam={exam} /></b><Toks t={o.parts[2]} exam={exam} /></>
                        : o.t ? <Toks t={o.t} exam={exam} /> : o.text}
                      {picked !== null && q.aid && (o.why || right) && (
                        <span className={cx('mt-0.5 block font-sans text-sm leading-snug', right ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted')}>
                          {right && q.kind === 'youhou' ? '✓ the right use' : o.why}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className={cx('space-y-3 rounded-xl p-3', picked === q.answer ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={cx('font-semibold', picked === q.answer ? 'text-emerald-600' : 'text-rose-600')}>{picked === q.answer ? 'Correct ✓' : 'Not quite'}</span>
                  {isReal(q.v.id) ? <Link to={`/vocab/${q.v.id}`} target="_blank" className="hover:underline"><Furi w={q.v.w} r={q.v.r} mode="always" className="text-2xl" /></Link>
                    : <Furi w={q.v.w} r={q.v.r} mode="always" className="text-2xl" />}
                  <AudioBtn w={q.v.w} r={q.v.r} />
                  {q.v.m !== q.note && <span className="text-sm">{q.v.m}</span>}
                </div>
                {q.note && <p className="text-sm leading-relaxed">{q.note}</p>}
                {!q.aid && picked !== q.answer && q.options[picked].why && (
                  <div className="text-sm"><span className="jp font-semibold">{q.options[picked].text}</span>: {q.options[picked].why}</div>
                )}
                {!q.aid && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-muted">Why the other options are wrong</summary>
                    <ul className="mt-1 space-y-0.5">
                      {q.options.map((o, i) => i !== q.answer && <li key={i}><span className="jp font-semibold">{o.text}</span> {o.why ? `: ${o.why}` : ''}</li>)}
                    </ul>
                  </details>
                )}
                {q.sentence && <SentenceView s={q.sentence} highlightWord={q.v} showEnglish />}
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary" onClick={next}>Next ↵</Button>
                  <button onClick={flag} className="text-xs text-muted hover:text-ink" title="Hide this question from now on">⚑ More than one answer fits / bad question</button>
                </div>
              </div>
            )}
          </div>
        )}
        {done && (
          <div className="space-y-3 text-center">
            <div className="jp text-3xl">おつかれさま！</div>
            <div className="text-lg">{score.ok}/{score.n} correct ({score.n ? Math.round((score.ok / score.n) * 100) : 0}%){score.n ? <span className="text-sm text-muted"> · {Math.round(score.sec / score.n)}s per question</span> : null}</div>
            {score.n >= 5 && <Loot />}
            {score.n > 0 && <div className="text-xs text-muted">Exam pace for 文字・語彙 is roughly 30–40 s per question, which leaves time to check your answers.</div>}
            {misses.length > 0 && (
              <div className="mx-auto max-w-lg text-left">
                <div className="mb-1 text-sm font-semibold text-muted">Missed</div>
                <ul className="space-y-1">
                  {misses.map((m, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-2 rounded bg-panel2 px-2 py-1 text-sm">
                      <span className="jp shrink-0">{MONDAI_INFO[m.kind].jp} · {isReal(m.v.id) ? <Link className="text-accent hover:underline" to={`/vocab/${m.v.id}`}>{m.v.w}</Link> : m.v.w}</span>
                      <span className="jp min-w-0 truncate font-semibold">{m.options[m.answer].text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-center gap-2">
              {misses.length > 0 && <Button variant="primary" onClick={() => { const r = [...misses]; setScore({ ok: 0, n: 0, sec: 0 }); setMisses([]); setPicked(null); setRetry(r); setQ(reshuffle(r[0])); }}>Retry the {misses.length} missed</Button>}
              <Button onClick={() => setRun((r) => r + 1)}>New set</Button>
            </div>
          </div>
        )}
      </Card>
      <MondaiAccuracy stats={stats} />
    </div>
  );
}

function MondaiAccuracy({ stats }: { stats: Stats }) {
  const rows = (['yomi', 'hyouki', 'bunmyaku', 'iikae', 'youhou'] as MondaiKind[]).map((k) => ({ k, cells: [5, 4, 3].map((l) => stats[`${k}:${l}`]) }));
  if (!rows.some((r) => r.cells.some(Boolean))) return null;
  return (
    <Card title="Your accuracy by question type">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-muted"><th className="py-1 font-normal" />{[5, 4, 3].map((l) => <th key={l} className="py-1 font-normal">N{l}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ k, cells }) => (
            <tr key={k} className="border-t border-line">
              <td className="py-1"><span className="jp">{MONDAI_INFO[k].jp}</span> <span className="text-muted">{MONDAI_INFO[k].title}</span></td>
              {cells.map((c, i) => <td key={i} className={cx('py-1', c && c[1] >= 5 && c[0] / c[1] < 0.7 && 'font-semibold text-rose-600')}>{c ? `${Math.round((c[0] / c[1]) * 100)}% (${c[1]})` : '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
