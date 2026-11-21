import type { ReactNode } from 'react';
import { useData } from '../../data/store';
import { Card, LinkButton, PageTitle } from '../../components/ui';
import { CourseContinue } from '../course/CoursePages';

/** The study hub: one card per area, each saying what it is and where to start. */
export function StudyHome() {
  const { vocab, extraVocab, studyKanji, grammar } = useData();
  const byL = <T extends { l: number }>(a: T[]) => [5, 4, 3].map((l) => `N${l} ${a.filter((x) => x.l === l).length}`).join(' · ');
  return (
    <div className="space-y-4">
      <PageTitle sub="Everything you learn lives here. In every level, words, kanji and grammar are split into S core (learn first), A important (next) and B if you have time (last). “Learn new” follows that order a few items at a time, and “Review” brings them back until they stick.">学 Study</PageTitle>
      <CourseContinue />
      <p className="-mt-2 text-sm text-muted">Not sure where to start? The <b>Course</b> puts kana, the sentence lessons and every grammar point in the order they build on each other. Words and kanji go alongside.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Area jp="かな" title="Kana" sub="Hiragana and katakana" text="Charts with stroke order and memory hooks, the look-alike sets (シ/ツ, ソ/ン, ぬ/め…), timed reading drills and katakana loanwords."
          actions={<><LinkButton to="/kana" variant="primary" size="sm">Charts &amp; drills</LinkButton><LinkButton to="/kana?tab=quiz" size="sm">Quiz</LinkButton><LinkButton to="/sweep?deck=hira" size="sm">Check what I know</LinkButton></>} />
        <Area jp="語彙" title="Vocabulary" sub={`${vocab.length.toLocaleString()} words · ${byL(vocab)}${extraVocab.length ? ` · +${extraVocab.length} optional extra` : ''}`} text="Every word with its reading, meaning, pitch accent, audio and example sentences. Each level is split into S core / A important / B if you have time by how common the word is; filter by tier to see just the core words. The optional “N3+ extra” set adds common words the lists file under N2 but real N3 tests use; it stays out of your daily minimum."
          actions={<><LinkButton to="/learn?track=vocab" variant="primary" size="sm">Learn new</LinkButton><LinkButton to="/vocab" size="sm">Browse &amp; search</LinkButton><LinkButton to="/quiz?src=vocab&l=5&tier=S&mode=meaning&n=20" size="sm">Quiz</LinkButton><LinkButton to="/practice/vocab" size="sm">Exam questions</LinkButton></>} />
        <Area jp="漢字" title="Kanji" sub={`${studyKanji.length} kanji · ${byL(studyKanji)}`} text="Readings, parts, look-alikes, stroke order, and the words that use each kanji, split into S core / A important / B if you have time. The exam tests kanji through words, so learn them alongside vocabulary."
          actions={<><LinkButton to="/learn?track=kanji" variant="primary" size="sm">Learn new</LinkButton><LinkButton to="/kanji" size="sm">Browse</LinkButton><LinkButton to="/quiz?src=kanji&l=5&tier=S&mode=meaning&n=20" size="sm">Quiz</LinkButton></>} />
        <Area jp="文法" title="Grammar" sub={`${grammar.length} points · ${byL(grammar)}`} text="Each point has a plain-English explanation, a memory hook, how to connect it, examples, common mistakes and comparisons with look-alike patterns. S core points come up most often on the test: learn them first."
          actions={<><LinkButton to="/learn?track=grammar" variant="primary" size="sm">Learn new</LinkButton><LinkButton to="/course" size="sm">In course order</LinkButton><LinkButton to="/grammar" size="sm">All lessons</LinkButton><LinkButton to="/quiz?src=grammar&l=5&mode=build&n=10" size="sm">Build sentences</LinkButton><LinkButton to="/grammar/practice?l=3" size="sm">Exam questions</LinkButton><LinkButton to="/practice/bunsho" size="sm">Passage grammar</LinkButton></>} />
        <Area jp="構造" title="How sentences work" sub="19 short lessons" text="The mechanics behind everything else: word order, は vs が, particles, verb groups and every conjugation, conditionals, relative clauses, keigo. The Course places each lesson just before the grammar that uses it. Any example sentence also has a “Why?” button that breaks it down."
          actions={<LinkButton to="/anatomy" variant="primary" size="sm">Open lessons</LinkButton>} />
        <Area jp="早見表" title="Cheat sheets" sub="One page per level: N5, N4, N3" text="The essentials of each level on one printable page: key grammar, conjugations, particles, counters and the classic traps. Good for a quick look before a mock test or on exam morning."
          actions={<LinkButton to="/cheatsheets" variant="primary" size="sm">Open cheat sheets</LinkButton>} />
      </div>
    </div>
  );
}

function Area({ jp, title, sub, text, actions }: { jp: string; title: string; sub: string; text: string; actions: ReactNode }) {
  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="jp flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-panel2 text-lg">{jp}</div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{title}</div>
          <div className="text-xs text-muted">{sub}</div>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
    </Card>
  );
}
