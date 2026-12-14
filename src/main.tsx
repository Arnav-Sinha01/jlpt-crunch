import { StrictMode, useEffect, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import { Layout } from './components/Layout';
import { useData } from './data/store';
import { useSettings } from './lib/settings';
import { useActivityTimer } from './lib/activity';
import { useKnownSync } from './lib/known';
import { TodayPage } from './features/today/TodayPage';
import { installTracking } from './sync/track';
import { startSync } from './sync/engine';

registerSW({ immediate: true });
// keep progress safe from automatic cleanup when the disk runs low (Chrome grants this silently once the app is installed)
navigator.storage?.persisted?.().then((p) => (p ? true : navigator.storage.persist?.())).catch(() => {});
installTracking();
startSync();

/** Route-level code splitting: each page is its own chunk, fetched on first visit (and precached by the service worker). */
const page = <M,>(load: () => Promise<M>, pick: (m: M) => ComponentType) => async () => ({ Component: pick(await load()) });

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'review', lazy: page(() => import('./features/review/ReviewPage'), (m) => m.ReviewPage) },
      { path: 'learn', lazy: page(() => import('./features/learn/LearnPage'), (m) => m.LearnPage) },
      { path: 'study', lazy: page(() => import('./features/study/StudyHome'), (m) => m.StudyHome) },
      { path: 'sweep', lazy: page(() => import('./features/sweep/SweepPage'), (m) => m.SweepPage) },
      { path: 'kana', lazy: page(() => import('./features/kana/KanaPage'), (m) => m.KanaPage) },
      { path: 'vocab', lazy: page(() => import('./features/vocab/VocabPages'), (m) => m.VocabList) },
      { path: 'vocab/:id', lazy: page(() => import('./features/vocab/VocabPages'), (m) => m.VocabDetail) },
      { path: 'kanji', lazy: page(() => import('./features/kanji/KanjiPages'), (m) => m.KanjiList) },
      { path: 'kanji/:ch', lazy: page(() => import('./features/kanji/KanjiPages'), (m) => m.KanjiDetail) },
      { path: 'grammar', lazy: page(() => import('./features/grammar/GrammarPages'), (m) => m.GrammarHome) },
      { path: 'grammar/practice', lazy: page(() => import('./features/grammar/GrammarPages'), (m) => m.GrammarPracticePage) },
      { path: 'grammar/:id', lazy: page(() => import('./features/grammar/GrammarPages'), (m) => m.GrammarDetail) },
      { path: 'anatomy', lazy: page(() => import('./features/anatomy/AnatomyPages'), (m) => m.AnatomyHome) },
      { path: 'anatomy/:id', lazy: page(() => import('./features/anatomy/AnatomyPages'), (m) => m.AnatomyLessonPage) },
      { path: 'practice', lazy: page(() => import('./features/practice/PracticeHome'), (m) => m.PracticeHome) },
      { path: 'practice/conjugation', lazy: page(() => import('./features/practice/Conjugation'), (m) => m.ConjugationDrill) },
      { path: 'practice/vocab', lazy: page(() => import('./features/practice/VocabMondai'), (m) => m.VocabMondai) },
      { path: 'practice/listening', lazy: page(() => import('./features/listening/ListeningPages'), (m) => m.ListeningHome) },
      { path: 'practice/listening/play', lazy: page(() => import('./features/listening/ListeningPages'), (m) => m.ListeningPlay) },
      { path: 'practice/listening/:id', lazy: page(() => import('./features/listening/ListeningPages'), (m) => m.ListeningItemPage) },
      { path: 'practice/mock', lazy: page(() => import('./features/mock/MockPages'), (m) => m.MockHome) },
      { path: 'practice/mock/run', lazy: page(() => import('./features/mock/MockPages'), (m) => m.MockRun) },
      { path: 'practice/mock/report', lazy: page(() => import('./features/mock/MockPages'), (m) => m.MockReport) },
      { path: 'practice/bunsho', lazy: page(() => import('./features/grammar/BunshoPages'), (m) => m.BunshoHome) },
      { path: 'practice/bunsho/:id', lazy: page(() => import('./features/grammar/BunshoPages'), (m) => m.BunshoPassage) },
      { path: 'practice/reading', lazy: page(() => import('./features/reading/ReadingPages'), (m) => m.ReadingHome) },
      { path: 'practice/reading/:id', lazy: page(() => import('./features/reading/ReadingPages'), (m) => m.ReadingPassage) },
      { path: 'mistakes', lazy: page(() => import('./features/mistakes/MistakesPage'), (m) => m.MistakesPage) },
      { path: 'mistakes/drill', lazy: page(() => import('./features/mistakes/MistakesPage'), (m) => m.PairDrill) },
      { path: 'practice/*', element: <Navigate to="/practice" replace /> },
      { path: 'cheatsheets', lazy: page(() => import('./features/cheatsheets/CheatSheetPage'), (m) => m.CheatSheetPage) },
      { path: 'cheatsheets/:l', lazy: page(() => import('./features/cheatsheets/CheatSheetPage'), (m) => m.CheatSheetPage) },
      { path: 'notes', lazy: page(() => import('./features/notes/NotesPage'), (m) => m.NotesPage) },
      { path: 'stats', lazy: page(() => import('./features/stats/StatsPage'), (m) => m.StatsPage) },
      { path: 'trophies', lazy: page(() => import('./game/GameUi'), (m) => m.TrophiesPage) },
      { path: 'course', lazy: page(() => import('./features/course/CoursePages'), (m) => m.CourseHome) },
      { path: 'course/:id', lazy: page(() => import('./features/course/CoursePages'), (m) => m.CourseUnitPage) },
      { path: 'quiz', lazy: page(() => import('./features/quiz/QuizPages'), (m) => m.QuizHome) },
      { path: 'quiz/play', lazy: page(() => import('./features/quiz/QuizPages'), (m) => m.QuizPlay) },
      { path: 'guide', lazy: page(() => import('./features/guide/GuidePage'), (m) => m.GuidePage) },
      { path: 'settings', lazy: page(() => import('./features/settings/SettingsPage'), (m) => m.SettingsPage) },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });

function App() {
  const { ready, error, load } = useData();
  const settings = useSettings();
  useActivityTimer();
  useKnownSync();
  useEffect(() => { void settings.load(); void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = settings.s.theme === 'dark' || (settings.s.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    root.dataset.jpfont = settings.s.jpFont;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.s.theme, settings.s.jpFont]);
  if (error) return <div className="p-8 text-rose-600">Failed to load data: {error}</div>;
  if (!ready || !settings.loaded) return <div className="flex min-h-dvh items-center justify-center"><div className="jp animate-pulse text-4xl text-muted">読み込み中…</div></div>;
  return <RouterProvider router={router} />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
