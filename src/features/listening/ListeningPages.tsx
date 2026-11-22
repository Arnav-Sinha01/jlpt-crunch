import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { dataUrl, useData } from '../../data/store';
import type { Level, ListenItem, ListenKind, Speaker, Token } from '../../data/types';
import { TokenInfo } from '../../components/jp';
import { Button, Card, Kbd, LevelBadge, PageTitle, Segmented, cx } from '../../components/ui';
import { releaseFocus, tabbedTo } from '../../lib/hotkeys';
import { answered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { Words } from '../reading/ReadingPages';

export const LISTENING_STATS = 'listeningStats';
/** last result per question (synced: the newer ts wins) */
export interface LStat { ok: boolean; ts: number; tries: number }
export type LStats = Record<string, LStat>;

export const LKIND: Record<ListenKind, { jp: string; en: string; how: string; tip: string; instr: string }> = {
  kadai: {
    jp: '課題理解', en: 'Task-based comprehension',
    how: 'You hear the situation and the question, then a conversation, then the question again. The four options are printed.',
    tip: 'The answer is what someone does next after every change of plan. Listen for the final decision: じゃあ / それなら / 〜にします / 先に. Ignore what was suggested and rejected.',
    instr: 'まず質問を聞いてください。それから話を聞いて、問題用紙の1から4の中から、最もよいものを一つえらんでください。',
  },
  point: {
    jp: 'ポイント理解', en: 'Comprehension of key points',
    how: 'You hear the question first, get a few seconds to read the printed options, then hear the conversation and the question again.',
    tip: 'Read the options during the pause and listen only for that one point: a reason, a time, a feeling. The wrong options are usually mentioned too, just not as the answer.',
    instr: 'まず質問を聞いてください。そのあと、問題用紙のせんたくしを読んでください。読む時間があります。それから話を聞いて、1から4の中から、最もよいものを一つえらんでください。',
  },
  gaiyo: {
    jp: '概要理解', en: 'Summary comprehension',
    how: 'Nothing is printed and there is no question beforehand. You hear a talk or conversation, then the question and four options, all spoken.',
    tip: 'Listen for the overall point or opinion, usually after でも / ですから / つまり / 〜と思います near the end. Jot down a word or two for each option as you hear it.',
    instr: 'この問題は、全体としてどんな内容かを聞く問題です。話の前に質問はありません。まず話を聞いてください。それから、質問とせんたくしを聞いて、1から4の中から、最もよいものを一つえらんでください。',
  },
  hatsuwa: {
    jp: '発話表現', en: 'Verbal expressions',
    how: 'You look at a picture (described here in words) and hear the situation. Then you hear three things the person could say. Choose what they should say.',
    tip: 'Work out who is speaking to whom and why: offering (〜ましょうか), asking (〜てもらえませんか), permission (〜てもいいですか), apologising, or a set phrase.',
    instr: '絵を見ながら質問を聞いてください。やじるし（→）の人は何と言いますか。1から3の中から、最もよいものを一つえらんでください。',
  },
  sokuji: {
    jp: '即時応答', en: 'Quick response',
    how: 'Nothing is printed. You hear one short line, then three replies. Choose the natural reply.',
    tip: 'Before the replies start, decide what kind of line it is: a question, request, invitation, apology or complaint. Replies that repeat words from the line are often traps.',
    instr: 'まず文を聞いてください。それから、その返事を聞いて、1から3の中から、最もよいものを一つえらんでください。',
  },
};
export const LKINDS: ListenKind[] = ['kadai', 'point', 'gaiyo', 'hatsuwa', 'sokuji'];
/** questions per section in the real test (jlpt.jp; N4/N5 counts from Dec 2020) */
export const TEST_COUNT: Record<Level, Partial<Record<ListenKind, number>>> = {
  5: { kadai: 7, point: 6, hatsuwa: 5, sokuji: 6 },
  4: { kadai: 8, point: 7, hatsuwa: 5, sokuji: 8 },
  3: { kadai: 6, point: 6, gaiyo: 3, hatsuwa: 4, sokuji: 9 },
};
/** a practice set is about a third of the real section, in test order */
const MIX: Record<Level, Partial<Record<ListenKind, number>>> = {
  5: { kadai: 2, point: 2, hatsuwa: 2, sokuji: 2 },
  4: { kadai: 3, point: 2, hatsuwa: 2, sokuji: 3 },
  3: { kadai: 2, point: 2, gaiyo: 1, hatsuwa: 1, sokuji: 3 },
};
export const SPK: Record<Speaker, string> = { N: 'Narrator', F: 'Woman', M: 'Man', F2: 'Woman 2', M2: 'Man 2' };
const LEVEL_KEY = 'jlpt-listening-level';
const MODE_KEY = 'jlpt-listening-mode';
const AUDIO_CACHE = 'jlpt-data';
const plainT = (t: Token[]) => t.map((x) => x[0]).join('');
const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function useListening() {
  const list = useData((d) => d.listening);
  useEffect(() => { void useData.getState().loadListening().catch(() => {}); }, []);
  return list;
}
export const useLStats = () => useLiveQuery(async () => ((await db.settings.get(LISTENING_STATS))?.value ?? {}) as LStats, [], undefined as LStats | undefined);

export async function saveListeningResult(item: ListenItem, chosen: number, opts: { mock?: boolean } = {}) {
  const ok = chosen === item.a;
  // inside a mock test the whole test earns its XP at the end, without a chime per answer
  if (!opts.mock) answered('listen', ok);
  const cur = ((await db.settings.get(LISTENING_STATS))?.value ?? {}) as LStats;
  await db.settings.put({ key: LISTENING_STATS, value: { ...cur, [item.id]: { ok, ts: Date.now(), tries: (cur[item.id]?.tries ?? 0) + 1 } } });
  if (!ok) {
    await db.mistakes.add({
      itemId: `l:${item.id}`, track: 'listening', kind: `listening-${item.kind}`,
      prompt: plainT(item.q) || plainT(item.lines[0]?.t ?? []),
      chosen: chosen >= 0 ? plainT(item.o[chosen]) : '(no answer)', correct: plainT(item.o[item.a]), ts: Date.now(), why: item.why,
    });
  }
  return ok;
}

/** Audio for one item: served from the offline cache when there, otherwise fetched and cached. */
async function audioBlobUrl(path: string): Promise<string> {
  const url = new URL(dataUrl(path), location.href).href;
  let res: Response | undefined;
  if ('caches' in window) {
    const c = await caches.open(AUDIO_CACHE);
    res = await c.match(url);
    if (!res) { const r = await fetch(url); if (!r.ok) throw new Error(`audio ${r.status}`); await c.put(url, r.clone()); res = r; }
  } else res = await fetch(url);
  return URL.createObjectURL(await res.blob());
}

/** Saves every listening audio file into the offline cache (once, in the background). */
function useOfflineAudio(list?: ListenItem[]) {
  const [st, setSt] = useState<{ saved: number; total: number; busy: boolean; err?: string }>();
  const urls = useMemo(() => (list ?? []).filter((i) => i.audio).map((i) => new URL(dataUrl(i.audio!), location.href).href), [list]);
  const run = useCallback(async (download: boolean) => {
    if (!('caches' in window) || !urls.length) return;
    const c = await caches.open(AUDIO_CACHE);
    const have = new Set((await c.keys()).map((r) => r.url));
    let saved = urls.filter((u) => have.has(u)).length;
    const missing = urls.filter((u) => !have.has(u));
    setSt({ saved, total: urls.length, busy: download && missing.length > 0 });
    if (!download || !missing.length) return;
    try {
      for (const u of missing) {
        const r = await fetch(u);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        await c.put(u, r);
        setSt({ saved: ++saved, total: urls.length, busy: true });
      }
      setSt({ saved, total: urls.length, busy: false });
    } catch (e) { setSt({ saved, total: urls.length, busy: false, err: (e as Error).message }); }
  }, [urls]);
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    void run(navigator.onLine && !saveData);
  }, [run]);
  return { st, save: () => void run(true) };
}

