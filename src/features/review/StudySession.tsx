import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as wanakana from 'wanakana';
import { db, type CardRow } from '../../db/db';
import { resolveItem, itemLabel, type ResolvedItem } from '../../data/store';
import { recordReview } from '../../srs/study';
import { fmtInterval, previewIntervals, Rating, type Grade } from '../../srs/scheduler';
import { useSettings } from '../../lib/settings';
import { useCurrentItem, isTyping } from '../../lib/current';
import { tabbedTo } from '../../lib/hotkeys';
import { hasKanji, readingMatches } from '../../lang/jp';
import { playWord, speak, stopAudio } from '../../lang/tts';
import { SentenceView, WordHead } from '../../components/jp';
import type { GrammarExample, GrammarPoint, GrammarQuiz } from '../../data/types';
import { GrammarHead, Marked, QuizItem } from '../grammar/GrammarViews';
import { Link } from 'react-router-dom';
import { ItemNotes, KanaInfo, KanjiInfo, MnemonicEditor, VocabInfo } from '../../components/ItemPanels';
import { Button, Card, Kbd, LevelBadge, Progress, cx } from '../../components/ui';
import { checked, reviewed, useGame } from '../../game/store';
import { Loot } from '../../game/GameUi';

const RELEARN_WINDOW = 20 * 60_000;

export interface SessionResult { answered: number; again: number; ms: number; xp?: number; best?: number }

