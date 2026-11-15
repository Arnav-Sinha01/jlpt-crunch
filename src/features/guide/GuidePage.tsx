import { useState, type ReactNode } from 'react';
import { useData } from '../../data/store';
import { Card, Kbd, PageTitle, Segmented } from '../../components/ui';

type Tab = 'start' | 'numbers' | 'format' | 'memory' | 'strategy' | 'keys';

export function GuidePage() {
  const [tab, setTab] = useState<Tab>('start');
  return (
    <div className="space-y-4">
      <PageTitle sub="How to use this app, how much you need, how the exam works, and how to remember things faster.">Guide & strategy</PageTitle>
      <Segmented value={tab} onChange={setTab} options={[
        { value: 'start', label: 'Start here' }, { value: 'numbers', label: 'The numbers' }, { value: 'format', label: 'Exam format' },
        { value: 'memory', label: 'Memory techniques' }, { value: 'strategy', label: 'Exam-day strategy' }, { value: 'keys', label: 'Shortcuts' },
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
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="The daily loop">
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li><b>Reviews first.</b> Clear everything due. New items stay locked until you do (you can change this in Settings).</li>
          <li><b>New items to the minimum.</b> The Today page shows each track’s minimum. It’s calculated so you finish everything by the cutoff day, and it re-balances every day based on what you actually did. Falling behind spreads the gap across the remaining days; getting ahead lowers future quotas.</li>
          <li><b>One practice block</b> (from Phase 2/3): grammar quiz, reading or listening.</li>
          <li><b>Notes.</b> Anything confusing gets a sticky note (<Kbd>N</Kbd>). Review pinned notes on the Today page.</li>
        </ol>
      </Card>
      <Card title="Day 1: calibrate">
        <P>Do the <b>knowledge check</b> (Today → Start here) in this order: hiragana → katakana → N5 vocab and kanji → N4 → N3. You passed N4, so most N5/N4 items will be “known”. That takes them out of your new-item quota without skipping them: every known item still gets spaced verification reviews and appears in quizzes and mock tests. Be strict with yourself. Only press “know” if the reading AND meaning come instantly.</P>
        <P>Spot-checks pop up every few answers. If you miss one, the item flips back to “don’t know”. Your spot-check accuracy tells you how well you judge your own knowledge.</P>
      </Card>
      <Card title="The 21-day shape">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li><b>Learn phase (to the cutoff day):</b> new vocab, kanji and grammar every day, plus reviews and short practice.</li>
          <li><b>Consolidate (the last 2–3 days before the eve):</b> no new items. A full mock test daily, mistake notebook, leeches, and weak-spot drills.</li>
          <li><b>Taper (day before):</b> light review, read the exam strategy, sleep early.</li>
        </ul>
      </Card>
      <Card title="Card types">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li><b>Vocab:</b> see the word, type the reading (romaji turns into kana), check, then grade how well you knew the meaning. Words usually written in kana are tested on meaning only.</li>
          <li><b>Kanji:</b> recall the meaning and one reading, then self-grade. Kanji pages show sound families and look-alikes, which are your best weapons for 漢字読み and 表記.</li>
          <li><b>Kana:</b> type romaji; it’s graded automatically.</li>
          <li><b>Grades:</b> Again = didn’t know · Hard = knew it, slowly · Good = knew it · Easy = instant. Be honest: “Good” on a guess wastes a review later.</li>
        </ul>
      </Card>
    </div>
  );
}

function Numbers() {
  const { vocab, studyKanji } = useData();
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
        <p className="mt-3 text-xs text-muted">The JLPT has published no official lists since 2010. These lists (Jonathan Waller’s) are the de-facto standard. Real exams also use some words outside them, which is why reading practice and guessing from kanji matter.</p>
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
      <Card title="N3: 140 minutes, 3 scored sections (0–60 each)">
        <div className="grid gap-4 md:grid-cols-3">
          <div><div className="font-semibold">言語知識 文字・語彙 · 30 min</div><ul className="mt-1 list-disc pl-5 text-sm">
            <li>漢字読み kanji reading (~8)</li><li>表記 writing in kanji (~6)</li><li>文脈規定 word in context (~11)</li><li>言い換え類義 paraphrase (~5)</li><li>用法 usage (~5)</li></ul></div>
          <div><div className="font-semibold">言語知識 文法・読解 · 70 min</div><ul className="mt-1 list-disc pl-5 text-sm">
            <li>文法形式の判断 choose the grammar (~13)</li><li>文の組み立て ★ sentence order (~5)</li><li>文章の文法 grammar in a passage (~5)</li><li>内容理解 short (~4), mid (~6), long (~4) passages</li><li>情報検索 information search (~2)</li></ul></div>
          <div><div className="font-semibold">聴解 listening · 40 min</div><ul className="mt-1 list-disc pl-5 text-sm">
            <li>課題理解 task-based (~6)</li><li>ポイント理解 key points (~6)</li><li>概要理解 overall gist (~3)</li><li>発話表現 what do you say? (~4)</li><li>即時応答 quick response (~9)</li></ul></div>
        </div>
        <p className="mt-3 text-sm">Scoring: language knowledge (vocab + grammar) 0–60, reading 0–60, listening 0–60. <b>Pass = 95/180 overall AND at least 19 in every section.</b> Question counts are approximate, from the official samples.</p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="N4: 115 minutes">
          <P>Vocabulary 25 min · Grammar & Reading 55 min · Listening 35 min. Scored as language knowledge + reading together (0–120) and listening (0–60). Pass 90/180, with minimums of 38 and 19. Similar question types to N3 without 概要理解, with shorter passages.</P>
        </Card>
        <Card title="N5: 90 minutes">
          <P>Vocabulary 20 min · Grammar & Reading 40 min · Listening 30 min. Scored as language knowledge + reading (0–120) and listening (0–60). Pass 80/180, with minimums of 38 and 19.</P>
        </Card>
      </div>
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

function Strategy() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Time management">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Vocab (30 min, ~35 questions): under 1 minute each. Don’t get stuck; mark a guess and move on.</li>
          <li>Grammar & reading (70 min): do grammar in ~20 min, leaving ~50 for reading. Long passages first is a trap. Go in order but watch the clock.</li>
          <li>Wrong answers cost nothing. <b>Never leave a blank.</b></li>
        </ul>
      </Card>
      <Card title="★ sentence-order questions">
        <P>Don’t try to build the whole sentence. Find the pairs that must connect (a noun + its particle, a verb form + the grammar it needs, a modifier + its noun), then fit the chunks into the blanks. Only the ★ position is scored, so double-check what lands there.</P>
      </Card>
      <Card title="Listening">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Read the answer choices during the pause before each question plays.</li>
          <li>課題理解: listen for what the person does <b>first</b> or <b>next</b>. Plans change mid-conversation, so the final decision is what counts.</li>
          <li>即時応答 is fast and has no pictures. Decide instantly, then forget it and focus on the next one.</li>
          <li>Recover from a missed question at once. Dwelling on it costs you the next two.</li>
        </ul>
      </Card>
      <Card title="Reading">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Read the question first, then the passage.</li>
          <li>The answer is usually paraphrased, not copied. Matching words in a choice is often a trap.</li>
          <li>情報検索 (notices, tables): scan for the conditions in the question (day, price, age) and ignore everything else.</li>
          <li>Watch for しかし／つまり／ところが: the writer’s point usually follows them.</li>
        </ul>
      </Card>
      <Card title="Last week checklist">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Test voucher (受験票) with photo, pencils (HB), eraser, analog watch, ID.</li>
          <li>Check the venue and route; arrive 30 minutes early.</li>
          <li>Do one full mock at the real exam time of day.</li>
          <li>No new material in the final 2–3 days. Review mistakes and pinned notes.</li>
        </ul>
      </Card>
    </div>
  );
}

function Keys() {
  const rows: [string, string][] = [
    ['Ctrl K or /', 'Search everything'], ['N', 'New sticky note (attaches to the item on screen)'], ['Space / Enter', 'Reveal answer · then grade Good'],
    ['1 2 3 4', 'Again / Hard / Good / Easy'], ['R', 'Replay word audio'], ['→ / K', 'Knowledge check: know it'], ['← / D', 'Knowledge check: don’t know'], ['Z', 'Knowledge check: undo'],
  ];
  return <Card><table className="w-full text-sm"><tbody>{rows.map(([k, d]) => <tr key={k} className="border-b border-line last:border-0"><td className="py-2 pr-4"><Kbd>{k}</Kbd></td><td>{d}</td></tr>)}</tbody></table></Card>;
}
