import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { alignFurigana, morae, pitchPattern, PITCH_NAMES, toHira, hasKanji } from '../lang/jp';
import { useSettings } from '../lib/settings';
import { useHideReading, type FuriMode } from '../lib/known';
import { playWord, speak } from '../lang/tts';
import { useData, dataUrl } from '../data/store';
import type { Sentence, Token, VocabEntry } from '../data/types';
import { POS_LABEL } from '../data/types';
import { cx } from './ui';

/** Word with furigana aligned over kanji only. `mode` overrides the global furigana setting. */
export function Furi({ w, r, mode, className }: { w: string; r: string; mode?: FuriMode; className?: string }) {
  const global = useSettings((s) => s.s.furigana);
  const m = mode ?? global;
  const hideReading = useHideReading(m);
  const [show, setShow] = useState(false);
  const segs = alignFurigana(w, r);
  const off = m === 'smart' && hideReading(w, r);
  return (
    <span className={cx('jp', m === 'never' && 'furi-never', (m === 'hover' || off) && 'furi-hover', className)} onClick={() => (m === 'hover' || off) && setShow((x) => !x)}>
      {segs.map((s, i) => s.rt ? <ruby key={i} className={show ? 'show-rt' : ''}>{s.text}<rt>{s.rt}</rt></ruby> : <span key={i}>{s.text}</span>)}
    </span>
  );
}

/** Pitch accent: overline on high morae, a tick where the pitch drops. */
export function Pitch({ reading, accents }: { reading: string; accents?: number[] }) {
  if (!accents?.length) return null;
  const mo = morae(toHira(reading.replace(/[～〜]/g, '')));
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      {accents.slice(0, 2).map((n, k) => {
        const { highs, particleHigh } = pitchPattern(mo.length, n);
        return (
          <span key={k} className="inline-flex items-center gap-1.5" title={PITCH_NAMES(n, mo.length)}>
            <span className="jp inline-flex text-base leading-7">
              {mo.map((m, i) => {
                const drop = highs[i] && (i + 1 < mo.length ? !highs[i + 1] : !particleHigh);
                return <span key={i} className={cx('px-[1px]', highs[i] && 'pitch-h', drop && 'pitch-drop')}>{m}</span>;
              })}
              <span className={cx('px-[1px] text-muted', particleHigh && 'pitch-h')}>が</span>
            </span>
            <span className="text-xs text-muted">[{n}] {PITCH_NAMES(n, mo.length).split(' ')[0]}</span>
          </span>
        );
      })}
    </span>
  );
}

export function AudioBtn({ text, w, r, className, label }: { text?: string; w?: string; r?: string; className?: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); if (w !== undefined && r !== undefined) void playWord(w, r); else if (text) void speak(text); }}
      className={cx('inline-flex items-center gap-1 rounded-full border border-line bg-panel2 px-2 py-1 text-sm text-muted hover:text-ink', className)}
      aria-label="Play audio"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" /></svg>
      {label}
    </button>
  );
}

const POS_COLOR: Record<string, string> = {
  n: 'text-ink', v: 'text-rose-600 dark:text-rose-300', adj: 'text-amber-600 dark:text-amber-300', adv: 'text-teal-600 dark:text-teal-300',
  prt: 'text-sky-600 dark:text-sky-300', aux: 'text-violet-600 dark:text-violet-300', conj: 'text-orange-600 dark:text-orange-300',
};

export function TokenView({ t, onPick, highlight, hideRt, plain }: { t: Token; onPick: (t: Token) => void; highlight?: boolean; hideRt?: boolean; plain?: boolean }) {
  const [surf, , read, pos] = t;
  const segs = hasKanji(surf) ? alignFurigana(surf, read) : [{ text: surf }];
  return (
    <span onClick={(e) => { e.stopPropagation(); onPick(t); }} className={cx('cursor-pointer rounded px-[1px] hover:bg-panel2', !plain && POS_COLOR[pos], highlight && 'bg-accent/15 underline decoration-accent decoration-2 underline-offset-4', hideRt && 'rt-off')}>
      {segs.map((s, i) => (s.rt ? <ruby key={i}>{s.text}<rt>{s.rt}</rt></ruby> : <span key={i}>{s.text}</span>))}
    </span>
  );
}

/** Sentence with tappable tokens (dictionary form, reading, part of speech) and hidden translation. */
export function SentenceView({ s, highlightWord, showEnglish = false, big = false }: { s: Sentence; highlightWord?: VocabEntry; showEnglish?: boolean; big?: boolean }) {
  const furi = useSettings((x) => x.s.furigana);
  const hideReading = useHideReading();
  const [en, setEn] = useState(showEnglish);
  const [pick, setPick] = useState<Token | null>(null);
  const hlForms = highlightWord ? new Set([highlightWord.w, highlightWord.r, ...(highlightWord.alt ?? [])].map((x) => x.replace(/[～〜]/g, ''))) : undefined;
  return (
    <div className="rounded-lg border border-line bg-panel2/50 p-3">
      <div className="flex items-start gap-2">
        <div className={cx('jp flex-1 leading-[2.2]', big ? 'text-2xl' : 'text-lg', furi === 'never' && 'furi-never', furi === 'hover' && 'furi-hover')}>
          {s.t.map((t, i) => <TokenView key={i} t={t} onPick={setPick} highlight={!!hlForms && (hlForms.has(t[1]) || hlForms.has(t[0]))} hideRt={furi === 'smart' && hasKanji(t[0]) && hideReading(t[0], t[2], t[1])} />)}
        </div>
        <AudioBtn text={s.j} />
      </div>
      <button className="mt-1 text-left text-sm text-muted hover:text-ink" onClick={() => setEn((x) => !x)}>{en ? s.e : 'Show translation'}</button>
      {pick && <TokenInfo pick={pick} />}
    </div>
  );
}

