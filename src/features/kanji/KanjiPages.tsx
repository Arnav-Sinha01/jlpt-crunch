import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { kanjiItemId, useData } from '../../data/store';
import { statusOf, STATUS_LABEL, STATUS_STYLE } from '../../srs/study';
import { useCurrentItem } from '../../lib/current';
import { loadView, saveView, TIER_OPTIONS, useStatusMap } from '../vocab/VocabPages';
import { rankTier, TierHeading, TierNote } from '../../components/Tier';
import { ItemNotes, KanjiInfo, MnemonicEditor } from '../../components/ItemPanels';
import { Card, PageTitle, Segmented, cx } from '../../components/ui';

const VIEW_KEY = 'jlpt-kanji-view';

export function KanjiList() {
  const kanji = useData((d) => d.studyKanji);
  const sm = useStatusMap('kanji');
  const [lv, setLv] = useState(() => loadView(VIEW_KEY));
  const { level, tier } = lv;
  const upd = (p: Partial<typeof lv>) => setLv((v) => { const n = { ...v, ...p }; saveView(VIEW_KEY, n); return n; });
  const [q, setQ] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const { list, counts } = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const l = kanji.filter((k) => (!level || k.l === level) && (tier === 'all' || rankTier(k, kanji) === tier) && (!ql || k.c === q.trim() || k.m.some((m) => m.includes(ql)) || k.on.some((o) => o.includes(q)) || k.kun.some((x) => x.includes(q))))
      .sort((a, b) => b.l - a.l || a.rank - b.rank);
    const c = new Map<string, number>();
    for (const k of l) { const key = `${k.l}${rankTier(k, kanji)}`; c.set(key, (c.get(key) ?? 0) + 1); }
    return { list: l, counts: c };
  }, [kanji, level, tier, q]);
  const items: ReactNode[] = [];
  let prev = '';
  for (const k of list) {
    const t = rankTier(k, kanji);
    if (`${k.l}${t}` !== prev) { prev = `${k.l}${t}`; items.push(<TierHeading key={`h${prev}`} l={k.l} t={t} n={counts.get(prev) ?? 0} unit="kanji" showLevel={!level} />); }
    items.push(view === 'grid'
      ? <Link key={k.c} to={`/kanji/${encodeURIComponent(k.c)}`} title={k.m.join(', ')} className={cx('jp flex aspect-square items-center justify-center rounded-lg border text-2xl text-ink transition hover:border-accent', sm ? STATUS_STYLE[sm.status(kanjiItemId(k.c))] : 'border-line')}>{k.c}</Link>
      : (
        <Link key={k.c} to={`/kanji/${encodeURIComponent(k.c)}`} className={cx('flex items-center gap-3 rounded-lg border px-3 py-2 hover:border-accent', sm ? STATUS_STYLE[sm.status(kanjiItemId(k.c))] : 'border-line')}>
          <span className="jp text-3xl text-ink">{k.c}</span>
          <span className="min-w-0 flex-1 text-sm"><span className="block truncate text-ink">{k.m.slice(0, 3).join(', ')}</span><span className="jp block truncate">{[...k.on, ...k.kun].slice(0, 5).join('・')}</span></span>
          <span className="text-xs">N{k.l}</span>
        </Link>
      ));
  }
  return (
    <div className="space-y-4">
      <PageTitle sub={`${kanji.length} kanji for N5–N3. The exam tests them inside words, so learn the words too. Each kanji page shows its sound family and look-alikes.`}>Kanji 漢字</PageTitle>
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="filter: kanji, meaning, reading" className="jp min-w-48 flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-accent" />
        <Segmented value={level} onChange={(v) => upd({ level: v })} options={[{ value: 0, label: 'All' }, { value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
        <Segmented value={tier} onChange={(v) => upd({ tier: v })} options={TIER_OPTIONS} />
        <Segmented value={view} onChange={setView} options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }]} />
      </div>
      <TierNote unit="kanji" />
      <div className={view === 'grid' ? 'grid grid-cols-6 gap-1.5 sm:grid-cols-10 lg:grid-cols-14' : 'grid gap-1.5 sm:grid-cols-2'}>{items}</div>
      <div className="flex flex-wrap gap-3 text-xs text-muted">{Object.entries(STATUS_LABEL).map(([k, l]) => <span key={k} className={cx('rounded border px-1.5', STATUS_STYLE[k as keyof typeof STATUS_STYLE])}>{l}</span>)}</div>
    </div>
  );
}

export function KanjiDetail() {
  const { ch = '' } = useParams();
  const c = decodeURIComponent(ch);
  const k = useData((d) => d.kanjiByChar.get(c));
  const id = kanjiItemId(c);
  const setItem = useCurrentItem((s) => s.setItem);
  const card = useLiveQuery(() => db.cards.get(`${id}#kanji`), [id]);
  const prog = useLiveQuery(() => db.progress.get(id), [id]);
  useEffect(() => { setItem(id, c); return () => setItem(undefined); }, [id, c, setItem]);
  if (!k) return <div className="text-muted">Kanji not found.</div>;
  const st = statusOf(card, prog);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between text-sm">
        <Link to="/kanji" className="text-muted hover:text-ink">← Kanji</Link>
        {k.l >= 3 ? <span className={cx('rounded-md border px-2 py-0.5 text-xs', STATUS_STYLE[st])}>{STATUS_LABEL[st]}</span> : <span className="text-xs text-muted">Reference kanji (beyond the N3 list; appears in N3 words)</span>}
      </div>
      <Card><KanjiInfo k={k} /></Card>
      {k.l >= 3 && <MnemonicEditor itemId={id} track="kanji" level={k.l} />}
      <ItemNotes itemId={id} />
    </div>
  );
}
