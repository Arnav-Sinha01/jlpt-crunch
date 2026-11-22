import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as wanakana from 'wanakana';
import { db } from '../../db/db';
import { useData } from '../../data/store';
import type { KanaGroup } from '../../data/kana';
import type { AnatomyLesson, Level, Token } from '../../data/types';
import { BASIC_ROWS, VOICED_ROWS, KANA_SET_BY_ID, UNIT_BY_ID, kanaByRows, kanaSetItems } from '../../course/curriculum';
import { buildIsRight, grammarQs, indexVocab, kanaQs, kanjiQs, lessonQs, qAnswer, qPrompt, seeded, shuffle, vocabQs, type FreeQ, type VocabIndex } from '../../quiz/free';
import { readingMatches, toHira } from '../../lang/jp';
import { playWord, speak, stopAudio } from '../../lang/tts';
import { Furi, SentenceView } from '../../components/jp';
import { Button, Card, Kbd, PageTitle, Progress, Segmented, cx } from '../../components/ui';
import { TIERS, TIER_LABEL, rankTier, type Tier } from '../../components/Tier';
import { Marked, QuizItem } from '../grammar/GrammarViews';
import { answered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { releaseFocus, useHotkeys, type Hotkeys } from '../../lib/hotkeys';
import { dayKey } from '../../lib/dates';

// ------------------------------------------------------------------ quiz settings ⇄ URL
export type Src = 'kana' | 'vocab' | 'kanji' | 'grammar' | 'unit';
type Filter = 'all' | 'started' | 'new' | 'missed';
export interface QuizCfg {
  src: Src;
  script: 'hiragana' | 'katakana' | 'both';
  rows: string[];
  groups: KanaGroup[];
  /** a course kana set, kept only for the label */
  set?: string;
  levels: Level[];
  tiers: Tier[];
  /** words: also the optional N3+ extra words (not tiered, so the tier choice doesn't apply to them) */
  x?: boolean;
  filter: Filter;
  unit?: string;
  mode: string;
  /** questions; 0 = everything in the selection */
  n: number;
}
const DEFAULT_MODE: Record<Src, string> = { kana: 'mix', vocab: 'meaning', kanji: 'meaning', grammar: 'mix', unit: 'mix' };
export const MODES: Record<Exclude<Src, 'unit'>, [string, string][]> = {
  kana: [['mix', 'Mixed'], ['read', 'See kana → type romaji'], ['pick', 'See romaji → pick kana'], ['listen', 'Hear it → pick kana']],
  vocab: [['meaning', 'Word → meaning'], ['word', 'Meaning → word'], ['reading', 'Type the reading'], ['listen', 'Hear it → meaning'], ['mix', 'Mixed']],
  kanji: [['meaning', 'Kanji → meaning'], ['kanji', 'Meaning → kanji'], ['reading', 'Read a word with it'], ['mix', 'Mixed']],
  grammar: [['mix', 'Mixed'], ['exam', 'Exam questions'], ['build', 'Build the sentence']],
};
const list = (s: string | null) => (s ? s.split(',').filter(Boolean) : []);

export function parseCfg(p: URLSearchParams): QuizCfg {
  const src = (['kana', 'vocab', 'kanji', 'grammar', 'unit'].includes(p.get('src') ?? '') ? p.get('src') : 'kana') as Src;
  const set = p.get('set') && KANA_SET_BY_ID.get(p.get('set')!) ? p.get('set')! : undefined;
  const ks = set ? KANA_SET_BY_ID.get(set)! : undefined;
  const levels = list(p.get('l')).map(Number).filter((l): l is Level => l === 5 || l === 4 || l === 3);
  const tiers = list(p.get('tier')).filter((t): t is Tier => TIERS.includes(t as Tier));
  const n = p.get('n');
  return {
    src,
    script: ks?.script ?? ((['hiragana', 'katakana', 'both'].includes(p.get('script') ?? '') ? p.get('script') : 'hiragana') as QuizCfg['script']),
    rows: ks ? ks.rows ?? [] : p.has('rows') ? list(p.get('rows')) : BASIC_ROWS,
    groups: ks ? ks.groups ?? [] : (list(p.get('groups')) as KanaGroup[]),
    set,
    levels: levels.length ? levels : [5],
    tiers: tiers.length ? tiers : [...TIERS],
    ...(src === 'vocab' && p.get('x') === '1' ? { x: true } : {}),
    filter: (['all', 'started', 'new', 'missed'].includes(p.get('f') ?? '') ? p.get('f') : 'all') as Filter,
    unit: p.get('unit') ?? undefined,
    mode: p.get('mode') ?? DEFAULT_MODE[src],
    n: n === null ? (src === 'kana' ? 0 : 20) : Math.max(0, Number(n) || 0),
  };
}
export function cfgQuery(c: QuizCfg): string {
  const p = new URLSearchParams({ src: c.src });
  if (c.src === 'kana') {
    if (c.set) p.set('set', c.set);
    else { p.set('script', c.script); p.set('rows', c.rows.join(',')); if (c.groups.length) p.set('groups', c.groups.join(',')); }
  } else if (c.src === 'unit') p.set('unit', c.unit ?? '');
  else { p.set('l', c.levels.join(',')); if (c.tiers.length < 3) p.set('tier', c.tiers.join(',')); if (c.filter !== 'all') p.set('f', c.filter); if (c.src === 'vocab' && c.x) p.set('x', '1'); }
  p.set('mode', c.mode);
  p.set('n', String(c.n));
  return p.toString();
}
const SCRIPT_LABEL = { hiragana: 'Hiragana', katakana: 'Katakana', both: 'Hiragana + katakana' };
const FILTER_LABEL: Record<Filter, string> = { all: '', started: 'started only', new: 'not started', missed: 'missed before' };
const modeLabel = (c: QuizCfg) => (c.src === 'unit' ? '' : MODES[c.src].find((m) => m[0] === c.mode)?.[1] ?? c.mode);
export function cfgLabel(c: QuizCfg): string {
  const tiers = c.tiers.length === 3 ? '' : c.tiers.map((t) => `${t} ${TIER_LABEL[t]}`).join(' + ');
  const lv = c.levels.map((l) => `N${l}`).join('+');
  const head = c.src === 'kana'
    ? c.set ? KANA_SET_BY_ID.get(c.set)!.title : `${SCRIPT_LABEL[c.script]} ${c.rows.length === BASIC_ROWS.length && c.rows.every((r, i) => r === BASIC_ROWS[i]) ? 'chart' : c.rows.join('')}${c.groups.includes('yoon') ? ' +ゃゅょ' : ''}${c.groups.includes('extended') ? ' +ファ…' : ''}`
    : c.src === 'unit' ? `Unit quiz: ${UNIT_BY_ID.get(c.unit ?? '')?.title ?? '?'}`
    : `${lv}${c.src === 'vocab' && c.x ? ' + extra' : ''} ${c.src === 'vocab' ? 'words' : c.src === 'kanji' ? 'kanji' : 'grammar'}`;
  return [head, tiers, FILTER_LABEL[c.filter], modeLabel(c), c.n ? `${c.n} questions` : 'all'].filter(Boolean).join(' · ');
}

// ------------------------------------------------------------------ building the question list
interface Snapshot { started: Set<string>; missed: Set<string> }
async function snapshot(): Promise<Snapshot> {
  const [cardIds, known, mistakes] = await Promise.all([
    db.cards.toCollection().primaryKeys(),
    db.progress.where('sweep').equals('known').primaryKeys(),
    db.mistakes.toArray(),
  ]);
  return { started: new Set([...cardIds.map((id) => String(id).split('#')[0]), ...known.map(String)]), missed: new Set(mistakes.filter((m) => !m.resolved).map((m) => m.itemId)) };
}
const useSnapshot = () => useLiveQuery(snapshot, []);

/** Takes `n` questions, one item at a time round-robin, so a short quiz still covers many different items. */
function spread(qs: FreeQ[], n: number, rnd: () => number): FreeQ[] {
  if (!n || qs.length <= n) return shuffle(qs, rnd);
  const groups = new Map<string, FreeQ[]>();
  for (const q of shuffle(qs, rnd)) (groups.get(q.itemId) ?? groups.set(q.itemId, []).get(q.itemId)!).push(q);
  const gs = [...groups.values()];
  const out: FreeQ[] = [];
  for (let r = 0; out.length < n; r++) { let any = false; for (const g of gs) if (g[r] && out.length < n) { out.push(g[r]); any = true; } if (!any) break; }
  return shuffle(out, rnd);
}

type Data = ReturnType<typeof useData.getState>;
export function poolOf(c: QuizCfg, d: Data, snap?: Snapshot) {
  const keep = (id: string) => c.filter === 'all' || !snap ? true : c.filter === 'started' ? snap.started.has(id) : c.filter === 'new' ? !snap.started.has(id) : snap.missed.has(id);
  return {
    kana: () => (c.set ? kanaSetItems(KANA_SET_BY_ID.get(c.set)!) : kanaByRows(c.script, c.rows, c.groups)),
    vocab: () => [...d.vocab.filter((v) => c.levels.includes(v.l) && c.tiers.includes(rankTier(v, d.vocab)) && keep(v.id)), ...(c.src === 'vocab' && c.x ? d.extraVocab.filter((v) => keep(v.id)) : [])],
    kanji: () => d.studyKanji.filter((k) => c.levels.includes(k.l as Level) && c.tiers.includes(rankTier(k, d.studyKanji)) && keep(`k:${k.c}`)),
    grammar: () => d.grammar.filter((g) => c.levels.includes(g.l) && c.tiers.includes(g.tier) && keep(`g:${g.id}`)),
  };
}

export function makeQs(c: QuizCfg, d: Data, ix: VocabIndex, snap: Snapshot | undefined, anatomy: AnatomyLesson[] | undefined, rnd: () => number): FreeQ[] {
  const pool = poolOf(c, d, snap);
  const n = c.n || Infinity;
  switch (c.src) {
    case 'kana': return kanaQs(shuffle(pool.kana(), rnd).slice(0, n), c.mode as never, rnd);
    case 'vocab': return vocabQs(shuffle(pool.vocab(), rnd).slice(0, n + 5), c.mode as never, ix, rnd).slice(0, n);
    case 'kanji': return kanjiQs(shuffle(pool.kanji(), rnd).slice(0, n + 5), c.mode as never, d.studyKanji, d.kanjiByChar, d.vocabById, rnd).slice(0, n);
    case 'grammar': return spread(grammarQs(pool.grammar(), c.mode as never, rnd), c.n, rnd);
    case 'unit': {
      const u = UNIT_BY_ID.get(c.unit ?? '');
      if (!u) return [];
      const kana = u.bricks.filter((b) => b.startsWith('k:')).flatMap((b) => kanaSetItems(KANA_SET_BY_ID.get(b.slice(2))!));
      if (kana.length) return kanaQs(shuffle(kana, rnd).slice(0, n), 'mix', rnd);
      const pts = u.bricks.filter((b) => b.startsWith('g:')).map((b) => d.grammarById.get(b.slice(2))).filter((g): g is NonNullable<typeof g> => !!g);
      const lessons = u.bricks.filter((b) => b.startsWith('a:')).map((b) => anatomy?.find((l) => l.id === b.slice(2))).filter((l): l is AnatomyLesson => !!l);
      return spread([...grammarQs(pts, 'mix', rnd), ...lessons.flatMap(lessonQs)], c.n, rnd);
    }
  }
}

// ------------------------------------------------------------------ recent quizzes (this device)
const RECENT = 'jlpt-quiz-recent';
interface Recent { q: string; label: string; best: number; last: number; plays: number; ts: number; pin?: boolean }
function loadRecents(): Recent[] { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]') as Recent[]; } catch { return []; } }
function saveRecents(r: Recent[]) {
  const pinned = r.filter((x) => x.pin), rest = r.filter((x) => !x.pin).sort((a, b) => b.ts - a.ts).slice(0, 8);
  try { localStorage.setItem(RECENT, JSON.stringify([...pinned, ...rest])); } catch { /* storage off */ }
  window.dispatchEvent(new Event('jlpt-quiz-recent'));
}
function recordPlay(q: string, label: string, pct: number) {
  const r = loadRecents();
  const x = r.find((y) => y.q === q);
  if (x) { x.best = Math.max(x.best, pct); x.last = pct; x.plays++; x.ts = Date.now(); x.label = label; } else r.push({ q, label, best: pct, last: pct, plays: 1, ts: Date.now() });
  saveRecents(r);
}
function useRecents(): [Recent[], (r: Recent[]) => void] {
  const [r, setR] = useState(loadRecents);
  useEffect(() => { const on = () => setR(loadRecents()); window.addEventListener('jlpt-quiz-recent', on); return () => window.removeEventListener('jlpt-quiz-recent', on); }, []);
  return [r, saveRecents];
}

export function RecentQuizzes({ only, title = 'Play again' }: { only?: Src; title?: string }) {
  const [rs, save] = useRecents();
  const shown = rs.filter((r) => !only || new URLSearchParams(r.q).get('src') === only).sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || b.ts - a.ts);
  if (!shown.length) return null;
  return (
    <Card title={title}>
      <ul className="divide-y divide-line">
        {shown.map((r) => (
          <li key={r.q} className="flex items-center gap-2 py-2">
            <button title={r.pin ? 'Unpin' : 'Pin to the top'} onClick={() => save(rs.map((x) => (x.q === r.q ? { ...x, pin: !x.pin } : x)))} className={cx('text-lg leading-none', r.pin ? 'text-amber-500' : 'text-muted opacity-50 hover:opacity-100')}>★</button>
            <Link to={`/quiz/play?${r.q}`} className="min-w-0 flex-1 hover:text-accent">
              <div className="jp truncate text-sm font-medium">{r.label}</div>
              <div className="text-xs text-muted">best {r.best}% · last {r.last}% · played {r.plays}×</div>
            </Link>
            <Link to={`/quiz/play?${r.q}`} className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink">▶ Play</Link>
            <button title="Remove" onClick={() => save(rs.filter((x) => x.q !== r.q))} className="px-1 text-muted hover:text-rose-500">×</button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ------------------------------------------------------------------ builder
function Chips<T extends string | number>({ options, value, onChange }: { options: { value: T; label: ReactNode }[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o.value);
        return <button key={String(o.value)} onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])} className={cx('rounded-lg border px-2.5 py-1 text-sm', on ? 'border-accent bg-accent/15 font-semibold text-ink' : 'border-line text-muted hover:border-accent')}>{o.label}</button>;
      })}
    </div>
  );
}
const kataOf = (s: string) => wanakana.toKatakana(s);

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid gap-1.5 sm:grid-cols-[7rem_1fr] sm:items-start"><div className="pt-1 text-xs font-semibold uppercase tracking-wide text-muted">{label}</div><div>{children}</div></div>;
}

