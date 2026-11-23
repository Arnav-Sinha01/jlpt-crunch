import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as wanakana from 'wanakana';
import { kanaToRomaji, romajiMatches } from '../../lang/romaji';
import { db } from '../../db/db';
import { CONFUSABLE_SETS, DAKUTEN_ROWS, GOJUON_ROWS, KANA, KANA_BY_ID, KANA_RULES, toKatakana, type KanaItem } from '../../data/kana';
import { useData } from '../../data/store';
import { statusOf, STATUS_STYLE } from '../../srs/study';
import { playWord, speak } from '../../lang/tts';
import { KanaInfo } from '../../components/ItemPanels';
import { Button, Card, Kbd, PageTitle, Segmented, cx } from '../../components/ui';
import { releaseFocus, useHotkeys } from '../../lib/hotkeys';
import { answered } from '../../game/store';
import { Loot } from '../../game/GameUi';
import { QuizBuilder, RecentQuizzes } from '../quiz/QuizPages';

type Tab = 'chart' | 'quiz' | 'rules' | 'speed' | 'confuse' | 'listen' | 'katakana';
const TABS: Tab[] = ['chart', 'quiz', 'rules', 'speed', 'confuse', 'listen', 'katakana'];

export function KanaPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'chart';
  const setTab = (t: Tab) => setParams(t === 'chart' ? {} : { tab: t }, { replace: true });
  return (
    <div className="space-y-4">
      <PageTitle sub="Every exam question starts with reading kana fast and accurately. Get the confusable pairs and katakana loanwords to automatic.">Kana かな</PageTitle>
      <Segmented value={tab} onChange={setTab} options={[
        { value: 'chart', label: 'Chart' }, { value: 'quiz', label: 'Quiz' }, { value: 'rules', label: 'Rules' }, { value: 'speed', label: 'Speed drill' },
        { value: 'confuse', label: 'Look-alikes' }, { value: 'listen', label: 'Listening' }, { value: 'katakana', label: 'Katakana words' },
      ]} />
      {tab === 'chart' && <Chart />}
      {tab === 'quiz' && (
        <div className="space-y-4">
          <RecentQuizzes only="kana" title="Your kana quizzes" />
          <QuizBuilder lockSrc="kana" />
        </div>
      )}
      {tab === 'rules' && <Rules />}
      {tab === 'speed' && <SpeedDrill />}
      {tab === 'confuse' && <ConfuseDrill />}
      {tab === 'listen' && <ListenDrill />}
      {tab === 'katakana' && <KatakanaWords />}
    </div>
  );
}

function useKanaStatus() {
  return useLiveQuery(async () => {
    const [cards, prog] = await Promise.all([db.cards.where('track').equals('kana').toArray(), db.progress.where('track').equals('kana').toArray()]);
    const c = new Map(cards.map((x) => [x.itemId, x])), p = new Map(prog.map((x) => [x.itemId, x]));
    return (id: string) => statusOf(c.get(id), p.get(id));
  }, []) ?? (() => 'new' as const);
}

