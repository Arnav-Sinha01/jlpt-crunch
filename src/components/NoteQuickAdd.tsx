import { useEffect, useRef, useState } from 'react';
import { db, type NoteRow } from '../db/db';
import { useCurrentItem, useUi } from '../lib/current';
import { Button, cx } from './ui';

export const NOTE_COLORS: Record<NoteRow['color'], string> = {
  yellow: 'bg-yellow-200 text-yellow-950 dark:bg-yellow-300/90',
  pink: 'bg-pink-200 text-pink-950 dark:bg-pink-300/90',
  blue: 'bg-sky-200 text-sky-950 dark:bg-sky-300/90',
  green: 'bg-emerald-200 text-emerald-950 dark:bg-emerald-300/90',
  purple: 'bg-violet-200 text-violet-950 dark:bg-violet-300/90',
};

export function NoteQuickAdd() {
  const { noteOpen, setNote } = useUi();
  const cur = useCurrentItem();
  const [text, setText] = useState('');
  const [color, setColor] = useState<NoteRow['color']>('yellow');
  const [attach, setAttach] = useState(true);
  const [pinned, setPinned] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (noteOpen) { setText(''); setAttach(!!cur.itemId); setTimeout(() => ta.current?.focus(), 30); } }, [noteOpen, cur.itemId]);
  if (!noteOpen) return null;
  const save = async () => {
    if (!text.trim()) return setNote(false);
    const now = Date.now();
    await db.notes.add({ text: text.trim(), color, pinned: pinned ? 1 : 0, createdAt: now, updatedAt: now, ...(attach && cur.itemId ? { itemId: cur.itemId, itemLabel: cur.label } : {}) });
    setNote(false);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setNote(false)}>
      <div className={cx('w-full max-w-md rounded-xl p-4 shadow-2xl', NOTE_COLORS[color])} onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between text-sm font-semibold">
          <span>Sticky note</span>
          <div className="flex gap-1">{(Object.keys(NOTE_COLORS) as NoteRow['color'][]).map((c) => <button key={c} onClick={() => setColor(c)} className={cx('h-5 w-5 rounded-full border-2', NOTE_COLORS[c], c === color ? 'border-black/60' : 'border-transparent')} />)}</div>
        </div>
        <textarea ref={ta} value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Mnemonic, a confusing pair, a question for later…"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void save(); if (e.key === 'Escape') setNote(false); }}
          className="jp w-full resize-none rounded-lg bg-white/50 p-2 text-[15px] outline-none placeholder:text-black/40" />
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          {cur.itemId && <label className="flex items-center gap-1"><input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />Attach to <span className="jp font-semibold">{cur.label}</span></label>}
          <label className="flex items-center gap-1"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />Pin to Today</label>
          <div className="ml-auto flex gap-2"><Button size="sm" variant="ghost" onClick={() => setNote(false)}>Cancel</Button><Button size="sm" variant="primary" onClick={save}>Save (Ctrl+Enter)</Button></div>
        </div>
      </div>
    </div>
  );
}