export function QuizBuilder({ lockSrc, initial }: { lockSrc?: Src; initial?: QuizCfg }) {
  const [params] = useSearchParams();
  const [c, setC] = useState<QuizCfg>(() => initial ?? parseCfg(params));
  const d = useData();
  const snap = useSnapshot();
  const nav = useNavigate();
  const up = (x: Partial<QuizCfg>) => setC((o) => ({ ...o, set: undefined, ...x }));
  const pool = useMemo(() => {
    if (c.src === 'unit') return 0;
    return poolOf(c, d, snap)[c.src]().length;
  }, [c, d, snap]);
  const kanaRows = (rows: string[]) => rows.map((r) => ({ value: r, label: <span className="jp">{c.script === 'katakana' ? kataOf(r) : r}</span> }));
  return (
    <div className="space-y-4">
      {!lockSrc && (
        <Segmented value={c.src === 'unit' ? 'grammar' : c.src} onChange={(src) => setC((o) => ({ ...o, src, set: undefined, mode: DEFAULT_MODE[src], n: src === 'kana' ? 0 : 20 }))}
          options={[{ value: 'kana' as Src, label: 'Kana' }, { value: 'vocab' as Src, label: 'Words' }, { value: 'kanji' as Src, label: 'Kanji' }, { value: 'grammar' as Src, label: 'Grammar' }]} />
      )}
      {c.src === 'kana' ? (
        <div className="space-y-3">
          <Row label="Script"><Segmented value={c.script} onChange={(script) => up({ script, groups: script === 'hiragana' ? c.groups.filter((g) => g !== 'extended') : c.groups })} options={[{ value: 'hiragana', label: 'ひらがな' }, { value: 'katakana', label: 'カタカナ' }, { value: 'both', label: 'Both' }]} /></Row>
          <Row label="Rows">
            <div className="space-y-1.5">
              <Chips options={kanaRows(BASIC_ROWS)} value={c.rows} onChange={(rows) => up({ rows })} />
              <Chips options={[...kanaRows(VOICED_ROWS)]} value={c.rows} onChange={(rows) => up({ rows })} />
              <Chips options={[{ value: 'yoon' as KanaGroup, label: <span className="jp">{c.script === 'katakana' ? 'キャ キュ キョ' : 'きゃ きゅ きょ'}</span> }, ...(c.script !== 'hiragana' ? [{ value: 'extended' as KanaGroup, label: <span className="jp">ファ ティ ウィ…</span> }] : [])]} value={c.groups} onChange={(groups) => up({ groups })} />
              <div className="flex flex-wrap gap-2 text-xs">
                <button className="text-accent hover:underline" onClick={() => up({ rows: BASIC_ROWS, groups: [] })}>Basic chart</button>
                <button className="text-accent hover:underline" onClick={() => up({ rows: [...BASIC_ROWS, ...VOICED_ROWS], groups: c.script === 'hiragana' ? ['yoon'] : ['yoon', 'extended'] })}>Everything</button>
                <button className="text-accent hover:underline" onClick={() => up({ rows: [], groups: [] })}>Clear</button>
              </div>
            </div>
          </Row>
        </div>
      ) : (
        <div className="space-y-3">
          <Row label="Level"><Chips options={[5, 4, 3].map((l) => ({ value: l as Level, label: `N${l}` }))} value={c.levels} onChange={(levels) => up({ levels })} /></Row>
          <Row label="Tier"><Chips options={TIERS.map((t) => ({ value: t, label: `${t} ${TIER_LABEL[t]}` }))} value={c.tiers} onChange={(tiers) => up({ tiers })} /></Row>
          {c.src === 'vocab' && d.extraVocab.length > 0 && <Row label="Extra words"><Segmented value={c.x ? 'on' : 'off'} onChange={(v) => up({ x: v === 'on' })} options={[{ value: 'off', label: 'Lists only' }, { value: 'on', label: `+ ${d.extraVocab.length} N3+ extra words` }]} /></Row>}
          <Row label="Which"><Segmented value={c.filter} onChange={(filter) => up({ filter })} options={[{ value: 'all' as Filter, label: 'All' }, { value: 'started' as Filter, label: 'Started' }, { value: 'new' as Filter, label: 'Not started' }, { value: 'missed' as Filter, label: 'Missed before' }]} /></Row>
        </div>
      )}
      {c.src !== 'unit' && <Row label="Question"><Chips options={MODES[c.src].map(([value, label]) => ({ value, label }))} value={[c.mode]} onChange={(v) => v.length && up({ mode: v[v.length - 1] })} /></Row>}
      <Row label="How many"><Segmented value={c.n} onChange={(n) => up({ n })} options={[10, 20, 50, 0].map((n) => ({ value: n, label: n ? String(n) : 'All' }))} /></Row>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" size="lg" disabled={!pool || (c.src !== 'kana' && !c.levels.length)} onClick={() => nav(`/quiz/play?${cfgQuery(c)}`)}>▶ Start quiz</Button>
        <span className="text-sm text-muted">{pool ? `${pool} ${c.src === 'kana' ? 'kana' : c.src === 'vocab' ? 'words' : c.src === 'kanji' ? 'kanji' : 'grammar points'} in this selection` : 'Nothing selected'}</span>
      </div>
    </div>
  );
}

