import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type MistakeRow } from '../../db/db';
import { grammarItemId, useData } from '../../data/store';
import type { GrammarPoint, GrammarQuiz, Level, ListenItem, Passage, Token } from '../../data/types';
import { TokenInfo } from '../../components/jp';
import { Badge, Button, Card, LevelBadge, PageTitle, Segmented, cx } from '../../components/ui';
import { useSettings } from '../../lib/settings';
import { stripMarks } from '../../lang/jp';
import { buildMondai, indexContexts, indexMondaiData, MONDAI_INFO, type MondaiData, type MondaiKind, type MondaiQ } from '../../quiz/vocabMondai';
import { buildIikae, buildYouhou, pickAuthored, type AuthoredStats } from '../../quiz/authored';
import { Toks } from '../practice/VocabMondai';
import { Blocks, READ_INSTR, saveReadingResult, useRStats, Words } from '../reading/ReadingPages';
import { BunshoView, saveBunshoResult, useBStats, useBunsho } from '../grammar/BunshoPages';
import { LKIND, saveListeningResult, useAudio, useListening, useLStats } from '../listening/ListeningPages';
import { Marked, quizAnswer, quizPrompt } from '../grammar/GrammarViews';
import {
  buildMock, groups, MOCK_RESULTS, nQ, PART_JP, PASS, scoreMock, sectionQs, specQs, unitKey, unitResults,
  type MockResult, type MockType, type MSection, type MUnit, type Paper,
} from './mockFormat';

// ---------------------------------------------------------------- saved state

const RUN_KEY = 'jlpt-mock-run';
const RUN_SECT_KEY = 'jlpt-mock-run-sections';
const LAST_KEY = 'jlpt-mock-last';
const LEVEL_KEY = 'jlpt-mock-level';

type Picks = (number | null)[];
interface RunState {
  id: string; l: Level; type: MockType; started: number;
  sections: MSection[];
  ans: Record<string, Picks>;
  /** unit keys marked "come back to this" */
  marks: string[];
  /** seconds spent on each unit */
  tm: Record<string, number>;
  si: number; pos: number; left: number;
  phase: 'intro' | 'run' | 'break';
  used: number[];
  exam: boolean;
}
interface LastMock { sections: MSection[]; ans: Record<string, Picks>; tm: Record<string, number>; res: MockResult }

const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const lsDel = (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };
function loadRun(): RunState | null {
  try {
    const s = JSON.parse(lsGet(RUN_KEY) ?? 'null') as Omit<RunState, 'sections'> | null;
    const sec = JSON.parse(lsGet(RUN_SECT_KEY) ?? 'null') as { id: string; sections: MSection[] } | null;
    return s && sec && sec.id === s.id ? { ...s, sections: sec.sections } : null;
  } catch { return null; }
}
function clearRun() { lsDel(RUN_KEY); lsDel(RUN_SECT_KEY); }
function loadLast(): LastMock | null { try { return JSON.parse(lsGet(LAST_KEY) ?? 'null') as LastMock | null; } catch { return null; } }

const mmss = (s: number) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const plainT = (t: Token[]) => t.map((x) => x[0]).join('');
const noop = () => {};
export const useMockResults = () => useLiveQuery(async () => ((await db.settings.get(MOCK_RESULTS))?.value ?? {}) as Record<string, MockResult>, [], undefined as Record<string, MockResult> | undefined);

const GRAM_INSTR: Record<Level, { c: string; o: string }> = {
  5: { c: 'つぎの 文の （　　）に 何を 入れますか。1・2・3・4から いちばん いい ものを 一つ えらんで ください。', o: 'つぎの 文の ★ に 入る ものは どれですか。1・2・3・4から いちばん いい ものを 一つ えらんで ください。' },
  4: { c: 'つぎの 文の （　　）に 何を 入れますか。1・2・3・4から いちばん いい ものを 一つ えらんで ください。', o: 'つぎの 文の ★ に 入る ものは どれですか。1・2・3・4から いちばん いい ものを 一つ えらんで ください。' },
  3: { c: '次の文の（　　）に入れるのに最もよいものを、1・2・3・4から一つえらびなさい。', o: '次の文の　★　に入る最もよいものを、1・2・3・4から一つえらびなさい。' },
};
const VOCAB_KINDS = ['yomi', 'hyouki', 'bunmyaku', 'iikae', 'youhou'];
const READ_KINDS = ['short', 'mid', 'long', 'info'];
/** where to practise each part */
function practiceLink(part: string, l: Level) {
  if (VOCAB_KINDS.includes(part)) return `/practice/vocab?kind=${part}&l=${l}`;
  if (part === 'gc' || part === 'go') return `/grammar/practice?l=${l}`;
  if (part === 'b') return '/practice/bunsho';
  if (READ_KINDS.includes(part)) return '/practice/reading';
  return `/practice/listening/play?l=${l}&kind=${part}&n=5`;
}
const PART_TIP: Record<string, string> = {
  yomi: 'Say the word in your head before you look at the options; the traps are voicing (か/が), long vowels (こう/こ) and small っ.',
  hyouki: 'The wrong options are look-alike or same-sound kanji. Picture the word in a sentence you know.',
  bunmyaku: 'Read the whole sentence first and decide the meaning of the blank before checking the options.',
  iikae: 'Replace the underlined part with each option and keep the one that keeps the meaning.',
  youhou: 'Most wrong options use the word with the wrong partner (wrong object, wrong situation). Check what usually goes with it.',
  gc: 'Look at what comes right after the blank: it decides the form (ます-stem, て-form, dictionary form, noun + の).',
  go: 'Join the two pieces that obviously belong together first (noun + particle, verb + ように), then place the rest. Only the ★ slot counts.',
  b: 'Read the sentences around each blank: linking words and こそあ depend on the sentence before.',
  short: 'Read the question first, then find the one sentence that answers it.',
  mid: 'Questions follow the text order. The answer is usually near the underlined part, in the sentence after it.',
  long: 'The last question asks for the writer’s main point; it is usually in the final paragraph.',
  info: 'Read the question first and note its conditions (day, age, price), then scan only the matching rows.',
  kadai: 'Listen for the final decision after every change of plan (じゃあ / それなら / 〜にします).',
  point: 'Use the reading time to see what the options differ in, then listen only for that point.',
  gaiyo: 'Listen for the speaker’s overall opinion near the end (つまり, ですから, 〜と思います).',
  hatsuwa: 'Work out who speaks to whom and why: offer, request, permission or apology.',
  sokuji: 'Decide what kind of line it is before the replies start. Replies repeating its words are often traps.',
};

// ---------------------------------------------------------------- data + building

