import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../data/store';
import { Card, Kbd, PageTitle, Segmented } from '../../components/ui';
import { planDates } from '../../srs/study';
import { addDays, daysBetween, fmtDay } from '../../lib/dates';
import { SHEETS } from '../cheatsheets/sheets';
import { MOCK_DAYS } from '../../planner/quota';

type Tab = 'start' | 'numbers' | 'format' | 'memory' | 'strategy' | 'keys';

export function GuidePage() {
  const [tab, setTab] = useState<Tab>('start');
  return (
    <div className="space-y-4">
      <PageTitle sub="How to start, where everything is, how the exam works, how to use your time on it, and how to remember things faster.">Guide & strategy</PageTitle>
      <Segmented value={tab} onChange={setTab} options={[
        { value: 'start', label: 'Start here' }, { value: 'format', label: 'Exam format' }, { value: 'strategy', label: 'Exam strategy' },
        { value: 'numbers', label: 'The numbers' }, { value: 'memory', label: 'Memory techniques' }, { value: 'keys', label: 'Shortcuts' },
      ]} />
      {tab === 'start' && <Start />}
      {tab === 'numbers' && <Numbers />}
      {tab === 'format' && <Format />}
      {tab === 'memory' && <Memory />}
      {tab === 'strategy' && <Strategy />}
      {tab === 'keys' && <Keys />}
    </div>
  );
}

const P = ({ children }: { children: ReactNode }) => <p className="text-sm leading-relaxed">{children}</p>;

