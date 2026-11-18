import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { allStudyRefs, resolveItem, useData, type ItemTrack, type StudyRef } from '../../data/store';
import { KANA } from '../../data/kana';
import { sweepMark, undoSweep } from '../../srs/study';
import { isTyping } from '../../lib/current';
import { WordHead } from '../../components/jp';
import { Button, Card, Kbd, PageTitle, Progress, cx } from '../../components/ui';
import { autoChest, checked as gameChecked } from '../../game/store';

export interface Deck { key: string; label: string; track: ItemTrack; filter: (r: StudyRef) => boolean }
export const DECKS: Deck[] = [
  { key: 'hira', label: 'Hiragana', track: 'kana', filter: (r) => KANA.find((k) => k.id === r.itemId)?.script === 'hiragana' },
  { key: 'kata', label: 'Katakana', track: 'kana', filter: (r) => KANA.find((k) => k.id === r.itemId)?.script === 'katakana' },
  { key: 'v5', label: 'N5 vocab', track: 'vocab', filter: (r) => r.level === 5 },
  { key: 'k5', label: 'N5 kanji', track: 'kanji', filter: (r) => r.level === 5 },
  { key: 'g5', label: 'N5 grammar', track: 'grammar', filter: (r) => r.level === 5 },
  { key: 'v4', label: 'N4 vocab', track: 'vocab', filter: (r) => r.level === 4 },
  { key: 'k4', label: 'N4 kanji', track: 'kanji', filter: (r) => r.level === 4 },
  { key: 'g4', label: 'N4 grammar', track: 'grammar', filter: (r) => r.level === 4 },
  { key: 'v3', label: 'N3 vocab', track: 'vocab', filter: (r) => r.level === 3 },
  { key: 'k3', label: 'N3 kanji', track: 'kanji', filter: (r) => r.level === 3 },
  { key: 'g3', label: 'N3 grammar', track: 'grammar', filter: (r) => r.level === 3 },
];

/** Per-deck progress: an item counts as done once it is swept or already has a card. */
export async function deckCounts(): Promise<Record<string, { total: number; done: number; known: number }>> {
  const [progress, cards] = await Promise.all([db.progress.toArray(), db.cards.toArray()]);
  const swept = new Set(progress.filter((p) => p.sweep).map((p) => p.itemId));
  const carded = new Set(cards.map((c) => c.itemId));
  const knownSet = new Set(progress.filter((p) => p.sweep === 'known').map((p) => p.itemId));
  return Object.fromEntries(DECKS.map((d) => {
    const refs = allStudyRefs(d.track).filter(d.filter);
    return [d.key, { total: refs.length, done: refs.filter((r) => swept.has(r.itemId) || carded.has(r.itemId)).length, known: refs.filter((r) => knownSet.has(r.itemId)).length }];
  }));
}

