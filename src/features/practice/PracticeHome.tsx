import { Link } from 'react-router-dom';
import { PageTitle } from '../../components/ui';

const LIVE: { to: string; jp: string; title: string; text: string }[] = [
  { to: '/quiz', jp: '問', title: 'Quiz anything', text: 'Replayable quizzes on whatever you pick: a few kana rows, N5 core words, N4 kanji, grammar, or building sentences from English. Replay the misses until they stick; your recent quizzes are one tap away.' },
  { to: '/practice/mock', jp: '模試', title: 'Mock tests', text: 'Timed N5, N4 and N3 tests in the real format: every section, question type and time limit, with an estimated score per section against the pass line and the 19-point minimums. A 20-minute mini mock for busy days.' },
  { to: '/practice/vocab', jp: '語彙', title: 'Vocab mondai', text: 'All five question types in the JLPT format: 漢字読み, 表記 and 文脈規定 from real sentences, plus 200 hand-written 言い換え and 140 用法 items for N5–N3, with a note on every option.' },
  { to: '/practice/reading', jp: '読解', title: 'Reading', text: 'Original passages in the exam format for N5, N4 and N3: short notes, mid-length essays, long opinion pieces and 情報検索 notices and timetables. Timed to exam pace, tap-to-look-up words, an explanation for every question and a full translation.' },
  { to: '/practice/listening', jp: '聴解', title: 'Listening', text: 'Every format of the real test for N5, N4 and N3, with natural voices. Exam mode plays each recording once; study mode lets you replay, slow down and replay single lines from the transcript.' },
  { to: '/practice/bunsho', jp: '文章', title: 'Passage grammar', text: '文章の文法: 30 original compositions (10 per level) with four blanks each, as in the exam’s grammar section. Each blank says what it tests (linking words, こそあ, endings, voice, giving/receiving), and the list shows which kinds you miss.' },
  { to: '/practice/conjugation', jp: '活用', title: 'Conjugation drill', text: 'ます/ない/た/て, potential, passive, causative, causative-passive, conditionals and adjectives. Type or multiple choice, with your weak forms tracked.' },
  { to: '/mistakes', jp: '誤', title: 'Mistake notebook', text: 'Everything you got wrong, grouped by item, with the traps you fall for most and a drill for word and kanji pairs you mix up.' },
  { to: '/grammar/practice?l=3', jp: '文法', title: 'Grammar quiz', text: '文法形式 and ★ ordering questions from every grammar point, N5–N3, filterable by level, tier and what you\'ve started.' },
  { to: '/kana', jp: 'かな', title: 'Kana speed drills', text: 'Timed reading drills, confusable sets and katakana words.' },
  { to: '/sweep', jp: '診断', title: 'Knowledge check', text: 'A fast know / don’t-know pass over a whole level, so your daily work only covers what you don’t know.' },
];

export function PracticeHome() {
  return (
    <div className="space-y-4">
      <PageTitle sub="Drills and JLPT-style questions. Everything here logs your mistakes so you can fix them later.">練習 Practice & quizzes</PageTitle>
      <div className="grid gap-3 md:grid-cols-2">
        {LIVE.map((x) => (
          <Link key={x.to} to={x.to} className="group rounded-2xl border border-line bg-panel p-4 hover:border-accent">
            <div className="flex items-baseline gap-2"><span className="jp text-2xl">{x.jp}</span><span className="font-semibold group-hover:text-accent">{x.title}</span></div>
            <p className="mt-1 text-sm text-muted">{x.text}</p>
          </Link>
        ))}
      </div>
      <p className="text-xs text-muted">Every practice page has its own filters (level, question type, only what you’ve started, only what you’ve missed), so any custom set is one or two taps away.</p>
    </div>
  );
}