export function StudySession({ initial, onDone, title }: { initial: CardRow[]; onDone: (r: SessionResult) => void; title?: string }) {
  const exam = useSettings((s) => s.s.examDate);
  const [queue, setQueue] = useState<CardRow[]>(initial);
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [stats, setStats] = useState<SessionResult>({ answered: 0, again: 0, ms: 0, xp: 0, best: 0 });
  const startRef = useRef(Date.now());
  const setItem = useCurrentItem((s) => s.setItem);
  const total = useRef(initial.length);
  const initialIds = useMemo(() => new Set(initial.map((c) => c.id)), [initial]);
  const cur = queue[0];
  const item = useMemo(() => (cur ? resolveItem(cur.itemId) : undefined), [cur]);

  useEffect(() => { startRef.current = Date.now(); setRevealed(false); setTyped(''); setVerdict(null); }, [cur?.id, cur?.reps]);
  useEffect(() => { if (cur) setItem(cur.itemId, itemLabel(cur.itemId)); return () => setItem(undefined); }, [cur, setItem]);
  useEffect(() => () => stopAudio(), []);

  const gp = useMemo(() => (item?.track === 'grammar' && cur ? grammarPrompt(item.g, cur.reps) : undefined), [item, cur]);
  const mode: AnswerMode = gp ? (gp.kind === 'quiz' ? 'quiz' : 'self') : item ? answerMode(item, useSettings.getState().s.typeReadings) : 'self';
  const intervals = useMemo(() => (cur ? previewIntervals(cur, exam) : {}), [cur, exam]);

  const reveal = useCallback(() => {
    if (!item || revealed) return;
    if (mode === 'quiz') { setVerdict(false); setTyped('(showed answer)'); checked(false); }
    else if (mode !== 'self') { const ok = checkAnswer(item, typed); setVerdict(ok); checked(ok); }
    setRevealed(true);
    const s = useSettings.getState().s;
    if (s.autoplayAudio) {
      if (item.track === 'vocab') void playWord(item.v.w, item.v.r);
      else if (item.track === 'kana') void speak(item.kana.ch);
    }
  }, [item, revealed, mode, typed]);

  const gradeCard = useCallback(async (g: Grade) => {
    if (!cur || !revealed) return;
    const ms = Math.min(120_000, Date.now() - startRef.current);
    const next = await recordReview(cur, g, ms);
    if ((g === Rating.Again || verdict === false) && item) {
      await db.mistakes.add({ itemId: cur.itemId, track: cur.track, kind: 'review', prompt: itemLabel(cur.itemId), chosen: typed || '(self-graded again)', correct: correctText(item), ts: Date.now() });
    }
    // XP is the same whatever you press; only answers the app checked move the combo
    const xp = reviewed(cur.state === 0, verdict === null);
    const combo = useGame.getState().combo;
    setStats((s) => ({ answered: s.answered + 1, again: s.again + (g === Rating.Again ? 1 : 0), ms: s.ms + ms, xp: (s.xp ?? 0) + xp, best: Math.max(s.best ?? 0, combo) }));
    setQueue((q) => {
      const rest = q.slice(1);
      if (next.due - Date.now() < RELEARN_WINDOW) {
        const pos = Math.min(rest.length, 3 + Math.floor(Math.random() * 3));
        rest.splice(pos, 0, next);
      }
      return rest;
    });
  }, [cur, revealed, verdict, item, typed]);

  // keyboard: space/enter reveal; 1-4 grade
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) && !(e.key === 'Enter')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e)) return;
      // R replays once the answer is showing (before that the sound would give the reading away)
      if (revealed && (e.key === 'r' || e.key === 'R') && item?.track === 'vocab') { e.preventDefault(); void playWord(item.v.w, item.v.r); return; }
      if (revealed && (e.key === 'r' || e.key === 'R') && item?.track === 'kana') { e.preventDefault(); void speak(item.kana.ch); return; }
      if (!revealed && mode === 'quiz' && e.key === 'Escape') { e.preventDefault(); reveal(); return; }
      if (!revealed && mode !== 'quiz' && (e.key === ' ' || e.key === 'Enter') && !tabbedTo(e.target)) { e.preventDefault(); reveal(); return; }
      if (revealed) {
        if ((e.key === 'Enter' || e.key === ' ') && !tabbedTo(e.target)) { e.preventDefault(); void gradeCard(verdict === false ? Rating.Again : Rating.Good); }
        if (['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); void gradeCard(Number(e.key) as Grade); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, reveal, gradeCard, verdict, item, mode]);

  useEffect(() => { if (!cur) onDone(stats); }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cur || !item) return null;
  const done = total.current - queue.filter((c) => initialIds.has(c.id)).length;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center gap-3 text-sm text-muted">
        <span>{title}</span>
        <Progress value={done} max={total.current} className="flex-1" />
        <span>{queue.length} left</span>
      </div>
      <Card className="animate-pop min-h-[60vh]">
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span className="flex items-center gap-2">{cur.track}{cur.level > 0 && <LevelBadge l={cur.level} />}{cur.state === 0 && <span className="rounded bg-sky-500/15 px-1.5 text-sky-600">new</span>}{cur.lapses >= 6 && <span className="rounded bg-rose-500/15 px-1.5 text-rose-600" title="Failed 6+ times: write a memory hook!">leech</span>}</span>
          <span>{cur.reps} reviews · {cur.lapses} lapses</span>
        </div>
        {gp && item.track === 'grammar'
          ? <GrammarFront g={item.g} p={gp} key={`${cur.id}-${cur.reps}`} onAnswer={(ok, chosen) => { if (revealed) return; setVerdict(ok); setTyped(chosen); setRevealed(true); checked(ok); }} />
          : <Front item={item} />}
        {!revealed && mode === 'quiz' && (
          <div className="mt-6 flex justify-center"><Button variant="ghost" onClick={reveal}>I don't know: show me <Kbd>Esc</Kbd></Button></div>
        )}
        {!revealed && mode !== 'quiz' && (
          <div className="mt-6 flex flex-col items-center gap-3">
            {mode !== 'self' ? (
              <AnswerInput mode={mode} value={typed} onChange={setTyped} onSubmit={reveal} />
            ) : null}
            <Button variant="primary" size="lg" onClick={reveal}>{mode === 'self' ? 'Show answer' : 'Check'} <Kbd>Space</Kbd></Button>
            {mode === 'self' && <p className="text-center text-xs text-muted">{item.track === 'grammar' ? 'Translate the sentence in your head and say how the pattern is built, then reveal.' : 'Say the reading and meaning out loud before you reveal.'}</p>}
          </div>
        )}
        {revealed && (
          <div className="mt-5 space-y-4">
            {verdict !== null && mode !== 'quiz' && (
              <div className={cx('rounded-lg p-2 text-center font-semibold', verdict ? 'bg-emerald-500/15 text-emerald-600' : 'animate-shake bg-rose-500/15 text-rose-600')}>
                {verdict ? 'Correct ✓' : <>Not quite: you typed <span className="jp">{typed || '(nothing)'}</span>, answer <span className="jp">{correctText(item)}</span></>}
              </div>
            )}
            {item.track === 'grammar' ? <GrammarBack g={item.g} p={gp} ok={verdict} /> : <Back item={item} />}
            <div className="sticky bottom-16 z-10 grid grid-cols-4 gap-2 bg-panel pt-2 md:bottom-0">
              {([[Rating.Again, 'Again', 'bg-rose-600'], [Rating.Hard, 'Hard', 'bg-amber-600'], [Rating.Good, 'Good', 'bg-emerald-600'], [Rating.Easy, 'Easy', 'bg-sky-600']] as const).map(([g, label, c]) => (
                <button key={g} onClick={() => gradeCard(g as Grade)} className={cx('rounded-lg py-2.5 text-white transition hover:brightness-110', c, verdict === false && g !== Rating.Again && 'opacity-60', verdict === false && g === Rating.Again && 'ring-2 ring-rose-300')}>
                  <div className="font-semibold">{label}</div>
                  <div className="text-xs opacity-80">{intervals[g] !== undefined ? fmtInterval(intervals[g]) : ''} · {g}</div>
                </button>
              ))}
            </div>
            <div className="kbd-hint text-center text-xs text-muted">Enter = {verdict === false ? 'Again' : 'Good'} · 1–4 grade · R replay · N note</div>
          </div>
        )}
      </Card>
    </div>
  );
}

type AnswerMode = 'self' | 'reading' | 'romaji' | 'quiz';
function answerMode(item: ResolvedItem, typeReadings: boolean): AnswerMode {
  if (item.track === 'kana') return 'romaji';
  if (item.track === 'vocab' && typeReadings && hasKanji(item.v.w) && !item.v.uk) return 'reading';
  return 'self';
}
function checkAnswer(item: ResolvedItem, typed: string): boolean {
  if (item.track === 'kana') return item.kana.romaji.includes(typed.trim().toLowerCase());
  if (item.track === 'vocab') return readingMatches(typed, item.v.r);
  return true;
}
function correctText(item: ResolvedItem): string {
  if (item.track === 'kana') return item.kana.romaji[0];
  if (item.track === 'vocab') return `${item.v.r} — ${item.v.m}`;
  if (item.track === 'grammar') return `${item.g.p} — ${item.g.m}`;
  return `${item.k.m.slice(0, 2).join(', ')} · ${[...item.k.on.slice(0, 2), ...item.k.kun.slice(0, 2)].join('・')}`;
}

function AnswerInput({ mode, value, onChange, onSubmit }: { mode: AnswerMode; value: string; onChange: (s: string) => void; onSubmit: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, [mode]);
  // romaji → kana conversion on change (IME mode keeps a trailing "n" until the next key; "nn" → ん)
  const conv = (v: string) => (mode === 'reading' ? wanakana.toHiragana(v, { IMEMode: true }) : v);
  return (
    <input ref={ref} value={value} onChange={(e) => onChange(conv(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onSubmit(); } }}
      placeholder={mode === 'reading' ? 'type the reading (romaji → かな)' : 'type romaji'} autoComplete="off" autoCapitalize="off" spellCheck={false} lang={mode === 'reading' ? 'ja' : 'en'}
      className="jp w-full max-w-sm rounded-xl border border-line bg-panel2 px-4 py-3 text-center text-2xl outline-none focus:border-accent" />
  );
}

type GPrompt = { kind: 'quiz'; q: GrammarQuiz } | { kind: 'recall'; ex: GrammarExample };
/** Grammar cards rotate through the point's quiz items, then an example to translate, so each review tests something new. */
function grammarPrompt(g: GrammarPoint, reps: number): GPrompt {
  const n = g.q.length + 1;
  const k = reps % n;
  return k < g.q.length ? { kind: 'quiz', q: g.q[k] } : { kind: 'recall', ex: g.ex[Math.floor(reps / n) % g.ex.length] };
}

function GrammarFront({ g, p, onAnswer }: { g: GrammarPoint; p: GPrompt; onAnswer: (ok: boolean, chosen: string) => void }) {
  if (p.kind === 'quiz') return <div className="py-4"><QuizItem q={p.q} onAnswer={onAnswer} /></div>;
  return (
    <div className="space-y-3 py-4">
      <div className="text-xs uppercase tracking-wide text-muted">Meaning recall: what does this say, and what does the pattern add?</div>
      <div className="jp text-2xl font-semibold">{g.p}</div>
      <SentenceView s={{ id: -1, j: p.ex.j, e: p.ex.e, t: p.ex.t }} big />
    </div>
  );
}

function GrammarBack({ g, p, ok }: { g: GrammarPoint; p?: GPrompt; ok: boolean | null }) {
  return (
    <div className="space-y-3">
      {p?.kind === 'quiz' && ok !== null && (
        <div className={cx('rounded-lg p-2 text-center font-semibold', ok ? 'bg-emerald-500/15 text-emerald-600' : 'animate-shake bg-rose-500/15 text-rose-600')}>{ok ? 'Correct ✓' : 'Not this time. Reread the point below'}</div>
      )}
      {p?.kind === 'recall' && <div className="rounded-lg bg-panel2 p-3"><div className="text-lg">{p.ex.e}</div>{p.ex.lit && <div className="text-sm text-muted">literally: {p.ex.lit}</div>}</div>}
      <div className="rounded-lg border border-line p-3">
        <GrammarHead g={g} size="text-xl" />
        <ul className="mt-2 space-y-1">{g.f.map((f, i) => <li key={i} className="jp rounded bg-panel2 px-2 py-1 text-sm">{f}</li>)}</ul>
        <div className="mt-2 rounded border-l-4 border-accent bg-accent/10 px-2 py-1 text-sm"><Marked text={g.h} /></div>
        {ok === false && g.mis?.[0] && <div className="jp mt-2 text-sm"><span className="text-rose-500">⚠</span> {g.mis[0]}</div>}
        <Link to={`/grammar/${g.id}`} target="_blank" className="mt-2 inline-block text-sm text-accent hover:underline">Open the full lesson ↗</Link>
      </div>
      <MnemonicEditor itemId={`g:${g.id}`} track="grammar" level={g.l} />
      <ItemNotes itemId={`g:${g.id}`} />
    </div>
  );
}

function Front({ item }: { item: ResolvedItem }) {
  if (item.track === 'vocab') return <div className="flex min-h-40 flex-col items-center justify-center py-6"><WordHead v={item.v} size="text-6xl" furi="never" /></div>;
  if (item.track === 'kanji') return <div className="flex min-h-40 flex-col items-center justify-center py-6"><span className="jp text-8xl">{item.k.c}</span><span className="mt-2 text-sm text-muted">meaning + one reading</span></div>;
  if (item.track === 'grammar') return null;
  return <div className="flex min-h-40 items-center justify-center py-6"><span className="jp text-8xl">{item.kana.ch}</span></div>;
}

function Back({ item }: { item: ResolvedItem }) {
  if (item.track === 'vocab') return <div className="space-y-3"><VocabInfo v={item.v} sentences={1} /><MnemonicEditor itemId={item.id} track="vocab" level={item.v.l} /><ItemNotes itemId={item.id} /></div>;
  if (item.track === 'kanji') return <div className="space-y-3"><KanjiInfo k={item.k} compact /><MnemonicEditor itemId={item.id} track="kanji" level={item.k.l} /><ItemNotes itemId={item.id} /></div>;
  if (item.track === 'grammar') return null;
  return <div className="space-y-3"><KanaInfo kana={item.kana} /><ItemNotes itemId={item.id} /></div>;
}

export function SessionSummary({ r, children }: { r: SessionResult; children?: React.ReactNode }) {
  const acc = r.answered ? Math.round(((r.answered - r.again) / r.answered) * 100) : 0;
  const gameOnNow = useSettings((x) => x.s.game !== false);
  return (
    <Card className="mx-auto max-w-md text-center">
      <div className="jp text-4xl">おつかれさま！</div>
      <div className="mt-2 text-muted">Session complete</div>
      <div className="my-4 grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-panel2 p-2"><div className="text-2xl font-semibold">{r.answered}</div><div className="text-xs text-muted">answers</div></div>
        <div className="rounded-lg bg-panel2 p-2"><div className="text-2xl font-semibold">{acc}%</div><div className="text-xs text-muted">first-try good</div></div>
        <div className="rounded-lg bg-panel2 p-2"><div className="text-2xl font-semibold">{Math.round(r.ms / 60000)}m</div><div className="text-xs text-muted">on cards</div></div>
      </div>
      {gameOnNow && !!r.xp && <div className="-mt-1 mb-3 text-sm font-semibold text-amber-700 dark:text-amber-300">+{r.xp} XP{r.best && r.best >= 3 ? ` · best combo ${r.best}` : ''}</div>}
      {r.answered >= 5 && <Loot className="mb-4" />}
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </Card>
  );
}
