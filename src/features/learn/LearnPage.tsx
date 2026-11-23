import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type CardRow } from '../../db/db';
import { resolveItem, itemLabel, useData, type ItemTrack, type StudyRef } from '../../data/store';
import { KANA_SET_BY_ID, kanaSetItems } from '../../course/curriculum';
import { brickHref, lessonBefore, loadCourseState, unitBatch, unitById, unitLabel, useCourse } from '../../course/progress';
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
  const ownNav = useRef(false);
  const setLevels = (v: 'all' | 5 | 4 | 3) => { ownNav.current = true; setParams(v === 'all' ? { track } : { track, l: String(v) }, { replace: true }); };
  const [stage, setStage] = useState<Stage>('pick');
  const [refs, setRefs] = useState<StudyRef[]>([]);
  const [idx, setIdx] = useState(0);
  const [cards, setCards] = useState<CardRow[]>([]);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [override, setOverride] = useState(false);
  const [needLesson, setNeedLesson] = useState<string | null>(null);
  const skipped = useRef(new Set<string>());
  const grammarById = useData((d) => d.grammarById);
  const anatomy = useData((d) => d.anatomy);
  const loadAnatomy = useData((d) => d.loadAnatomy);
  useEffect(() => { void loadAnatomy(); }, [loadAnatomy]);
  const course = useCourse();
  // a batch from the Course: a unit's grammar (from a given point), or a kana set
  const unit = unitById(params.get('unit'));
  const from = params.get('from') ?? undefined;
  const kanaSet = params.get('set') ? KANA_SET_BY_ID.get(params.get('set')!) : undefined;
  const fromCourse = !!(unit || kanaSet);
  // the optional N3+ extra words: only when asked for, most frequent first, outside the daily minimum
  const extraSet = track === 'vocab' && params.get('set') === 'extra';
  const extraVocab = useData((d) => d.extraVocab);
  const extraStarted = useLiveQuery(async () => {
    if (track !== 'vocab' || !extraVocab.length) return 0;
    const ids = new Set((await db.cards.where('track').equals('vocab').primaryKeys()).map((id) => String(id).split('#')[0]));
    return extraVocab.filter((v) => ids.has(v.id)).length;
  }, [track, extraVocab, stage], 0);
  const stats = useLiveQuery(() => trackStats(), [stage]);
  const due = useLiveQuery(() => db.cards.where('due').belowOrEqual(Date.now()).count(), [], 0);
  const setItem = useCurrentItem((x) => x.setItem);
  const ts = stats?.find((x) => x.track === track);

  const nGrammar = Math.min(3, s.batchSize);
  const start = async (skipLesson = false, first = false) => {
    let r: StudyRef[];
    if (unit && track === 'grammar') {
      const st = await loadCourseState(grammarById);
      // after the first batch, carry on from the unit's next point rather than the one tapped
      r = unitBatch(unit, st, nGrammar, first ? from : undefined).map((id) => { const g = grammarById.get(id)!; return { itemId: `g:${id}`, track: 'grammar' as const, level: g.l, rank: g.rank }; });
    } else if (kanaSet && track === 'kana') {
      const [cards, prog] = await Promise.all([db.cards.where('track').equals('kana').primaryKeys(), db.progress.where('track').equals('kana').toArray()]);
      const started = new Set([...cards.map((id) => String(id).split('#')[0]), ...prog.filter((x) => x.sweep === 'known').map((x) => x.itemId)]);
      r = kanaSetItems(kanaSet).filter((k) => !started.has(k.id)).slice(0, s.batchSize).map((k, i) => ({ itemId: k.id, track: 'kana' as const, level: 0, rank: i + 1 }));
    } else if (extraSet) {
      const [cards, prog] = await Promise.all([db.cards.where('track').equals('vocab').primaryKeys(), db.progress.where('track').equals('vocab').toArray()]);
      const started = new Set([...cards.map((id) => String(id).split('#')[0]), ...prog.filter((x) => x.sweep === 'known').map((x) => x.itemId)]);
      r = extraVocab.filter((v) => !started.has(v.id)).sort((a, b) => a.rank - b.rank).slice(0, s.batchSize).map((v) => ({ itemId: v.id, track: 'vocab' as const, level: v.l, rank: v.rank }));
    } else {
      r = await nextNewRefs(track, track === 'grammar' ? nGrammar : s.batchSize, levels === 'all' ? undefined : [levels]);
      if (track === 'grammar' && r.length) {
        // the course puts a short sentence lesson before the points that use it
        const st = await loadCourseState(grammarById);
        if (skipLesson && needLesson) skipped.current.add(needLesson);
        // a lesson you chose to skip stays skipped for this visit
        const need = r.map((x) => { const l = lessonBefore(x.itemId.slice(2), st); return l && !skipped.current.has(l) ? l : undefined; });
        if (need[0]) { setNeedLesson(need[0]); return; }
        const cut = need.findIndex((l, i) => i > 0 && l);
        if (cut > 0) r = r.slice(0, cut);
      }
    }
    setNeedLesson(null);
    setRefs(r); setIdx(0); setStage(r.length ? 'lesson' : 'done'); setResult(null);
  };
  // every link that lands here starts over, even one to this same page (“Continue the course →” after a batch
  // often points to the next batch of the same set); “go=1”: arriving from the Course starts the batch straight away
  const loc = useLocation();
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!grammarById.size || seen.current === loc.key) return;
    const first = seen.current === null;
    seen.current = loc.key;
    if (ownNav.current) { ownNav.current = false; return; }
    if (!first) { stopAudio(); setStage('pick'); setRefs([]); setIdx(0); setResult(null); setNeedLesson(null); setOverride(false); }
    if (params.get('go') === '1') void start(false, true);
  });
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
      if ((e.key === 'r' || e.key === 'R') && cur && !e.ctrlKey && !e.metaKey) { if (cur.track === 'vocab') void playWord(cur.v.w, cur.v.r); else if (cur.track === 'kana') void speak(cur.kana.ch); }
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
          <Button onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>Back <Kbd>←</Kbd></Button>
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
          {fromCourse ? <>
            {course?.next && <LinkButton variant="primary" to={brickHref(course.next.brick, course)}>Continue the course →</LinkButton>}
            {unit && <LinkButton to={`/course/${unit.id}`}>Back to the unit</LinkButton>}
            {!unit && <LinkButton to="/course">Course</LinkButton>}
          </> : <Button variant="primary" onClick={() => start()}>Next batch</Button>}
          <LinkButton to="/">Today</LinkButton>
        </SessionSummary>
      )}
      {stage === 'done' && !result && (
        <Card><p className="text-muted">{fromCourse ? 'Everything in this part of the course is started already. 🎉' : extraSet ? 'You’ve started every extra word. 🎉' : 'Nothing new left in this selection. 🎉 Try another level or track.'}</p>
          {fromCourse && <div className="mt-3 flex flex-wrap gap-2">{course?.next && <LinkButton size="sm" variant="primary" to={brickHref(course.next.brick, course)}>Continue the course →</LinkButton>}{unit && <LinkButton size="sm" to={`/course/${unit.id}`}>Back to the unit</LinkButton>}</div>}
        </Card>
      )}
      {needLesson && (
        <Card className="border-accent/60">
          <p><b>Read this lesson first:</b> “{anatomy?.find((l) => l.id === needLesson)?.title ?? needLesson}”. The next grammar points build on it, and it takes about 5 minutes.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton size="sm" variant="primary" to={`/anatomy/${needLesson}`}>Open the lesson</LinkButton>
            <Button size="sm" onClick={() => start(true)}>Skip it, learn the grammar now</Button>
          </div>
        </Card>
      )}
      {fromCourse && stage === 'pick' && (
        <Card className="border-accent/40">
          <p className="text-sm"><span className="jp text-accent">道</span> From the course: <b>{unit ? `${unitLabel(unit)}: ${unit.title}` : kanaSet!.title}</b>. {unit ? 'The next grammar points of this unit, in order.' : 'The kana of this set you haven’t started yet.'}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => start(false, true)}>Start</Button>
            <Link to={unit ? `/course/${unit.id}` : '/course'} className="self-center text-sm text-accent hover:underline">Back to the course</Link>
          </div>
        </Card>
      )}
      {extraSet && stage === 'pick' && (
        <Card className="border-amber-500/50">
          <p className="text-sm"><b>Optional: N3+ extra words</b> ({extraStarted} of {extraVocab.length} started). These are the {extraVocab.length} most common words that the unofficial lists file under N2, though real N3 tests use them too (出張, 余る, 曲げる…). Most frequent first.</p>
          <p className="mt-1 text-sm text-muted">They don’t count toward your daily minimum, so learn them after it’s done. Their reviews then come up with your other words. Start a batch below.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton to="/vocab?l=extra">See the list</LinkButton>
            <Link to="/learn?track=vocab" className="self-center text-sm text-accent hover:underline">Back to the normal order</Link>
          </div>
        </Card>
      )}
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
        <p className="mt-3 text-sm text-muted">{track === 'grammar'
          ? <>Priority order: points you marked “don’t know” first, then N5 → N4 → N3, and within each level in <Link className="text-accent underline" to="/course">course order</Link>, so each point comes after the ones it builds on (B “if you have time” points last). N5/N4 get exactly the same lessons as N3.</>
          : 'Priority order: items you marked “don’t know” in the knowledge check first, then N5 → N4 → N3, and within each level S core → A important → B if you have time. N5/N4 get exactly the same lessons as N3.'}</p>
        {track === 'vocab' && !extraSet && extraVocab.length > 0 && (
          <p className="mt-2 text-sm text-muted">Done your minimum? <Link className="text-accent underline" to="/learn?track=vocab&set=extra">N3+ extra words</Link>: {extraVocab.length} common words the lists file under N2 that N3 tests also use ({extraStarted} started). Optional, outside the daily minimum.</p>
        )}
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
          ) : <Button variant="primary" size="lg" onClick={() => start()}>Start a batch of {track === 'grammar' ? Math.min(3, s.batchSize) : s.batchSize}</Button>}
          <span className="text-xs text-muted">Batch size and gating are in Settings.</span>
        </div>
      </Card>
    </div>
  );
}
