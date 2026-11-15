import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type NoteRow } from '../../db/db';
import { itemHref } from '../../data/store';
import { useUi } from '../../lib/current';
import { NOTE_COLORS } from '../../components/NoteQuickAdd';
import { Button, Empty, PageTitle, Segmented, cx } from '../../components/ui';

export function NotesPage() {
  const [filter, setFilter] = useState<'all' | 'pinned' | 'attached' | 'free'>('all');
  const [q, setQ] = useState('');
  const setNote = useUi((s) => s.setNote);
  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const list = notes.filter((n) => (filter === 'all' || (filter === 'pinned' ? n.pinned : filter === 'attached' ? n.itemId : !n.itemId)) && (!q || n.text.includes(q) || n.itemLabel?.includes(q)));
  return (
    <div className="space-y-4">
      <PageTitle sub="Mnemonics, confusing pairs, questions for later. Press N anywhere to add one; it attaches to whatever word or kanji is on screen." right={<Button variant="primary" onClick={() => setNote(true)}>+ New note</Button>}>Sticky notes 付箋</PageTitle>
      <div className="flex flex-wrap gap-2">
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'pinned', label: 'Pinned' }, { value: 'attached', label: 'On items' }, { value: 'free', label: 'Free' }]} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="search notes" className="jp flex-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm outline-none" />
      </div>
      {!list.length && <Empty>No notes yet.</Empty>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((n) => <NoteCard key={n.id} n={n} />)}
      </div>
    </div>
  );
}

function NoteCard({ n }: { n: NoteRow }) {
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(n.text);
  const save = async () => { await db.notes.update(n.id!, { text, updatedAt: Date.now() }); setEdit(false); };
  return (
    <div className={cx('flex flex-col rounded-xl p-3 shadow-md', NOTE_COLORS[n.color])} style={{ transform: `rotate(${((n.id ?? 0) % 5) - 2}deg)` }}>
      <div className="mb-1 flex items-center justify-between text-xs opacity-70">
        {n.itemId ? <Link to={itemHref(n.itemId)} className="jp font-semibold underline">{n.itemLabel ?? n.itemId}</Link> : <span>free note</span>}
        <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
      </div>
      {edit ? <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={4} className="jp w-full resize-none rounded bg-white/50 p-1 text-sm outline-none" onKeyDown={(e) => { if (e.key === 'Enter' && e.ctrlKey) void save(); }} />
        : <div className="jp flex-1 whitespace-pre-wrap text-[15px]" onDoubleClick={() => setEdit(true)}>{n.text}</div>}
      <div className="mt-2 flex gap-2 text-xs">
        {edit ? <button onClick={save} className="font-semibold">save</button> : <button onClick={() => setEdit(true)}>edit</button>}
        <button onClick={() => db.notes.update(n.id!, { pinned: n.pinned ? 0 : 1 })}>{n.pinned ? 'unpin' : 'pin'}</button>
        {(Object.keys(NOTE_COLORS) as NoteRow['color'][]).map((c) => <button key={c} onClick={() => db.notes.update(n.id!, { color: c })} className={cx('h-3.5 w-3.5 rounded-full border border-black/20', NOTE_COLORS[c])} />)}
        <button className="ml-auto" onClick={() => { if (confirm('Delete this note?')) void db.notes.delete(n.id!); }}>delete</button>
      </div>
    </div>
  );
}