function Chart() {
  const [script, setScript] = useState<'hiragana' | 'katakana'>('hiragana');
  const [sel, setSel] = useState<KanaItem | null>(null);
  const status = useKanaStatus();
  const conv = (c: string) => (script === 'katakana' ? toKatakana(c) : c);
  const cell = (c: string | null, i: number) => {
    if (!c) return <div key={i} />;
    const k = KANA_BY_ID.get(`kana:${conv(c)}`);
    if (!k) return <div key={i} />;
    return (
      <button key={i} onClick={() => { setSel(k); void speak(k.ch); }} className={cx('rounded-lg border p-1.5 text-center transition hover:border-accent', STATUS_STYLE[status(k.id)], sel?.id === k.id && 'ring-2 ring-accent')}>
        <div className="jp text-2xl leading-tight text-ink">{k.ch}</div>
        <div className="font-mono text-[11px]">{k.romaji[0]}</div>
      </button>
    );
  };
  const yoon = KANA.filter((k) => k.script === script && k.group === 'yoon');
  const ext = KANA.filter((k) => k.script === script && k.group === 'extended');
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card>
        <Segmented value={script} onChange={setScript} options={[{ value: 'hiragana', label: 'ひらがな' }, { value: 'katakana', label: 'カタカナ' }]} className="mb-3" />
        <div className="grid grid-cols-5 gap-1.5">{GOJUON_ROWS.flat().map(cell)}</div>
        <h3 className="mb-2 mt-4 text-sm font-semibold text-muted">Dakuten <span className="jp">゛</span> (two dots): k→g, s→z, t→d, h→b</h3>
        <div className="grid grid-cols-5 gap-1.5">{DAKUTEN_ROWS.slice(0, 4).flat().map(cell)}</div>
        <h3 className="mb-2 mt-4 text-sm font-semibold text-muted">Handakuten <span className="jp">゜</span> (small circle): h→p</h3>
        <div className="grid grid-cols-5 gap-1.5">{DAKUTEN_ROWS.slice(4).flat().map(cell)}</div>
        <p className="mt-2 text-xs text-muted">The は-row is the only row that takes both marks: <span className="jp">{conv('ほ')}</span> ho → <span className="jp">{conv('ぼ')}</span> bo with <span className="jp">゛</span>, and <span className="jp">{conv('ほ')}</span> ho → <span className="jp">{conv('ぽ')}</span> po with <span className="jp">゜</span>.</p>
        <h3 className="mb-2 mt-4 text-sm font-semibold text-muted">Yōon (small ゃ ゅ ょ)</h3>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">{yoon.map((k, i) => cell(script === 'katakana' ? k.ch.replace(/./g, (c) => String.fromCodePoint(c.codePointAt(0)! - 0x60)) : k.ch, i))}</div>
        {ext.length > 0 && <><h3 className="mb-2 mt-4 text-sm font-semibold text-muted">Extended katakana (loanwords)</h3>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">{ext.map((k) => (
            <button key={k.id} onClick={() => { setSel(k); void speak(k.ch); }} className={cx('rounded-lg border p-1.5 text-center', STATUS_STYLE[status(k.id)])}><div className="jp text-xl text-ink">{k.ch}</div><div className="font-mono text-[11px]">{k.romaji[0]}</div></button>
          ))}</div></>}
        <p className="mt-3 text-xs text-muted">Colours show your SRS status. Check yourself in the <b>Knowledge check</b> (Today → Start here); any misses become review cards.</p>
      </Card>
      <div className="lg:sticky lg:top-4 lg:self-start">{sel ? <Card><KanaInfo kana={sel} /></Card> : <Card><p className="text-sm text-muted">Tap a kana to see its stroke order, mnemonic and look-alikes.</p></Card>}</div>
    </div>
  );
}

