import { StrictMode, useEffect } from 'react';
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
import { ReviewPage } from './features/review/ReviewPage';
import { LearnPage } from './features/learn/LearnPage';
import { SweepPage } from './features/sweep/SweepPage';
import { KanaPage } from './features/kana/KanaPage';
import { VocabDetail, VocabList } from './features/vocab/VocabPages';
import { KanjiDetail, KanjiList } from './features/kanji/KanjiPages';
import { NotesPage } from './features/notes/NotesPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { StatsPage } from './features/stats/StatsPage';
import { GuidePage } from './features/guide/GuidePage';
import { PracticeHome } from './features/practice/PracticeHome';
import { ConjugationDrill } from './features/practice/Conjugation';
import { VocabMondai } from './features/practice/VocabMondai';
import { ReadingHome, ReadingPassage } from './features/reading/ReadingPages';
import { MistakesPage, PairDrill } from './features/mistakes/MistakesPage';
import { AnatomyHome, AnatomyLessonPage } from './features/anatomy/AnatomyPages';
import { GrammarDetail, GrammarHome, GrammarPracticePage } from './features/grammar/GrammarPages';

import { StudyHome } from './features/study/StudyHome';
import { ListeningHome, ListeningItemPage, ListeningPlay } from './features/listening/ListeningPages';
import { BunshoHome, BunshoPassage } from './features/grammar/BunshoPages';
import { MockHome, MockReport, MockRun } from './features/mock/MockPages';
import { CheatSheetPage } from './features/cheatsheets/CheatSheetPage';
import { TrophiesPage } from './game/GameUi';
import { CourseHome, CourseUnitPage } from './features/course/CoursePages';
import { QuizHome, QuizPlay } from './features/quiz/QuizPages';
import { installTracking } from './sync/track';
import { startSync } from './sync/engine';

registerSW({ immediate: true });
// keep progress safe from automatic cleanup when the disk runs low (Chrome grants this silently once the app is installed)
navigator.storage?.persisted?.().then((p) => (p ? true : navigator.storage.persist?.())).catch(() => {});
installTracking();
startSync();

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'review', element: <ReviewPage /> },
      { path: 'learn', element: <LearnPage /> },
      { path: 'study', element: <StudyHome /> },
      { path: 'sweep', element: <SweepPage /> },
      { path: 'kana', element: <KanaPage /> },
      { path: 'vocab', element: <VocabList /> },
      { path: 'vocab/:id', element: <VocabDetail /> },
      { path: 'kanji', element: <KanjiList /> },
      { path: 'kanji/:ch', element: <KanjiDetail /> },
      { path: 'grammar', element: <GrammarHome /> },
      { path: 'grammar/practice', element: <GrammarPracticePage /> },
      { path: 'grammar/:id', element: <GrammarDetail /> },
      { path: 'anatomy', element: <AnatomyHome /> },
      { path: 'anatomy/:id', element: <AnatomyLessonPage /> },
      { path: 'practice', element: <PracticeHome /> },
      { path: 'practice/conjugation', element: <ConjugationDrill /> },
      { path: 'practice/vocab', element: <VocabMondai /> },
      { path: 'practice/listening', element: <ListeningHome /> },
      { path: 'practice/listening/play', element: <ListeningPlay /> },
      { path: 'practice/listening/:id', element: <ListeningItemPage /> },
      { path: 'practice/mock', element: <MockHome /> },
      { path: 'practice/mock/run', element: <MockRun /> },
      { path: 'practice/mock/report', element: <MockReport /> },
      { path: 'practice/bunsho', element: <BunshoHome /> },
      { path: 'practice/bunsho/:id', element: <BunshoPassage /> },
      { path: 'practice/reading', element: <ReadingHome /> },
      { path: 'practice/reading/:id', element: <ReadingPassage /> },
      { path: 'mistakes', element: <MistakesPage /> },
      { path: 'mistakes/drill', element: <PairDrill /> },
      { path: 'practice/*', element: <Navigate to="/practice" replace /> },
      { path: 'cheatsheets', element: <CheatSheetPage /> },
      { path: 'cheatsheets/:l', element: <CheatSheetPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'stats', element: <StatsPage /> },
      { path: 'trophies', element: <TrophiesPage /> },
      { path: 'course', element: <CourseHome /> },
      { path: 'course/:id', element: <CourseUnitPage /> },
      { path: 'quiz', element: <QuizHome /> },
      { path: 'quiz/play', element: <QuizPlay /> },
      { path: 'guide', element: <GuidePage /> },
      { path: 'settings', element: <SettingsPage /> },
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
