import type { ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../../db/db';
import { trackStats, planDates, type TrackStats } from '../../srs/study';
import { feasibility, MOCK_DAYS, phaseOf, PHASE_INFO, planCalendar } from '../../planner/quota';
import { daysBetween, dayKey, fmtDay, fmtDuration } from '../../lib/dates';
import { useSettings } from '../../lib/settings';
import { Badge, Card, LinkButton, Progress, cx } from '../../components/ui';
import { NOTE_COLORS } from '../../components/NoteQuickAdd';
import { deckCounts } from '../sweep/SweepPage';
import { LISTENING_TOTAL, PASSAGE_GRAMMAR_TOTAL, READING_TOTAL } from '../../data/practiceCounts';
import { TodayGoalCard } from '../../game/GameUi';
import { CourseContinue } from '../course/CoursePages';

export type Area = 'kana' | 'vocab' | 'kanji' | 'grammar' | 'reading' | 'listening';
export const AREAS: Record<Area, { name: string; jp: string }> = {
  kana: { name: 'Kana', jp: 'かな' },
  vocab: { name: 'Vocabulary', jp: '語彙' },
  kanji: { name: 'Kanji', jp: '漢字' },
  grammar: { name: 'Grammar', jp: '文法' },
  reading: { name: 'Reading', jp: '読解' },
  listening: { name: 'Listening', jp: '聴解' },
};
/** default order when no focus is chosen: biggest score impact first */
export const RECOMMENDED: Area[] = ['vocab', 'grammar', 'listening', 'reading', 'kanji', 'kana'];
/** daily practice targets (2 passages a day covers every N3 passage before the exam) */
const READ_PER_DAY = 2, LISTEN_PER_DAY = 6;

const START: { title: string; decks: string[]; sub: string; optional?: boolean }[] = [
  { title: 'Kana check', decks: ['hira', 'kata'], sub: 'Type the reading of each hiragana and katakana. Slow answers count as “don’t know”, because speed matters on the exam. About 5 minutes.' },
  { title: 'N5 check', decks: ['v5', 'k5', 'g5'], sub: 'For each N5 word, kanji and grammar point, tap “know” or “don’t know” (about 2 seconds each). Nothing is removed: known items come back for a quick check later, unknown ones go to the front of your queue. About 30 minutes.' },
  { title: 'N4 check', decks: ['v4', 'k4', 'g4'], sub: 'The same for N4. About 30 minutes.' },
  { title: 'N3 check (optional)', decks: ['v3', 'k3', 'g3'], sub: 'Only if you have already studied some N3. Otherwise skip it: N3 items are taught to you as new, most important first.', optional: true },
];

type PStat = Record<string, { ts: number }>;

export function TodayPage() {
  const { s, set } = useSettings();
  const stats = useLiveQuery(() => trackStats(), [s.examDate, s.newCutoff]);
  const x = useLiveQuery(async () => {
    const [daily, reviewsToday, rs, ls, bs, mistakes, decks, pinned, mk] = await Promise.all([
      db.daily.get(dayKey()),
      db.reviews.where('day').equals(dayKey()).count(),
      db.settings.get('readingStats'),
      db.settings.get('listeningStats'),
      db.settings.get('bunshoStats'),
      db.mistakes.count(),
      deckCounts(),
      db.notes.where('pinned').equals(1).reverse().sortBy('updatedAt'),
      db.settings.get('mockResults'),
    ]);
    const mocks = Object.values((mk?.value ?? {}) as Record<string, { ts: number; l: number; type: string; total: number; pass: boolean }>).sort((a, b) => b.ts - a.ts);
    return { daily, reviewsToday, reading: (rs?.value ?? {}) as PStat, listening: (ls?.value ?? {}) as PStat, bunsho: (bs?.value ?? {}) as PStat, mistakes, decks, pinned, mocks };
  }, []);
  const d = planDates();
  const phase = phaseOf(d);
  const toExam = daysBetween(d.today, d.examDay);
  if (!stats || !x) return <div className="text-muted">Loading…</div>;

  const totalDue = stats.reduce((a, t) => a + t.q.dueNow, 0);
  const gate = s.gateNewBehindReviews && totalDue > 0;
  const feas = feasibility(stats.map((t) => ({ q: t.q, t: t.input })), s.dailyMinutes);
  const today = dayKey();
  const countToday = (m: PStat) => Object.values(m).filter((r) => dayKey(r.ts) === today).length;
  const countLevel = (m: PStat, l: number) => Object.keys(m).filter((id) => id.startsWith(`n${l}-`)).length;
  const deckPct = (keys: string[]) => {
    const c = keys.map((k) => x.decks[k]).filter(Boolean);
    const total = c.reduce((a, b) => a + b.total, 0), done = c.reduce((a, b) => a + b.done, 0);
    return { done, total, ok: total > 0 && done / total >= 0.95 };
  };
  const focus = (s.focus ?? []).filter((a): a is Area => a in AREAS);
  const order: Area[] = [...focus, ...RECOMMENDED.filter((a) => !focus.includes(a))];
  const toggleFocus = (a: Area) => set('focus', focus.includes(a) ? focus.filter((f) => f !== a) : [...focus, a]);
  const track = (t: string) => stats.find((y) => y.track === t)!;
  /** the last days before the eve: one full timed mock a day */
  const mocksDaily = phase === 'consolidate' || (phase === 'learn' && toExam <= MOCK_DAYS + 1);

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted">{fmtDay(d.today, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <h1 className="text-3xl font-bold tracking-tight">{toExam > 0 ? <><span className="text-accent">{toExam}</span> days to N3</> : PHASE_INFO[phase].label}</h1>
          <div className="mt-1 text-sm text-muted">{PHASE_INFO[phase].label}: {PHASE_INFO[phase].advice}</div>
        </div>
        <div className="text-right text-sm">
          <div className="text-muted">Studied today</div>
          <div className="text-2xl font-semibold">{fmtDuration(x.daily?.activeSec ?? 0)}</div>
          <div className="text-muted">{x.reviewsToday} answers</div>
        </div>
      </div>

      <TodayGoalCard />
      <CourseContinue compact />

      {/* start here */}
      {!s.startHidden && (
        <Card className="border-sky-500/50" title={<span>Start here <span className="font-normal text-muted">· once, before your first study day</span></span>} right={<button className="text-sm text-muted hover:text-ink" onClick={() => set('startHidden', true)}>Hide</button>}>
          <p className="mb-3 text-sm text-muted">These quick checks tell the app what you already know, so your daily work only covers what you don’t. Do them in order.</p>
          <ol className="space-y-2">
            {START.map((st, i) => {
              const p = deckPct(st.decks);
              const next = st.decks.find((k) => { const c = x.decks[k]; return c && c.done < c.total; }) ?? st.decks[0];
              return (
                <li key={st.title} className={cx('flex flex-wrap items-center gap-3 rounded-lg border border-line p-3', p.ok && 'opacity-70')}>
                  <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold', p.ok ? 'bg-emerald-500 text-white' : 'bg-panel2')}>{p.ok ? '✓' : i + 1}</span>
                  <div className="min-w-48 flex-1">
                    <div className="font-semibold">{st.title}</div>
                    <div className="text-xs text-muted">{st.sub}</div>
                    {p.done > 0 && !p.ok && <Progress className="mt-1.5" value={p.done} max={p.total} />}
                  </div>
                  {p.ok ? <Badge className="border-emerald-500/40 text-emerald-600">done</Badge> : <LinkButton size="sm" variant={st.optional ? 'secondary' : 'primary'} to={`/sweep?deck=${next}`}>{p.done ? 'Continue' : 'Start'}</LinkButton>}
                </li>
              );
            })}
          </ol>
          <div className="mt-3 rounded-lg bg-panel2 p-3 text-sm">
            <div className="font-semibold">Then, every day, work down “Today’s plan” below:</div>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-muted">
              <li><b className="text-ink">Reviews</b> first. The app brings back exactly what you’re about to forget.</li>
              <li><b className="text-ink">Learn new</b> items: the app sets a daily minimum so you cover everything by 3 Dec.</li>
              <li><b className="text-ink">Practise</b> in exam format: reading and listening every day.</li>
              <li>Glance at your <b className="text-ink">mistakes</b>. From 1 Dec, take a timed <b className="text-ink">mock test</b> each day.</li>
            </ol>
            <p className="mt-2 text-xs text-muted">Not sure what something is? Every page explains itself at the top, and <Link to="/guide" className="underline">Guide</Link> has the full walkthrough and exam strategy.</p>
          </div>
        </Card>
      )}

      {/* today's plan */}
      <Card title="Today’s plan">
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="mr-1 text-muted">Focus on:</span>
          {(Object.keys(AREAS) as Area[]).map((a) => (
            <button key={a} onClick={() => toggleFocus(a)} className={cx('rounded-full border px-2.5 py-0.5 transition', focus.includes(a) ? 'border-accent bg-accent text-accent-ink' : 'border-line hover:border-accent')}>
              {focus.includes(a) && <span className="mr-1 text-xs">{focus.indexOf(a) + 1}</span>}{AREAS[a].name}
            </button>
          ))}
          {focus.length > 0 && <button onClick={() => set('focus', [])} className="ml-1 text-xs text-muted underline">use recommended order</button>}
        </div>
        <p className="mb-3 text-xs text-muted">{focus.length ? 'Your focus areas come first, in the order you tapped them. Everything else stays below.' : 'Tap areas to put them first. Without a choice, the order is by how much each area is worth on the exam.'}</p>

        <div className="space-y-2">
          <PlanRow n={1} title="Reviews" jp="復習" line={totalDue ? `${totalDue} due now, across every area. Always do these first.` : 'All reviews done for now ✓'} done={!totalDue}
            actions={<LinkButton to="/review" variant={totalDue ? 'primary' : 'secondary'} size="sm">{totalDue ? 'Start reviews' : 'Review anyway'}</LinkButton>} />
          {order.map((a, i) => {
            const n = i + 2;
            const dim = focus.length > 0 && !focus.includes(a);
            if (a === 'reading' || a === 'listening') {
              const m = a === 'reading' ? x.reading : x.listening;
              const per = a === 'reading' ? READ_PER_DAY : LISTEN_PER_DAY;
              const tot = a === 'reading' ? READING_TOTAL[3] : LISTENING_TOTAL[3];
              const done = countToday(m);
              return (
                <PlanRow key={a} n={n} dim={dim} title={AREAS[a].name} jp={AREAS[a].jp} done={done >= per}
                  line={`${done} of ${per} ${a === 'reading' ? 'passages' : 'questions'} today · ${countLevel(m, 3)}/${tot || '…'} N3 ${a === 'reading' ? 'passages' : 'questions'} done overall`}
                  progress={[done, per]}
                  actions={<LinkButton size="sm" variant={dim ? 'secondary' : 'primary'} to={a === 'reading' ? '/practice/reading' : '/practice/listening'}>{a === 'reading' ? 'Read a passage' : 'Listen'}</LinkButton>} />
              );
            }
            const t = track(a), q = t.q;
            const left = t.input.remaining;
            const line = q.learningDaysLeft === 0 ? `No new items now: review and practise. ${q.dueNow ? `${q.dueNow} due.` : ''}`
              : left === 0 ? `Everything introduced ✓ ${q.dueNow ? `· ${q.dueNow} due` : ''}`
              : `${q.doneNew} of ${q.minNew} new today (stretch ${q.stretchNew}) · ${left} not started yet`;
            const extra: Record<string, ReactNode> = {
              vocab: <LinkButton size="sm" to="/practice/vocab">Questions</LinkButton>,
              grammar: <><LinkButton size="sm" to="/grammar">Lessons</LinkButton><LinkButton size="sm" to="/grammar/practice?l=3">Questions</LinkButton></>,
              kanji: <LinkButton size="sm" to="/kanji">Browse</LinkButton>,
              kana: <LinkButton size="sm" to="/kana">Chart &amp; drills</LinkButton>,
            };
            return (
              <PlanRow key={a} n={n} dim={dim} title={AREAS[a].name} jp={AREAS[a].jp} line={line} done={q.minNew > 0 ? q.doneNew >= q.minNew : left === 0}
                progress={q.minNew > 0 ? [q.doneNew, q.minNew] : undefined}
                actions={<>{left > 0 && q.learningDaysLeft > 0 && <LinkButton size="sm" variant={dim || gate ? 'secondary' : 'primary'} to={`/learn?track=${a}`}>{gate ? 'Learn (after reviews)' : 'Learn new'}</LinkButton>}{extra[a]}</>} />
            );
          })}
          <PlanRow n={order.length + 2} title="Mistakes" jp="誤" line={x.mistakes ? `${x.mistakes} answers in your notebook. Skim the traps you fall for most.` : 'No mistakes logged yet.'} done={!x.mistakes}
            actions={<LinkButton size="sm" to="/mistakes">Open notebook</LinkButton>} />
          {(() => {
            const today = x.mocks.filter((m) => dayKey(new Date(m.ts)) === dayKey());
            const lastN3 = x.mocks.find((m) => m.l === 3);
            const recent = x.mocks.some((m) => Date.now() - m.ts < 4 * 864e5);
            const lastLine = lastN3 ? ` Last N3 ${lastN3.type === 'full' ? 'mock' : 'mini mock'}: ${lastN3.total}/180${lastN3.pass ? ' (pass)' : ''}.` : '';
            if (mocksDaily || phase === 'taper') {
              return (
                <PlanRow n={order.length + 3} title="Mock test" jp="模試" done={phase === 'taper' ? today.length > 0 : today.some((m) => m.type === 'full')}
                  line={(phase === 'taper' ? 'Optional today: a mini mock to stay sharp, nothing heavy.' : 'One full timed N3 mock test today (2 h 20 min). Review every wrong answer afterwards.') + lastLine}
                  actions={<LinkButton size="sm" variant="primary" to="/practice/mock">{today.length ? 'See results' : 'Take a mock test'}</LinkButton>} />
              );
            }
            // while learning: a 20-minute check now and then shows which section needs the time
            if (phase !== 'learn' || (recent && !today.length)) return null;
            return (
              <PlanRow n={order.length + 3} dim={!today.length} title={x.mocks.length ? 'Mini mock (optional)' : 'Where do you stand? (optional)'} jp="模試" done={today.length > 0}
                line={(x.mocks.length ? 'Every few days: a 20-minute N3 mini mock to check your weakest section.' : 'A 20-minute N3 mini mock before you start gives a baseline score per section.') + lastLine}
                actions={<LinkButton size="sm" to="/practice/mock">Mock tests</LinkButton>} />
            );
          })()}
        </div>
        {!feas.ok && phase === 'learn' && (
          <p className="mt-3 rounded-lg bg-amber-500/15 p-2 text-sm text-amber-800 dark:text-amber-200">
            Today’s minimum takes about <b>{fmtDuration(feas.totalSecNeeded)}</b>, more than your daily budget of {fmtDuration(feas.budgetSec)}. At your budget you’d cover about <b>{Math.round(feas.coverage * 100)}%</b> of the remaining new items by {fmtDay(d.newCutoff)}, most frequent first. Raise the budget in Settings, or finish the knowledge checks so known items stop counting.
          </p>
        )}
      </Card>

      <Priorities stats={stats} reading={x.reading} listening={x.listening} bunsho={x.bunsho} decks={deckPct} mocksDaily={mocksDaily} mockToday={x.mocks.some((m) => m.type === 'full' && dayKey(new Date(m.ts)) === dayKey())} />

      {x.pinned && x.pinned.length > 0 && (
        <Card title="Pinned notes" right={<Link to="/notes" className="text-sm text-accent">all notes →</Link>}>
          <div className="grid gap-2 sm:grid-cols-2">
            {x.pinned.slice(0, 6).map((nt) => (
              <div key={nt.id} className={cx('rounded-lg p-2 text-sm shadow-sm', NOTE_COLORS[nt.color])}>
                {nt.itemLabel && <div className="jp mb-1 text-xs font-semibold opacity-70">{nt.itemLabel}</div>}
                <div className="jp whitespace-pre-wrap">{nt.text}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <details className="group rounded-xl border border-line bg-panel">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">Progress details <span className="font-normal text-muted">· plan timeline, coverage per level, numbers per area</span></summary>
        <div className="space-y-4 border-t border-line p-4">
          <Timeline />
          <Coverage stats={stats} />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stats.map((t) => <TrackCard key={t.track} t={t} gate={gate} />)}
          </div>
        </div>
      </details>

      {s.startHidden && <p className="text-center text-xs text-muted"><button className="underline" onClick={() => set('startHidden', false)}>Show the “Start here” steps again</button></p>}
    </div>
  );
}

function PlanRow({ n, title, jp, line, actions, done, dim, progress }: { n: number; title: string; jp: string; line: string; actions: ReactNode; done?: boolean; dim?: boolean; progress?: [number, number] }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-3 rounded-lg border border-line p-3', dim && 'opacity-60')}>
      <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold', done ? 'bg-emerald-500 text-white' : 'bg-panel2')}>{done ? '✓' : n}</span>
      <div className="min-w-44 flex-1">
        <div className="font-semibold">{title} <span className="jp font-normal text-muted">{jp}</span></div>
        <div className="text-xs text-muted">{line}</div>
        {progress && progress[1] > 0 && <Progress className="mt-1.5 max-w-xs" value={Math.min(progress[0], progress[1])} max={progress[1]} color={done ? 'bg-emerald-500' : 'bg-accent'} />}
      </div>
      <div className="flex flex-wrap gap-1.5">{actions}</div>
    </div>
  );
}

function Priorities({ stats, reading, listening, bunsho, decks, mocksDaily, mockToday }: { stats: TrackStats[]; reading: PStat; listening: PStat; bunsho: PStat; decks: (k: string[]) => { done: number; total: number; ok: boolean }; mocksDaily: boolean; mockToday: boolean }) {
  const lv = (t: string, l: number) => stats.find((y) => y.track === t)?.byLevel[l] ?? { total: 0, withCard: 0 };
  const lvl = (m: PStat, l: number) => Object.keys(m).filter((id) => id.startsWith(`n${l}-`)).length;
  const found = decks(['v5', 'k5', 'g5', 'v4', 'k4', 'g4']);
  const kana = decks(['hira', 'kata']);
  const items = [
    { title: 'Kana check', why: 'Everything on the test is read in kana. It takes minutes, so get it out of the way.', done: kana.done, total: kana.total, to: '/sweep?deck=hira', w: 2 },
    { title: 'N5 + N4 foundations', why: 'N3 questions are built from N5/N4 words and grammar. The knowledge check confirms what you know in about an hour.', done: found.done, total: found.total, to: '/sweep', w: 1.2 },
    { title: 'Listening', why: 'A third of your score with its own 19-point minimum, and your ear improves slowly: a little every day beats a lot at the end.', done: lvl(listening, 3), total: LISTENING_TOTAL[3], to: '/practice/listening', w: 1 },
    { title: 'Reading', why: 'Only 16 questions share 60 points, so each is worth roughly four vocab questions. Practise at exam pace.', done: lvl(reading, 3), total: READING_TOTAL[3], to: '/practice/reading', w: 0.95 },
    { title: 'N3 grammar', why: '22 questions. Learn the S core points first: they come up most often.', done: lv('grammar', 3).withCard, total: lv('grammar', 3).total, to: '/learn?track=grammar&l=3', w: 0.9 },
    { title: 'Passage grammar', why: '4 questions where a blank only makes sense from the whole text. A few passages teach the patterns: linking words, こそあ, endings.', done: lvl(bunsho, 3), total: PASSAGE_GRAMMAR_TOTAL[3], to: '/practice/bunsho', w: 0.55 },
    { title: 'N3 vocabulary', why: '35 questions, and every reading and listening question depends on words. Taught most frequent first.', done: lv('vocab', 3).withCard, total: lv('vocab', 3).total, to: '/learn?track=vocab&l=3', w: 0.9 },
    { title: 'N3 kanji', why: '14 of the vocab questions test kanji readings and spellings. Learn them through the words that use them.', done: lv('kanji', 3).withCard, total: lv('kanji', 3).total, to: '/learn?track=kanji&l=3', w: 0.6 },
    ...(mocksDaily ? [{ title: 'Mock tests', why: 'Timed full tests show which section is closest to the 19-point line. Fix that section first.', done: mockToday ? 1 : 0, total: 1, to: '/practice/mock', w: 1.5 }] : []),
  ].filter((p) => p.total > 0)
    .map((p) => ({ ...p, score: p.w * (1 - Math.min(1, p.done / p.total)) }))
    .filter((p) => p.score > 0.02)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return (
    <Card title="What matters most right now" right={<Link to="/guide" className="text-sm text-accent">why? →</Link>}>
      {items.length ? (
        <ol className="space-y-2">
          {items.map((p, i) => (
            <li key={p.title} className="flex flex-wrap items-center gap-3">
              <span className="w-5 text-center font-semibold text-muted">{i + 1}</span>
              <div className="min-w-48 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2"><span className="font-semibold">{p.title}</span><span className="text-xs text-muted">{p.done}/{p.total}</span></div>
                <div className="text-xs text-muted">{p.why}</div>
                <Progress className="mt-1" value={p.done} max={p.total} />
              </div>
              <Link to={p.to} className="text-sm text-accent">Go →</Link>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm text-muted">Everything is covered. Keep reviewing and take mock tests.</p>}
      <p className="mt-3 text-xs text-muted">Ranked by how much each area is worth on the N3 test and how much of it you still have left. You need 95/180 overall and at least 19/60 in each of the three sections.</p>
    </Card>
  );
}

const PHASE_COLOR: Record<string, string> = { learn: 'bg-sky-500', consolidate: 'bg-amber-500', taper: 'bg-violet-500', exam: 'bg-accent', after: 'bg-line' };
function Timeline() {
  const d = planDates();
  const cal = planCalendar(d);
  return (
    <div>
      <div className="flex gap-1" title="Plan timeline">
        {cal.map((c) => (
          <div key={c.day} className="flex-1" title={`${fmtDay(c.day)}: ${PHASE_INFO[c.phase].label}`}>
            <div className={cx('h-2 rounded-full', PHASE_COLOR[c.phase], c.day < d.today && 'opacity-30', c.day === d.today && 'ring-2 ring-ink ring-offset-2 ring-offset-bg')} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-sky-500" />learn new (to 3 Dec)</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-amber-500" />review + daily mock tests</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-violet-500" />light day before</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-accent" />exam</span>
      </div>
    </div>
  );
}

function Coverage({ stats }: { stats: TrackStats[] }) {
  return (
    <div className="space-y-3">
      {[5, 4, 3].map((l) => {
        const by = (t: string) => stats.find((y) => y.track === t)?.byLevel[l];
        const v = by('vocab'), k = by('kanji'), g = by('grammar');
        return (
          <div key={l}>
            <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-sm"><span className="font-semibold">N{l}</span><span className="text-muted">vocab {v?.withCard ?? 0}/{v?.total ?? 0} · kanji {k?.withCard ?? 0}/{k?.total ?? 0} · grammar {g?.withCard ?? 0}/{g?.total ?? 0}</span></div>
            <Progress value={(v?.withCard ?? 0) + (k?.withCard ?? 0) + (g?.withCard ?? 0)} max={(v?.total ?? 0) + (k?.total ?? 0) + (g?.total ?? 0)} color={l === 5 ? 'bg-emerald-500' : l === 4 ? 'bg-sky-500' : 'bg-violet-500'} />
          </div>
        );
      })}
      <p className="text-xs text-muted">“Covered” means introduced, or marked known in the knowledge check.</p>
    </div>
  );
}

const TRACK_LABEL: Record<string, { name: string; jp: string }> = { kana: { name: 'Kana', jp: 'かな' }, vocab: { name: 'Vocabulary', jp: '語彙' }, kanji: { name: 'Kanji', jp: '漢字' }, grammar: { name: 'Grammar', jp: '文法' } };
function TrackCard({ t, gate }: { t: TrackStats; gate: boolean }) {
  const L = TRACK_LABEL[t.track];
  const q = t.q;
  const done = q.minNew > 0 && q.doneNew >= q.minNew;
  return (
    <Card>
      <div className="mb-2 flex items-baseline justify-between">
        <div className="font-semibold">{L.name} <span className="jp text-muted">{L.jp}</span></div>
        {done ? <Badge className="border-emerald-500/40 text-emerald-600">minimum met ✓</Badge> : q.learningDaysLeft === 0 ? <Badge>no new items</Badge> : null}
      </div>
      <div className="mb-1 flex justify-between text-sm"><span className="text-muted">New today</span><span><b>{q.doneNew}</b> / {q.minNew} <span className="text-muted">(stretch {q.stretchNew})</span></span></div>
      <Progress value={q.doneNew} max={q.minNew || 1} color={done ? 'bg-emerald-500' : 'bg-accent'} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-lg bg-panel2 p-2"><div className="text-lg font-semibold">{q.dueNow}</div><div className="text-xs text-muted">due today</div></div>
        <div className="rounded-lg bg-panel2 p-2"><div className="text-lg font-semibold">{t.input.remaining}</div><div className="text-xs text-muted">not started</div></div>
        <div className="rounded-lg bg-panel2 p-2"><div className="text-lg font-semibold">{t.mature}</div><div className="text-xs text-muted">mature</div></div>
      </div>
      <div className="mt-3 flex gap-2">
        <LinkButton size="sm" to={`/review?track=${t.track}`} className="flex-1">Review</LinkButton>
        <LinkButton size="sm" to={`/learn?track=${t.track}`} className={cx('flex-1', gate && 'opacity-50')}>Learn</LinkButton>
        <LinkButton size="sm" to={`/sweep?track=${t.track}`} className="flex-1">Check</LinkButton>
      </div>
    </Card>
  );
}