// ---------------------------------------------------------------- home

export function ListeningHome() {
  const list = useListening();
  const stats = useLStats() ?? {};
  const nav = useNavigate();
  const [l, setL] = useState<Level>(() => (Number(lsGet(LEVEL_KEY)) || 3) as Level);
  const pick = (x: Level) => { setL(x); lsSet(LEVEL_KEY, String(x)); };
  const [mode, setMode] = useMode();
  const offline = useOfflineAudio(list);
  const mine = (list ?? []).filter((i) => i.l === l);
  const kinds = LKINDS.filter((k) => TEST_COUNT[l][k]);
  const done = mine.filter((i) => stats[i.id]);
  const ok = done.filter((i) => stats[i.id].ok).length;
  const missed = mine.filter((i) => stats[i.id] && !stats[i.id].ok);
  const play = (q: string) => nav(`/practice/listening/play?l=${l}&${q}`);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="Original scripts in every format of the real test, for each level, with natural voices. In exam mode you hear each recording once, like on the day. In study mode you can replay, slow down, and replay any single line from the transcript.">聴解 Listening</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={l} onChange={pick} options={[{ value: 5 as Level, label: 'N5' }, { value: 4 as Level, label: 'N4' }, { value: 3 as Level, label: 'N3' }]} />
          <Segmented value={mode} onChange={setMode} options={[{ value: 'exam', label: 'Exam mode' }, { value: 'study', label: 'Study mode' }]} />
          <span className="text-sm text-muted">{done.length}/{mine.length} done{done.length ? ` · ${Math.round((ok / done.length) * 100)}% correct` : ''}</span>
        </div>
        <p className="mt-2 text-xs text-muted">{mode === 'exam' ? 'Exam mode: each recording plays once, no pausing, and you answer at the end, exactly like the test. Use it once you know the formats.' : 'Study mode: replay as often as you like, change the speed, and replay single lines after answering. Best while you get used to the formats.'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => play('kind=mix')} disabled={!mine.length}>Practice set (like the test, {Object.values(MIX[l]).reduce((a, b) => a + (b ?? 0), 0)} questions)</Button>
          {missed.length > 0 && <Button onClick={() => play('kind=missed')}>Retry missed ({missed.length})</Button>}
          <Link to="/practice/mock" className="self-center text-sm text-accent">Full timed section → Mock tests</Link>
        </div>
        {offline.st && (
          <p className="mt-3 text-xs text-muted">
            {offline.st.saved >= offline.st.total ? `Offline: all ${offline.st.total} recordings are saved on this device ✓`
              : offline.st.busy ? `Saving recordings for offline use… ${offline.st.saved}/${offline.st.total}`
              : <>Offline: {offline.st.saved}/{offline.st.total} recordings saved{offline.st.err ? ` (stopped: ${offline.st.err})` : ''}. <button className="text-accent underline" onClick={offline.save}>Save the rest now</button></>}
          </p>
        )}
      </Card>
      {!list && <p className="text-muted">Loading…</p>}
      {kinds.map((k) => {
        const its = mine.filter((i) => i.kind === k);
        const d = its.filter((i) => stats[i.id]);
        const good = d.filter((i) => stats[i.id].ok).length;
        const info = LKIND[k];
        return (
          <Card key={k}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div><span className="jp text-lg font-semibold">{info.jp}</span> <span className="text-sm text-muted">{info.en} · {TEST_COUNT[l][k]} questions in the test</span></div>
              <span className="text-sm text-muted">{d.length}/{its.length} done{d.length ? ` · ${good}/${d.length} correct` : ''}</span>
            </div>
            <p className="mt-1 text-sm">{info.how}</p>
            <p className="mt-1 text-sm text-muted"><b className="text-ink">Tip:</b> {info.tip}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" onClick={() => play(`kind=${k}&n=5`)} disabled={!its.length}>Practise 5</Button>
              {its.map((i, n) => (
                <Link key={i.id} to={`/practice/listening/${i.id}`} title={stats[i.id] ? (stats[i.id].ok ? 'correct' : 'missed') : 'not done'}
                  className={cx('flex h-8 w-8 items-center justify-center rounded-lg border text-xs', !stats[i.id] ? 'border-line text-muted' : stats[i.id].ok ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300')}>{n + 1}</Link>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function useMode(): ['exam' | 'study', (m: 'exam' | 'study') => void] {
  const [m, setM] = useState<'exam' | 'study'>(() => (lsGet(MODE_KEY) === 'exam' ? 'exam' : 'study'));
  return [m, (x) => { setM(x); lsSet(MODE_KEY, x); }];
}

/** unseen first, then missed, then the ones answered longest ago */
function ranked(pool: ListenItem[], stats: LStats) {
  const key = (i: ListenItem) => (!stats[i.id] ? 0 : !stats[i.id].ok ? 1 : 2) * 1e13 + (stats[i.id]?.ts ?? 0);
  return [...pool].sort((a, b) => key(a) - key(b) || a.id.localeCompare(b.id));
}
export function pickListening(list: ListenItem[], stats: LStats, l: Level, counts: Partial<Record<ListenKind, number>>): ListenItem[] {
  return LKINDS.flatMap((k) => ranked(list.filter((i) => i.l === l && i.kind === k), stats).slice(0, counts[k] ?? 0));
}

// ---------------------------------------------------------------- sessions

export function ListeningPlay() {
  const list = useListening();
  const stats = useLStats();
  const [params] = useSearchParams();
  const [queue, setQueue] = useState<ListenItem[]>();
  useEffect(() => {
    if (!list || !stats || queue) return;
    const l = (Number(params.get('l')) || 3) as Level;
    const kind = params.get('kind') ?? 'mix';
    const n = Number(params.get('n')) || 5;
    if (kind === 'mix') setQueue(pickListening(list, stats, l, MIX[l]));
    else if (kind === 'missed') setQueue(list.filter((i) => i.l === l && stats[i.id] && !stats[i.id].ok).slice(0, 12));
    else setQueue(ranked(list.filter((i) => i.l === l && i.kind === kind), stats).slice(0, n));
  }, [list, stats, queue, params]);
  if (!queue) return <p className="text-muted">Loading…</p>;
  return <Session queue={queue} />;
}

export function ListeningItemPage() {
  const { id } = useParams();
  const list = useListening();
  const item = list?.find((i) => i.id === id);
  if (!list) return <p className="text-muted">Loading…</p>;
  if (!item) return <p className="text-muted">No such question. <Link className="text-accent" to="/practice/listening">Back to listening</Link></p>;
  return <Session key={item.id} queue={[item]} />;
}

function Session({ queue }: { queue: ListenItem[] }) {
  const [i, setI] = useState(0);
  const [res, setRes] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useMode();
  const nav = useNavigate();
  const item = queue[i];
  if (!queue.length) return <Card><p className="text-muted">Nothing to practise here yet.</p><Link to="/practice/listening" className="text-accent">← Listening</Link></Card>;
  if (!item) {
    const ok = Object.values(res).filter(Boolean).length;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <PageTitle>Set finished: {ok}/{queue.length}</PageTitle>
        {queue.length >= 3 && <Loot />}
        <Card>
          <ul className="divide-y divide-line">
            {queue.map((q) => (
              <li key={q.id} className="flex items-center gap-3 py-2 text-sm">
                <span className={res[q.id] ? 'text-emerald-600' : 'text-rose-600'}>{res[q.id] ? '✓' : '✗'}</span>
                <span className="jp">{LKIND[q.kind].jp}</span><span className="text-muted">{q.id}</span>
                <Link to={`/practice/listening/${q.id}`} className="ml-auto text-accent">listen again</Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <Button variant="primary" onClick={() => nav(0)}>Another set</Button>
            <Button onClick={() => nav('/practice/listening')}>Back to Listening</Button>
          </div>
          <p className="mt-2 text-xs text-muted">Missed questions are in your mistake notebook. Listen to them again in study mode and read along with the transcript.</p>
        </Card>
      </div>
    );
  }
  return (
    <ListenQuestion key={item.id} item={item} mode={mode} setMode={setMode} pos={queue.length > 1 ? `${i + 1} / ${queue.length}` : ''}
      onAnswered={(ok) => setRes((r) => ({ ...r, [item.id]: ok }))} onNext={() => setI(i + 1)} last={i === queue.length - 1} />
  );
}

// ---------------------------------------------------------------- one question

export function useAudio(path?: string) {
  const el = useRef<HTMLAudioElement | null>(null);
  const stopAt = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [plays, setPlays] = useState(0);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    if (!path) { setErr('This recording has not been generated yet.'); return; }
    let url = '', alive = true;
    const a = new Audio();
    el.current = a;
    a.preload = 'auto';
    const tick = () => {
      setT(a.currentTime);
      if (stopAt.current !== null && a.currentTime >= stopAt.current) { a.pause(); stopAt.current = null; }
    };
    let raf = 0;
    const loop = () => { tick(); raf = requestAnimationFrame(loop); };
    a.onplay = () => { setPlaying(true); raf = requestAnimationFrame(loop); };
    a.onpause = () => { setPlaying(false); cancelAnimationFrame(raf); tick(); };
    a.onended = () => { setPlaying(false); setEnded(true); cancelAnimationFrame(raf); };
    audioBlobUrl(path).then((u) => { url = u; if (!alive) return URL.revokeObjectURL(u); a.src = u; setReady(true); })
      .catch(() => alive && setErr('Could not load the recording. Connect to the internet once to download it.'));
    return () => { alive = false; cancelAnimationFrame(raf); a.pause(); a.src = ''; if (url) URL.revokeObjectURL(url); };
  }, [path]);
  const play = (from = 0, to: number | null = null) => {
    const a = el.current; if (!a || !ready) return;
    a.currentTime = from; stopAt.current = to; void a.play(); if (from === 0 && to === null) setPlays((p) => p + 1);
  };
  const pause = () => el.current?.pause();
  const resume = () => void el.current?.play();
  const setRate = (r: number) => { if (el.current) el.current.playbackRate = r; };
  return { ready, err, playing, t, plays, ended, play, pause, resume, setRate };
}

function ListenQuestion({ item, mode, setMode, pos, onAnswered, onNext, last }: { item: ListenItem; mode: 'exam' | 'study'; setMode: (m: 'exam' | 'study') => void; pos: string; onAnswered: (ok: boolean) => void; onNext: () => void; last: boolean }) {
  const au = useAudio(item.audio);
  const [chosen, setChosen] = useState<number | null>(null);
  const [rate, setRateS] = useState(1);
  const [showEn, setShowEn] = useState(false);
  const [tok, setTok] = useState<Token | null>(null);
  const exam = mode === 'exam';
  const info = LKIND[item.kind];
  const answered = chosen !== null;
  const canAnswer = !answered && (item.spoken ? au.ended || (au.plays > 0 && !au.playing && !exam) : au.plays > 0);
  const choose = useCallback(async (n: number) => {
    if (chosen !== null) return;
    releaseFocus();
    setChosen(n);
    au.pause();
    onAnswered(await saveListeningResult(item, n));
  }, [chosen, item, onAnswered, au]);
  const segOf = (k: string, i: number) => item.segs?.find((s) => s.k === k && s.i === i);
  const optSpoken = (i: number) => segOf('o', i);
  const current = item.segs?.find((s) => au.t >= s.a && au.t < s.b + 0.3);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey) return;
      if (e.key === ' ' && !tabbedTo(e.target)) { e.preventDefault(); if (!au.plays) au.play(); else if (!exam || answered) { if (au.playing) au.pause(); else au.resume(); } }
      if ((e.key === 'r' || e.key === 'R') && au.plays && (!exam || answered)) { e.preventDefault(); au.play(); }
      const n = Number(e.key);
      if (n >= 1 && n <= item.o.length && canAnswer) void choose(n - 1);
      if (e.key === 'Enter' && answered && !tabbedTo(e.target)) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [au, exam, answered, canAnswer, choose, item.o.length, onNext]);

  const pct = item.dur ? Math.min(100, (au.t / item.dur) * 100) : 0;
  const spkLine = (s: Speaker) => <span className="mr-2 inline-block w-16 shrink-0 text-xs text-muted">{SPK[s]}</span>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link to="/practice/listening" className="text-muted hover:text-ink">← Listening</Link>
        <div className="flex items-center gap-2">
          {pos && <span className="text-muted">{pos}</span>}
          <LevelBadge l={item.l} />
          <Segmented value={mode} onChange={(m) => !au.plays && setMode(m)} options={[{ value: 'exam', label: 'Exam' }, { value: 'study', label: 'Study' }]} />
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-baseline gap-2"><span className="jp text-lg font-semibold">{info.jp}</span><span className="text-sm text-muted">{info.en}</span></div>
        <p className="jp mt-2 text-sm leading-relaxed">{info.instr}</p>
        {!au.plays && <p className="mt-1 text-xs text-muted">{info.how}</p>}
        {item.scene && <p className="mt-3 rounded-lg bg-panel2 p-3 text-sm">🖼️ <b>The picture:</b> {item.scene}</p>}
      </Card>

      {/* player */}
      <Card>
        {au.err ? <p className="text-sm text-rose-600">{au.err}</p> : (
          <div className="flex flex-wrap items-center gap-3">
            {!au.plays ? (
              <Button variant="primary" size="lg" disabled={!au.ready} onClick={() => au.play()}>{au.ready ? `▶ Play${exam ? ' (once)' : ''}` : 'Loading…'}</Button>
            ) : (!exam || answered) ? (
              <>
                <Button onClick={() => (au.playing ? au.pause() : au.ended || au.t >= (item.dur ?? 0) - 0.05 ? au.play() : au.resume())}>{au.playing ? '❚❚ Pause' : '▶ Play'}</Button>
                <Button onClick={() => au.play()}>↺ From the start <Kbd>R</Kbd></Button>
              </>
            ) : <span className="text-sm text-muted">{au.playing ? '🔊 Listening… (played once, like the real test)' : 'Recording finished.'}</span>}
            {(!exam || answered) && (
              <Segmented value={rate} onChange={(r) => { setRateS(r); au.setRate(r); }} options={[0.8, 0.9, 1, 1.15].map((r) => ({ value: r, label: `${r}×` }))} />
            )}
            <div className="h-1.5 min-w-32 flex-1 overflow-hidden rounded-full bg-panel2"><div className="h-full bg-accent transition-[width]" style={{ width: `${pct}%` }} /></div>
          </div>
        )}
        {item.kind === 'point' && !au.plays && <p className="mt-2 text-xs text-muted">In the real test you get a few seconds to read the options after the question. Read them now.</p>}
      </Card>

      {/* options */}
      <Card title={item.spoken && !answered ? 'Choose the number you heard' : 'Options'}>
        <div className={cx('grid gap-2', item.spoken && !answered ? 'grid-cols-3 sm:grid-cols-4' : '')}>
          {item.o.map((o, n) => {
            const right = answered && n === item.a, wrong = answered && n === chosen && n !== item.a;
            return (
              <button key={n} disabled={!canAnswer} onClick={() => void choose(n)}
                className={cx('flex items-center gap-3 rounded-lg border p-3 text-left transition', right ? 'border-emerald-500 bg-emerald-500/10' : wrong ? 'border-rose-500 bg-rose-500/10' : 'border-line', canAnswer && 'hover:border-accent', !canAnswer && !answered && 'opacity-60')}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-panel2 text-sm font-semibold">{n + 1}</span>
                {(!item.spoken || answered) && <span className="jp text-base leading-loose"><Words t={o} onPick={setTok} exam={exam && !answered} /></span>}
                {answered && item.spoken && optSpoken(n) && <span className="ml-auto text-xs text-accent" onClick={(e) => { e.stopPropagation(); const s = optSpoken(n)!; au.play(s.a, s.b); }}>▶</span>}
              </button>
            );
          })}
        </div>
        {!answered && item.spoken && !canAnswer && <p className="mt-2 text-xs text-muted">The options are only spoken. Listen to all of them, then choose.</p>}
        {!answered && !item.spoken && au.plays === 0 && <p className="mt-2 text-xs text-muted">Press play first. You can answer while it plays.</p>}
      </Card>

      {answered && (
        <>
          <Card className={chosen === item.a ? 'border-emerald-500/50' : 'border-rose-500/50'}>
            <div className="font-semibold">{chosen === item.a ? '✓ Correct' : `✗ The answer is ${item.a + 1}`}</div>
            <p className="mt-1 text-sm">{item.why}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="primary" onClick={onNext}>{last ? 'Finish ↵' : 'Next question ↵'}</Button>
              <Button onClick={() => setShowEn((x) => !x)}>{showEn ? 'Hide' : 'Show'} translation</Button>
            </div>
            {showEn && <p className="mt-3 rounded-lg bg-panel2 p-3 text-sm">{item.en}</p>}
          </Card>
          <Card title="Transcript" right={<span className="text-xs text-muted">tap ▶ to replay a line, tap a word to look it up</span>}>
            <div className="jp space-y-1.5 text-base leading-loose">
              {item.setup.length > 0 && <Row seg={segOf('s', 0)} au={au} active={current?.k === 's'}>{spkLine('N')}<Words t={item.setup} onPick={setTok} exam={false} /></Row>}
              {item.q.length > 0 && item.kind !== 'gaiyo' && <Row seg={segOf('q', 0)} au={au} active={current?.k === 'q'}>{spkLine('N')}<Words t={item.q} onPick={setTok} exam={false} /></Row>}
              {item.lines.map((ln, n) => (
                <Row key={n} seg={segOf('l', n)} au={au} active={current?.k === 'l' && current.i === n}>{spkLine(ln.s)}<span><Words t={ln.t} onPick={setTok} exam={false} /></span></Row>
              ))}
              {item.kind === 'gaiyo' && <Row seg={segOf('q', 0)} au={au} active={current?.k === 'q'}>{spkLine('N')}<Words t={item.q} onPick={setTok} exam={false} /></Row>}
            </div>
          </Card>
        </>
      )}
      {tok && <div className="fixed inset-x-3 bottom-20 z-30 mx-auto max-w-md md:bottom-6"><TokenInfo pick={tok} className="shadow-lg" onClose={() => setTok(null)} /></div>}
      <p className="text-center text-xs text-muted">Keys: Space play/pause · 1–{item.o.length} answer · Enter next</p>
    </div>
  );
}

function Row({ seg, au, active, children }: { seg?: { a: number; b: number }; au: ReturnType<typeof useAudio>; active?: boolean; children: ReactNode }) {
  return (
    <div className={cx('flex items-start gap-1 rounded px-1', active && au.playing && 'bg-accent/10')}>
      {seg ? <button className="mt-1.5 shrink-0 text-xs text-accent" onClick={() => au.play(seg.a, seg.b)} title="Replay this line">▶</button> : <span className="w-3" />}
      <div className="flex min-w-0 flex-1 items-baseline">{children}</div>
    </div>
  );
}
