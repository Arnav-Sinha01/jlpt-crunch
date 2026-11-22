import { useCallback, useEffect, useMemo, useState } from 'react';
import { tabbedTo } from '../../lib/hotkeys';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useData } from '../../data/store';
import type { Level, Passage, PassageKind, RBlock, RRun, Token } from '../../data/types';
import { TokenInfo, TokenView } from '../../components/jp';
import { Badge, Button, Card, Empty, LevelBadge, PageTitle, Segmented, cx } from '../../components/ui';
import { finishedSet } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { useSettings } from '../../lib/settings';
import { useHideReading } from '../../lib/known';
import { hasKanji } from '../../lang/jp';
import { Toks } from '../practice/VocabMondai';

export const READING_STATS = 'readingStats';
/** last result per passage (synced: the newer ts wins) */
export interface RStat { ok: number; n: number; sec: number; ts: number; tries: number }
export type RStats = Record<string, RStat>;

export const KIND_INFO: Record<PassageKind, { jp: string; en: string; hint: string }> = {
  short: { jp: '内容理解（短文）', en: 'Short passages', hint: 'Notes, emails, notices. Find the one fact the question asks for.' },
  mid: { jp: '内容理解（中文）', en: 'Mid-length passages', hint: 'Essays and letters. Questions go in text order; reasons follow から / ので / それで.' },
  long: { jp: '内容理解（長文）', en: 'Long passage', hint: 'An opinion piece. The last question asks for the writer’s main point, usually in the last paragraph.' },
  info: { jp: '情報検索', en: 'Information retrieval', hint: 'Notices, ads, timetables. Read the question first, then scan only the rows that match its conditions.' },
};
const KINDS: PassageKind[] = ['short', 'mid', 'long', 'info'];
export const READ_INSTR: Record<Level, string> = {
  5: 'つぎの ぶんしょうを 読んで、しつもんに こたえて ください。こたえは、1・2・3・4から いちばん いい ものを 一つ えらんで ください。',
  4: 'つぎの 文章を 読んで、質問に 答えて ください。答えは、1・2・3・4から いちばん いい ものを 一つ えらんで ください。',
  3: 'つぎの文章を読んで、質問に答えなさい。答えは、1・2・3・4から最もよいものを一つえらびなさい。',
};
const CIRCLED = '①②③④⑤⑥⑦⑧⑨';
const LEVEL_KEY = 'jlpt-reading-level';
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const plainT = (t: Token[]) => t.map((x) => x[0]).join('');

function useReading() {
  const list = useData((d) => d.reading);
  useEffect(() => { void useData.getState().loadReading(); }, []);
  return list;
}
export const useRStats = () => useLiveQuery(async () => ((await db.settings.get(READING_STATS))?.value ?? {}) as RStats, [], undefined as RStats | undefined);

// ---------------------------------------------------------------- list