function Start() {
  const d = planDates();
  const cut = fmtDay(d.newCutoff, { month: 'short', day: 'numeric' });
  const cons = fmtDay(addDays(d.newCutoff, 1), { month: 'short', day: 'numeric' });
  const consEnd = fmtDay(addDays(d.examDay, -2), { month: 'short', day: 'numeric' });
  const mocksFrom = fmtDay(addDays(d.examDay, -(MOCK_DAYS + 1)), { month: 'short', day: 'numeric' });
  const eve = fmtDay(addDays(d.examDay, -1), { month: 'short', day: 'numeric' });
  const exam = fmtDay(d.examDay, { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <div className="space-y-4">
      <Card title="Your first session (about an hour)">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li><b>Settings</b>: check the exam date ({exam}), how many minutes a day you can study, and furigana (“Smart” hides readings for words you already know). On a second device, set up sync there too. Optional: download the daily reminders into your phone calendar (with an evening check to finish the day’s goal), and import a voiced Anki deck for real recordings of the words.</li>
          <li><b>Knowledge checks</b> (<Link className="text-accent underline" to="/">Today</Link> → Start here): kana, then N5, then N4. Tap “know” only if the reading and meaning come instantly. Nothing gets skipped: known items still come back for quick checks.</li>
          <li><b>Baseline</b> (optional, 20 min): an <Link className="text-accent underline" to="/practice/mock">N3 mini mock</Link>. It shows which of the three sections is weakest, so you know where the time should go.</li>
          <li><b>First lessons</b>: Today → Learn new. The app teaches the most-tested items first and quizzes you right away.</li>
        </ol>
      </Card>

      <Card title="Every day after that: work down the Today page">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li><b>Reviews</b> first. They are the items you are about to forget; skipping them costs more time later.</li>
          <li><b>Learn new</b> up to each area’s minimum. The minimum is worked out so you finish by {cut}, and it adjusts every day to what you actually did.</li>
          <li><b>Practice</b>: reading and listening every day (2 passages, 6 listening questions), plus whatever “What matters most right now” puts at the top.</li>
          <li><b>Mistakes</b>: a quick look at the notebook. The same traps come back on the test.</li>
        </ol>
        <p className="mt-2 text-sm text-muted">Want to push one thing (say grammar, or katakana)? Tap it under <b>Focus on</b> at the top of Today’s plan. It moves to the top and the rest stays below.</p>
      </Card>

      <Card title={`The ${daysBetween(d.today, d.examDay)} days ahead`}>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
          <li><b>Until {cut}: learn.</b> New vocab, kanji and grammar every day, reviews, reading and listening. A mini mock every few days.</li>
          <li><b>From {mocksFrom}: one full N3 mock a day</b> (2 h 20 min), then its mistakes and your weakest section.</li>
          {daysBetween(addDays(d.newCutoff, 1), addDays(d.examDay, -2)) >= 0 && <li><b>{cons === consEnd ? cons : `${cons} – ${consEnd}`}: consolidate.</b> No new items: the day’s mock, mistakes, weak spots and reviews.</li>}
          <li><b>{eve}: taper.</b> Light review, the cheat sheet, the strategy tab here. Pack your bag and sleep early.</li>
          <li><b>{exam}: the exam.</b></li>
        </ul>
      </Card>

      <Card title="Where everything is">
        <div className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {MAP.map(([group, rows]) => (
            <div key={group}>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{group}</div>
              <ul className="space-y-1">
                {rows.map(([to, name, what]) => <li key={to}><Link to={to} className="font-medium text-accent hover:underline">{name}</Link> <span className="text-muted">· {what}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">On the phone the bottom bar has Today, Review, Study and Practice; everything else is under ☰ More. <Kbd>Ctrl K</Kbd> (or Search under More) finds any word, kanji or grammar point.</p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Card types and grades">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li><b>Vocab:</b> type the reading (romaji turns into kana), then grade how well you knew the meaning. Words usually written in kana are tested on meaning only.</li>
            <li><b>Kanji:</b> recall the meaning and one reading, then grade yourself.</li>
            <li><b>Kana:</b> type the romaji; it is graded for you.</li>
            <li><b>Grades:</b> Again = didn’t know · Hard = knew it slowly · Good = knew it · Easy = instant. Be honest: “Good” on a guess costs a review later.</li>
          </ul>
        </Card>
        <Card title="When something confuses you">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Tap any Japanese word in reading, listening transcripts or examples for its reading and meaning.</li>
            <li>A sentence you can’t parse: <Link className="text-accent underline" to="/anatomy">How sentences work</Link> has short lessons on particles, conjugations, clauses and keigo.</li>
            <li>Write it down: <Kbd>N</Kbd> opens a sticky note attached to whatever is on screen. Pin it and it shows on Today.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

const MAP: [string, [string, string, string][]][] = [
  ['Daily', [
    ['/', 'Today', 'the plan for today, what matters most, progress'],
    ['/course', 'Course: step by step', 'everything in the order it builds up: kana → first sentences → N5 → N4 → N3, each unit with a replayable quiz'],
    ['/review', 'Review', 'everything due, all areas mixed'],
    ['/learn', 'Learn new', 'new items: words and kanji most common first, grammar in course order'],
  ]],
  ['Study (learn and look things up)', [
    ['/kana', 'Kana', 'charts, look-alikes, speed drills'],
    ['/vocab', 'Vocabulary', 'every N5–N3 word with audio and examples'],
    ['/kanji', 'Kanji', 'readings, parts, look-alikes'],
    ['/grammar', 'Grammar', 'every point explained, with comparisons'],
    ['/anatomy', 'How sentences work', 'the mechanics, one short lesson at a time; any example sentence has a “Why?” breakdown'],
    ['/cheatsheets', 'Cheat sheets', 'one printable page per level'],
  ]],
  ['Practice (exam-style questions)', [
    ['/quiz', 'Quiz anything', 'replayable quizzes: kana rows, words, kanji, grammar, building sentences'],
    ['/practice/vocab', 'Vocab questions', 'all five 文字・語彙 question types'],
    ['/grammar/practice?l=3', 'Grammar quiz', '文法形式 and ★ ordering'],
    ['/practice/bunsho', 'Passage grammar', '文章の文法: blanks in a text'],
    ['/practice/reading', 'Reading', 'short, mid, long and notices, timed'],
    ['/practice/listening', 'Listening', 'every listening format, with audio'],
    ['/practice/mock', 'Mock tests', 'the full timed test, or a 20-minute mini'],
  ]],
  ['Tools', [
    ['/mistakes', 'Mistake notebook', 'every wrong answer and the traps you fall for'],
    ['/notes', 'Sticky notes', 'your own notes, pinned ones on Today'],
    ['/stats', 'Stats', 'your estimated N3 score from mock tests, retention, time and forecasts'],
    ['/trophies', 'Trophies & XP', 'your level, streak, trophies and how XP is earned; the ring on every page is today’s goal'],
    ['/settings', 'Settings', 'exam date, daily time, furigana, voice, sync between devices, word audio from your Anki decks, daily calendar reminders, XP and sounds'],
  ]],
];

function Numbers() {
  const { vocab, extraVocab, studyKanji } = useData();
  const v = (l: number) => vocab.filter((x) => x.l === l).length;
  const k = (l: number) => studyKanji.filter((x) => x.l === l).length;
  return (
    <div className="space-y-4">
      <Card title="How much you need (cumulative)">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr><th className="py-1">Level</th><th>Kanji (commonly cited)</th><th>Vocab (commonly cited)</th><th>Kanji in this app</th><th>Words in this app</th><th>Study hours (rough)</th></tr></thead>
            <tbody>
              <tr className="border-t border-line"><td className="py-1.5 font-semibold">N5</td><td>~100</td><td>~800</td><td>{k(5)}</td><td>{v(5)}</td><td>~300–450</td></tr>
              <tr className="border-t border-line"><td className="py-1.5 font-semibold">N4</td><td>~300</td><td>~1,500</td><td>{k(5) + k(4)}</td><td>{v(5) + v(4)}</td><td>~550–750</td></tr>
              <tr className="border-t border-line"><td className="py-1.5 font-semibold">N3</td><td>~650</td><td>~3,700</td><td>{k(5) + k(4) + k(3)}</td><td>{v(5) + v(4) + v(3)}</td><td>~900–1,100</td></tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">The JLPT has published no official lists since 2010. These lists (Jonathan Waller’s) are the de-facto standard. Real exams also use some words outside them, which is why reading practice and guessing from kanji matter. In the official 2018 N3 sample paper, 8 of the 35 vocabulary questions tested words these lists file under N2 or higher (出張, 余る, 曲げる…).{extraVocab.length > 0 && <> The optional <Link className="text-accent underline" to="/vocab?l=extra">N3+ extra set</Link> holds the {extraVocab.length} most common of those N2 words. It stays out of your daily minimum.</>}</p>
      </Card>
      <Card title="What that means in 3 weeks">
        <P>If the N3 layer (~{v(3)} words, {k(3)} kanji) were entirely new, you’d need about {Math.ceil(v(3) / 18)} words and {Math.ceil(k(3) / 18)} kanji a day over 18 learning days. That’s a lot, so the app helps you in three ways:</P>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>The sweep removes what you already know from the quota, and you probably know a good chunk of N3 already.</li>
          <li>New items are ordered by frequency, so the most testable ones come first.</li>
          <li>Kanji are learned mainly through words. The exam tests kanji inside words, never on their own, and one word card trains both.</li>
        </ul>
        <P>Points on the exam come from three equal sections (vocab+grammar / reading / listening). You need 19/60 in each AND 95/180 overall. So the plan never sacrifices grammar or listening for more vocab.</P>
      </Card>
    </div>
  );
}

function Format() {
  return (
    <div className="space-y-4">
      {([3, 4, 5] as const).map((l) => {
        const sh = SHEETS[l];
        const total = sh.format.reduce((a, r) => a + Number(r[1].replace(/\D/g, '')), 0);
        return (
          <Card key={l} title={`N${l}: ${total} minutes`}>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted"><th className="py-1 pr-3 font-normal">Section</th><th className="pr-3 font-normal">Time</th><th className="pr-3 font-normal">Questions</th><th className="font-normal">Question types</th></tr></thead>
                <tbody>{sh.format.map((r) => <tr key={r[0]} className="border-t border-line"><td className="jp whitespace-nowrap py-1.5 pr-3 font-medium">{r[0]}</td><td className="whitespace-nowrap pr-3">{r[1]}</td><td className="pr-3">{r[2]}</td><td className="text-muted">{r[3]}</td></tr>)}</tbody>
              </table>
            </div>
            <p className="mt-2 text-sm font-medium">{sh.pass}</p>
          </Card>
        );
      })}
      <p className="text-xs text-muted">Question counts follow jlpt.jp and match recent papers (checked against the July 2026 N3 test). The JLPT reports scaled scores, so the same number of right answers can be worth a few points more or less on a different paper.</p>
      <Card title="What each vocab question type really tests">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li><b>漢字読み:</b> wrong answers differ by voicing (かんけい/がんけい), long vowels (しょうかい/しょかい), small っ/ゃ, and on vs kun. Typing readings trains exactly this.</li>
          <li><b>表記:</b> wrong answers are look-alike kanji (待/持/特) or kanji with the same reading (暑い/熱い/厚い). Study the look-alike panels.</li>
          <li><b>文脈規定:</b> collocations: which verb goes with which noun (電話を<b>かける</b>, 傘を<b>さす</b>). Example sentences matter more than definitions.</li>
          <li><b>言い換え:</b> synonyms and paraphrases (たまに ≈ ときどき).</li>
          <li><b>用法:</b> pick the sentence where the word is used naturally. You need real usage, not just meaning.</li>
        </ul>
      </Card>
    </div>
  );
}

function Memory() {
  const tips: [string, string][] = [
    ['Active recall beats re-reading', 'Testing yourself is what builds memory; looking at a list doesn’t. Always try to answer before revealing, even if you’re unsure. The struggle is the learning.'],
    ['Spaced repetition', 'Each card returns just before you would forget it, and intervals grow each time you remember. Here the intervals are capped at your exam date, so nothing is scheduled after the exam.'],
    ['Make a memory hook (keyword method)', 'Link the sound to the meaning with a vivid image: 机 つくえ “tsu-ku-e: two cooks eat at a desk.” Your own silly or emotional hooks beat any list. Write them in the “memory hook” box.'],
    ['Learn sound families', 'Most kanji are “meaning part + sound part”. 青 (セイ) → 清 晴 精 静 請 are mostly セイ. Learn the family and you can guess readings you’ve never studied, which is gold for 漢字読み.'],
    ['Learn words in sentences', 'Collocations (which words go together) are what 文脈規定 and 用法 test. Read every example sentence out loud once.'],
    ['Minimal pairs for listening', 'Drill pairs that differ by one sound: おばさん/おばあさん, きて/きって, びょういん/びよういん. The kana module’s listening drill and the yōon/sokuon rules cover these.'],
    ['Shadowing', 'Play a sentence and repeat it at the same time, matching rhythm and pitch. It trains listening speed and grammar chunks together.'],
    ['Interleave', 'Mixing vocab, kanji and grammar in one session feels harder but gives better long-term memory and better transfer to exam questions.'],
    ['Sleep is part of the plan', 'Memory consolidates during sleep. A 6-hour session plus a short night is worse than 5 hours plus 8 hours of sleep. Don’t cut sleep in the final week.'],
    ['Leeches', 'Cards you keep failing (6+ lapses) need a new approach, not more reps: write a hook, compare the look-alikes, and read three sentences that use it.'],
  ];
  return <div className="grid gap-4 md:grid-cols-2">{tips.map(([t, b]) => <Card key={t} title={t}><P>{b}</P></Card>)}</div>;
}

const BUDGET: [string, string, string][] = [
  ['言語知識（文字・語彙）30 min', '漢字読み + 表記 (14): ~20 s each · 文脈規定 (11): ~40 s · 言い換え (5): ~40 s · 用法 (5): ~1 min', '≈ 21 min, leaving ~9 min to go back over marked ones'],
  ['文法・読解 70 min: grammar', '文法形式 (13): ~30 s · ★ order (5): ~1 min · 文章の文法 (4): ~4 min for the text', '≈ 15 min. Start reading by minute 15–20'],
  ['文法・読解 70 min: reading', '短文 ×4: ~3 min each · 中文 ×2: ~7 min each · 長文: ~12 min · 情報検索: ~7 min', '≈ 45 min, leaving ~10 min spare'],
  ['聴解 40 min', 'The recordings set the pace. Use every pause to read the next options', 'Answer, then let it go'],
];

function Strategy() {
  return (
    <div className="space-y-4">
      <Card title="N3 time budget">
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-sm">
            <tbody>{BUDGET.map(([a, b, c]) => <tr key={a} className="border-b border-line align-top last:border-0"><td className="jp py-2 pr-3 font-medium">{a}</td><td className="py-2 pr-3">{b}</td><td className="py-2 text-muted">{c}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">N4 and N5 have the same shape with less text: keep vocab under ~45 s a question and start reading with at least half of the grammar-and-reading time left.</p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="The rules that are worth points">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li><b>Never leave a blank.</b> Wrong answers cost nothing; a guess among four is a 25% chance, among two a 50% chance.</li>
            <li><b>Each section has a 19-point floor.</b> A great total still fails with one weak section, so don’t give up on any of them.</li>
            <li>Stuck after about a minute? Pick your best guess, mark it, move on, come back at the end.</li>
            <li>In reading, a passage worth 3–4 questions deserves more time than a 1-question one.</li>
          </ul>
        </Card>
        <Card title="★ sentence-order questions">
          <P>Don’t try to build the whole sentence. Find the pieces that must connect (a noun + its particle, a verb form + the grammar it needs, a modifier + its noun), then fit the chunks in. Only the ★ slot is scored, so check what lands there.</P>
        </Card>
        <Card title="Listening">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Read the printed options in every pause before the recording starts.</li>
            <li>課題理解: plans change. The answer is the final decision (じゃあ / それなら / 〜にします), often what to do <b>first</b>.</li>
            <li>ポイント理解: the question tells you what to listen for (a reason, a feeling). The other options are mentioned too, just not as the answer.</li>
            <li>概要理解: listen for the speaker’s overall opinion near the end, after でも / つまり / ですから.</li>
            <li>即時応答 is fast. Decide what kind of line it is (question, request, apology, complaint) before the replies start, answer at once, then forget it.</li>
            <li>Missed one? Let it go immediately. Dwelling on it costs you the next two.</li>
          </ul>
        </Card>
        <Card title="Reading">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Read the question first, then the passage.</li>
            <li>The answer is paraphrased, not copied. An option that repeats words from the text is often a trap.</li>
            <li>An option can be true in real life and still be wrong: only what the passage says counts.</li>
            <li>情報検索 (notices, tables): note the conditions in the question (day, age, price) and scan only the matching rows.</li>
            <li>The writer’s point usually follows しかし / つまり / 結局, or ends with 〜と思う, 〜のではないだろうか, 〜べきだ.</li>
          </ul>
        </Card>
        <Card title="The last week">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>One full mock a day, at the same time of day as your real test if you can (the start time is on your test voucher).</li>
            <li>No new material in the last 2–3 days. Go over mistakes, pinned notes and the N3 <Link className="text-accent underline" to="/cheatsheets/3">cheat sheet</Link>.</li>
            <li>Check the venue and the route; plan to arrive 30 minutes early.</li>
            <li>Sleep. Memory consolidates overnight, and a tired brain loses easy listening points.</li>
          </ul>
        </Card>
        <Card title="On the day">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Bring: test voucher (受験票) with photo, photo ID, HB pencils, eraser, a watch (phones must be off).</li>
            <li>Eat beforehand and take water and a snack for the breaks.</li>
            <li>Fill in the answer sheet as you go, and check the question number matches the row.</li>
            <li>Between sections, don’t talk about answers. Reset for the next one.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Keys() {
  const rows: [string, string][] = [
    ['Ctrl K or /', 'Search everything'], ['N', 'New sticky note (attaches to the item on screen)'], ['Space / Enter', 'Reveal answer · then grade Good'],
    ['1 2 3 4', 'Again / Hard / Good / Easy · in questions and mocks: choose that option (the numbers are on the buttons)'],
    ['Enter / Space / →', 'Next question, once you’ve answered'], ['R', 'Play the sound again (words, kana, listening questions, listening: from the start)'],
    ['Esc', 'I don’t know: show the answer (typed answers, review questions) · sentence building: clear'],
    ['1–9, 0', 'Sentence building: place that piece · Backspace takes the last one back · O = my order also works'],
    ['1 2 3 (results)', 'Replay the misses / replay all / new questions'],
    ['1–4 in passages', 'Reading, 文章の文法 and mock passages: answers the next unanswered question · Enter checks'],
    ['Tab', 'Move between any buttons; Enter or Space presses the one with the red ring'],
    ['← / →', 'Mock test: previous / next question · lessons: back / next'], ['→ / K', 'Knowledge check: know it'], ['← / D', 'Knowledge check: don’t know'], ['Z', 'Knowledge check: undo'],
  ];
  return <Card><table className="w-full text-sm"><tbody>{rows.map(([k, d]) => <tr key={k} className="border-b border-line last:border-0"><td className="py-2 pr-4"><Kbd>{k}</Kbd></td><td>{d}</td></tr>)}</tbody></table></Card>;
}
