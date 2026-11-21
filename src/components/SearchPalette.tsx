import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as wanakana from 'wanakana';
import { useData } from '../data/store';
import { useUi } from '../lib/current';
import { ExtraBadge, LevelBadge, cx } from './ui';

interface Hit { key: string; to: string; jp: string; sub: string; level: number; kind: string; score: number; extra?: boolean }

export function SearchPalette() {
  const { searchOpen, setSearch } = useUi();
  const { vocab, extraVocab, kanji, grammar } = useData();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { if (searchOpen) { setQ(''); setSel(0); setTimeout(() => inp.current?.focus(), 20); } }, [searchOpen]);

  const hits = useMemo<Hit[]>(() => {
    const raw = q.trim();
    if (!raw) return [];
    const lower = raw.toLowerCase();
    const kana = /^[a-z\s'-]+$/i.test(raw) ? wanakana.toHiragana(lower) : wanakana.toHiragana(raw, { passRomaji: true });
    const out: Hit[] = [];
    for (const v of [...vocab, ...extraVocab]) {
      let score = 0;
      if (v.w === raw || v.r === kana) score = 100;
      else if (v.w.startsWith(raw) || v.r.startsWith(kana)) score = 60;
      else if (v.w.includes(raw)) score = 40;
      else if (lower.length > 2 && v.m.toLowerCase().includes(lower)) score = v.m.toLowerCase().split(/[,;]\s*/).some((m) => m === lower || m === `to ${lower}`) ? 70 : 20;
      if (score) out.push({ key: v.id, to: `/vocab/${v.id}`, jp: v.w, sub: `${v.r} · ${v.m}`, level: v.l, kind: 'word', score: score + v.f / 10000 - (v.x ? 5 : 0), ...(v.x ? { extra: true } : {}) });
    }
    for (const k of kanji) {
      let score = 0;
      if (k.c === raw) score = 120;
      else if (raw.length === 1 ? false : lower.length > 2 && k.m.some((m) => m.includes(lower))) score = k.m.includes(lower) ? 65 : 25;
      else if (k.on.some((o) => wanakana.toHiragana(o) === kana) || k.kun.some((x) => x.replace(/[.-]/g, '') === kana)) score = 30;
      if (score && k.l >= 3) out.push({ key: 'k' + k.c, to: `/kanji/${encodeURIComponent(k.c)}`, jp: k.c, sub: `${k.m.slice(0, 3).join(', ')} · ${[...k.on.slice(0, 2), ...k.kun.slice(0, 2)].join(' ')}`, level: k.l, kind: 'kanji', score });
    }
    for (const g of grammar) {
      const hay = (g.p + ' ' + g.m).toLowerCase();
      const pat = g.p.replace(/[〜～]/g, '');
      const score = pat === raw || pat === kana ? 110 : pat.startsWith(raw) || pat.startsWith(kana) ? 75 : hay.includes(lower) || (kana.length > 1 && pat.includes(kana)) ? 45 : 0;
      if (score) out.push({ key: 'g' + g.id, to: `/grammar/${encodeURIComponent(g.id)}`, jp: g.p, sub: g.m, level: g.l, kind: 'grammar', score });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 40);
  }, [q, vocab, extraVocab, kanji, grammar]);

  if (!searchOpen) return null;
  const go = (h?: Hit) => { if (!h) return; setSearch(false); nav(h.to); };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[10vh]" onClick={() => setSearch(false)}>
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <input ref={inp} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Search words, kanji, grammar: romaji, kana, kanji or English"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setSearch(false);
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
            if (e.key === 'Enter') go(hits[sel]);
          }}
          className="jp w-full border-b border-line bg-transparent px-4 py-3 text-lg outline-none" />
        <div className="max-h-[60vh] overflow-y-auto scrollbar-thin">
          {hits.map((h, i) => (
            <button key={h.key} onMouseEnter={() => setSel(i)} onClick={() => go(h)} className={cx('flex w-full items-center gap-3 px-4 py-2 text-left', i === sel && 'bg-panel2')}>
              <span className="jp min-w-12 text-xl">{h.jp}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-muted">{h.sub}</span>
              <span className="text-xs text-muted">{h.kind}</span>
              {h.extra ? <ExtraBadge /> : <LevelBadge l={h.level} />}
            </button>
          ))}
          {q && !hits.length && <div className="p-4 text-sm text-muted">No matches.</div>}
          {!q && <div className="p-4 text-sm text-muted">Tip: type romaji (<span className="font-mono">taberu</span>), kana, kanji or English (<span className="font-mono">weather</span>).</div>}
        </div>
      </div>
    </div>
  );
}
