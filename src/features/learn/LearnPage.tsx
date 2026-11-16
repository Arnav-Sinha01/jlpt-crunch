import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type CardRow } from '../../db/db';
import { resolveItem, itemLabel, type ItemTrack, type StudyRef } from '../../data/store';
import { introduce, nextNewRefs, trackStats } from '../../srs/study';
import { useSettings } from '../../lib/settings';
import { useCurrentItem, isTyping } from '../../lib/current';
import { stopAudio, playWord, speak } from '../../lang/tts';
import { StudySession, SessionSummary, type SessionResult } from '../review/StudySession';
import { KanaInfo, KanjiInfo, MnemonicEditor, VocabInfo, ItemNotes } from '../../components/ItemPanels';
import { Button, Card, Kbd, LinkButton, PageTitle, Progress, Segmented } from '../../components/ui';
import { GrammarLesson } from '../grammar/GrammarViews';

type Stage = 'pick' | 'lesson' | 'quiz' | 'done';

export function LearnPage() {
  const [params, setParams] = useSearchParams();
  const track = (params.get('track') ?? 'vocab') as ItemTrack;
  const s = useSettings((x) => x.s);
  const lp = Number(params.get('l'));
  const levels: 'all' | 5 | 4 | 3 = lp === 3 || lp === 4 || lp === 5 ? lp : 'all';
  const setLevels = (v: 'all' | 5 | 4 | 3) => setParams(v === 'all' ? { track } : { track, l: String(v) }, { replace: true });
  const [stage, setStage] = useState<Stage>('pick');
  const [refs, setRefs] = useState<StudyRef[]>([]);
  const [idx, setIdx] = useState(0);
  const [cards, setCards] = useState<CardRow[]>([]);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [override, setOverride] = useState(false);
  const stats = useLiveQuery(() => trackStats(), [stage]);
  const due = useLiveQuery(() => db.cards.where('due').belowOrEqual(Date.now()).count(), [], 0);
  const setItem = useCurrentItem((x) => x.setItem);
  const ts = stats?.find((x) => x.track === track);

  const start = async () => {
    const r = await nextNewRefs(track, track === 'grammar' ? Math.min(3, s.batchSize) : s.batchSize, levels === 'all' ? undefined : [levels]);
    setRefs(r); setIdx(0); setStage(r.length ? 'lesson' : 'done'); setResult(null);
  };
  const quiz = async () => { stopAudio(); setCards(await introduce(refs)); setStage('quiz'); };

  const cur = refs[idx] ? resolveItem(refs[idx].itemId) : undefined;
  useEffect(() => {
    if (stage !== 'lesson' || !cur) return;
    setItem(cur.id, itemLabel(cur.id));
    if (s.autoplayAudio) { if (cur.track === 'vocab') void playWord(cur.v.w, cur.v.r); else if (cur.track === 'kana') void speak(cur.kana.ch); }
    return () => setItem(undefined);
  }, [stage, cur, setItem, s.autoplayAudio]);
  useEffect(() => {
    if (stage !== 'lesson') return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (idx < refs.length - 1) setIdx(idx + 1); else void quiz(); }
      if (e.key === 'ArrowLeft') setIdx(Math.max(0, idx - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (stage === 'quiz') return <StudySession initial={cards} title={`First review · ${refs.length} new`} onDone={(r) => { setResult(r); setStage('done'); }} />;

  if (stage === 'lesson' && cur) return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center gap-3 text-sm text-muted"><span>Lesson</span><Progress value={idx + 1} max={refs.length} className="flex-1" /><span>{idx + 1}/{refs.length}</span></div>
      <Card className="animate-pop">
        {cur.track === 'vocab' && <VocabInfo v={cur.v} />}
        {cur.track === 'kanji' && <KanjiInfo k={cur.k} />}
        {cur.track === 'kana' && <KanaInfo kana={cur.kana} />}
        {cur.track === 'grammar' && <GrammarLesson g={cur.g} />}
        {cur.track !== 'grammar' && (
          <div className="mt-4 space-y-2">
            {(cur.track === 'vocab' || cur.track === 'kanji') && <MnemonicEditor itemId={cur.id} track={cur.track} level={cur.track === 'vocab' ? cur.v.l : cur.k.l} />}
            <ItemNotes itemId={cur.id} />
          </div>
        )}
        <div className="mt-5 flex justify-between">
          <Button onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>← Back</Button>
          {idx < refs.length - 1 ? <Button variant="primary" onClick={() => setIdx(idx + 1)}>Next <Kbd>→</Kbd></Button> : <Button variant="primary" onClick={quiz}>Quiz me on these {refs.length} <Kbd>Enter</Kbd></Button>}
        </div>
      </Card>
      <p className="mt-3 text-center text-xs text-muted">{cur.track === 'grammar' ? 'Read every example aloud and cover the English first. Each review will quiz you with a different JLPT-style item.' : 'Read the examples out loud.'} Tap any word in a sentence to see what it is. Press N to save a sticky note.</p>
    </div>
  );

  const gate = s.gateNewBehindReviews && due > 0 && !override;
  return (
    <div className="space-y-4">
      {stage === 'done' && result && (
        <SessionSummary r={result}>
          <Button variant="primary" onClick={start}>Next batch</Button>
          <LinkButton to="/">Today</LinkButton>
        </SessionSummary>
      )}
      {stage === 'done' && !result && <Card><p className="text-muted">Nothing new left in this selection. 🎉 Try another level or track.</p></Card>}
      <PageTitle sub="Each batch is a short lesson followed by your first review. Short-interval cards come back in the same session.">Learn new</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={track} onChange={(v) => setParams(levels === 'all' || v === 'kana' ? { track: v } : { track: v, l: String(levels) })} options={[{ value: 'vocab', label: 'Vocabulary' }, { value: 'kanji', label: 'Kanji' }, { value: 'grammar', label: 'Grammar' }, { value: 'kana', label: 'Kana' }]} />
          {track !== 'kana' && <Segmented value={levels} onChange={setLevels} options={[{ value: 'all', label: 'Priority order' }, { value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />}
        </div>
        {ts && (
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-sm"><span>Today: <b>{ts.q.doneNew}</b> / {ts.q.minNew} minimum <span className="text-muted">(stretch {ts.q.stretchNew})</span></span><span className="text-muted">{ts.input.remaining} not started</span></div>
            <Progress value={ts.q.doneNew} max={ts.q.minNew || 1} />
          </div>
        )}
        <p className="mt-3 text-sm text-muted">Priority order: items you marked “don’t know” in the knowledge check first, then N5 → N4 → N3, and within each level S core → A important → B if you have time. N5/N4 get exactly the same lessons as N3.</p>
        {(() => {
          if (levels !== 'all' || track === 'kana' || !ts) return null;
          // N5/N4 items neither checked nor started: Priority order would teach these as new before any N3 item
          const open = [5, 4].reduce((a, l) => { const b = ts.byLevel[l]; return a + (b ? Math.max(0, b.total - Math.max(b.swept, b.withCard)) : 0); }, 0);
          if (open < 30) return null;
          return (
            <div className="mt-3 rounded-lg bg-amber-500/15 p-3 text-sm">
              <p><b>{open} N5/N4 {track === 'vocab' ? 'words' : track === 'kanji' ? 'kanji' : 'grammar points'} haven’t been checked yet</b>, so Priority order teaches them first, as full lessons. If you already know most of them (you passed N4), the knowledge check takes about 2 seconds an item instead, and only the ones you don’t know become lessons.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <LinkButton size="sm" variant="primary" to={`/sweep?track=${track}`}>Check N5/N4 first</LinkButton>
                <Button size="sm" onClick={() => setLevels(3)}>Learn N3 now</Button>
              </div>
            </div>
          );
        })()}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {gate ? (
            <>
              <LinkButton to="/review" variant="primary">Clear {due} due reviews first</LinkButton>
              <Button variant="ghost" onClick={() => setOverride(true)}>Learn anyway</Button>
            </>
          ) : <Button variant="primary" size="lg" onClick={start}>Start a batch of {track === 'grammar' ? Math.min(3, s.batchSize) : s.batchSize}</Button>}
          <span className="text-xs text-muted">Batch size and gating are in Settings.</span>
        </div>
      </Card>
    </div>
  );
}
