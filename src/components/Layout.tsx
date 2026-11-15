import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useUi, isTyping } from '../lib/current';
import { daysBetween, dayKey } from '../lib/dates';
import { useSettings } from '../lib/settings';
import { NoteQuickAdd } from './NoteQuickAdd';
import { SearchPalette } from './SearchPalette';
import { SyncBadge } from '../features/settings/SyncCard';
import { cx } from './ui';

const NAV: { to: string; label: string; icon: string; mobile?: boolean }[] = [
  { to: '/', label: 'Today', icon: '今', mobile: true },
  { to: '/review', label: 'Review', icon: '復', mobile: true },
  { to: '/learn', label: 'Learn new', icon: '新', mobile: true },
  { to: '/sweep', label: 'Diagnostic sweep', icon: '診' },
  { to: '/kana', label: 'Kana', icon: 'あ' },
  { to: '/vocab', label: 'Vocabulary', icon: '語', mobile: true },
  { to: '/kanji', label: 'Kanji', icon: '漢' },
  { to: '/grammar', label: 'Grammar', icon: '文' },
  { to: '/anatomy', label: 'Sentence anatomy', icon: '構' },
  { to: '/practice', label: 'Practice & quizzes', icon: '練' },
  { to: '/mistakes', label: 'Mistake notebook', icon: '誤' },
  { to: '/notes', label: 'Sticky notes', icon: '付' },
  { to: '/stats', label: 'Stats', icon: '統' },
  { to: '/guide', label: 'Guide & strategy', icon: '導' },
  { to: '/settings', label: 'Settings', icon: '設' },
];

function DueBadge() {
  const n = useLiveQuery(() => db.cards.where('due').belowOrEqual(Date.now()).count(), [], 0);
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (nav.setAppBadge) void (n ? nav.setAppBadge(n) : nav.clearAppBadge?.()).catch(() => {});
  }, [n]);
  return n ? <span className="ml-auto rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-ink">{n > 999 ? '999+' : n}</span> : null;
}

function NavItem({ to, label, icon, compact, children }: { to: string; label: string; icon: string; compact?: boolean; children?: ReactNode }) {
  return (
    <NavLink to={to} end={to === '/'} className={({ isActive }) => cx(
      compact ? 'flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px]' : 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm',
      isActive ? 'bg-panel2 text-ink font-semibold' : 'text-muted hover:bg-panel2 hover:text-ink')}>
      <span className={cx('jp', compact ? 'text-lg leading-none' : 'w-5 text-center text-base')}>{icon}</span>
      <span>{label}</span>
      {children}
    </NavLink>
  );
}

export function Layout() {
  const { setNote, setSearch } = useUi();
  const exam = useSettings((s) => s.s.examDate);
  const left = daysBetween(dayKey(), exam);
  const [more, setMore] = useState(false);
  const loc = useLocation();
  useEffect(() => setMore(false), [loc.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); return; }
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); setSearch(true); }
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setNote(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setNote, setSearch]);

  return (
    <div className="flex min-h-dvh">
      <nav className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-panel p-3 md:flex scrollbar-thin">
        <div className="mb-3 flex items-center gap-2 px-2">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} className="h-8 w-8" alt="" />
          <div><div className="font-bold leading-tight">JLPT Crunch</div><div className="text-xs text-muted">{left >= 0 ? `${left} days to the exam` : 'exam passed'}</div></div>
        </div>
        {NAV.map((n) => <NavItem key={n.to} {...n}>{n.to === '/review' && <DueBadge />}</NavItem>)}
        <div className="mt-auto flex flex-col gap-1 pt-3">
          <button onClick={() => setSearch(true)} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-ink">Search <span className="font-mono text-xs">Ctrl K</span></button>
          <button onClick={() => setNote(true)} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-ink">Sticky note <span className="font-mono text-xs">N</span></button>
          <SyncBadge />
        </div>
      </nav>
      <main className="min-w-0 flex-1 px-4 pb-24 pt-4 md:px-8 md:pb-10 md:pt-6">
        <div className="mx-auto max-w-5xl"><Outlet /></div>
      </main>
      {/* mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-panel/95 backdrop-blur md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {NAV.filter((n) => n.mobile).map((n) => <NavItem key={n.to} {...n} compact />)}
        <button onClick={() => setMore((x) => !x)} className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] text-muted"><span className="text-lg leading-none">☰</span>More</button>
      </nav>
      {more && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-panel p-3 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-2 gap-1">
              {NAV.filter((n) => !n.mobile).map((n) => <NavItem key={n.to} {...n} />)}
              <button onClick={() => { setMore(false); setSearch(true); }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted"><span className="w-5 text-center">🔍</span>Search</button>
              <button onClick={() => { setMore(false); setNote(true); }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted"><span className="w-5 text-center">📝</span>New note</button>
              <SyncBadge className="col-span-full" />
            </div>
          </div>
        </div>
      )}
      <NoteQuickAdd />
      <SearchPalette />
    </div>
  );
}