function useBuilder() {
  const ready0 = useData((d) => d.ready);
  const vocab = useData((d) => d.vocab);
  const kanji = useData((d) => d.kanji);
  const kanjiByChar = useData((d) => d.kanjiByChar);
  const vocabById = useData((d) => d.vocabById);
  const grammar = useData((d) => d.grammar);
  const sentences = useData((d) => d.sentences);
  const vocabq = useData((d) => d.vocabq);
  const reading = useData((d) => d.reading);
  const listening = useListening();
  const bunsho = useBunsho();
  useEffect(() => { const s = useData.getState(); void s.loadSentences(); void s.loadVocabQ(); void s.loadReading(); }, []);
  const rs = useRStats(), bs = useBStats(), lst = useLStats();
  const aStats = useLiveQuery(async () => ((await db.settings.get('vocabqStats'))?.value ?? {}) as AuthoredStats, [], undefined as AuthoredStats | undefined);
  const flags = useLiveQuery(async () => new Set(((await db.settings.get('mondaiFlags'))?.value ?? []) as string[]), [], undefined as Set<string> | undefined);
  const ready = !!(ready0 && vocab.length && grammar.length && sentences && vocabq && reading && listening && bunsho && rs && bs && lst && aStats && flags);

  const build = useCallback((l: Level, type: MockType): MSection[] => {
    if (!ready) return [];
    const data: MondaiData = { vocab, kanjiByChar, sentences: sentences!, ...indexMondaiData(vocab, kanji), ctx: indexContexts(sentences!.values()) };
    const pool = vocab.filter((v) => v.l === l);
    const usedAuth = new Set<string>();
    const makeVocab = (kind: MondaiKind, used: Set<string>): MondaiQ | null => {
      if (kind === 'iikae' || kind === 'youhou') {
        const items = (kind === 'iikae' ? vocabq!.iikae : vocabq!.youhou) as { id: string; l: Level }[];
        const it = pickAuthored(items.filter((x) => x.l === l && !usedAuth.has(x.id) && !flags!.has(`${kind}|${x.id}`)), aStats!, []);
        if (!it) return null;
        usedAuth.add(it.id);
        return kind === 'iikae' ? buildIikae(it as never, vocabById) : buildYouhou(it as never, vocabById);
      }
      for (let tries = 0; tries < 150 && pool.length; tries++) {
        const v = pool[Math.floor(Math.random() * pool.length)];
        if (used.has(v.id)) continue;
        const q = buildMondai(kind, v, data);
        if (q && !flags!.has(`${q.kind}|${q.v.id}|${q.sentence?.id ?? 0}`)) return q;
      }
      return null;
    };
    return buildMock({ l, type, makeVocab, grammar, bunsho: bunsho!, reading: reading!, listening: listening!, seen: { b: bs!, r: rs!, l: lst! } });
  }, [ready, vocab, kanji, kanjiByChar, vocabById, grammar, sentences, vocabq, reading, listening, bunsho, rs, bs, lst, aStats, flags]);

  const unseen = useCallback((l: Level) => ({
    r: (reading ?? []).filter((p) => p.l === l && !rs?.[p.id]).length,
    l: (listening ?? []).filter((i) => i.l === l && !lst?.[i.id]).length,
    b: (bunsho ?? []).filter((p) => p.l === l && !bs?.[p.id]).length,
  }), [reading, listening, bunsho, rs, lst, bs]);
  return { ready, build, unseen };
}

/** Writes every answer of a finished mock into the normal stats and the mistake notebook. */
async function saveAll(st: RunState, res: MockResult) {
  const mondai: Record<string, [number, number]> = {};
  const auth: Record<string, [number, number]> = {};
  const rows: MistakeRow[] = [];
  const now = Date.now();
  const add = (m: Record<string, [number, number]>, k: string, ok: boolean) => { const [a, n] = m[k] ?? [0, 0]; m[k] = [a + (ok ? 1 : 0), n + 1]; };
  for (let si = 0; si < st.sections.length; si++) {
    const s = st.sections[si];
    for (let bi = 0; bi < s.blocks.length; bi++) {
      for (let ui = 0; ui < s.blocks[bi].units.length; ui++) {
        const u = s.blocks[bi].units[ui];
        const key = unitKey(si, bi, ui);
        const picks = Array.from({ length: nQ(u) }, (_, i) => st.ans[key]?.[i] ?? null);
        // questions never reached (section ended early) still score zero, but don't count as seen or as mistakes
        if (!(st.tm[key] ?? 0) && picks.every((p) => p === null)) continue;
        const ok = unitResults(u, picks)[0];
        const p0 = picks[0];
        if (u.k === 'v') {
          const q = u.q;
          add(mondai, `${q.kind}:${q.l}`, ok);
          if (q.aid) add(auth, q.aid, ok);
          if (!ok) {
            const o = p0 === null ? undefined : q.options[p0];
            const marked = q.kind === 'youhou' ? `【${q.target.surface}】の使い方` : q.whole ? `【${q.target.surface}】`
              : plainT(q.before) + `【${q.kind === 'hyouki' ? q.target.reading : q.target.surface}】` + plainT(q.after);
            rows.push({ itemId: q.v.id, track: 'vocab', kind: `mondai-${q.kind}`, prompt: marked, chosen: o?.text ?? '(no answer)', correct: q.options[q.answer].text, chosenId: o?.vocabId, why: o?.why ?? q.note, kanjiPair: o?.kanji, ts: now + rows.length });
          }
        } else if (u.k === 'gc' || u.k === 'go') {
          if (!ok) {
            const chosen = p0 === null ? '(no answer)' : u.k === 'gc' ? stripMarks(u.q.o[u.ord[p0]]) : `★ = ${stripMarks(u.q.parts[u.ord[p0]])}`;
            rows.push({ itemId: grammarItemId(u.g.id), track: 'grammar', kind: u.k === 'gc' ? 'grammar-choice' : 'grammar-order', prompt: quizPrompt(u.q), chosen, correct: quizAnswer(u.q), why: u.q.k === 'c' ? u.q.x : u.q.en, ts: now + rows.length });
          }
        } else if (u.k === 'b') await saveBunshoResult(u.p, picks, u.orders);
        else if (u.k === 'r') await saveReadingResult(u.p, picks, u.orders, Math.round(st.tm[key] ?? 0));
        else await saveListeningResult(u.item, p0 ?? -1);
      }
    }
  }
  const merge = async (k: string, add: Record<string, [number, number]>) => {
    if (!Object.keys(add).length) return;
    const cur = ((await db.settings.get(k))?.value ?? {}) as Record<string, [number, number]>;
    for (const [id, [a, n]] of Object.entries(add)) { const [ca, cn] = cur[id] ?? [0, 0]; cur[id] = [ca + a, cn + n]; }
    await db.settings.put({ key: k, value: cur });
  };
  await merge('mondaiStats', mondai);
  await merge('vocabqStats', auth);
  if (rows.length) await db.mistakes.bulkAdd(rows);
  const cur = ((await db.settings.get(MOCK_RESULTS))?.value ?? {}) as Record<string, MockResult>;
  await db.settings.put({ key: MOCK_RESULTS, value: { ...cur, [String(res.ts)]: res } });
}

// ---------------------------------------------------------------- home

const TYPE_INFO: Record<MockType, { title: string; jp: string; text: string }> = {
  full: { title: 'Full mock test', jp: '本番形式', text: 'Every section with the real number of questions and the real time limits. Block out the whole time, phone on silent, headphones on.' },
  mini: { title: 'Mini mock', jp: 'ミニ模試', text: 'A slice of every section in about 20 minutes: a quick check of where you stand, or practice on a busy day.' },
};

