import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useData } from '../data/store';
import type { KanjiEntry, VocabEntry } from '../data/types';
import { CONFUSABLE_SETS, KANA_BY_ID, type KanaItem } from '../data/kana';
import { AudioBtn, Furi, Pitch, SentenceView, StrokeOrder, WordHead } from './jp';
import { hasKanji } from '../lang/jp';
import { Badge, ExtraBadge, LevelBadge, cx } from './ui';
import { NOTE_COLORS } from './NoteQuickAdd';
import { rankTier, TierBadge } from './Tier';

/** priority tier of a word / study kanji within its level (see Tier.tsx) */
function WordTier({ v }: { v: VocabEntry }) {
  const vocab = useData((d) => d.vocab);
  return <TierBadge t={rankTier(v, vocab)} />;
}
function KanjiTier({ k }: { k: KanjiEntry }) {
  const all = useData((d) => d.studyKanji);
  return k.l >= 3 && k.l <= 5 ? <TierBadge t={rankTier(k, all)} /> : null;
}

const POS_NAMES: Record<string, string> = {
  n: 'noun', v1: 'ichidan verb (る-verb)', v5u: 'godan verb (う)', v5k: 'godan verb (く)', 'v5k-s': 'godan verb (行く special)', v5g: 'godan verb (ぐ)', v5s: 'godan verb (す)',
  v5t: 'godan verb (つ)', v5n: 'godan verb (ぬ)', v5b: 'godan verb (ぶ)', v5m: 'godan verb (む)', v5r: 'godan verb (る)', 'v5r-i': 'godan verb (irregular る)', 'v5aru': 'godan verb (-aru honorific)',
  vs: 'する-verb noun', 'vs-i': 'する verb', 'vs-s': 'する verb (special)', vk: 'くる verb', 'adj-i': 'い-adjective', 'adj-na': 'な-adjective', 'adj-no': 'の-adjective', 'adj-pn': 'pre-noun adjectival',
  adv: 'adverb', 'adv-to': 'adverb taking と', vt: 'transitive', vi: 'intransitive', exp: 'expression', int: 'interjection', conj: 'conjunction', prt: 'particle', ctr: 'counter',
  suf: 'suffix', pref: 'prefix', pn: 'pronoun', 'aux-v': 'auxiliary verb', 'n-suf': 'noun suffix', 'n-pref': 'noun prefix', cop: 'copula', num: 'numeric', 'n-adv': 'adverbial noun', 'n-t': 'temporal noun', unc: 'unclassified',
};
export const posText = (p?: string[]) => (p ?? []).map((x) => POS_NAMES[x] ?? x).join(' · ');

export function useItemNotes(itemId: string) {
  return useLiveQuery(() => db.notes.where('itemId').equals(itemId).toArray(), [itemId]) ?? [];
}

export function ItemNotes({ itemId }: { itemId: string }) {
  const notes = useItemNotes(itemId);
  if (!notes.length) return null;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {notes.map((n) => <div key={n.id} className={cx('jp rounded-lg p-2 text-sm whitespace-pre-wrap shadow-sm', NOTE_COLORS[n.color])}>{n.text}</div>)}
    </div>
  );
}

/** The learner's own mnemonic, stored in the progress table. */
export function MnemonicEditor({ itemId, track, level }: { itemId: string; track: 'vocab' | 'kanji' | 'kana' | 'grammar'; level: number }) {
  const p = useLiveQuery(() => db.progress.get(itemId), [itemId]);
  const [v, setV] = useState('');
  const [editing, setEditing] = useState(false);
  useEffect(() => setV(p?.mnemonic ?? ''), [p?.mnemonic]);
  const save = async () => {
    const row = (await db.progress.get(itemId)) ?? { itemId, track, level };
    await db.progress.put({ ...row, mnemonic: v.trim() || undefined });
    setEditing(false);
  };
  if (!editing) return (
    <button onClick={() => setEditing(true)} className="w-full rounded-lg border border-dashed border-line p-2 text-left text-sm text-muted hover:text-ink">
      {p?.mnemonic ? <><span className="text-xs uppercase">My memory hook · </span><span className="jp text-ink">{p.mnemonic}</span></> : '+ Write your own memory hook (story, image, sound-alike). Self-made hooks stick best.'}
    </button>
  );
  return (
    <div className="flex gap-2">
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void save(); if (e.key === 'Escape') setEditing(false); e.stopPropagation(); }} className="jp flex-1 rounded-lg border border-line bg-panel2 px-2 py-1.5 text-sm outline-none" placeholder="e.g. 晴 = sun 日 + blue 青 sky → clear weather (セイ like 青)" />
      <button onClick={save} className="rounded-lg bg-accent px-3 text-sm text-accent-ink">Save</button>
    </div>
  );
}

