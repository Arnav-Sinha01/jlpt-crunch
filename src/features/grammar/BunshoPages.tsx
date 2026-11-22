import { useCallback, useEffect, useMemo, useState } from 'react';
import { tabbedTo } from '../../lib/hotkeys';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useData } from '../../data/store';
import type { Bunsho, BunshoTag, Level, Token } from '../../data/types';
import { TokenInfo } from '../../components/jp';
import { Badge, Button, Card, Empty, LevelBadge, PageTitle, Segmented, cx } from '../../components/ui';
import { finishedSet } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { useSettings } from '../../lib/settings';
import { Blocks } from '../reading/ReadingPages';
import { Toks } from '../practice/VocabMondai';

export const BUNSHO_STATS = 'bunshoStats';
/** last result per passage; `miss` lists the tags of the blanks missed (synced: the newer ts wins) */
export interface BStat { ok: number; n: number; ts: number; tries: number; miss?: BunshoTag[] }
export type BStats = Record<string, BStat>;

export const TAG_INFO: Record<BunshoTag, { en: string; tip: string }> = {
  conj: { en: 'Linking words', tip: 'Decide how the two sentences relate before you look at the options: contrast (しかし, でも, ところが), result (それで, だから, そのため), addition (それに, そのうえ), next step (そこで, すると), comparison (一方).' },
  demo: { en: 'こそあ words', tip: 'その / そんな / そう point back to something just written. あの is for something writer and reader both remember (a letter to a teacher). こんなに is the writer’s own reaction to what is in front of them.' },
  end: { en: 'Sentence endings', tip: 'Look for time words (来年, きのう, まだ, これからも) and for whose opinion it is: ～そうだ / らしい pass on what someone said; ～のではないだろうか / ように思う give the writer’s view.' },
  particle: { en: 'Particles', tip: 'Read the verb at the end of the sentence first: it decides the particle (上手が, ～に くれる, まで vs までに, ～への 感謝).' },
  adverb: { en: 'Adverbs', tip: 'Some adverbs need a negative (あまり, ぜんぜん, まだ…ていない); もう / また / よく / とても go with positive sentences.' },
  voice: { en: 'Passive, causative, transitive', tip: 'Find the subject (～は / ～が) and who does the action. If the subject receives the action, use the passive; with を you need a transitive verb (わる, not われる).' },
  give: { en: 'Giving and receiving', tip: 'Ask who does the favour for whom: someone does it for me → ～てくれる; I get someone to do it → ～てもらう (with に); I do it for someone → ～てあげる.' },
  form: { en: 'Verb and adjective forms', tip: 'Check what the blank must connect to: ～たり…たり する, ～く/に なる, potential + ように, ～ないで (without), ～た ほうが いい.' },
};
const TAGS = Object.keys(TAG_INFO) as BunshoTag[];
const INSTR: Record<Level, string> = {
  5: 'つぎの ぶんしょうを 読んで、ぶんしょう ぜんたいの ないようを 考えて、（1）から（4）の 中に 入る いちばん いい ものを 1・2・3・4から 一つ えらんで ください。',
  4: 'つぎの 文章を 読んで、文章 全体の 内容を 考えて、（1）から（4）の 中に 入る 最も よい ものを、1・2・3・4から 一つ えらんで ください。',
  3: '次の文章を読んで、文章全体の内容を考えて、（1）から（4）の中に入る最もよいものを、1・2・3・4から一つえらびなさい。',
};
const LEVEL_KEY = 'jlpt-bunsho-level';
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const plainT = (t: Token[]) => t.map((x) => x[0]).join('');

export function useBunsho() {
  const list = useData((d) => d.bunsho);
  useEffect(() => { void useData.getState().loadBunsho(); }, []);
  return list;
}
export const useBStats = () => useLiveQuery(async () => ((await db.settings.get(BUNSHO_STATS))?.value ?? {}) as BStats, [], undefined as BStats | undefined);