export function MockHome() {
  const nav = useNavigate();
  const b = useBuilder();
  const results = useMockResults();
  const [l, setL] = useState<Level>(() => (Number(lsGet(LEVEL_KEY)) || 3) as Level);
  const pick = (x: Level) => { setL(x); lsSet(LEVEL_KEY, String(x)); };
  const [saved, setSaved] = useState(() => loadRun());
  const last = useMemo(() => loadLast(), []);
  const mine = Object.values(results ?? {}).filter((r) => r.l === l).sort((a, c) => c.ts - a.ts);
  const fresh = b.unseen(l);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageTitle sub="Timed tests in the real JLPT format for each level: the same sections, question types, numbers of questions and time limits. You get an estimated score per section, with the pass line and the 19-point minimums, and every question explained afterwards.">模試 Mock tests</PageTitle>

      {saved && (
        <Card className="border-accent/50">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm"><b>Unfinished:</b> N{saved.l} {saved.type === 'full' ? 'full mock' : 'mini mock'} from {new Date(saved.started).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}, in {saved.sections[saved.si]?.jp} with {mmss(saved.left)} left.</span>
            <span className="flex-1" />
            <Button variant="primary" onClick={() => nav('/practice/mock/run?resume=1')}>Resume</Button>
            <Button onClick={() => { if (confirm('Throw away the unfinished mock? Nothing from it is saved.')) { clearRun(); setSaved(null); } }}>Discard</Button>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={l} onChange={pick} options={[{ value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
          <span className="text-sm text-muted">Pass: {PASS[l]} / 180, and at least {l === 3 ? '19 / 60 in each of the three sections' : '38 / 120 in 言語知識・読解 and 19 / 60 in 聴解'}.</span>
        </div>
        {b.ready && <p className="mt-2 text-xs text-muted">Not seen yet at N{l}: {fresh.r} reading passages, {fresh.b} 文章の文法 texts, {fresh.l} listening questions. Mocks use unseen material first; vocabulary and grammar questions are drawn fresh every time.</p>}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {(['full', 'mini'] as MockType[]).map((t) => {
          const secs = specQs(l, t);
          const tot = secs.reduce((a, s) => a + s.min, 0);
          return (
            <Card key={t} className={t === 'full' ? 'border-accent/40' : ''}>
              <div className="flex items-baseline gap-2"><span className="text-lg font-semibold">{TYPE_INFO[t].title}</span><span className="jp text-sm text-muted">{TYPE_INFO[t].jp}</span></div>
              <p className="mt-1 text-sm text-muted">{TYPE_INFO[t].text}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {secs.map((s) => (
                  <li key={s.key} className="flex justify-between gap-2"><span className="jp">{PAPER_SHORT[s.key]}</span><span className="text-muted">{s.n} q · {s.key === 'chokai' ? `~${s.min}` : s.min} min</span></li>
                ))}
                <li className="flex justify-between gap-2 border-t border-line pt-1 font-medium"><span>Total</span><span>{secs.reduce((a, s) => a + s.n, 0)} q · {t === 'full' ? `${Math.floor(tot / 60)} h ${tot % 60} min` : `~${tot} min`}</span></li>
              </ul>
              <Button className="mt-3 w-full" variant={t === 'full' ? 'primary' : 'secondary'} disabled={!b.ready || !!saved}
                onClick={() => nav(`/practice/mock/run?l=${l}&t=${t}`)}>{!b.ready ? 'Loading questions…' : saved ? 'Finish or discard the unfinished one first' : `Start N${l} ${t === 'full' ? 'full mock' : 'mini mock'}`}</Button>
            </Card>
          );
        })}
      </div>

      <Card title="How it works">
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
          <li>Each section has its own timer and ends by itself when time is up. You can change answers and jump between questions until then.</li>
          <li>Unanswered questions count as wrong and there is no penalty for guessing: <b>never leave a blank.</b></li>
          <li>Listening plays each recording <b>once</b> and moves on by itself, like the real test. Options that are only spoken (概要理解, 発話表現, 即時応答) are answered after the recording ends.</li>
          <li>Furigana is off by default, like the paper, and word look-up is off until the end. Afterwards every question has its explanation, and all wrong answers go to your mistake notebook.</li>
          <li>If you close the app, the test waits for you: resume it here (the timer pauses while it is closed).</li>
          <li>The score is an estimate from your accuracy in each section. The real test uses scaled scores, so treat ±10 points as normal.</li>
        </ul>
      </Card>

      <Card title={`Your N${l} results`}>
        {!results && <p className="text-sm text-muted">Loading…</p>}
        {results && !mine.length && <p className="text-sm text-muted">No N{l} mock tests yet. A mini mock is a good first check of where you stand.</p>}
        <div className="space-y-2">
          {mine.map((r) => (
            <div key={r.ts} className="rounded-xl border border-line p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{new Date(r.ts).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                <Badge>{r.type === 'full' ? 'full' : 'mini'}</Badge>
                <span className="text-lg font-semibold tabular-nums">{r.total}<span className="text-sm font-normal text-muted"> / 180</span></span>
                <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold', r.pass ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>{r.pass ? 'pass' : 'not yet'}</span>
                <span className="flex-1" />
                {last?.res.ts === r.ts && <Link className="text-sm text-accent hover:underline" to="/practice/mock/report">Review answers</Link>}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                {r.groups.map((g) => {
                  const gi = groups(r.l).find((x) => x.key === g.key);
                  return <span key={g.key} className={cx(g.score < g.min && 'font-semibold text-rose-600')}><span className="jp">{gi?.jp.replace(/（.*）/, '') ?? g.key}</span> {g.score}/{g.max}</span>;
                })}
                <span>{mmss(r.sec)} used</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
const PAPER_SHORT: Record<Paper, string> = { moji: '言語知識（文字・語彙）', bunpo: '言語知識（文法）・読解', chokai: '聴解' };

// ---------------------------------------------------------------- one question, in the test or in the review

interface ViewProps { picks: Picks; setPick: (qi: number, k: number) => void; reveal: boolean; exam: boolean; onTok: (t: Token) => void }

function optCls(reveal: boolean, me: boolean, right: boolean) {
  return cx(!reveal && (me ? 'border-accent bg-accent/10' : 'border-line hover:bg-panel2'),
    reveal && right && 'border-emerald-500 bg-emerald-500/10', reveal && me && !right && 'border-rose-500 bg-rose-500/10', reveal && !right && !me && 'border-line opacity-70');
}

function VView({ q, picks, setPick, reveal, exam }: ViewProps & { q: MondaiQ }) {
  const pick = picks[0] ?? null;
  const info = MONDAI_INFO[q.kind];
  return (
    <div className="space-y-4">
      {q.whole && info.instrWhole && <p className="jp text-sm text-muted">{info.instrWhole}</p>}
      {q.kind === 'youhou' ? (
        <div className="jp rounded-xl bg-panel2/60 px-4 py-3 text-center text-3xl font-semibold leading-[2.2]"><Toks t={q.targetT ?? []} exam={exam} /></div>
      ) : (
        <div className="jp rounded-xl bg-panel2/60 px-4 py-4 text-xl leading-[2.3] sm:text-2xl sm:leading-[2.4]">
          <Toks t={q.before} exam={exam} />
          {q.kind === 'bunmyaku' ? (
            !reveal ? <span className="mx-1 inline-block min-w-[4em] rounded border-b-2 border-ink text-center">{pick !== null ? q.options[pick].text : '（　　）'}</span>
              : <span className="mx-1 rounded bg-emerald-500/15 px-1 underline decoration-emerald-500 decoration-2 underline-offset-[6px]">{q.target.surface}</span>
          ) : q.targetT ? <span className="mx-0.5 underline decoration-2 underline-offset-[6px]"><Toks t={q.targetT} exam={exam} /></span>
            : <span className="mx-0.5 underline decoration-2 underline-offset-[6px]">{q.kind === 'hyouki' ? q.target.reading : q.target.surface}</span>}
          <Toks t={q.after} exam={exam} />
        </div>
      )}
      <div className={cx('grid gap-2', !(q.kind === 'youhou' || q.whole) && 'sm:grid-cols-2')}>
        {q.options.map((o, i) => {
          const sentence = !!o.parts || !!q.whole;
          return (
            <button key={i} disabled={reveal} onClick={() => setPick(0, i)}
              className={cx('jp flex items-start gap-3 rounded-xl border px-3 py-3 text-left', sentence ? 'text-lg leading-[2.1]' : 'text-xl', optCls(reveal, pick === i, i === q.answer))}>
              <span className={cx('font-sans text-xs text-muted', sentence ? 'pt-2.5' : 'pt-1.5')}>{i + 1}</span>
              <span className="min-w-0 flex-1">
                {o.parts ? <><Toks t={o.parts[0]} exam={exam} /><b className="underline decoration-dotted underline-offset-4"><Toks t={o.parts[1]} exam={exam} /></b><Toks t={o.parts[2]} exam={exam} /></> : o.t ? <Toks t={o.t} exam={exam} /> : o.text}
                {reveal && (o.why || (i === q.answer && q.kind === 'youhou')) && <span className={cx('mt-0.5 block font-sans text-sm leading-snug', i === q.answer ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted')}>{i === q.answer && q.kind === 'youhou' ? '✓ the right use' : o.why}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {reveal && (
        <div className="space-y-1 rounded-lg bg-panel2 p-3 text-sm">
          <div><Link to={q.v.id.startsWith('w:') ? '#' : `/vocab/${q.v.id}`} className="jp font-semibold hover:underline">{q.v.w}</Link>{q.v.w !== q.v.r && <span className="jp text-muted">（{q.v.r}）</span>} {q.v.m}</div>
          {q.note && q.note !== q.v.m && <p className="leading-relaxed">{q.note}</p>}
        </div>
      )}
    </div>
  );
}

function GcView({ q, ord, g, picks, setPick, reveal, exam }: ViewProps & { q: Extract<GrammarQuiz, { k: 'c' }>; ord: number[]; g: GrammarPoint }) {
  const pick = picks[0] ?? null;
  const fm = exam ? 'never' : undefined;
  const [before, after = ''] = q.s.split('＿＿');
  const shown = reveal ? q.o[q.a] : pick !== null ? q.o[ord[pick]] : null;
  return (
    <div className="space-y-4">
      <div className="jp text-xl leading-[2.4] sm:text-2xl">
        <Marked text={before} furi={fm} />
        <span className={cx('mx-1 inline-block min-w-16 border-b-2 px-2 text-center align-baseline', !reveal ? 'border-ink' : ord[pick ?? -1] === q.a ? 'border-emerald-500 text-emerald-700 dark:text-emerald-300' : 'border-rose-500 text-emerald-700 dark:text-emerald-300')}>
          {shown ? <Marked text={shown} furi={fm} /> : '（　　）'}
        </span>
        <Marked text={after} furi={fm} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {ord.map((oi, k) => (
          <button key={k} disabled={reveal} onClick={() => setPick(0, k)} className={cx('jp flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-lg', optCls(reveal, pick === k, oi === q.a))}>
            <span className="w-4 font-sans text-xs text-muted">{k + 1}</span><Marked text={q.o[oi]} furi={fm} />
          </button>
        ))}
      </div>
      {reveal && <GrammarNote g={g} x={q.x} />}
    </div>
  );
}

function GoView({ q, ord, g, picks, setPick, reveal, exam }: ViewProps & { q: Extract<GrammarQuiz, { k: 'o' }>; ord: number[]; g: GrammarPoint }) {
  const pick = picks[0] ?? null;
  const fm = exam ? 'never' : undefined;
  return (
    <div className="space-y-4">
      <div className="jp text-xl leading-[2.6] sm:text-2xl">
        <Marked text={q.b} furi={fm} />
        {q.parts.map((p, k) => (
          <span key={k} className={cx('relative mx-1 inline-flex min-w-14 justify-center border-b-2 px-1.5 align-baseline', k === q.star ? 'border-accent' : 'border-line')}>
            {k === q.star && <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-sm text-accent">★</span>}
            {reveal ? <Marked text={p} furi={fm} className={cx(k === q.star && 'font-semibold')} /> : k === q.star && pick !== null ? <Marked text={q.parts[ord[pick]]} furi={fm} className="text-accent" /> : '　'}
          </span>
        ))}
        <Marked text={q.af} furi={fm} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ord.map((pi, k) => (
          <button key={k} disabled={reveal} onClick={() => setPick(0, k)} className={cx('jp flex items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-lg', optCls(reveal, pick === k, pi === q.star))}>
            <span className="font-sans text-xs text-muted">{k + 1}</span><Marked text={q.parts[pi]} furi={fm} />
          </button>
        ))}
      </div>
      {!reveal && <p className="text-xs text-muted">Pick the piece that goes in ★. Tip: put the four pieces in order in your head first.</p>}
      {reveal && <GrammarNote g={g} x={q.en} />}
    </div>
  );
}

function GrammarNote({ g, x }: { g: GrammarPoint; x?: string }) {
  return (
    <div className="space-y-1 rounded-lg bg-panel2 p-3 text-sm">
      <div><Link to={`/grammar/${encodeURIComponent(g.id)}`} className="jp font-semibold text-accent hover:underline">{stripMarks(g.p)}</Link> <LevelBadge l={g.l} /> <span className="text-muted">{g.m}</span></div>
      {x && <p className="leading-relaxed">{x}</p>}
    </div>
  );
}

function RView({ p, orders, picks, setPick, reveal, exam, onTok }: ViewProps & { p: Passage; orders: number[][] }) {
  const furiMode = useSettings((s) => s.s.furigana);
  const [en, setEn] = useState(false);
  const wide = p.kind === 'long' || p.kind === 'mid';
  return (
    <div className={cx('grid gap-4', wide && 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]')}>
      <div className={cx(wide && 'lg:sticky lg:top-24 lg:self-start')}>
        <p className="jp mb-2 text-sm text-muted">{READ_INSTR[p.l]}</p>
        <div className={cx('jp rounded-xl p-4 text-lg leading-[2.2] sm:text-xl sm:leading-[2.3]', p.kind === 'info' ? 'border-2 border-line' : 'bg-panel2/50', (exam || furiMode === 'never') && 'furi-never', !exam && furiMode === 'hover' && 'furi-hover')}>
          <Blocks b={p.b} onPick={onTok} exam={exam} />
        </div>
        {reveal && <div className="mt-2"><Button size="sm" onClick={() => setEn((x) => !x)}>{en ? 'Hide translation' : 'Show translation'}</Button>{en && <p className="mt-2 rounded-lg bg-panel2 p-3 text-sm leading-relaxed">{p.en}</p>}</div>}
      </div>
      <div className="space-y-3">
        {p.qs.map((q, qi) => {
          const pick = picks[qi] ?? null;
          const right = pick !== null && orders[qi][pick] === 0;
          return (
            <div key={qi} className="rounded-xl border border-line p-3">
              <div className="jp mb-2 text-lg leading-[2.1]"><span className="mr-2 font-sans text-sm font-semibold text-accent">問{qi + 1}</span><Words t={q.q} onPick={onTok} exam={exam} /></div>
              <div className="grid gap-2">
                {orders[qi].map((oi, k) => (
                  <button key={k} disabled={reveal} onClick={() => setPick(qi, k)} className={cx('jp flex items-start gap-3 rounded-xl border px-3 py-2 text-left text-base leading-[2]', optCls(reveal, pick === k, oi === 0))}>
                    <span className="pt-1 font-sans text-xs text-muted">{k + 1}</span><span className="min-w-0 flex-1"><Toks t={q.o[oi]} exam={exam} /></span>
                  </button>
                ))}
              </div>
              {reveal && <div className={cx('mt-2 rounded-lg p-2 text-sm leading-relaxed', right ? 'bg-emerald-500/10' : 'bg-rose-500/10')}><b className={right ? 'text-emerald-600' : 'text-rose-600'}>{right ? 'Correct ✓ ' : pick === null ? 'Not answered. ' : 'Not quite. '}</b>{q.why}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LReview({ item, picks }: { item: ListenItem; picks: Picks }) {
  const pick = picks[0] ?? null;
  return (
    <div className="space-y-2">
      {item.scene && <p className="rounded-lg bg-panel2 p-2 text-sm">🖼️ {item.scene}</p>}
      <div className="grid gap-2">
        {item.o.map((o, k) => (
          <div key={k} className={cx('jp flex items-start gap-3 rounded-xl border px-3 py-2 text-base leading-[2]', optCls(true, pick === k, k === item.a))}>
            <span className="pt-1 font-sans text-xs text-muted">{k + 1}</span><span className="min-w-0 flex-1"><Toks t={o} exam={false} /></span>
          </div>
        ))}
      </div>
      <p className="text-sm"><b>{pick === item.a ? '✓ ' : pick === null ? 'Not answered. ' : `✗ The answer is ${item.a + 1}. `}</b>{item.why}</p>
      <Link to={`/practice/listening/${item.id}`} className="text-sm text-accent hover:underline">▶ Listen again with the transcript</Link>
    </div>
  );
}

function UnitView({ u, ...v }: ViewProps & { u: MUnit }) {
  switch (u.k) {
    case 'v': return <VView q={u.q} {...v} />;
    case 'gc': return <GcView q={u.q} ord={u.ord} g={u.g} {...v} />;
    case 'go': return <GoView q={u.q} ord={u.ord} g={u.g} {...v} />;
    case 'b': return <BunshoView p={u.p} picks={u.p.qs.map((_, i) => v.picks[i] ?? null)} onPick={v.setPick} checked={v.reveal} exam={v.exam} orders={u.orders} onTok={v.onTok} showWhy={v.reveal} />;
    case 'r': return <RView p={u.p} orders={u.orders} {...v} />;
    case 'l': return <LReview item={u.item} picks={v.picks} />;
  }
}

function blockInstr(part: string, l: Level, u?: MUnit) {
  if (VOCAB_KINDS.includes(part)) return MONDAI_INFO[part as MondaiKind].instr;
  if (part === 'gc') return GRAM_INSTR[l].c;
  if (part === 'go') return GRAM_INSTR[l].o;
  if (u?.k === 'l') return LKIND[u.item.kind].instr;
  return '';
}

// ---------------------------------------------------------------- listening, played once

const WAIT: Record<string, number> = { kadai: 12, point: 12, gaiyo: 12, hatsuwa: 8, sokuji: 8 };
const PREVIEW: Record<string, number> = { kadai: 6, point: 10 };

function ListenRun({ item, picks, setPick, onNext, exam }: { item: ListenItem; picks: Picks; setPick: (qi: number, k: number) => void; onNext: () => void; exam: boolean }) {
  const au = useAudio(item.audio);
  const pick = picks[0] ?? null;
  const [pre, setPre] = useState(PREVIEW[item.kind] ?? 0);
  const [wait, setWait] = useState<number | null>(null);
  const started = useRef(false);
  const next = useRef(onNext);
  next.current = onNext;
  // reading time for printed options, then the recording starts by itself
  useEffect(() => { if (pre <= 0) return; const t = setTimeout(() => setPre((x) => x - 1), 1000); return () => clearTimeout(t); }, [pre]);
  useEffect(() => { if (pre <= 0 && au.ready && !started.current) { started.current = true; au.play(); } }, [pre, au.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (au.ended && wait === null) setWait(WAIT[item.kind] ?? 10); }, [au.ended, wait, item.kind]);
  useEffect(() => { if (wait === null) return; if (wait <= 0) { next.current(); return; } const t = setTimeout(() => setWait((x) => (x ?? 1) - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const canAnswer = !item.spoken || au.ended || !!au.err;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= item.o.length && canAnswer) { e.preventDefault(); setPick(0, n - 1); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [canAnswer, item.o.length, setPick]);
  const pct = item.dur ? Math.min(100, (au.t / item.dur) * 100) : 0;
  const stalled = started.current && !au.playing && !au.ended && au.t < 0.2;

  return (
    <div className="space-y-4">
      {item.scene && <p className="rounded-lg bg-panel2 p-3 text-sm">🖼️ <b>The picture:</b> {item.scene}</p>}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
        {au.err ? <span className="text-sm text-rose-600">{au.err} You can still answer and go on.</span>
          : pre > 0 ? <><span className="text-sm">Read the options. The recording starts in <b className="tabular-nums">{pre}</b> s.</span><Button size="sm" onClick={() => setPre(0)}>Start now</Button></>
          : !au.ready ? <span className="text-sm text-muted">Loading the recording…</span>
          : stalled ? <Button variant="primary" onClick={() => au.play()}>▶ Play</Button>
          : <span className="text-sm text-muted">{au.playing ? '🔊 Listening… (once only)' : au.ended ? 'Recording finished.' : ''}</span>}
        <div className="h-1.5 min-w-32 flex-1 overflow-hidden rounded-full bg-panel2"><div className="h-full bg-accent transition-[width]" style={{ width: `${pct}%` }} /></div>
      </div>
      <div className={cx('grid gap-2', item.spoken ? 'grid-cols-3 sm:grid-cols-4' : '')}>
        {item.o.map((o, k) => (
          <button key={k} disabled={!canAnswer} onClick={() => setPick(0, k)}
            className={cx('flex items-center gap-3 rounded-xl border p-3 text-left', pick === k ? 'border-accent bg-accent/10' : 'border-line', canAnswer ? 'hover:border-accent' : 'opacity-60')}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-panel2 text-sm font-semibold">{k + 1}</span>
            {!item.spoken && <span className="jp text-base leading-loose"><Words t={o} onPick={noop} exam={exam} /></span>}
          </button>
        ))}
      </div>
      {item.spoken && !canAnswer && <p className="text-xs text-muted">The options are only spoken. Answer when the recording ends.</p>}
      <div className="flex flex-wrap items-center gap-3">
        {wait !== null && <span className="text-sm text-muted">Next question in <b className="tabular-nums">{wait}</b> s{pick === null ? ' — choose an answer (a guess is better than nothing)' : ''}</span>}
        <span className="flex-1" />
        {(au.ended || au.err) && <Button variant="primary" onClick={() => next.current()}>Next →</Button>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the test

interface Slot { bi: number; key: string; u: MUnit; first: number }
function slotsOf(s: MSection, si: number): Slot[] {
  const out: Slot[] = [];
  let n = 1;
  s.blocks.forEach((b, bi) => b.units.forEach((u, ui) => { out.push({ bi, key: unitKey(si, bi, ui), u, first: n }); n += nQ(u); }));
  return out;
}
const filled = (picks: Picks | undefined, u: MUnit) => Array.from({ length: nQ(u) }, (_, i) => picks?.[i] != null);

export function MockRun() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const resume = params.get('resume') === '1';
  const l = ([3, 4, 5].includes(Number(params.get('l'))) ? Number(params.get('l')) : 3) as Level;
  const type: MockType = params.get('t') === 'mini' ? 'mini' : 'full';
  const b = useBuilder();
  // a resumed test waits on its section screen until you press Continue
  const [st, setSt] = useState<RunState | null>(() => { const r = resume ? loadRun() : null; return r && r.phase === 'run' ? { ...r, phase: 'intro' } : r; });
  const [saving, setSaving] = useState(false);
  const finishing = useRef(false);
  const deadline = useRef(0);

  useEffect(() => {
    if (st || resume || !b.ready) return;
    const sections = b.build(l, type);
    const id = String(Date.now());
    lsSet(RUN_SECT_KEY, JSON.stringify({ id, sections }));
    setSt({ id, l, type, started: Date.now(), sections, ans: {}, marks: [], tm: {}, si: 0, pos: 0, left: sections[0].min * 60, phase: 'intro', used: [], exam: true });
    // a reload from here on resumes this test instead of building a new one
    nav('/practice/mock/run?resume=1', { replace: true });
  }, [b.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (st && !finishing.current) lsSet(RUN_KEY, JSON.stringify({ ...st, sections: undefined })); }, [st]);
  useEffect(() => {
    if (!st || st.phase === 'intro') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [st?.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const sec = st?.sections[st.si];
  const slots = useMemo(() => (st && sec ? slotsOf(sec, st.si) : []), [st?.si, st?.sections]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = st ? slots[Math.min(st.pos, slots.length - 1)] : undefined;
  const listening = sec?.key === 'chokai';

  // the clock: a deadline, so a slow tab can't stretch the time; paused while the app is closed
  useEffect(() => {
    if (st?.phase !== 'run') return;
    if (!deadline.current) deadline.current = Date.now() + st.left * 1000;
    const t = setInterval(() => setSt((s) => {
      if (!s || s.phase !== 'run') return s;
      const sl = slotsOf(s.sections[s.si], s.si)[s.pos];
      return { ...s, left: Math.round((deadline.current - Date.now()) / 1000), tm: sl ? { ...s.tm, [sl.key]: (s.tm[sl.key] ?? 0) + 1 } : s.tm };
    }), 1000);
    return () => clearInterval(t);
  }, [st?.phase, st?.si]); // eslint-disable-line react-hooks/exhaustive-deps

  const finishMock = useCallback(async (s: RunState) => {
    if (finishing.current) return;
    finishing.current = true;
    setSaving(true);
    const res = scoreMock(s.l, s.type, s.sections, s.ans, s.used.reduce((a, x) => a + x, 0));
    await saveAll(s, res);
    if (!lsSet(LAST_KEY, JSON.stringify({ sections: s.sections, ans: s.ans, tm: s.tm, res } satisfies LastMock))) lsDel(LAST_KEY);
    clearRun();
    nav('/practice/mock/report', { replace: true });
  }, [nav]);

  const finishSection = useCallback(() => {
    if (!st || finishing.current) return;
    const used = [...st.used];
    used[st.si] = Math.max(0, st.sections[st.si].min * 60 - st.left);
    deadline.current = 0;
    window.scrollTo(0, 0);
    if (st.si + 1 >= st.sections.length) { void finishMock({ ...st, used }); return; }
    setSt({ ...st, used, si: st.si + 1, pos: 0, left: st.sections[st.si + 1].min * 60, phase: 'break' });
  }, [st, finishMock]);

  useEffect(() => { if (st?.phase === 'run' && !listening && st.left <= 0) finishSection(); }, [st?.left]); // eslint-disable-line react-hooks/exhaustive-deps

  const setPick = useCallback((qi: number, k: number) => setSt((s) => {
    if (!s) return s;
    const sl = slotsOf(s.sections[s.si], s.si)[s.pos];
    if (!sl) return s;
    const arr = Array.from({ length: nQ(sl.u) }, (_, i) => s.ans[sl.key]?.[i] ?? null);
    arr[qi] = k;
    return { ...s, ans: { ...s.ans, [sl.key]: arr } };
  }), []);
  const go = useCallback((pos: number) => { setSt((s) => s && { ...s, pos: Math.max(0, Math.min(pos, slotsOf(s.sections[s.si], s.si).length - 1)) }); window.scrollTo(0, 0); }, []);
  const listenNext = useCallback(() => {
    if (!st) return;
    if (st.pos + 1 < slots.length) go(st.pos + 1); else finishSection();
  }, [st, slots.length, go, finishSection]);

  useEffect(() => {
    if (st?.phase !== 'run' || listening || !cur) return;
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(st.pos + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(st.pos - 1); }
      if (nQ(cur.u) === 1 && /^[1-4]$/.test(e.key)) { e.preventDefault(); setPick(0, Number(e.key) - 1); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [st?.phase, st?.pos, listening, cur, go, setPick]); // eslint-disable-line react-hooks/exhaustive-deps

  if (saving) return <Card className="mx-auto max-w-xl"><p className="text-center">Scoring and saving your answers…</p></Card>;
  if (resume && !st) return <Card className="mx-auto max-w-xl"><p>No unfinished mock test to resume. <Link to="/practice/mock" className="text-accent underline">Back to mock tests</Link></p></Card>;
  if (!st || !sec) return <Card className="mx-auto max-w-xl"><p className="text-muted">Putting your N{l} mock test together…</p></Card>;

  const quit = () => { if (confirm('Quit this mock test? Your answers so far are thrown away.')) { finishing.current = true; clearRun(); nav('/practice/mock'); } };

  if (st.phase !== 'run') {
    const prev = st.phase === 'break' ? st.sections[st.si - 1] : null;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center gap-2 text-sm"><LevelBadge l={st.l} /><span className="font-semibold">{st.type === 'full' ? 'Full mock test' : 'Mini mock'}</span><span className="flex-1" /><button onClick={quit} className="text-muted hover:text-ink">Quit</button></div>
        {prev && <Card className="border-emerald-500/40"><p><b className="jp">{prev.jp}</b> is done ({mmss(st.used[st.si - 1] ?? 0)} used). Stretch, drink some water: the real test has a break here too.</p></Card>}
        <Card>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Section {st.si + 1} of {st.sections.length}</div>
          <h2 className="jp mt-1 text-2xl font-semibold">{sec.jp}</h2>
          <p className="text-sm text-muted">{sec.en} · {sectionQs(sec)} questions · {listening ? 'the recordings set the pace' : `${sec.min} minutes`}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {sec.blocks.map((bl) => <li key={bl.no} className="flex justify-between gap-2"><span className="jp">問題{bl.no}　{bl.jp}</span><span className="text-muted">{bl.units.reduce((a, u) => a + nQ(u), 0)}</span></li>)}
          </ul>
          {listening ? (
            <p className="mt-3 rounded-lg bg-panel2 p-3 text-sm leading-relaxed">🎧 Headphones on and the volume set now. Each recording plays once and the next question starts by itself. For printed options you can answer while it plays; for spoken options, answer after it ends.</p>
          ) : (
            <p className="mt-3 rounded-lg bg-panel2 p-3 text-sm leading-relaxed">{sec.key === 'moji' ? 'About 50 seconds a question. Don’t get stuck: answer, mark it, come back at the end.' : `Spend about a third of the time on grammar and two thirds on reading. Start reading by minute ${Math.round(sec.min * 0.3)}.`}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Segmented value={st.exam ? 'off' : 'on'} onChange={(v) => setSt({ ...st, exam: v === 'off' })} options={[{ value: 'off', label: 'No furigana (like the test)' }, { value: 'on', label: 'My furigana setting' }]} />
            <span className="flex-1" />
            <Button variant="primary" size="lg" onClick={() => { deadline.current = Date.now() + st.left * 1000; setSt({ ...st, phase: 'run' }); }}>{[...Object.keys(st.ans), ...Object.keys(st.tm)].some((k) => k.startsWith(`${st.si}.`)) ? 'Continue' : 'Start'} {listening ? 'listening' : `· ${mmss(st.left)}`}</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!cur) return null;
  const bl = sec.blocks[cur.bi];
  const instr = blockInstr(bl.part, st.l, cur.u);
  const picks = st.ans[cur.key] ?? [];
  const answeredQs = slots.reduce((a, s) => a + filled(st.ans[s.key], s.u).filter(Boolean).length, 0);
  const totalQs = sectionQs(sec);
  const marked = st.marks.includes(cur.key);
  const wideUnit = cur.u.k === 'b' || (cur.u.k === 'r' && (cur.u.p.kind === 'mid' || cur.u.p.kind === 'long'));
  const low = st.left <= 300;
  const range = nQ(cur.u) > 1 ? `${cur.first}–${cur.first + nQ(cur.u) - 1}` : String(cur.first);

  return (
    <div className={cx('mx-auto space-y-3', wideUnit ? 'max-w-6xl' : 'max-w-3xl')}>
      <div className="sticky top-0 z-20 -mx-3 border-b border-line bg-bg/95 px-3 py-2 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge l={st.l} />
          <span className="jp text-sm font-semibold">{sec.jp}</span>
          <span className="flex-1" />
          {listening ? <span className="text-sm text-muted">Question {st.pos + 1} / {slots.length}</span>
            : <span className={cx('rounded-md px-2 py-0.5 font-mono text-base tabular-nums', low ? 'bg-rose-500/15 font-semibold text-rose-700 dark:text-rose-300' : 'bg-panel2')} title="Time left in this section">⏱ {mmss(st.left)}</span>}
          <Segmented value={st.exam ? 'off' : 'on'} onChange={(v) => setSt({ ...st, exam: v === 'off' })} options={[{ value: 'off', label: 'No furigana' }, { value: 'on', label: 'Furigana' }]} />
        </div>
        {!listening && (
          <details className="mt-1" open={typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches}>
            <summary className="cursor-pointer text-xs text-muted">{answeredQs} / {totalQs} answered{st.marks.length ? ` · ${st.marks.length} marked` : ''}</summary>
            <div className="mt-1 space-y-1">
              {sec.blocks.map((b0, bi) => (
                <div key={bi} className="flex flex-wrap items-center gap-1">
                  <span className="jp mr-1 w-12 shrink-0 text-xs text-muted">問題{b0.no}</span>
                  {slots.map((s, si) => s.bi !== bi ? null : filled(st.ans[s.key], s.u).map((f, qi) => (
                    <button key={s.key + qi} onClick={() => go(si)} title={PART_JP[b0.part]}
                      className={cx('relative h-7 min-w-7 rounded border px-1 text-xs tabular-nums', f ? 'border-accent/60 bg-accent/15' : 'border-line', si === st.pos && 'ring-2 ring-accent')}>
                      {s.first + qi}
                      {st.marks.includes(s.key) && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-amber-500" />}
                    </button>
                  )))}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      <Card>
        <div className="mb-3">
          <div className="text-xs font-semibold text-accent"><span className="jp">問題{bl.no}　{bl.jp}</span> · question {range}</div>
          {instr && <p className="jp mt-1 text-sm">{instr}</p>}
        </div>
        {listening && cur.u.k === 'l'
          ? <ListenRun key={cur.key} item={cur.u.item} picks={picks} setPick={setPick} onNext={listenNext} exam={st.exam} />
          : <UnitView key={cur.key} u={cur.u} picks={picks} setPick={setPick} reveal={false} exam={st.exam} onTok={noop} />}
      </Card>

      {!listening && (
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={st.pos === 0} onClick={() => go(st.pos - 1)}>← Back</Button>
          <Button onClick={() => setSt({ ...st, marks: marked ? st.marks.filter((k) => k !== cur.key) : [...st.marks, cur.key] })}>{marked ? '★ Marked' : '☆ Mark to come back'}</Button>
          <span className="flex-1" />
          {st.pos + 1 < slots.length ? <Button variant="primary" onClick={() => go(st.pos + 1)}>Next →</Button>
            : <Button variant="primary" onClick={() => { const left = totalQs - answeredQs; if (!left || confirm(`${left} question${left > 1 ? 's are' : ' is'} still blank. A guess can score; a blank can't. End this section anyway?`)) finishSection(); }}>End section</Button>}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{listening ? 'Keys: 1–4 answer' : 'Keys: 1–4 answer · ← → move'}</span>
        <span className="flex gap-3">
          {!listening && st.pos + 1 < slots.length && <button className="hover:text-ink" onClick={() => { const left = totalQs - answeredQs; if (confirm(left ? `End this section now? ${left} question${left > 1 ? 's are' : ' is'} still blank.` : 'End this section now?')) finishSection(); }}>End section early</button>}
          {listening && <button className="hover:text-ink" onClick={() => { if (confirm('End the listening section now? The remaining questions count as wrong.')) finishSection(); }}>End section early</button>}
          <button onClick={quit} className="hover:text-ink">Quit</button>
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- report

export function MockReport() {
  const last = useMemo(() => loadLast(), []);
  const [tok, setTok] = useState<Token | null>(null);
  const [onlyWrong, setOnlyWrong] = useState(true);
  if (!last) return <Card className="mx-auto max-w-xl"><p>No finished mock test to show. <Link to="/practice/mock" className="text-accent underline">Mock tests</Link></p></Card>;
  const { res, sections, ans, tm } = last;
  const gi = groups(res.l);
  const blank = (pred: (u: MUnit) => boolean) => sections.reduce((a, s, si) => a + s.blocks.reduce((x, b, bi) => x + b.units.reduce((y, u, ui) => y + (pred(u) ? filled(ans[unitKey(si, bi, ui)], u).filter((f) => !f).length : 0), 0), 0), 0);
  const weak = res.parts.filter((p) => p.n >= 2 && p.ok / p.n < 0.65).sort((a, b) => a.ok / a.n - b.ok / b.n).slice(0, 3);
  const below = res.groups.filter((g) => g.score < g.min);
  const need = PASS[res.l] - res.total;
  const ranOut = sections.map((s, si) => ({ s, si, left: blank((u) => s.blocks.some((b) => b.units.includes(u))) })).filter((x) => x.left > 0 && x.s.key !== 'chokai');

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageTitle sub={`${new Date(res.ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${mmss(res.sec)} used`}>
        <span className="mr-2">N{res.l} {res.type === 'full' ? 'mock test' : 'mini mock'}</span><span className="jp text-muted">結果</span>
      </PageTitle>

      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div><div className="text-5xl font-bold tabular-nums">{res.total}<span className="text-xl font-normal text-muted"> / 180</span></div><div className="text-sm text-muted">pass line {PASS[res.l]}{res.type === 'mini' ? ' · a mini mock is a rough estimate' : ''}</div></div>
          <span className={cx('rounded-lg px-3 py-1.5 text-lg font-semibold', res.pass ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>{res.pass ? '合格 Pass' : '不合格 Not yet'}</span>
        </div>
        <div className="mt-4 space-y-3">
          {res.groups.map((g) => {
            const info = gi.find((x) => x.key === g.key);
            return (
              <div key={g.key}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span><span className="jp font-medium">{info?.jp}</span> <span className="text-muted">{info?.en}</span></span><span className="tabular-nums"><b>{g.score}</b> / {g.max} <span className="text-muted">({g.ok}/{g.n} right)</span></span></div>
                <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-panel2">
                  <div className={cx('h-full rounded-full', g.score < g.min ? 'bg-rose-500' : 'bg-accent')} style={{ width: `${(g.score / g.max) * 100}%` }} />
                  <div className="absolute inset-y-0 w-0.5 bg-ink/60" style={{ left: `${(g.min / g.max) * 100}%` }} title={`minimum ${g.min}`} />
                </div>
                {g.score < g.min && <p className="mt-1 text-xs font-semibold text-rose-600">Below the {g.min}-point minimum: this alone fails the test, whatever the total.</p>}
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="What to do next">
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
          {below.length > 0 && <li>Fix <b className="jp">{below.map((g) => gi.find((x) => x.key === g.key)?.jp).join(' and ')}</b> first: being under a section minimum fails the test even with a high total.</li>}
          {!below.length && need > 0 && <li>You need about <b>{need}</b> more points. That is roughly {Math.ceil(need / 3)} more right answers spread over the sections; the weakest parts below are the cheapest place to find them.</li>}
          {res.pass && <li>Over the line. Keep the margin: a real test day costs some points to nerves, so aim for {PASS[res.l] + 15}+.</li>}
          {ranOut.map((x) => <li key={x.si}><b className="jp">{x.s.jp}</b>: {x.left} left blank. Always fill in a guess before time runs out; blanks can’t score.</li>)}
          {weak.map((p) => (
            <li key={p.part}><b className="jp">{PART_JP[p.part]}</b> {p.ok}/{p.n}: {PART_TIP[p.part]} <Link className="text-accent hover:underline" to={practiceLink(p.part, res.l)}>Practise →</Link></li>
          ))}
          <li>All wrong answers are in your <Link className="text-accent hover:underline" to="/mistakes">mistake notebook</Link>. Go through them today, while you still remember why you chose what you did.</li>
        </ul>
      </Card>

      <Card title="By question type">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted"><th className="py-1 font-normal">Part</th><th className="py-1 font-normal">Right</th><th className="py-1 font-normal">Time</th><th /></tr></thead>
          <tbody>
            {sections.map((s, si) => s.blocks.map((b, bi) => {
              const p = res.parts.find((x) => x.part === b.part);
              const sec = b.units.reduce((a, _, ui) => a + (tm[unitKey(si, bi, ui)] ?? 0), 0);
              const pct = p && p.n ? p.ok / p.n : 0;
              return (
                <tr key={`${si}.${bi}`} className="border-t border-line">
                  <td className="py-1.5"><span className="jp">{PART_JP[b.part]}</span></td>
                  <td className={cx('py-1.5 tabular-nums', pct < 0.6 && 'font-semibold text-rose-600')}>{p ? `${p.ok}/${p.n}` : '—'}</td>
                  <td className="py-1.5 tabular-nums text-muted">{s.key === 'chokai' ? '' : mmss(sec)}</td>
                  <td className="py-1.5 text-right"><Link className="text-xs text-accent hover:underline" to={practiceLink(b.part, res.l)}>practise</Link></td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </Card>

      <Card title="Every question" right={<Segmented value={onlyWrong ? 'wrong' : 'all'} onChange={(v) => setOnlyWrong(v === 'wrong')} options={[{ value: 'wrong', label: 'Wrong only' }, { value: 'all', label: 'All' }]} />}>
        <div className="space-y-3">
          {sections.map((s, si) => (
            <details key={si} open={si === 0}>
              <summary className="cursor-pointer font-medium"><span className="jp">{s.jp}</span></summary>
              <div className="mt-2 space-y-4">
                {s.blocks.map((b, bi) => b.units.map((u, ui) => {
                  const key = unitKey(si, bi, ui);
                  const r = unitResults(u, ans[key]);
                  if (onlyWrong && r.every(Boolean)) return null;
                  return (
                    <ReviewItem key={key} title={`問題${b.no} ${PART_JP[b.part]}`} ok={r.filter(Boolean).length} n={r.length} instr={blockInstr(b.part, res.l, u)}>
                      <UnitView u={u} picks={ans[key] ?? []} setPick={noop} reveal exam={false} onTok={setTok} />
                    </ReviewItem>
                  );
                }))}
              </div>
            </details>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link to="/practice/mock"><Button>← Mock tests</Button></Link>
        <Link to="/mistakes"><Button variant="primary">Mistake notebook</Button></Link>
      </div>
      {tok && <div className="fixed inset-x-3 bottom-20 z-30 md:bottom-6 md:left-auto md:right-6 md:w-96"><TokenInfo pick={tok} className="shadow-lg" onClose={() => setTok(null)} /></div>}
    </div>
  );
}

function ReviewItem({ title, ok, n, instr, children }: { title: string; ok: number; n: number; instr: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="mb-2 flex items-center gap-2 text-xs">
        <span className="jp font-semibold text-accent">{title}</span>
        <span className={cx('rounded px-1.5 font-semibold', ok === n ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>{ok}/{n}</span>
      </div>
      {instr && <p className="jp mb-2 text-xs text-muted">{instr}</p>}
      {children}
    </div>
  );
}