export function QuizHome() {
  const [params] = useSearchParams();
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="Pick anything and quiz yourself on it, as often as you like: a kana row, N5 core words, N4 kanji, grammar, or building sentences. Quizzes never change your review schedule; wrong answers go to the mistake notebook.">問 Quiz anything</PageTitle>
      <Card><QuizBuilder key={params.toString()} /></Card>
      <RecentQuizzes />
      <p className="text-center text-xs text-muted">Each course unit also has its own quiz: Course → open a unit → Unit quiz.</p>
    </div>
  );
}

// ------------------------------------------------------------------ playing
export function QuizPlay() {
  const [params] = useSearchParams();
  const c = useMemo(() => parseCfg(params), [params]);
  const key = cfgQuery(c);
  const d = useData();
  const ix = useMemo(() => indexVocab(d.vocab), [d.vocab]);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [qs, setQs] = useState<FreeQ[] | null>(null);
  useEffect(() => {
    if (!d.ready) return;
    let live = true;
    void (async () => {
      const [snap, anatomy] = await Promise.all([snapshot(), c.src === 'unit' ? d.loadAnatomy() : Promise.resolve(undefined)]);
      if (live) setQs(makeQs(c, d, ix, snap, anatomy, seeded(seed)));
    })();
    return () => { live = false; };
  }, [key, seed, d.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const label = cfgLabel(c);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link to="/quiz" className="text-muted hover:text-ink">← Quiz anything</Link>
        <Link to={`/quiz?${key}`} className="text-accent hover:underline">Change this quiz</Link>
      </div>
      <h1 className="jp text-lg font-semibold">{label}</h1>
      <Card>
        {!qs ? <p className="text-muted">Loading…</p>
          : !qs.length ? <p className="text-muted">Nothing to quiz in this selection. <Link className="text-accent" to={`/quiz?${key}`}>Change it</Link></p>
          : <QuizRunner key={seed} qs={qs} onceKey={key} onNew={() => setSeed((s) => s + 1)} onFinish={(r) => recordPlay(key, label, Math.round((r.ok / (r.n || 1)) * 100))} />}
      </Card>
    </div>
  );
}

export interface QuizResult { ok: number; n: number; missed: FreeQ[]; round: number }
interface LogRow { q: FreeQ; ok: boolean; chosen: string }

/** Runs a list of free questions with instant feedback, then offers replay: all, only the misses, or a fresh set. */
export function QuizRunner({ qs, onFinish, onceKey, onNew, after }: { qs: FreeQ[]; onFinish?: (r: QuizResult) => void; onceKey?: string; onNew?: () => void; after?: (r: QuizResult) => ReactNode }) {
  const [listQ, setList] = useState(qs);
  const [i, setI] = useState(0);
  const [log, setLog] = useState<LogRow[]>([]);
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<LogRow | null>(null);
  const reported = useRef(-1);
  useEffect(() => { setList(qs); setI(0); setLog([]); setRes(null); setRound(0); }, [qs]);
  const cur = listQ[i];
  const next = () => { stopAudio(); setRes(null); setI((x) => x + 1); };
  const result = (ok: boolean, chosen: string, o: { override?: boolean } = {}) => {
    if (!cur) return;
    const row = { q: cur, ok, chosen };
    setRes(row);
    setLog((l) => [...l, row]);
    if (cur.track === 'kana') answered('kana', ok, { combo: false });
    else answered(cur.k === 'gram' ? 'grammar' : 'quiz', ok, o.override ? { combo: false } : {});
    if (!ok) void db.mistakes.add({ itemId: cur.itemId, track: cur.track, kind: cur.kind, prompt: qPrompt(cur), chosen, correct: qAnswer(cur), ts: Date.now() });
  };
  const right = log.filter((x) => x.ok).length;
  const summary: QuizResult = { ok: right, n: log.length, missed: log.filter((x) => !x.ok).map((x) => x.q), round };
  useEffect(() => {
    if (cur || !log.length || reported.current === round) return;
    reported.current = round;
    onFinish?.(summary);
  });
  const restart = (l: FreeQ[], r: number) => { setList(l); setI(0); setLog([]); setRes(null); setRound(r); reported.current = -1; };
  const missed = log.filter((x) => !x.ok);
  const replayMissed = () => restart(shuffle(missed.map((x) => x.q)), round + 1);
  const replayAll = () => restart(shuffle(log.map((x) => x.q)), round + 1);
  useHotkeys(cur ? {
    r: () => replayQ(cur, !!res),
    Enter: res && next, ' ': res && next, ArrowRight: res && next,
  } : {
    // no Enter here: a second press after "Finish" would restart the quiz before you've seen the results
    '1': missed.length > 0 && replayMissed, '2': replayAll, '3': onNew,
  });

  if (!cur) {
    const pct = Math.round((right / (log.length || 1)) * 100);
    return (
      <div className="space-y-4">
        <div className="text-center">
          <div className="text-4xl font-semibold">{right} / {log.length}</div>
          <div className="text-muted">{pct}% correct{round > 0 ? ` · replay ${round}` : ''}</div>
          <div className="mt-1 text-sm">{pct === 100 ? 'Perfect. Play it again tomorrow to keep it.' : pct >= 85 ? 'Solid. Replay the misses until they stick.' : 'Replay the ones you missed now, while the answers are fresh.'}</div>
        </div>
        {log.length >= 10 && <Loot once={onceKey ? `quiz:${onceKey}:${dayKey()}` : undefined} />}
        <div className="flex flex-wrap justify-center gap-2">
          {missed.length > 0 && <Button variant="primary" onClick={replayMissed}>↻ Replay the {missed.length} I missed <Kbd>1</Kbd></Button>}
          <Button variant={missed.length ? 'secondary' : 'primary'} onClick={replayAll}>↻ Replay all {log.length} <Kbd>2</Kbd></Button>
          {onNew && <Button onClick={onNew}>New questions <Kbd>3</Kbd></Button>}
        </div>
        {after?.(summary)}
        {missed.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase text-muted">Missed</div>
            {missed.map((m, k) => (
              <div key={k} className="flex items-start gap-3 rounded-lg border border-line px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="jp text-sm"><Marked text={qPrompt(m.q)} /></div>
                  <div className="jp text-sm"><span className="text-emerald-600 dark:text-emerald-300">✓ {qAnswer(m.q)}</span>{m.chosen && <span className="ml-2 text-rose-600 dark:text-rose-300">✗ {m.chosen}</span>}</div>
                </div>
                {m.q.info?.link && <Link to={m.q.info.link} className="shrink-0 text-sm text-accent hover:underline">Open</Link>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <div className="mb-4 flex items-center gap-3 text-sm text-muted">
        <Progress value={i} max={listQ.length} className="flex-1" /><span>{i + 1}/{listQ.length}</span>
        <span className="text-emerald-600">{right}✓</span><span className="text-rose-600">{log.length - right}✗</span>
      </div>
      <QView key={`${round}-${i}`} q={cur} onResult={result} />
      {res && (
        <div className="mt-4 space-y-3">
          <Feedback q={cur} ok={res.ok} />
          <div className="flex justify-end"><Button variant="primary" onClick={next}>{i + 1 < listQ.length ? 'Next' : 'Finish'} <Kbd>Enter</Kbd></Button></div>
        </div>
      )}
    </div>
  );
}

function sayIt(s: { text?: string; w?: string; r?: string }) { if (s.w && s.r) void playWord(s.w, s.r); else if (s.text) void speak(s.text); }
/** R: the question's own sound if it has one, otherwise (once answered) the word in the feedback. */
function replayQ(q: FreeQ, answered: boolean) {
  if ((q.k === 'mc' || q.k === 'type') && q.p.say) return sayIt(q.p.say);
  const i = q.info;
  if (!answered || !i?.w) return;
  if (q.track === 'vocab') void playWord(i.w, i.r ?? i.w);
  else if (q.track === 'kana') void speak(i.w);
}

function Feedback({ q, ok }: { q: FreeQ; ok: boolean }) {
  const i = q.info;
  if (q.k === 'build') return null;
  if (q.k === 'gram') return i?.link ? (
    <Link to={i.link} className="block rounded-lg bg-panel2 px-3 py-2 hover:ring-1 hover:ring-accent">
      <span className="jp font-medium"><Marked text={q.title} /></span> <span className="text-sm text-muted">— {q.sub}</span>
    </Link>
  ) : null;
  if (!i) return null;
  return (
    <div className={cx('flex items-start gap-3 rounded-lg px-3 py-2', ok ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
      <div className="min-w-0 flex-1 text-sm">
        <div><span className="jp text-lg font-medium">{i.w}</span>{i.r && i.r !== i.w && <span className="jp ml-2 text-muted">{i.r}</span>}{i.m && <span className="ml-2">= {i.m}</span>}</div>
        {i.note && <div className="jp text-muted">{i.note}</div>}
      </div>
      {(q.track === 'vocab' || q.track === 'kana') && i.w && <button className="text-lg" title="Play (R)" aria-label="Play" onClick={() => (q.track === 'vocab' ? void playWord(i.w!, i.r ?? i.w!) : void speak(i.w!))}>🔊</button>}
      {i.link && <Link to={i.link} className="text-sm text-accent hover:underline">Open</Link>}
    </div>
  );
}

type OnResult = (ok: boolean, chosen: string, o?: { override?: boolean }) => void;
function QView({ q, onResult }: { q: FreeQ; onResult: OnResult }) {
  switch (q.k) {
    case 'mc': return <McView q={q} onResult={onResult} />;
    case 'type': return <TypeView q={q} onResult={onResult} />;
    case 'gram': return <div><div className="mb-2 text-xs text-muted">{q.kind === 'anatomy' ? 'Lesson check' : 'Grammar'}</div><QuizItem q={q.q} onAnswer={(ok, chosen) => onResult(ok, chosen)} /></div>;
    case 'build': return <BuildView q={q} onResult={onResult} />;
  }
}

function Prompt({ p }: { p: Extract<FreeQ, { k: 'mc' }>['p'] }) {
  useEffect(() => { if (p.say) sayIt(p.say); }, [p]);
  return (
    <div className="text-center">
      <div className="text-sm text-muted">{p.label}</div>
      {p.jp && <div className={cx('jp mt-2', p.size === 'xl' ? 'text-7xl sm:text-8xl' : 'text-4xl sm:text-5xl')}>{p.jp}</div>}
      {!p.jp && p.en && <div className={cx('mt-2 font-semibold', p.size === 'xl' ? 'font-mono text-5xl' : 'text-2xl')}>{p.en}</div>}
      {p.say && <div className="mt-3"><Button size="lg" onClick={() => sayIt(p.say!)}>🔊 Play again <Kbd>R</Kbd></Button></div>}
    </div>
  );
}

function McView({ q, onResult }: { q: Extract<FreeQ, { k: 'mc' }>; onResult: OnResult }) {
  const [picked, setPicked] = useState<number | null>(null);
  const choose = (k: number) => { if (picked !== null) return; releaseFocus(); setPicked(k); onResult(k === q.a, q.opts[k].text); };
  useHotkeys(Object.fromEntries(q.opts.map((_, k) => [String(k + 1), () => choose(k)])), picked === null);
  const big = q.opts.every((o) => o.jp && o.text.length <= 3);
  return (
    <div>
      <Prompt p={q.p} />
      <div className={cx('mt-6 grid gap-2', big ? 'grid-cols-2 sm:grid-cols-4' : 'sm:grid-cols-2')}>
        {q.opts.map((o, k) => (
          <button key={k} onClick={() => choose(k)} className={cx('relative flex items-center gap-3 rounded-xl border px-3 text-left transition', big ? 'justify-center py-4' : 'py-3',
            picked === null ? 'border-line hover:border-accent' : k === q.a ? 'border-emerald-500 bg-emerald-500/15' : k === picked ? 'border-rose-500 bg-rose-500/15' : 'border-line opacity-60')}>
            {big ? <span className="kbd-hint absolute left-2 top-1 font-mono text-[11px] text-muted">{k + 1}</span> : <Kbd>{k + 1}</Kbd>}
            <span className="min-w-0">
              <span className={cx(o.jp && 'jp', big ? 'text-4xl' : o.jp ? 'text-xl' : 'text-sm sm:text-base')}>{o.text}</span>
              {picked !== null && o.why && k !== q.a && <span className="jp block text-xs text-muted">{o.why}</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TypeView({ q, onResult }: { q: Extract<FreeQ, { k: 'type' }>; onResult: OnResult }) {
  const [val, setVal] = useState('');
  const [res, setRes] = useState<boolean | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const submit = (giveUp = false) => {
    if (res !== null) return;
    const v = val.trim().toLowerCase();
    const ok = !giveUp && !!v && (q.ime === 'romaji'
      ? q.accept.includes(v) || (q.track === 'kana' && !!q.info?.w && wanakana.toHiragana(v) === toHira(q.info.w))
      : q.accept.some((a) => readingMatches(v, a)));
    setRes(ok);
    onResult(ok, val.trim());
  };
  return (
    <div>
      <Prompt p={q.p} />
      <div className="mt-6 flex flex-col items-center gap-2">
        <input ref={ref} value={val} readOnly={res !== null} onChange={(e) => setVal(q.ime === 'kana' ? wanakana.toHiragana(e.target.value, { IMEMode: true }) : e.target.value)}
          onKeyDown={(e) => { if (res !== null) return; if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); submit(true); } }}
          autoCapitalize="off" autoComplete="off" spellCheck={false} placeholder={q.ime === 'kana' ? 'type in romaji → かな' : 'romaji'}
          className={cx('w-64 max-w-full rounded-xl border bg-panel2 px-4 py-3 text-center text-2xl outline-none', q.ime === 'kana' ? 'jp' : 'font-mono',
            res === null ? 'border-line focus:border-accent' : res ? 'border-emerald-500' : 'border-rose-500')} />
        {res === null ? (
          <div className="flex gap-2"><Button variant="primary" onClick={() => submit()}>Check <Kbd>Enter</Kbd></Button><Button variant="ghost" onClick={() => submit(true)}>I don’t know <Kbd>Esc</Kbd></Button></div>
        ) : !res && <div className="jp text-lg">Answer: <b>{q.answer}</b></div>}
      </div>
    </div>
  );
}

function Tile({ c, onClick, dim, n }: { c: Token[]; onClick?: () => void; dim?: boolean; n?: number }) {
  return (
    <button onClick={onClick} disabled={!onClick} className={cx('relative rounded-lg border px-2.5 py-1 text-xl leading-loose transition', dim ? 'border-dashed border-line text-transparent' : 'border-line bg-panel2 hover:border-accent')}>
      {n !== undefined && !dim && <span className="kbd-hint absolute left-1 top-0 font-mono text-[10px] leading-tight text-muted">{n % 10}</span>}
      <span className={cx(dim && 'invisible')}>{c.map((t, i) => <Furi key={i} w={t[0]} r={t[2]} />)}</span>
    </button>
  );
}

function BuildView({ q, onResult }: { q: Extract<FreeQ, { k: 'build' }>; onResult: OnResult }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [state, setState] = useState<'build' | 'right' | 'wrong' | 'done'>('build');
  const all = picked.length === q.chunks.length;
  const check = () => {
    if (!all || state !== 'build') return;
    if (buildIsRight(q, picked)) { setState('right'); onResult(true, ''); } else setState('wrong');
  };
  const chosen = () => picked.map((i) => q.chunks[i].map((t) => t[0]).join('')).join(' ');
  const settle = (ok: boolean) => { setState('done'); onResult(ok, chosen(), { override: ok }); };
  const add = (x: number) => setPicked((p) => (p.includes(x) ? p : [...p, x]));
  const keys: Hotkeys = {};
  if (state === 'build') {
    q.order.slice(0, 10).forEach((x, k) => { keys[String((k + 1) % 10)] = () => add(x); });
    keys.Enter = check;
    keys.Backspace = () => setPicked((p) => p.slice(0, -1));
    keys.Escape = () => setPicked([]);
  } else if (state === 'wrong') {
    keys.Enter = () => settle(false);
    keys.o = () => settle(true);
  }
  useHotkeys(keys);
  return (
    <div>
      <div className="text-center">
        <div className="text-sm text-muted">Build the sentence: tap the pieces in order<span className="kbd-hint"> (or press their numbers)</span></div>
        <div className="mt-2 text-xl font-semibold">{q.en}</div>
      </div>
      <div className={cx('mt-5 flex min-h-[3.5rem] flex-wrap items-center gap-1.5 rounded-xl border-2 border-dashed p-2', state === 'build' ? 'border-line' : state === 'wrong' ? 'border-rose-500' : 'border-emerald-500')}>
        {picked.map((x, k) => <Tile key={k} c={q.chunks[x]} onClick={state === 'build' ? () => setPicked((p) => p.filter((_, j) => j !== k)) : undefined} />)}
        {!picked.length && <span className="px-2 text-sm text-muted">Your sentence goes here</span>}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {q.order.map((x, k) => (picked.includes(x) ? <Tile key={x} c={q.chunks[x]} dim /> : <Tile key={x} c={q.chunks[x]} n={state === 'build' && k < 10 ? k + 1 : undefined} onClick={state === 'build' ? () => add(x) : undefined} />))}
      </div>
      {state === 'build' && (
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="primary" disabled={!all} onClick={check}>Check <Kbd>Enter</Kbd></Button>
          {picked.length > 0 && <Button variant="ghost" onClick={() => setPicked([])}>Clear <Kbd>Esc</Kbd></Button>}
        </div>
      )}
      {state !== 'build' && (
        <div className="mt-4 space-y-2 rounded-lg bg-panel2 p-3">
          <div className="text-xs font-semibold uppercase text-muted">{state === 'right' ? '✓ Right' : 'The original sentence'}</div>
          <SentenceView s={{ id: -1, j: q.j, e: q.en, t: q.t }} />
          {q.info?.link && <Link to={q.info.link} className="text-sm text-accent hover:underline">Open the grammar point</Link>}
          {state === 'wrong' && (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="primary" onClick={() => settle(false)}>Got it <Kbd>Enter</Kbd></Button>
              <Button onClick={() => settle(true)}>My order also works <Kbd>O</Kbd></Button>
            </div>
          )}
        </div>
      )}
      <p className="mt-3 text-center text-xs text-muted">Tap a placed piece to take it back.<span className="kbd-hint"> Keys: the numbers place pieces, Backspace takes the last one back, Esc clears, Enter checks.</span></p>
    </div>
  );
}