function Rules() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {KANA_RULES.map((r) => (
        <Card key={r.title} title={r.title}>
          <p className="text-sm leading-relaxed">{r.body}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.examples.map(([jp, en]) => (
              <button key={jp} onClick={() => speak(jp.split(/[→/]/).pop()!.trim())} className="rounded-lg border border-line bg-panel2 px-2 py-1 text-left">
                <div className="jp">{jp}</div>{en && <div className="text-xs text-muted">{en}</div>}
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

const GROUP_OPTS = ['basic', 'dakuten', 'handakuten', 'yoon', 'extended'] as const;

function SpeedDrill() {
  const [script, setScript] = useState<'hiragana' | 'katakana' | 'both'>('both');
  const [groups, setGroups] = useState<string[]>(['basic', 'dakuten', 'handakuten', 'yoon']);
  const pool = useMemo(() => KANA.filter((k) => (script === 'both' || k.script === script) && groups.includes(k.group)), [script, groups]);
  const [running, setRunning] = useState(false);
  const [cur, setCur] = useState<KanaItem | null>(null);
  const [val, setVal] = useState('');
  const [score, setScore] = useState({ ok: 0, bad: 0 });
  const [misses, setMisses] = useState<KanaItem[]>([]);
  const [left, setLeft] = useState(60);
  const inp = useRef<HTMLInputElement>(null);
  const next = () => { setCur(pool[Math.floor(Math.random() * pool.length)]); setVal(''); };
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { setRunning(false); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [running]);
  const start = () => { setScore({ ok: 0, bad: 0 }); setMisses([]); setLeft(60); setRunning(true); next(); setTimeout(() => inp.current?.focus(), 20); };
  const onChange = (v: string) => {
    setVal(v);
    if (!cur) return;
    const t = v.trim().toLowerCase();
    if (cur.romaji.includes(t) && !cur.romaji.some((r) => r !== t && r.startsWith(t))) { setScore((s) => ({ ...s, ok: s.ok + 1 })); answered('kana', true, { combo: false }); next(); }
  };
  const skip = () => { if (!cur) return; answered('kana', false, { combo: false }); setScore((s) => ({ ...s, bad: s.bad + 1 })); setMisses((m) => [...m, cur]); void db.mistakes.add({ itemId: cur.id, track: 'kana', kind: 'kana-speed', prompt: cur.ch, chosen: val, correct: cur.romaji[0], ts: Date.now() }); next(); };
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={script} onChange={setScript} options={[{ value: 'hiragana', label: 'ひらがな' }, { value: 'katakana', label: 'カタカナ' }, { value: 'both', label: 'Both' }]} />
        {GROUP_OPTS.map((g) => <label key={g} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={groups.includes(g)} onChange={(e) => setGroups((x) => (e.target.checked ? [...x, g] : x.filter((y) => y !== g)))} />{g}</label>)}
      </div>
      <div className="mt-6 flex flex-col items-center">
        {running && cur ? (
          <>
            <div className="mb-2 text-sm text-muted">{left}s · ✓ {score.ok} · ✗ {score.bad}</div>
            <div className="jp text-8xl">{cur.ch}</div>
            <input ref={inp} value={val} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') skip(); }} autoCapitalize="off" autoComplete="off" spellCheck={false}
              className="mt-6 w-48 rounded-xl border border-line bg-panel2 px-4 py-3 text-center font-mono text-2xl outline-none focus:border-accent" placeholder="romaji" />
            <p className="mt-2 text-xs text-muted">Correct answers advance automatically. Enter = I don’t know.</p>
          </>
        ) : (
          <>
            {left === 0 && score.ok >= 10 && <Loot className="mb-3" />}
            {left === 0 && <div className="mb-4 text-center"><div className="text-3xl font-bold">{score.ok} <span className="text-base font-normal text-muted">per minute</span></div><div className="text-sm text-muted">Target: 40+ basic kana per minute. JLPT reading needs instant recognition.</div>
              {misses.length > 0 && <div className="jp mt-2 text-xl">Missed: {[...new Set(misses.map((m) => m.ch))].join(' ')}</div>}</div>}
            <Button variant="primary" size="lg" onClick={start} disabled={!pool.length}>Start 60-second drill</Button>
          </>
        )}
      </div>
    </Card>
  );
}

function ConfuseDrill() {
  // the order is fixed per question, so the number keys always match what's on screen
  const [q, setQ] = useState<{ set: typeof CONFUSABLE_SETS[number]; target: string; order: string[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const next = () => { const set = CONFUSABLE_SETS[Math.floor(Math.random() * CONFUSABLE_SETS.length)]; setQ({ set, target: set.chars[Math.floor(Math.random() * set.chars.length)], order: [...set.chars].sort(() => Math.random() - 0.5) }); setPicked(null); };
  useEffect(next, []);
  const pick = (c: string) => { if (!q || picked) return; releaseFocus(); setPicked(c); setScore((s) => ({ ok: s.ok + (c === q.target ? 1 : 0), n: s.n + 1 })); void speak(q.target); };
  useHotkeys(!q ? {} : picked
    ? { Enter: next, ' ': next, ArrowRight: next, r: () => void speak(q.target) }
    : Object.fromEntries(q.order.map((c, k) => [String(k + 1), () => pick(c)])));
  if (!q) return null;
  const rom = (c: string) => KANA_BY_ID.get(`kana:${c}`)?.romaji[0] ?? c;
  return (
    <Card>
      <div className="text-center text-sm text-muted">Which one is “<span className="font-mono font-semibold text-ink">{rom(q.target)}</span>”? · {score.ok}/{score.n}</div>
      <div className="mt-6 flex justify-center gap-3">
        {q.order.map((c, k) => (
          <button key={c} onClick={() => pick(c)} className={cx('jp relative h-24 w-24 rounded-xl border text-6xl transition', !picked ? 'border-line hover:border-accent' : c === q.target ? 'border-emerald-500 bg-emerald-500/15' : c === picked ? 'border-rose-500 bg-rose-500/15' : 'border-line opacity-50')}>
            <span className="kbd-hint absolute left-2 top-1 font-mono text-[11px] text-muted">{k + 1}</span>{c}
          </button>
        ))}
      </div>
      {picked && <div className="mt-4 text-center"><p className="text-sm">{q.set.tip}</p><Button className="mt-3" variant="primary" onClick={next}>Next <Kbd>Enter</Kbd></Button></div>}
      {!picked && <p className="kbd-hint mt-4 text-center text-xs text-muted">Keys: {q.order.map((_, k) => k + 1).join(' ')} to pick</p>}
    </Card>
  );
}

function ListenDrill() {
  const pool = useMemo(() => KANA.filter((k) => k.script === 'hiragana' && k.group !== 'extended'), []);
  const [q, setQ] = useState<{ target: KanaItem; opts: KanaItem[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const next = () => {
    const target = pool[Math.floor(Math.random() * pool.length)];
    // distractors: same row or same vowel = realistic confusions (き/ぎ, しゃ/しょ, つ/す)
    const near = pool.filter((k) => k.id !== target.id && (k.row === target.row || k.romaji[0].slice(-1) === target.romaji[0].slice(-1)));
    const opts = [target, ...near.sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
    setQ({ target, opts }); setPicked(null); void speak(target.ch);
  };
  useEffect(next, []); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (k: KanaItem) => { if (picked || !q) return; releaseFocus(); setPicked(k.id); setScore((s) => ({ ok: s.ok + (k.id === q.target.id ? 1 : 0), n: s.n + 1 })); };
  useHotkeys(!q ? {} : {
    r: () => void speak(q.target.ch),
    ...(picked ? { Enter: next, ' ': next, ArrowRight: next } : Object.fromEntries(q.opts.map((k, i) => [String(i + 1), () => choose(k)]))),
  });
  if (!q) return null;
  return (
    <Card>
      <div className="text-center text-sm text-muted">Listen and pick the kana · {score.ok}/{score.n}</div>
      <div className="mt-4 flex justify-center"><Button size="lg" onClick={() => speak(q.target.ch)}>🔊 Play again <Kbd>R</Kbd></Button></div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {q.opts.map((k, i) => (
          <button key={k.id} onClick={() => choose(k)}
            className={cx('jp relative rounded-xl border py-4 text-5xl', !picked ? 'border-line hover:border-accent' : k.id === q.target.id ? 'border-emerald-500 bg-emerald-500/15' : k.id === picked ? 'border-rose-500 bg-rose-500/15' : 'border-line opacity-50')}>
            <span className="kbd-hint absolute left-2 top-1 font-mono text-[11px] text-muted">{i + 1}</span>{k.ch}
          </button>
        ))}
      </div>
      {picked && <div className="mt-4 text-center"><Button variant="primary" onClick={next}>Next <Kbd>Enter</Kbd></Button></div>}
      {!picked && <p className="kbd-hint mt-4 text-center text-xs text-muted">Keys: 1–{q.opts.length} pick · R plays it again</p>}
    </Card>
  );
}

function KatakanaWords() {
  const vocab = useData((d) => d.vocab);
  const words = useMemo(() => vocab.filter((v) => /^[ァ-ヺー・]+$/.test(v.w.replace(/[～〜]/g, ''))), [vocab]);
  const [cur, setCur] = useState(words[0]);
  const [val, setVal] = useState('');
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const next = () => { setCur(words[Math.floor(Math.random() * words.length)]); setVal(''); setShown(false); };
  useEffect(() => { if (words.length) next(); }, [words.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useHotkeys({ Enter: next, ' ': next, ArrowRight: next, r: () => { if (cur) void playWord(cur.w, cur.r); } }, shown);
  if (!cur) return <Card><p className="text-muted">Loading…</p></Card>;
  const ok = romajiMatches(cur.w, val) || (/[ぁ-ヶ]/.test(val) && wanakana.toKatakana(val.replace(/\s/g, '')) === cur.w.replace(/[～〜]/g, ''));
  const check = () => { setShown(true); setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 })); void playWord(cur.w, cur.r); };
  return (
    <Card>
      <div className="text-center text-sm text-muted">{words.length} katakana words in the N5–N3 list · {score.ok}/{score.n}</div>
      <div className="jp mt-6 text-center text-5xl">{cur.w}</div>
      {!shown ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') check(); }} placeholder="type it in romaji (koohii)" autoCapitalize="off" spellCheck={false}
            className="w-64 rounded-xl border border-line bg-panel2 px-4 py-3 text-center font-mono text-xl outline-none focus:border-accent" />
          <span className="text-xs text-muted">For ー, double the vowel, or use a hyphen or a macron: koohii / ko-hi- / kōhī</span>
        </div>
      ) : (
        <div className="mt-6 text-center">
          <div className={cx('font-semibold', ok ? 'text-emerald-600' : 'text-rose-600')}>{ok ? 'Correct ✓' : `It reads ${kanaToRomaji(cur.w.replace(/[～〜]/g, ''))}`}</div>
          <div className="mt-1 text-lg">{cur.m}</div>
          <div className="mt-3 flex justify-center gap-2"><Button onClick={() => playWord(cur.w, cur.r)}>🔊 <Kbd>R</Kbd></Button><Button variant="primary" onClick={next}>Next <Kbd>Enter</Kbd></Button></div>
        </div>
      )}
    </Card>
  );
}