export function KanjiChip({ c }: { c: string }) {
  const k = useData((d) => d.kanjiByChar.get(c));
  return (
    <Link to={`/kanji/${encodeURIComponent(c)}`} className="flex items-center gap-2 rounded-lg border border-line bg-panel2/60 px-2 py-1 hover:border-accent">
      <span className="jp text-2xl">{c}</span>
      <span className="min-w-0 text-xs leading-tight">
        <span className="block truncate">{k?.m.slice(0, 2).join(', ') ?? '—'}</span>
        <span className="jp block truncate text-muted">{[...(k?.on.slice(0, 2) ?? []), ...(k?.kun.slice(0, 2) ?? [])].join('・')}</span>
      </span>
      {k && <LevelBadge l={k.l} />}
    </Link>
  );
}

export function VocabInfo({ v, sentences = 3, showHead = true }: { v: VocabEntry; sentences?: number; showHead?: boolean }) {
  const loadSentences = useData((d) => d.loadSentences);
  const smap = useData((d) => d.sentences);
  useEffect(() => { void loadSentences(); }, [loadSentences]);
  const ss = (v.s ?? []).slice(0, sentences).map((id) => smap?.get(id)).filter(Boolean);
  return (
    <div className="space-y-4">
      {showHead && (
        <div className="flex flex-col items-center gap-2 text-center">
          <WordHead v={v} furi="always" />
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(!hasKanji(v.w) || v.uk) ? null : <span className="sr-only">{v.r}</span>}
            <AudioBtn w={v.w} r={v.r} label="listen" />
            {v.x ? <ExtraBadge /> : <><LevelBadge l={v.l} /><WordTier v={v} /></>}
          </div>
        </div>
      )}
      <div className="text-center">
        <div className="text-xl font-semibold">{v.m}</div>
        {v.p && <div className="mt-1 text-xs text-muted">{posText(v.p)}</div>}
      </div>
      {v.g && v.g.length > 0 && (
        <ol className="mx-auto max-w-xl list-decimal space-y-0.5 pl-6 text-sm text-muted">{v.g.map((g, i) => <li key={i}>{g}</li>)}</ol>
      )}
      {v.a && <div className="flex justify-center"><Pitch reading={v.r} accents={v.a} /></div>}
      {v.alt && <div className="text-center text-sm text-muted">Also written: <span className="jp text-ink">{v.alt.join('、')}</span></div>}
      {v.k && v.k.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{v.k.map((c) => <KanjiChip key={c} c={c} />)}</div>}
      {ss.length > 0 && <div className="space-y-2">{ss.map((s) => <SentenceView key={s!.id} s={s!} highlightWord={v} />)}</div>}
      {v.s && !smap && <div className="text-center text-sm text-muted">Loading examples…</div>}
    </div>
  );
}