/** What a tapped token is: dictionary form, reading, part of speech, and the list words it can be. */
export function TokenInfo({ pick, className, onClose }: { pick: Token; className?: string; onClose?: () => void }) {
  const byForm = useData((d) => d.vocabByForm);
  const matches = byForm.get(pick[1]) ?? byForm.get(pick[0]) ?? [];
  return (
    <div className={cx('mt-2 rounded-md border border-line bg-panel p-2 text-sm', className)}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="jp text-lg">{pick[0]}</span>
        {pick[1] !== pick[0] && <span className="text-muted">dictionary form <span className="jp text-ink">{pick[1]}</span></span>}
        <span className="jp text-muted">{pick[2]}</span>
        <span className="rounded bg-panel2 px-1.5 text-xs">{POS_LABEL[pick[3]] ?? pick[3]}{pick[4] ? ` · ${pick[4]}` : ''}{pick[5] ? ` · ${pick[5]}` : ''}</span>
        {onClose && <button className="ml-auto text-xs text-muted hover:text-ink" onClick={onClose}>close ✕</button>}
      </div>
      {matches.slice(0, 3).map((v) => (
        <Link key={v.id} to={`/vocab/${v.id}`} className="mt-1 block text-accent hover:underline">N{v.l} · <span className="jp">{v.w}</span> — {v.m}</Link>
      ))}
      {!matches.length && <div className="mt-1 text-xs text-muted">Not in the N5–N3 list (particle, name, inflection or higher-level word).</div>}
    </div>
  );
}

// KanjiVG svgs are packed into 16 shards keyed by the code point's last hex digit (see pipeline/build-data.ts)
const kvgShards = new Map<string, Promise<Record<string, string>>>();
function strokeSvg(ch: string): Promise<string | null> {
  const hex = ch.codePointAt(0)!.toString(16).padStart(5, '0');
  const k = hex.slice(-1);
  let shard = kvgShards.get(k);
  if (!shard) {
    shard = fetch(dataUrl(`kanjivg/${k}.json`)).then((r) => (r.ok ? r.json() : {}));
    shard.catch(() => kvgShards.delete(k)); // offline and not cached yet: allow a retry later
    kvgShards.set(k, shard);
  }
  return shard.then((m) => m[hex] ?? null);
}

/** Animated stroke order from KanjiVG. */
export function StrokeOrder({ ch, size = 160, autoplay = true }: { ch: string; size?: number; autoplay?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [nums, setNums] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    strokeSvg(ch).then((t) => alive && setSvg(t)).catch(() => alive && setSvg(null));
    return () => { alive = false; };
  }, [ch]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !svg) return;
    const paths = [...el.querySelectorAll('path')] as SVGPathElement[];
    const timers: number[] = [];
    paths.forEach((p) => { const len = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = `${len}`; p.style.strokeDashoffset = autoplay || tick ? `${len}` : '0'; });
    if (autoplay || tick) {
      let t = 150;
      paths.forEach((p) => {
        const len = p.getTotalLength();
        const dur = Math.max(250, len * 9);
        timers.push(window.setTimeout(() => { p.style.transition = `stroke-dashoffset ${dur}ms linear`; p.style.strokeDashoffset = '0'; }, t));
        t += dur + 120;
      });
    }
    return () => timers.forEach(clearTimeout);
  }, [svg, tick, autoplay]);
  if (svg === null) return <div style={{ width: size, height: size }} className="jp flex items-center justify-center rounded-lg border border-line text-6xl">{ch}</div>;
  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div ref={ref} style={{ width: size, height: size }} className={cx('stroke-svg rounded-lg border border-line bg-panel [&_svg]:h-full [&_svg]:w-full', !nums && 'hide-numbers')} dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="flex gap-2 text-xs">
        <button className="text-muted hover:text-ink" onClick={() => setTick((x) => x + 1)}>↻ replay</button>
        <button className="text-muted hover:text-ink" onClick={() => setNums((x) => !x)}>{nums ? 'hide' : 'show'} numbers</button>
      </div>
    </div>
  );
}

/** Headline form of a vocab item: usually-kana words show kana first. */
export function WordHead({ v, size = 'text-5xl', furi }: { v: VocabEntry; size?: string; furi?: FuriMode }) {
  const kanaFirst = !!v.uk && hasKanji(v.w);
  return (
    <div className="flex flex-col items-center">
      {kanaFirst ? <span className={cx('jp font-medium', size)}>{v.r}</span> : <Furi w={v.w} r={v.r} mode={furi} className={cx('font-medium', size)} />}
      {kanaFirst && <span className="jp mt-1 text-sm text-muted">usually kana · {v.w}</span>}
    </div>
  );
}