export function SweepPage() {
  const [params, setParams] = useSearchParams();
  const initialTrack = params.get('track');
  const [deck, setDeck] = useState<Deck | null>(() => DECKS.find((d) => d.key === params.get('deck')) ?? null);
  const counts = useLiveQuery(deckCounts, [deck]);

  if (deck) return <SweepRun deck={deck} onExit={() => { setDeck(null); if (params.get('deck')) setParams({}); }} />;
  return (
    <div className="space-y-4">
      <PageTitle sub="Go through everything quickly (about 2 seconds per item). Be honest: you only “know” it if you can read it AND know its meaning instantly.">Knowledge check</PageTitle>
      <Card>
        <p className="text-sm">The sweep <b>never removes anything</b>. Items you know get a long first interval and still come back for spaced verification reviews (you’ll see each one at least twice before the exam). Items you don’t know jump to the front of your new-item queue. Every few answers a surprise spot-check keeps you honest: miss it and the item flips back to “don’t know”.</p>
        <p className="mt-2 text-sm text-muted">Recommended order: hiragana → katakana → N5 → N4 → N3. Kana is a typing speed test (slow counts as unknown, because speed matters on the exam).</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {DECKS.map((d) => {
          const c = counts?.[d.key];
          return (
            <button key={d.key} onClick={() => setDeck(d)} className={cx('rounded-xl border bg-panel p-4 text-left transition hover:border-accent', initialTrack === d.track ? 'border-accent/50' : 'border-line')}>
              <div className="font-semibold">{d.label}</div>
              <div className="mt-1 text-sm text-muted">{c ? `${c.done}/${c.total} done · ${c.known} known` : '…'}</div>
              <Progress value={c?.done ?? 0} max={c?.total ?? 1} className="mt-2" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface Answer { ref: StudyRef; known: boolean }

function SweepRun({ deck, onExit }: { deck: Deck; onExit: () => void }) {
  const [queue, setQueue] = useState<StudyRef[] | null>(null);
  const [history, setHistory] = useState<Answer[]>([]);
  const [check, setCheck] = useState<{ ref: StudyRef; options: string[]; answer: string } | null>(null);
  const [checkResult, setCheckResult] = useState<{ ok: number; total: number }>({ ok: 0, total: 0 });
  const [flash, setFlash] = useState<string | null>(null);
  const chestAt = useRef(0); // undo + redo must not hand out the same chest twice
  const { vocab, studyKanji, grammar } = useData();

  useEffect(() => {
    void (async () => {
      const [progress, cards] = await Promise.all([db.progress.toArray(), db.cards.toArray()]);
      const done = new Set([...progress.filter((p) => p.sweep).map((p) => p.itemId), ...cards.map((c) => c.itemId)]);
      setQueue(allStudyRefs(deck.track).filter(deck.filter).filter((r) => !done.has(r.itemId)).sort((a, b) => a.rank - b.rank));
    })();
  }, [deck]);

  const meaningOf = useCallback((ref: StudyRef) => {
    const it = resolveItem(ref.itemId);
    if (!it) return '';
    return it.track === 'vocab' ? it.v.m : it.track === 'kanji' ? it.k.m.slice(0, 2).join(', ') : it.track === 'grammar' ? it.g.m : it.kana.romaji[0];
  }, []);

  const makeCheck = useCallback((pool: Answer[]) => {
    const knowns = pool.filter((a) => a.known && a.ref.track !== 'kana').slice(-12);
    if (!knowns.length) return;
    const pick = knowns[Math.floor(Math.random() * knowns.length)].ref;
    const answer = meaningOf(pick);
    const src = deck.track === 'vocab' ? vocab.filter((v) => v.l === pick.level).map((v) => v.m) : deck.track === 'grammar' ? grammar.filter((g) => g.l === pick.level).map((g) => g.m) : studyKanji.filter((k) => k.l === pick.level).map((k) => k.m.slice(0, 2).join(', '));
    const opts = new Set([answer]);
    let guard = 0;
    while (opts.size < 4 && guard++ < 50) opts.add(src[Math.floor(Math.random() * src.length)]);
    setCheck({ ref: pick, options: [...opts].sort(() => Math.random() - 0.5), answer });
  }, [deck.track, meaningOf, vocab, studyKanji, grammar]);

  const answer = useCallback(async (known: boolean) => {
    if (!queue?.length) return;
    const ref = queue[0];
    await sweepMark(ref, known);
    const h = [...history, { ref, known }];
    setHistory(h);
    setQueue(queue.slice(1));
    const it = resolveItem(ref.itemId);
    if (it?.track === 'vocab') setFlash(`${it.v.w}（${it.v.r}）${it.v.m}`);
    else if (it?.track === 'kanji') setFlash(`${it.k.c}: ${it.k.m.slice(0, 2).join(', ')} · ${[...it.k.on.slice(0, 2), ...it.k.kun.slice(0, 1)].join('・')}`);
    else if (it?.track === 'grammar') setFlash(`${it.g.p} — ${it.g.m}`);
    if (h.length % 50 === 0 && h.length > chestAt.current) { chestAt.current = h.length; autoChest(`${h.length} items checked!`); }
    const knownCount = h.filter((a) => a.known).length;
    if (known && deck.track !== 'kana' && knownCount % 8 === 0) makeCheck(h);
  }, [queue, history, deck.track, makeCheck]);

  const undo = useCallback(async () => {
    const last = history[history.length - 1];
    if (!last) return;
    await undoSweep(last.ref);
    setHistory(history.slice(0, -1));
    setQueue([last.ref, ...(queue ?? [])]);
    setFlash(null);
  }, [history, queue]);

  const resolveCheck = async (opt: string) => {
    if (!check) return;
    const ok = opt === check.answer;
    gameChecked(ok);
    setCheckResult((r) => ({ ok: r.ok + (ok ? 1 : 0), total: r.total + 1 }));
    if (!ok) { await sweepMark(check.ref, false); setHistory((h) => h.map((a) => (a.ref.itemId === check.ref.itemId ? { ...a, known: false } : a))); }
    setFlash(ok ? 'Spot-check passed ✓' : `Spot-check missed: “${check.answer}”. Moved back to “don’t know”.`);
    setCheck(null);
  };

  useEffect(() => {
    if (deck.track === 'kana' || check) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === 'ArrowRight' || e.key === 'k' || e.key === 'j') { e.preventDefault(); void answer(true); }
      if (e.key === 'ArrowLeft' || e.key === 'd' || e.key === 'f') { e.preventDefault(); void answer(false); }
      if (e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); void undo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, undo, deck.track, check]);

  const known = history.filter((a) => a.known).length;
  const total = (queue?.length ?? 0) + history.length;
  const item = queue?.[0] ? resolveItem(queue[0].itemId) : undefined;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center gap-3 text-sm text-muted">
        <button onClick={onExit} className="hover:text-ink">← {deck.label}</button>
        <Progress value={history.length} max={total || 1} className="flex-1" />
        <span>{history.length}/{total}</span>
      </div>
      <Card className="min-h-[50vh]">
        {queue === null && <div className="text-muted">Loading…</div>}
        {queue && !queue.length && (
          <div className="py-10 text-center">
            <div className="jp text-3xl">完了！</div>
            <p className="mt-2 text-muted">{deck.label} swept: {known} known, {history.length - known} to learn{checkResult.total ? ` · spot-checks ${checkResult.ok}/${checkResult.total}` : ''}.</p>
            <Button className="mt-4" variant="primary" onClick={onExit}>Back to decks</Button>
          </div>
        )}
        {check && (
          <div className="py-4 text-center">
            <div className="text-sm font-semibold text-accent">Spot-check! You said you know this one.</div>
            <div className="my-6">{(() => { const it = resolveItem(check.ref.itemId); return it?.track === 'vocab' ? <WordHead v={it.v} furi="never" /> : it?.track === 'grammar' ? <span className="jp text-4xl font-semibold">{it.g.p}</span> : <span className="jp text-7xl">{it?.track === 'kanji' ? it.k.c : ''}</span>; })()}</div>
            <div className="grid gap-2 sm:grid-cols-2">{check.options.map((o) => <Button key={o} size="lg" onClick={() => resolveCheck(o)}>{o}</Button>)}</div>
          </div>
        )}
        {!check && item && queue && queue.length > 0 && (
          deck.track === 'kana' && item.track === 'kana'
            ? <KanaSweep key={item.id} ch={item.kana.ch} romaji={item.kana.romaji} onAnswer={(ok) => { setFlash(ok ? null : `${item.kana.ch} = ${item.kana.romaji[0]}`); void answer(ok); }} />
            : (
              <div className="flex flex-col items-center py-6">
                {item.track === 'vocab' ? <WordHead v={item.v} size="text-6xl" furi="never" /> : item.track === 'kanji' ? <span className="jp text-8xl">{item.k.c}</span> : item.track === 'grammar' ? (
                  <div className="text-center">
                    <div className="jp text-4xl font-semibold">{item.g.p}</div>
                    <div className="jp mt-4 text-xl text-muted">{item.g.ex[0]?.j}</div>
                    <div className="mt-3 text-xs text-muted">Know it = you can say what it means AND how to build it, without peeking.</div>
                  </div>
                ) : null}
                <div className="mt-10 grid w-full grid-cols-2 gap-3">
                  <Button size="lg" variant="danger" onClick={() => answer(false)}>✗ Don’t know <Kbd>←</Kbd></Button>
                  <Button size="lg" variant="good" onClick={() => answer(true)}>✓ Know it <Kbd>→</Kbd></Button>
                </div>
                <button onClick={undo} disabled={!history.length} className="mt-3 text-sm text-muted hover:text-ink disabled:opacity-30">↶ undo (Z)</button>
              </div>
            )
        )}
        {flash && <div className="jp mt-2 rounded-lg bg-panel2 p-2 text-center text-sm text-muted">last: {flash}</div>}
      </Card>
      <div className="mt-3 text-center text-xs text-muted">{known} known · {history.length - known} to learn{checkResult.total ? ` · spot-checks ${checkResult.ok}/${checkResult.total}` : ''}</div>
    </div>
  );
}

function KanaSweep({ ch, romaji, onAnswer }: { ch: string; romaji: string[]; onAnswer: (ok: boolean) => void }) {
  const [v, setV] = useState('');
  const t0 = useMemo(() => Date.now(), []);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const submit = () => onAnswer(romaji.includes(v.trim().toLowerCase()) && Date.now() - t0 < 5000);
  return (
    <div className="flex flex-col items-center py-6">
      <span className="jp text-8xl">{ch}</span>
      <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} placeholder="romaji + Enter"
        autoCapitalize="off" autoComplete="off" spellCheck={false} className="mt-8 w-48 rounded-xl border border-line bg-panel2 px-4 py-3 text-center font-mono text-2xl outline-none focus:border-accent" />
      <p className="mt-2 text-xs text-muted">Answers slower than 5 s count as unknown.</p>
    </div>
  );
}
