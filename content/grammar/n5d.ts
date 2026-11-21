import type { GSrc } from './_schema';

// N5 — part D: found missing when checking against the official 2018 sample papers (Nov 2026):
// the sentence-linking words that 文章の文法 asks for at every level.
export const points: GSrc[] = [
  {
    id: 'conjunctions', d: '(^|[。、「」])(そして|それから|でも|しかし|だから)、', t: 'S', p: 'そして・それから・でも・しかし・だから', m: 'linking two sentences: and / and then / but / so',
    f: [
      'Sentence。そして、sentence: and (adds one more point)',
      'Sentence。それから、sentence: and then (the next thing in time)',
      'Sentence。でも、sentence: but (spoken) · しかし: but (written, formal)',
      'Sentence。だから、sentence: so / that’s why (polite: ですから)',
    ],
    x: 'Japanese often joins two short sentences with a linking word at the start of the second one. These five are the first ones to know: そして adds another point, それから adds the next event in time, でも and しかし turn to the opposite, and だから gives the result. The passage-grammar section (文章の文法) asks for exactly this choice at every level, from N5 to N3: read the sentences on both sides of the blank and ask whether the second one adds more, comes next, goes the other way, or is a result.',
    h: 'Four road signs: ➕ そして (more), ➡ それから (next), ↩ でも / しかし (U-turn), ∴ だから (therefore).',
    n: 'でも is everyday speech; しかし is written or formal. ですから is the polite だから. More linking words come later: それに and それで (N4), そのうえ, つまり, すると, ところが (N3).',
    e: [
      ['{朝|あさ}ご{飯|はん}を{食|た}べました。それから、{学校|がっこう}へ{行|い}きました。', 'I ate breakfast. Then I went to school.'],
      ['この{店|みせ}は{安|やす}いです。そして、おいしいです。', 'This shop is cheap. And it’s tasty.'],
      ['{日本語|にほんご}は{難|むずか}しいです。でも、おもしろいです。', 'Japanese is difficult. But it’s interesting.'],
      ['{雨|あめ}が{降|ふ}っています。だから、{今日|きょう}は{出|で}かけません。', 'It’s raining. So I’m not going out today.'],
      ['{駅|えき}まで{走|はし}りました。しかし、{電車|でんしゃ}はもう{出|で}ていました。', 'I ran to the station. However, the train had already left.'],
    ],
    mis: [
      'でも at the start of a sentence is “but”. N + でも (お茶でも) is a different pattern: “… or something” (N4).',
      '×雨だ。から、… — から ends the reason inside one sentence (雨だから、…); だから starts the next sentence.',
    ],
    cmp: [
      ['〜が / 〜けど', 'が and けど join two clauses inside one sentence (高いですが、おいしいです). でも and しかし start a new sentence.'],
      ['〜から vs だから', '〜から closes the reason clause (雨だから、行きません). だから opens the next sentence (雨です。だから、行きません).'],
    ],
    q: [
      ['このかばんは{高|たか}いです。＿＿、とても{軽|かる}いです。', ['でも', 'だから', 'それから', 'そして'], 0, 'Expensive, and on the other hand light: the opposite way → でも.'],
      ['{熱|ねつ}があります。＿＿、{今日|きょう}は{学校|がっこう}を{休|やす}みます。', ['だから', 'でも', 'しかし', 'それから'], 0, 'A fever → the result is staying home → だから.'],
      ['{顔|かお}を{洗|あら}いました。＿＿、{歯|は}をみがきました。', ['それから', 'でも', 'だから', 'しかし'], 0, 'The next thing done, in time order → それから.'],
      ['★', 'きのうは{雨|あめ}でした。', ['だから', 'どこ', 'へも', '{行|い}き'], 'ませんでした。', 1, 'It rained yesterday. So I didn’t go anywhere.'],
    ],
  },
];
