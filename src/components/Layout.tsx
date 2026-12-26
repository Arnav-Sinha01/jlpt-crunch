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
import { GameFx, GameSidebar, GameStrip } from '../game/GameUi';
import { useGameWatcher } from '../game/store';
import { NoVoiceNotice } from './NoVoiceNotice';

type NavEntry = { to: string; label: string; icon: string };
const NAV_GROUPS: { title?: string; items: NavEntry[] }[] = [
  { items: [
    { to: '/', label: 'Today', icon: '今' },
    { to: '/course', label: 'Course: step by step', icon: '道' },
    { to: '/review', label: 'Review', icon: '復' },
    { to: '/learn', label: 'Learn new', icon: '新' },
  ] },
  { title: 'Study', items: [
    { to: '/kana', label: 'Kana', icon: 'あ' },
    { to: '/vocab', label: 'Vocabulary', icon: '語' },
    { to: '/kanji', label: 'Kanji', icon: '漢' },
    { to: '/grammar', label: 'Grammar', icon: '文' },
    { to: '/anatomy', label: 'How sentences work', icon: '構' },
    { to: '/cheatsheets', label: 'Cheat sheets', icon: '表' },
  ] },
  { title: 'Practice', items: [
    { to: '/practice', label: 'All practice', icon: '練' },
    { to: '/quiz', label: 'Quiz anything', icon: '問' },
    { to: '/practice/reading', label: 'Reading', icon: '読' },
    { to: '/practice/listening', label: 'Listening', icon: '聴' },
    { to: '/practice/mock', label: 'Mock tests', icon: '模' },
  ] },
  { title: 'Tools', items: [
    { to: '/mistakes', label: 'Mistake notebook', icon: '誤' },
    { to: '/notes', label: 'Sticky notes', icon: '付' },
    { to: '/trophies', label: 'Trophies & XP', icon: '賞' },
    { to: '/stats', label: 'Stats', icon: '統' },
    { to: '/guide', label: 'Guide & strategy', icon: '導' },
    { to: '/settings', label: 'Settings', icon: '設' },
  ] },
];
const MOBILE_NAV: NavEntry[] = [
  { to: '/', label: 'Today', icon: '今' },
  { to: '/review', label: 'Review', icon: '復' },
  { to: '/study', label: 'Study', icon: '学' },
  { to: '/practice', label: 'Practice', icon: '練' },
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
    <NavLink to={to} end={to === '/' || to === '/practice'} className={({ isActive }) => cx(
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
  useGameWatcher();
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
      <nav className="sticky top-0 hidden h-dvh w-60 shrink-0 print:!hidden flex-col gap-1 overflow-y-auto border-r border-line bg-panel p-3 md:flex scrollbar-thin">
        <div className="mb-3 flex items-center gap-2 px-2">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} className="h-8 w-8" alt="" />
          <div><div className="font-bold leading-tight">JLPT Crunch</div><div className="text-xs text-muted">{left >= 0 ? `${left} days to the exam` : 'exam date is over'}</div></div>
        </div>
        <GameSidebar />
        {NAV_GROUPS.map((g, i) => (
          <div key={i} className={cx('flex flex-col gap-0.5', i > 0 && 'mt-3')}>
            {g.title && <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{g.title}</div>}
            {g.items.map((n) => <NavItem key={n.to} {...n}>{n.to === '/review' && <DueBadge />}</NavItem>)}
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-1 pt-3">
          <button onClick={() => setSearch(true)} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-ink">Search <span className="font-mono text-xs">Ctrl K</span></button>
          <button onClick={() => setNote(true)} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-ink">Sticky note <span className="font-mono text-xs">N</span></button>
          <SyncBadge />
        </div>
      </nav>
      <main className="min-w-0 flex-1 px-4 pb-24 pt-4 md:px-8 md:pb-10 md:pt-6 print:p-0">
        <GameStrip />
        <div className="mx-auto max-w-5xl"><Outlet /></div>
      </main>
      {/* mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t print:!hidden border-line bg-panel/95 backdrop-blur md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {MOBILE_NAV.map((n) => <NavItem key={n.to} {...n} compact />)}
        <button onClick={() => setMore((x) => !x)} className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] text-muted"><span className="text-lg leading-none">☰</span>More</button>
      </nav>
      {more && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-panel p-3 pb-8" onClick={(e) => e.stopPropagation()}>
            {NAV_GROUPS.slice(1).map((g) => (
              <div key={g.title} className="mb-2">
                <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{g.title}</div>
                <div className="grid grid-cols-2 gap-0.5">{g.items.map((n) => <NavItem key={n.to} {...n} />)}</div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-1 border-t border-line pt-2">
              <NavItem to="/learn" label="Learn new" icon="新" />
              <button onClick={() => { setMore(false); setSearch(true); }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted"><span className="w-5 text-center">🔍</span>Search</button>
              <button onClick={() => { setMore(false); setNote(true); }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted"><span className="w-5 text-center">📝</span>New note</button>
              <SyncBadge className="col-span-full" />
            </div>
          </div>
        </div>
      )}
      <GameFx />
      <NoteQuickAdd />
      <SearchPalette />
      <NoVoiceNotice />
    </div>
  );
}
