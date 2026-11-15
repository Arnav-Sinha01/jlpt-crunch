import { useEffect, useMemo, useState } from 'react';
import { ConjugationTable } from '../practice/Conjugation';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as wanakana from 'wanakana';
import { db } from '../../db/db';
import { useData } from '../../data/store';
import { statusOf, STATUS_LABEL, STATUS_STYLE, type ItemStatus } from '../../srs/study';
import { useCurrentItem } from '../../lib/current';
import { Furi } from '../../components/jp';
import { ItemNotes, MnemonicEditor, VocabInfo } from '../../components/ItemPanels';
import { Button, Card, LevelBadge, PageTitle, Segmented, cx } from '../../components/ui';
import { fmtInterval } from '../../srs/scheduler';

export function useStatusMap(track: 'vocab' | 'kanji' | 'kana' | 'grammar') {
  return useLiveQuery(async () => {
    const [cards, prog] = await Promise.all([db.cards.where('track').equals(track).toArray(), db.progress.where('track').equals(track).toArray()]);
    const c = new Map(cards.map((x) => [x.itemId, x])), p = new Map(prog.map((x) => [x.itemId, x]));
    return { status: (id: string) => statusOf(c.get(id), p.get(id)), starred: (id: string) => !!p.get(id)?.starred, card: (id: string) => c.get(id) };
  }, [track]);
}

export function VocabList() {
  const vocab = useData((d) => d.vocab);
  const sm = useStatusMap('vocab');
  const [level, setLevel] = useState<0 | 5 | 4 | 3>(0);
  const [status, setStatus] = useState<'all' | ItemStatus | 'starred'>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'priority' | 'kana'>('priority');
  const [limit, setLimit] = useState(150);
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const kana = ql && /^[a-z\s'-]+$/.test(ql) ? wanakana.toHiragana(ql) : ql;
    let l = vocab.filter((v) => (!level || v.l === level));
    if (ql) l = l.filter((v) => v.w.includes(q) || v.r.includes(kana) || v.m.toLowerCase().includes(ql));
    if (sm && status !== 'all') l = l.filter((v) => (status === 'starred' ? sm.starred(v.id) : sm.status(v.id) === status));
    return [...l].sort(sort === 'kana' ? (a, b) => a.r.localeCompare(b.r, 'ja') : (a, b) => b.l - a.l || a.rank - b.rank);
  }, [vocab, level, q, status, sm, sort]);
  useEffect(() => setLimit(150), [level, q, status, sort]);
  return (
    <div className="space-y-4">
      <PageTitle sub={`${vocab.length} words from the N5–N3 lists (Waller-based, unofficial). Colours show your status.`}>Vocabulary 語彙</PageTitle>
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="filter: romaji, kana, kanji, English" className="jp min-w-56 flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-accent" />
        <Segmented value={level} onChange={setLevel} options={[{ value: 0, label: 'All' }, { value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="rounded-lg border border-line bg-panel px-2 py-2 text-sm">
          <option value="all">any status</option>{(Object.keys(STATUS_LABEL) as ItemStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}<option value="starred">★ starred</option>
        </select>
        <Segmented value={sort} onChange={setSort} options={[{ value: 'priority', label: 'Priority' }, { value: 'kana', label: 'あいう' }]} />
      </div>
      <div className="text-sm text-muted">{list.length} words</div>
      <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {list.slice(0, limit).map((v) => (
          <Link key={v.id} to={`/vocab/${v.id}`} className={cx('flex items-center gap-2 rounded-lg border px-3 py-2 transition hover:border-accent', sm ? STATUS_STYLE[sm.status(v.id)] : 'border-line')}>
            <span className="min-w-0 flex-1">
              <Furi w={v.w} r={v.r} mode="always" className="text-lg text-ink" />
              <span className="block truncate text-xs">{v.m}</span>
            </span>
            {sm?.starred(v.id) && <span className="text-amber-500">★</span>}
            <LevelBadge l={v.l} />
          </Link>
        ))}
      </div>
      {list.length > limit && <div className="text-center"><Button onClick={() => setLimit((l) => l + 300)}>Show more ({list.length - limit} left)</Button></div>}
    </div>
  );
}

export function VocabDetail() {
  const { id = '' } = useParams();
  const v = useData((d) => d.vocabById.get(id));
  const setItem = useCurrentItem((s) => s.setItem);
  const card = useLiveQuery(() => db.cards.get(`${id}#word`), [id]);
  const prog = useLiveQuery(() => db.progress.get(id), [id]);
  useEffect(() => { if (v) setItem(v.id, `${v.w}（${v.r}）`); return () => setItem(undefined); }, [v, setItem]);
  if (!v) return <div className="text-muted">Word not found.</div>;
  const st = statusOf(card, prog);
  const toggleStar = async () => {
    const row = (await db.progress.get(v.id)) ?? { itemId: v.id, track: 'vocab' as const, level: v.l };
    await db.progress.put({ ...row, starred: row.starred ? 0 : 1 });
  };
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between text-sm">
        <Link to="/vocab" className="text-muted hover:text-ink">← Vocabulary</Link>
        <div className="flex items-center gap-2">
          <span className={cx('rounded-md border px-2 py-0.5 text-xs', STATUS_STYLE[st])}>{STATUS_LABEL[st]}</span>
          {card && card.state !== 0 && <span className="text-xs text-muted">next review in {fmtInterval(Math.max(0, card.due - Date.now()))} · stability {card.stability.toFixed(1)}d</span>}
          <Button size="sm" onClick={toggleStar}>{prog?.starred ? '★ starred' : '☆ star'}</Button>
        </div>
      </div>
      <Card><VocabInfo v={v} /></Card>
      <ConjugationTable v={v} />
      <MnemonicEditor itemId={v.id} track="vocab" level={v.l} />
      <ItemNotes itemId={v.id} />
      <p className="text-center text-xs text-muted">Press N to attach a sticky note to this word.</p>
    </div>
  );
}