export function shuffle4(): number[] {
  const a = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Saves a finished passage: stats plus one mistake row per missed blank. picks[i] indexes orders[i]. */
export async function saveBunshoResult(p: Bunsho, picks: (number | null)[], orders: number[][], opts: { mock?: boolean } = {}) {
  const right = (i: number) => picks[i] !== null && orders[i][picks[i]!] === 0;
  const ok = p.qs.filter((_, i) => right(i)).length;
  if (!opts.mock) finishedSet('bunsho', ok, p.qs.length);
  const cur = ((await db.settings.get(BUNSHO_STATS))?.value ?? {}) as BStats;
  const miss = p.qs.filter((_, i) => !right(i)).map((q) => q.tag);
  await db.settings.put({ key: BUNSHO_STATS, value: { ...cur, [p.id]: { ok, n: p.qs.length, ts: Date.now(), tries: (cur[p.id]?.tries ?? 0) + 1, miss } } });
  const wrong = p.qs.map((q, i) => ({ q, i })).filter(({ i }) => !right(i));
  if (wrong.length) {
    await db.mistakes.bulkAdd(wrong.map(({ q, i }) => ({
      itemId: `b:${p.id}`, track: 'grammar' as const, kind: 'bunsho', prompt: `${p.title}（${i + 1}）· ${TAG_INFO[q.tag].en}`,
      chosen: picks[i] === null ? '(no answer)' : plainT(q.o[orders[i][picks[i]!]]), correct: plainT(q.o[0]), why: q.why, ts: Date.now() + i,
    })));
  }
  return ok;
}

// ---------------------------------------------------------------- the passage with its blanks (also used by mock tests)

export function BunshoView({ p, picks, onPick, checked, exam, orders, onTok, showWhy = true }: {
  p: Bunsho; picks: (number | null)[]; onPick: (qi: number, k: number) => void; checked: boolean; exam: boolean;
  orders: number[][]; onTok: (t: Token) => void; showWhy?: boolean;
}) {
  const furiMode = useSettings((s) => s.s.furigana);
  const [focus, setFocus] = useState(0);
  const blank = (n: number) => {
    const qi = n - 1, pick = picks[qi];
    const chosen = pick !== null && pick !== undefined ? p.qs[qi].o[orders[qi][pick]] : null;
    const right = pick !== null && orders[qi]?.[pick] === 0;
    return (
      <button type="button" onClick={() => { setFocus(qi); document.getElementById(`bq-${p.id}-${qi}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}
        className={cx('mx-0.5 inline-flex min-w-[4.5em] items-baseline justify-center rounded-md border-2 px-1.5 align-baseline leading-[1.6]',
          !checked && (chosen ? 'border-accent bg-accent/10' : 'border-dashed border-line'),
          !checked && focus === qi && 'ring-2 ring-accent/40',
          checked && (right ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'))}>
        <span className="mr-1 font-sans text-xs font-semibold text-muted">{n}</span>
        {checked && !right ? <span><Toks t={p.qs[qi].o[0]} exam={exam} /></span> : chosen ? <Toks t={chosen} exam={exam} /> : <span className="text-muted">　　</span>}
      </button>
    );
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-4 lg:self-start">
        <Card>
          <p className="jp mb-3 text-sm text-muted">{INSTR[p.l]}</p>
          <div className={cx('jp rounded-xl bg-panel2/50 p-4 text-lg leading-[2.3] sm:text-xl sm:leading-[2.4]', (exam || furiMode === 'never') && 'furi-never', !exam && furiMode === 'hover' && 'furi-hover')}>
            <Blocks b={p.b} onPick={onTok} exam={exam} blank={blank} />
          </div>
          <p className="mt-2 text-xs text-muted">Your choice appears in the blank so you can read the sentence with it. Tap a word for its meaning.</p>
        </Card>
      </div>
      <div className="space-y-3">
        {p.qs.map((q, qi) => {
          const pick = picks[qi];
          const right = pick !== null && orders[qi][pick] === 0;
          return (
            <Card key={qi} className={cx(!checked && focus === qi && 'ring-2 ring-accent/30')}>
              <div id={`bq-${p.id}-${qi}`} className="mb-2 flex items-center gap-2">
                <span className="rounded-md border border-line px-2 font-mono text-sm font-semibold">{qi + 1}</span>
                {checked && <Badge>{TAG_INFO[q.tag].en}</Badge>}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {orders[qi].map((oi, k) => {
                  const isAns = oi === 0, me = pick === k;
                  return (
                    <button key={k} disabled={checked} onClick={() => { onPick(qi, k); setFocus(Math.min(qi + 1, p.qs.length - 1)); }}
                      className={cx('jp flex items-start gap-2 rounded-xl border px-3 py-1.5 text-left text-base leading-[2]',
                        !checked && (me ? 'border-accent bg-accent/10' : 'border-line hover:bg-panel2'),
                        checked && isAns && 'border-emerald-500 bg-emerald-500/10', checked && me && !isAns && 'border-rose-500 bg-rose-500/10', checked && !isAns && !me && 'border-line opacity-70')}>
                      <span className="pt-1 font-sans text-xs text-muted">{k + 1}</span>
                      <span className="min-w-0 flex-1"><Toks t={q.o[oi]} exam={exam} /></span>
                    </button>
                  );
                })}
              </div>
              {checked && showWhy && (
                <div className={cx('mt-2 rounded-lg p-2 text-sm leading-relaxed', right ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
                  <b className={right ? 'text-emerald-600' : 'text-rose-600'}>{right ? 'Correct ✓ ' : pick === null ? 'Not answered. ' : 'Not quite. '}</b>{q.why}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- list

export function BunshoHome() {
  const list = useBunsho();
  const stats = useBStats() ?? {};
  const nav = useNavigate();
  const [l, setL] = useState<Level>(() => { try { return (Number(localStorage.getItem(LEVEL_KEY)) || 3) as Level; } catch { return 3; } });
  const pick = (x: Level) => { setL(x); try { localStorage.setItem(LEVEL_KEY, String(x)); } catch { /* ignore */ } };
  const mine = (list ?? []).filter((p) => p.l === l);
  const done = mine.filter((p) => stats[p.id]);
  const nextNew = mine.find((p) => !stats[p.id]);
  const weakest = done.filter((p) => stats[p.id].ok < stats[p.id].n).sort((a, b) => stats[a.id].ts - stats[b.id].ts)[0];
  // which kinds of blank you miss, from your latest try at each passage of this level
  const missBy: Partial<Record<BunshoTag, number>> = {};
  const seenBy: Partial<Record<BunshoTag, number>> = {};
  for (const p of done) {
    for (const q of p.qs) seenBy[q.tag] = (seenBy[q.tag] ?? 0) + 1;
    for (const t of stats[p.id].miss ?? []) missBy[t] = (missBy[t] ?? 0) + 1;
  }
  const weakTags = TAGS.filter((t) => missBy[t]).sort((a, b) => missBy[b]! / seenBy[b]! - missBy[a]! / seenBy[a]!);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="Passage grammar: a short composition with four blanks, as in the grammar section of the exam. The blanks only make sense from the whole text, so read the paragraph around each one. Every blank explains what it tests.">文章の文法 Passage grammar</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={l} onChange={pick} options={[{ value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
          <span className="text-sm text-muted">{done.length} / {mine.length} done</span>
          <span className="flex-1" />
          {nextNew && <Button variant="primary" onClick={() => nav(`/practice/bunsho/${nextNew.id}`)}>Next new passage</Button>}
          {weakest && <Button onClick={() => nav(`/practice/bunsho/${weakest.id}`)}>Retry a missed one</Button>}
        </div>
      </Card>
      {weakTags.length > 0 && (
        <Card title="What you miss most (latest tries)">
          <ul className="space-y-2 text-sm">
            {weakTags.slice(0, 3).map((t) => (
              <li key={t}><b>{TAG_INFO[t].en}</b> <span className="text-muted">· missed {missBy[t]} of {seenBy[t]}</span><p className="text-muted">{TAG_INFO[t].tip}</p></li>
            ))}
          </ul>
        </Card>
      )}
      {!list && <p className="text-muted">Loading passages…</p>}
      {list && (
        <Card title={<>N{l} passages</>}>
          <div className="grid gap-2 sm:grid-cols-2">
            {mine.map((p) => {
              const s = stats[p.id];
              return (
                <Link key={p.id} to={`/practice/bunsho/${p.id}`} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-accent">
                  <span className="min-w-0 flex-1">
                    <span className="jp block truncate text-sm font-medium">{p.title}</span>
                    <span className="text-xs text-muted">{p.chars}字 · {p.qs.length} blanks · ~{Math.round(p.sec / 60)} min</span>
                  </span>
                  {s ? <span className={cx('shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold', s.ok === s.n ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>{s.ok}/{s.n}</span>
                    : <span className="shrink-0 text-xs text-muted">new</span>}
                </Link>
              );
            })}
          </div>
        </Card>
      )}
      <Card title="How to answer">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>Read the whole passage once without stopping at the blanks. You need to know who is writing, to whom, and what happened.</li>
          <li>At each blank, read the sentence before AND after it. Linking words and こそあ words depend on the previous sentence; endings often depend on a time word.</li>
          <li>Put your choice into the sentence and read it aloud in your head. If it sounds wrong in Japanese, it usually is.</li>
          <li>Budget about a minute per blank. If two options seem right, check the grammar around the blank (what it must connect to) rather than the meaning.</li>
        </ol>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {TAGS.map((t) => <div key={t} className="rounded-lg bg-panel2 p-2 text-xs"><b className="text-sm">{TAG_INFO[t].en}</b><p className="mt-0.5 text-muted">{TAG_INFO[t].tip}</p></div>)}
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- one passage

export function BunshoPassage() {
  const { id = '' } = useParams();
  const list = useBunsho();
  const stats = useBStats();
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
  const [seed, setSeed] = useState(0);
  const orders = useMemo(() => (p ? p.qs.map(() => shuffle4()) : []), [p, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = useCallback(() => {
    setPicks(p ? p.qs.map(() => null) : []); setChecked(false); setStart(Date.now()); setNow(Date.now()); setEn(false); setTok(null); setSeed((x) => x + 1);
  }, [p]);
  useEffect(() => { reset(); window.scrollTo(0, 0); }, [id, p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (checked) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [checked]);

  const sameLevel = (list ?? []).filter((x) => p && x.l === p.l);
  const nextP = (() => {
    if (!p) return undefined;
    const i = sameLevel.findIndex((x) => x.id === p.id);
    const after = [...sameLevel.slice(i + 1), ...sameLevel.slice(0, i)];
    return after.find((x) => !stats?.[x.id]) ?? after[0];
  })();
  const answered = picks.filter((x) => x !== null).length;
  const elapsed = checked ? took : Math.max(0, (now - start) / 1000);

  const check = async () => {
    if (!p) return;
    setTook(Math.round((Date.now() - start) / 1000)); setChecked(true); setTok(null);
    await saveBunshoResult(p, picks, orders);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
      if (e.key === 'Escape') setTok(null);
      if (tabbedTo(e.target) && (e.key === 'Enter' || e.key === ' ')) return;
      if (checked && e.key === 'Enter' && nextP) { e.preventDefault(); nav(`/practice/bunsho/${nextP.id}`); }
      if (!checked && e.key === 'Enter' && p && answered === p.qs.length) { e.preventDefault(); void check(); }
      // 1–4 fills the first empty blank; change one with a tap or Tab
      if (!checked && p && /^[1-4]$/.test(e.key)) {
        const k = Number(e.key) - 1;
        setPicks((ps) => { const qi = ps.findIndex((x) => x === null); return qi < 0 ? ps : ps.map((x, j) => (j === qi ? k : x)); });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!list) return <p className="text-muted">Loading passage…</p>;
  if (!p) return <Empty>No passage “{id}”. <Link className="text-accent underline" to="/practice/bunsho">Back to the list</Link></Empty>;
  const okCount = checked ? p.qs.filter((_, i) => picks[i] !== null && orders[i][picks[i]!] === 0).length : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/practice/bunsho" className="text-sm text-muted hover:text-ink">← 文章の文法</Link>
        <LevelBadge l={p.l} />
        <span className="jp font-semibold">{p.title}</span>
        <span className="flex-1" />
        <span className={cx('rounded-md px-2 py-0.5 font-mono text-sm tabular-nums', !checked && elapsed > p.sec ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-panel2')} title="Time so far / exam pace">{mmss(elapsed)} / {mmss(p.sec)}</span>
        <Segmented value={exam ? 'off' : 'on'} onChange={(v) => setExam(v === 'off')} options={[{ value: 'on', label: 'Furigana' }, { value: 'off', label: 'None (exam)' }]} />
      </div>
      <BunshoView p={p} picks={picks} onPick={(qi, k) => setPicks((ps) => ps.map((x, j) => (j === qi ? k : x)))} checked={checked} exam={exam} orders={orders} onTok={setTok} />
      <Card>
        {!checked ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled={!answered} onClick={() => void check()}>Check answers</Button>
            <span className="text-sm text-muted">{answered} / {p.qs.length} filled{answered && answered < p.qs.length ? ' (empty blanks count as wrong)' : ''}</span>
            <span className="kbd-hint text-xs text-muted">Keys: 1–4 fill the next blank · Enter checks</span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className={cx('text-lg font-semibold', okCount === p.qs.length ? 'text-emerald-600' : 'text-rose-600')}>{okCount} / {p.qs.length}</span>
              <span className="text-sm text-muted">in {mmss(took)}</span>
              <Loot className="mx-0" />
              <span className="flex-1" />
              <Button size="sm" onClick={() => setEn((x) => !x)}>{en ? 'Hide translation' : 'Show translation'}</Button>
              <Button onClick={reset}>Try again</Button>
              {nextP && <Button variant="primary" onClick={() => nav(`/practice/bunsho/${nextP.id}`)}>Next passage ↵</Button>}
            </div>
            {en && <p className="rounded-lg bg-panel2 p-3 text-sm leading-relaxed">{p.en}</p>}
          </div>
        )}
      </Card>
      {tok && (
        <div className="fixed inset-x-3 bottom-20 z-30 md:bottom-6 md:left-auto md:right-6 md:w-96">
          <TokenInfo pick={tok} className="shadow-lg" onClose={() => setTok(null)} />
        </div>
      )}
    </div>
  );
}