export function KanjiInfo({ k, compact = false }: { k: KanjiEntry; compact?: boolean }) {
  const { vocabById, kanjiByChar } = useData();
  const words = (k.v ?? []).map((id) => vocabById.get(id)).filter(Boolean) as VocabEntry[];
  const famOn = new Set(k.on);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-center gap-6">
        <StrokeOrder ch={k.c} size={compact ? 120 : 170} />
        <div className="min-w-48 space-y-2">
          <div className="flex items-center gap-2"><LevelBadge l={k.l} /><KanjiTier k={k} /><Badge>{k.st} strokes</Badge>{k.gr && <Badge>grade {k.gr}</Badge>}</div>
          <div className="text-xl font-semibold">{k.m.slice(0, 4).join(', ')}</div>
          <div className="text-sm"><span className="text-muted">On (音) </span><span className="jp text-base">{k.on.join('・') || '—'}</span></div>
          <div className="text-sm"><span className="text-muted">Kun (訓) </span><span className="jp text-base">{k.kun.join('・') || '—'}</span></div>
          {k.parts && k.parts.length > 0 && (
            <div className="text-sm"><span className="text-muted">Built from </span>
              {k.parts.map((p, i) => <span key={i} className={cx('jp mr-1 inline-flex items-center rounded border px-1.5 py-0.5', p.phon ? 'border-accent text-accent' : 'border-line')} title={p.phon ? 'phonetic (sound) component' : p.rad ? 'radical (meaning)' : ''}>{p.e}<span className="ml-1 text-[10px] text-muted">{p.phon ? 'sound' : p.rad ? 'meaning' : p.pos ?? ''}</span></span>)}
            </div>
          )}
        </div>
      </div>
      {k.fam && k.fam.length > 0 && (
        <div className="rounded-lg border border-line bg-panel2/50 p-3">
          <div className="mb-2 text-sm"><b>Sound family</b> <span className="text-muted">kanji sharing the sound component <span className="jp text-ink">{k.phon}</span>. Their on’yomi is often the same, so learning one helps you guess the others.</span></div>
          <div className="flex flex-wrap gap-2">
            {k.fam.map((c) => { const f = kanjiByChar.get(c); const shared = f?.on.some((o) => famOn.has(o)); return (
              <Link key={c} to={`/kanji/${encodeURIComponent(c)}`} className={cx('rounded-lg border px-2 py-1 text-center', shared ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-line')}>
                <div className="jp text-2xl">{c}</div><div className="jp text-[11px] text-muted">{f?.on.slice(0, 2).join('・') || '—'}</div>
              </Link>); })}
          </div>
        </div>
      )}
      {k.look && k.look.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          <div className="mb-2 text-sm"><b>Look-alikes</b> <span className="text-muted">The 表記 section uses these as wrong answers. Compare them carefully.</span></div>
          <div className="flex flex-wrap gap-2">
            {[k.c, ...k.look].map((c) => { const f = kanjiByChar.get(c); return (
              <Link key={c} to={`/kanji/${encodeURIComponent(c)}`} className={cx('rounded-lg border px-2 py-1 text-center', c === k.c ? 'border-accent' : 'border-line')}>
                <div className="jp text-2xl">{c}</div><div className="max-w-20 truncate text-[11px] text-muted">{f?.m[0] ?? ''}</div>
              </Link>); })}
          </div>
        </div>
      )}
      {words.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-semibold">Words using {k.c} <span className="font-normal text-muted">(N5–N3 list)</span></div>
          <div className="grid gap-1 sm:grid-cols-2">
            {words.slice(0, compact ? 6 : 30).map((v) => (
              <Link key={v.id} to={`/vocab/${v.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-panel2">
                <Furi w={v.w} r={v.r} mode="always" className="text-lg" />
                <span className="min-w-0 flex-1 truncate text-sm text-muted">{v.m}</span>
                <LevelBadge l={v.l} />
              </Link>
            ))}
          </div>
        </div>
      )}
      {!compact && <KanjiSentences words={words} />}
    </div>
  );
}

/** A sentence for each of the kanji's most common words, so its readings are seen in use. */
function KanjiSentences({ words }: { words: VocabEntry[] }) {
  const loadSentences = useData((d) => d.loadSentences);
  const smap = useData((d) => d.sentences);
  useEffect(() => { void loadSentences(); }, [loadSentences]);
  const picks = words.filter((v) => v.s?.length).sort((a, b) => b.l - a.l || a.rank - b.rank).slice(0, 3);
  if (!picks.length) return null;
  return (
    <div>
      <div className="mb-2 text-sm font-semibold">In sentences <span className="font-normal text-muted">· tap “Why?” under one to see how it’s built</span></div>
      <div className="space-y-2">{picks.map((v) => { const s = smap?.get(v.s![0]); return s ? <SentenceView key={v.id} s={s} highlightWord={v} /> : null; })}</div>
      {!smap && <div className="text-sm text-muted">Loading examples…</div>}
    </div>
  );
}

/** How a ゛/゜ kana is made from its plain kana: ほ (ho) + ゛ → ぼ (bo). */
function MarkNote({ kana }: { kana: KanaItem }) {
  if ((kana.group !== 'dakuten' && kana.group !== 'handakuten') || [...kana.ch].length !== 1) return null;
  const hand = kana.group === 'handakuten';
  const base = KANA_BY_ID.get(`kana:${String.fromCodePoint(kana.ch.codePointAt(0)! - (hand ? 2 : 1))}`);
  if (!base) return null;
  const other = KANA_BY_ID.get(`kana:${String.fromCodePoint(kana.ch.codePointAt(0)! + (hand ? -1 : 1))}`);
  const hRow = base.row === 'h' || base.romaji[0] === 'fu';
  return (
    <p className="text-sm">
      <span className="jp">{base.ch}</span> ({base.romaji[0]}) + <span className="jp">{hand ? '゜' : '゛'}</span> ({hand ? 'small circle' : 'two dots'}) → <span className="jp font-semibold">{kana.ch}</span> ({kana.romaji[0]}).
      {hRow && other && <span className="text-muted"> The は-row is the only row with both marks: with <span className="jp">{hand ? '゛' : '゜'}</span> ({hand ? 'two dots' : 'small circle'}) it is <span className="jp">{other.ch}</span> ({other.romaji[0]}).</span>}
    </p>
  );
}

export function KanaInfo({ kana }: { kana: KanaItem }) {
  const sets = CONFUSABLE_SETS.filter((s) => s.chars.includes(kana.ch));
  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      {kana.ch.length === 1 ? <StrokeOrder ch={kana.ch} size={150} /> : <div className="jp flex h-[150px] w-[150px] items-center justify-center rounded-lg border border-line text-6xl">{kana.ch}</div>}
      <div className="max-w-sm space-y-2">
        <div className="flex items-center gap-2"><span className="font-mono text-3xl font-semibold">{kana.romaji[0]}</span><AudioBtn text={kana.ch} /><Badge>{kana.script}</Badge><Badge>{kana.group}</Badge></div>
        {kana.romaji.length > 1 && <div className="text-sm text-muted">also typed: {kana.romaji.slice(1).join(', ')}</div>}
        {kana.mnemonic && <p className="text-sm">{kana.mnemonic}</p>}
        {kana.group === 'yoon' && <p className="text-sm text-muted">One beat: an i-column kana plus a small ゃ/ゅ/ょ.</p>}
        <MarkNote kana={kana} />
        {sets.map((s, i) => <p key={i} className="rounded-lg bg-amber-500/10 p-2 text-sm"><span className="jp mr-1 font-semibold">{s.chars.join(' ')}</span>{s.tip}</p>)}
      </div>
    </div>
  );
}