export function ReadingHome() {
  const list = useReading();
  const stats = useRStats() ?? {};
  const nav = useNavigate();
  const [l, setL] = useState<Level>(() => { try { return (Number(localStorage.getItem(LEVEL_KEY)) || 3) as Level; } catch { return 3; } });
  const pick = (x: Level) => { setL(x); try { localStorage.setItem(LEVEL_KEY, String(x)); } catch { /* ignore */ } };
  const mine = (list ?? []).filter((p) => p.l === l);
  const done = mine.filter((p) => stats[p.id]);
  const nextNew = mine.find((p) => !stats[p.id]);
  const weakest = done.filter((p) => stats[p.id].ok < stats[p.id].n).sort((a, b) => stats[a.id].ts - stats[b.id].ts)[0];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="Original passages in the JLPT format for each level, with the exam’s question types and pace. Tap any word to look it up; after you answer, every question explains where the answer is, and you get a full translation.">読解 Reading</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={l} onChange={pick} options={[{ value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
          <span className="text-sm text-muted">{done.length} / {mine.length} read</span>
          <span className="flex-1" />
          {nextNew && <Button variant="primary" onClick={() => nav(`/practice/reading/${nextNew.id}`)}>Next new passage</Button>}
          {weakest && <Button onClick={() => nav(`/practice/reading/${weakest.id}`)}>Retry a missed one</Button>}
        </div>
      </Card>
      {!list && <p className="text-muted">Loading passages…</p>}
      {list && !mine.length && <Empty>No passages for N{l} yet.</Empty>}
      {KINDS.map((k) => {
        const ps = mine.filter((p) => p.kind === k);
        if (!ps.length) return null;
        return (
          <Card key={k} title={<><span className="jp">{KIND_INFO[k].jp}</span> <span className="font-normal normal-case text-muted">· {KIND_INFO[k].en}</span></>}>
            <p className="mb-2 text-xs text-muted">{KIND_INFO[k].hint}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ps.map((p) => {
                const s = stats[p.id];
                return (
                  <Link key={p.id} to={`/practice/reading/${p.id}`} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-accent">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.title}</span>
                      <span className="text-xs text-muted">{p.chars}字 · {p.qs.length} question{p.qs.length > 1 ? 's' : ''} · ~{Math.round(p.sec / 60)} min</span>
                    </span>
                    {s ? <span className={cx('shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold', s.ok === s.n ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>{s.ok}/{s.n} · {mmss(s.sec)}</span>
                      : <span className="shrink-0 text-xs text-muted">new</span>}
                  </Link>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- passage

/** Saves a finished passage: stats plus one mistake row per missed question. picks[i] indexes orders[i]. */
export async function saveReadingResult(p: Passage, picks: (number | null)[], orders: number[][], sec: number, opts: { mock?: boolean } = {}) {
  const right = (i: number) => picks[i] !== null && picks[i] !== undefined && orders[i][picks[i]!] === 0;
  const ok = p.qs.filter((_, i) => right(i)).length;
  if (!opts.mock) finishedSet('read', ok, p.qs.length);
  const cur = ((await db.settings.get(READING_STATS))?.value ?? {}) as RStats;
  await db.settings.put({ key: READING_STATS, value: { ...cur, [p.id]: { ok, n: p.qs.length, sec, ts: Date.now(), tries: (cur[p.id]?.tries ?? 0) + 1 } } });
  const wrong = p.qs.map((q, i) => ({ q, i })).filter(({ i }) => !right(i));
  if (wrong.length) {
    await db.mistakes.bulkAdd(wrong.map(({ q, i }) => ({
      itemId: `r:${p.id}`, track: 'reading' as const, kind: `reading-${p.kind}`, prompt: `${p.title}: ${plainT(q.q)}`,
      chosen: picks[i] === null || picks[i] === undefined ? '(no answer)' : plainT(q.o[orders[i][picks[i]!]]), correct: plainT(q.o[0]), why: q.why, ts: Date.now() + i,
    })));
  }
  return ok;
}

function shuffle4(): number[] {
  const a = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Tokens with furigana per the setting (or none in exam style), each tappable for a look-up. */
export function Words({ t, onPick, exam }: { t: Token[]; onPick: (t: Token) => void; exam: boolean }) {
  const furi = useSettings((s) => s.s.furigana);
  const hide = useHideReading();
  return <>{t.map((tk, i) => (tk[0] === ' ' || tk[0] === '　' ? <span key={i}>{tk[0]}</span>
    : <TokenView key={i} t={tk} onPick={onPick} plain hideRt={!exam && furi === 'smart' && hasKanji(tk[0]) && hide(tk[0], tk[2], tk[1])} />))}</>;
}

/** renders a numbered blank (文章の文法) */
export type BlankFn = (n: number) => JSX.Element;
function Runs({ runs, onPick, exam, blank }: { runs: RRun[]; onPick: (t: Token) => void; exam: boolean; blank?: BlankFn }) {
  return <>{runs.map((r, i) => (r.x ? <span key={i}>{blank?.(r.x) ?? `（${r.x}）`}</span> : r.u === undefined ? <Words key={i} t={r.t} onPick={onPick} exam={exam} />
    : <span key={i}>{r.u ? <span className="mr-0.5 font-sans text-sm">{CIRCLED[r.u - 1]}</span> : null}<span className="underline decoration-1 underline-offset-[7px]"><Words t={r.t} onPick={onPick} exam={exam} /></span></span>))}</>;
}

export function Blocks({ b, onPick, exam, blank }: { b: RBlock[]; onPick: (t: Token) => void; exam: boolean; blank?: BlankFn }) {
  const out: JSX.Element[] = [];
  for (let i = 0; i < b.length; i++) {
    const blk = b[i];
    if (blk.k === 'tr' || blk.k === 'th') {
      const rows: RBlock[] = [];
      while (i < b.length && (b[i].k === 'tr' || b[i].k === 'th') && (rows.length === 0 || !b[i].gap)) rows.push(b[i++]);
      i--;
      out.push(
        <div key={i} className={cx('-mx-1 overflow-x-auto px-1', rows[0].gap && 'mt-4')}>
          <table className="w-full border-collapse text-[0.95em]">
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className={r.k === 'th' ? 'bg-panel2 font-semibold' : ''}>
                  {r.c.map((cell, ci) => <td key={ci} className={cx('border border-line px-2 py-1 align-top leading-[1.9]', cell.reduce((n, x) => n + plainT(x.t).length, 0) <= 12 && 'whitespace-nowrap')}><Runs runs={cell} onPick={onPick} exam={exam} blank={blank} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    const c = blk.c[0];
    const cls = cx(blk.gap && 'mt-4', blk.k === 'h' && 'text-center font-semibold', blk.k === 'r' && 'text-right', blk.k === 'note' && 'text-[0.8em] text-muted', blk.k === 'li' && 'pl-4 -indent-4');
    out.push(<p key={i} className={cls}>{blk.k === 'li' && <span className="mr-1">・</span>}<Runs runs={c} onPick={onPick} exam={exam} blank={blank} /></p>);
  }
  return <>{out}</>;
}

export function ReadingPassage() {
  const { id = '' } = useParams();
  const list = useReading();
  const stats = useRStats();
  const nav = useNavigate();
  const p = list?.find((x) => x.id === id);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [checked, setChecked] = useState(false);
  const [start, setStart] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [took, setTook] = useState(0);
  const [en, setEn] = useState(false);
  const [tok, setTok] = useState<Token | null>(null);
  const [exam, setExam] = useState(false);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const furiMode = useSettings((s) => s.s.furigana);
  // a new option order per attempt (seed changes on "Try again")
  const orders = useMemo(() => (p ? p.qs.map(() => shuffle4()) : []), [p, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = useCallback(() => {
    setPicks(p ? p.qs.map(() => null) : []); setChecked(false); setStart(Date.now()); setNow(Date.now()); setEn(false); setTok(null); setSeed(Math.floor(Math.random() * 1e9));
  }, [p]);
  useEffect(() => { reset(); window.scrollTo(0, 0); }, [id, p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (checked) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [checked]);

  const elapsed = checked ? took : Math.max(0, (now - start) / 1000);
  const answered = picks.filter((x) => x !== null).length;
  const sameLevel = (list ?? []).filter((x) => p && x.l === p.l);
  const nextP = (() => {
    if (!p) return undefined;
    const i = sameLevel.findIndex((x) => x.id === p.id);
    const after = [...sameLevel.slice(i + 1), ...sameLevel.slice(0, i)];
    return after.find((x) => !stats?.[x.id]) ?? after[0];
  })();

  const check = async () => {
    if (!p) return;
    const sec = Math.round((Date.now() - start) / 1000);
    setTook(sec); setChecked(true); setTok(null);
    await saveReadingResult(p, picks, orders, sec);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
      if (e.key === 'Escape') setTok(null);
      if (tabbedTo(e.target) && (e.key === 'Enter' || e.key === ' ')) return;
      if (checked && e.key === 'Enter' && nextP) { e.preventDefault(); nav(`/practice/reading/${nextP.id}`); }
      if (!checked && e.key === 'Enter' && p && answered === p.qs.length) { e.preventDefault(); void check(); }
      // 1–4 answers the first unanswered question (the only one, in a one-question passage); change answers with a tap or Tab
      if (!checked && p && /^[1-4]$/.test(e.key)) {
        const k = Number(e.key) - 1;
        setPicks((ps) => { const qi = ps.length === 1 ? 0 : ps.findIndex((x) => x === null); return qi < 0 ? ps : ps.map((x, j) => (j === qi ? k : x)); });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!list) return <p className="text-muted">Loading passage…</p>;
  if (!p) return <Empty>No passage “{id}”. <Link className="text-accent underline" to="/practice/reading">Back to the list</Link></Empty>;
  const okCount = checked ? p.qs.filter((_, i) => picks[i] !== null && orders[i][picks[i]!] === 0).length : 0;
  const over = elapsed > p.sec;
  // long texts sit beside their questions on wide screens; notices and tables get the full width
  const wide = p.kind === 'long' || p.kind === 'mid';

  return (
    <div className={cx('mx-auto space-y-4', wide ? 'max-w-6xl' : p.kind === 'info' ? 'max-w-4xl' : 'max-w-3xl')}>
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/practice/reading" className="text-sm text-muted hover:text-ink">← 読解</Link>
        <LevelBadge l={p.l} />
        <Badge><span className="jp">{KIND_INFO[p.kind].jp}</span></Badge>
        <span className="font-semibold">{p.title}</span>
        <span className="flex-1" />
        <span className={cx('rounded-md px-2 py-0.5 font-mono text-sm tabular-nums', checked ? 'bg-panel2' : over ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-panel2')} title="Time so far / exam pace for this passage">
          {mmss(elapsed)} / {mmss(p.sec)}
        </span>
        <Segmented value={exam ? 'off' : 'on'} onChange={(v) => setExam(v === 'off')} options={[{ value: 'on', label: 'Furigana' }, { value: 'off', label: 'None (exam)' }]} />
      </div>

      <div className={cx('grid gap-4', wide && 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]')}>
        <div className={cx(wide && 'lg:sticky lg:top-4 lg:self-start')}>
          <Card>
            <p className="jp mb-3 text-sm text-muted">{READ_INSTR[p.l]}</p>
            <div className={cx('jp rounded-xl p-4 text-lg leading-[2.2] sm:text-xl sm:leading-[2.3]', p.kind === 'info' ? 'border-2 border-line' : 'bg-panel2/50', exam && 'furi-never', !exam && furiMode === 'never' && 'furi-never', !exam && furiMode === 'hover' && 'furi-hover')}>
              <Blocks b={p.b} onPick={setTok} exam={exam} />
            </div>
            <p className="mt-2 text-xs text-muted">Tap a word for its reading and meaning.</p>
            {checked && (
              <div className="mt-3">
                <Button size="sm" onClick={() => setEn((x) => !x)}>{en ? 'Hide translation' : 'Show translation'}</Button>
                {en && <p className="mt-2 rounded-lg bg-panel2 p-3 text-sm leading-relaxed">{p.en}</p>}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-3">
          {p.qs.map((q, qi) => {
            const pick = picks[qi];
            const right = pick !== null && orders[qi][pick] === 0;
            return (
              <Card key={qi}>
                <div className="jp mb-2 text-lg leading-[2.1]"><span className="mr-2 font-sans text-sm font-semibold text-accent">問{qi + 1}</span><Words t={q.q} onPick={setTok} exam={exam} /></div>
                <div className="grid gap-2">
                  {orders[qi].map((oi, k) => {
                    const isAns = oi === 0, me = pick === k;
                    return (
                      <button key={k} disabled={checked} onClick={() => setPicks((ps) => ps.map((x, j) => (j === qi ? k : x)))}
                        className={cx('jp flex items-start gap-3 rounded-xl border px-3 py-2 text-left text-base leading-[2]',
                          !checked && (me ? 'border-accent bg-accent/10' : 'border-line hover:bg-panel2'),
                          checked && isAns && 'border-emerald-500 bg-emerald-500/10', checked && me && !isAns && 'border-rose-500 bg-rose-500/10', checked && !isAns && !me && 'border-line opacity-70')}>
                        <span className="pt-1 font-sans text-xs text-muted">{k + 1}</span>
                        <span className="min-w-0 flex-1"><Toks t={q.o[oi]} exam={exam} /></span>
                        {checked && isAns && <span className="pt-1 font-sans text-xs font-semibold text-emerald-600">✓</span>}
                      </button>
                    );
                  })}
                </div>
                {checked && (
                  <div className={cx('mt-2 rounded-lg p-2 text-sm leading-relaxed', right ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
                    <b className={right ? 'text-emerald-600' : 'text-rose-600'}>{right ? 'Correct ✓ ' : pick === null ? 'Not answered. ' : 'Not quite. '}</b>{q.why}
                  </div>
                )}
              </Card>
            );
          })}
          <Card>
            {!checked ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" disabled={!answered} onClick={() => void check()}>Check answers</Button>
                <span className="text-sm text-muted">{answered} / {p.qs.length} answered{answered && answered < p.qs.length ? ' (unanswered count as wrong)' : ''}</span>
                <span className="kbd-hint text-xs text-muted">Keys: 1–4 answer the next question · Enter checks</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className={cx('text-lg font-semibold', okCount === p.qs.length ? 'text-emerald-600' : 'text-rose-600')}>{okCount} / {p.qs.length}</span>
                <span className="text-sm text-muted">in {mmss(took)} (exam pace {mmss(p.sec)}){took > p.sec ? ': a bit slow, keep practising scanning for the answer' : ''}</span>
                <Loot className="mx-0" />
                <span className="flex-1" />
                <Button onClick={reset}>Try again</Button>
                {nextP && <Button variant="primary" onClick={() => nav(`/practice/reading/${nextP.id}`)}>Next passage ↵</Button>}
              </div>
            )}
          </Card>
        </div>
      </div>

      {tok && (
        <div className="fixed inset-x-3 bottom-20 z-30 md:bottom-6 md:left-auto md:right-6 md:w-96">
          <TokenInfo pick={tok} className="shadow-lg" onClose={() => setTok(null)} />
        </div>
      )}
    </div>
  );
}
