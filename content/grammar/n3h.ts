import type { GSrc } from './_schema';

// N3 — part H: found missing when checking against the official 2018 sample papers and the common N3 lists
// (Nov 2026): には (purpose), こと。 (written rules, common in 情報検索 notices), V-stem + 上げる.
export const points: GSrc[] = [
  {
    id: 'niwa-purpose', d: '^(?!.*(あいつ|こいつ|そいつ|言う|いう)には).*([るくすむぶぐう]|[持待勝立打育]つ)には、', t: 'A', p: 'V-る + には', m: 'to (do) …, you need / it takes / it’s best …',
    f: [
      'V-dictionary + には + what the goal takes: 必要だ / 〜なければならない / 〜たほうがいい / かかる / 便利だ / 大切だ',
      'N + には: for (someone): この本は子どもには難しい',
    ],
    x: 'には after a dictionary-form verb sets a goal, and the rest of the sentence says what that goal takes or how well something serves it: 駅に行くには、バスが便利です (“to get to the station, the bus is convenient”). Unlike ために, the second half is usually a judgement, a condition or a requirement, not your own action. After a noun, には means “for (someone)”: このくつは私には大きい (“these shoes are big for me”).',
    h: 'A signpost: “To the station (行くには) →”, and then the directions.',
    e: [
      ['{駅|えき}に{行|い}くには、このバスが{便利|べんり}です。', 'To get to the station, this bus is convenient.'],
      ['N3に{合格|ごうかく}するには、{毎日|まいにち}の{勉強|べんきょう}が{必要|ひつよう}だ。', 'To pass N3, you need to study every day.'],
      ['この{仕事|しごと}を{終|お}えるには、あと{三日|みっか}かかります。', 'It will take three more days to finish this job.'],
      ['{健康|けんこう}でいるには、よく{寝|ね}ることが{大切|たいせつ}です。', 'To stay healthy, sleeping well is important.'],
      ['この{本|ほん}は{子|こ}どもには{難|むずか}しすぎる。', 'This book is too difficult for children.'],
    ],
    mis: ['×行ったには — には needs the dictionary form, because the goal hasn’t been reached yet.'],
    cmp: [
      ['〜ために', 'ために + your own action toward a goal (合格するために毎日勉強する). には + what the goal needs, or how good something is for it (合格するには毎日の勉強が必要だ).'],
      ['〜のに (使うのに便利)', 'のに works the same way, but only with a few words: 使う, 便利, 必要, かかる, いい. には is wider.'],
    ],
    q: [
      ['{新|あたら}しいパソコンを{買|か}う＿＿、もっとお{金|かね}をためなければならない。', ['には', 'ので', 'のに', 'ながら'], 0, 'A goal, then what it takes → には.'],
      ['{日本|にほん}の{会社|かいしゃ}で{働|はたら}く＿＿、{敬語|けいご}ができたほうがいい。', ['には', 'から', 'ように', 'ところ'], 0, 'The second half is advice about what the goal needs → には.'],
      ['この{料理|りょうり}は{辛|から}くて、{私|わたし}＿＿{食|た}べられない。', ['には', 'では', 'とは', 'へは'], 0, 'N + には = for (someone).'],
      ['★', '{空港|くうこう}', ['まで', '{行|い}く', 'には', '{電車|でんしゃ}'], 'がいちばん{速|はや}い。', 2, 'To get to the airport, the train is fastest.'],
    ],
  },
  {
    id: 'koto-instruction', d: '^(?!.*(趣味|夢|目標|好き|楽しみ|大切|大事|問題|一番|ことは|のは|とは|いうこと|ですこと|ますこと)).*(ない|[るすくつむぐぶう])こと。$', t: 'A', p: 'V-る / V-ない + こと(。)', m: '(written rule) do … / do not …',
    f: [
      'V-dictionary + こと。: must do (a rule)',
      'V-ない + こと。: must not do',
      'Ends a sentence in notices, rules, forms, instructions and teachers’ notes',
    ],
    x: 'In notices, school rules, application forms and exam instructions, a sentence often ends in こと instead of a verb: 必ず名前を書くこと (“Write your name without fail”), ここでたばこを吸わないこと (“No smoking here”). It is a rule or an order, written in a short, impersonal style with no です・ます. The 情報検索 reading questions (notices, flyers, rules) are full of these, so when a sentence ends in 〜こと。, read it as “must” or “must not”.',
    h: 'こと。 at the end = a rule pinned to the noticeboard: short, strict, no です・ます.',
    e: [
      ['{提出|ていしゅつ}は{金曜日|きんようび}までにすること。', 'Submit by Friday.'],
      ['{図書館|としょかん}の{中|なか}では{大|おお}きな{声|こえ}で{話|はな}さないこと。', 'Don’t talk loudly inside the library.'],
      ['{申込書|もうしこみしょ}には{必|かなら}ず{写真|しゃしん}を{貼|は}ること。', 'Be sure to attach a photo to the application form.'],
      ['{使|つか}った{道具|どうぐ}は{元|もと}の{場所|ばしょ}に{戻|もど}すこと。', 'Put the tools you used back where they were.'],
      ['{試験中|しけんちゅう}は{携帯電話|けいたいでんわ}の{電源|でんげん}を{切|き}っておくこと。', 'Keep your mobile phone switched off during the exam.'],
    ],
    cmp: [
      ['〜ことだ (advice)', 'ことだ is advice from a person: 毎日練習することだ (“you should practise every day”). A bare こと。 is a written rule.'],
      ['〜なさい / 〜てください', 'Spoken or polite requests. こと。 is the written-rule version.'],
    ],
    q: [
      ['〈{教室|きょうしつ}のルール〉{授業中|じゅぎょうちゅう}は{物|もの}を{食|た}べない＿＿。', ['こと', 'もの', 'わけ', 'はず'], 0, 'A written rule → こと.'],
      ['〈お{知|し}らせ〉ごみは{朝|あさ}{八時|はちじ}までに{出|だ}す＿＿。', ['こと', 'ものだ', 'ところ', 'ばかり'], 0],
      ['〈{注意|ちゅうい}〉この{部屋|へや}を{出|で}るときは、{必|かなら}ず{電気|でんき}を＿＿こと。', ['{消|け}す', '{消|け}した', '{消|け}して', '{消|け}そう'], 0, 'こと。 rules take the dictionary form (or ない).'],
      ['★', '〈{注意|ちゅうい}〉この{部屋|へや}を', ['{出|で}る', 'ときは', '{電気|でんき}を', '{消|け}す'], 'こと。', 3, 'Notice: switch off the light when you leave this room.'],
    ],
  },
  {
    id: 'ageru-finish', d: '(書き|作り|仕|でき|出来|焼き|育て|まとめ|磨き|鍛え|編み|縫い|塗り|調べ|染め|炊き)(上げ|上が|あげ|あが)', t: 'B', p: 'V-stem + 上げる / 上がる', m: 'finish (making / doing) completely; (something) is done',
    f: [
      'V-stem + 上げる (transitive): finish making or doing something, usually with effort: 書き上げる, 作り上げる, 育て上げる',
      'V-stem + 上がる (intransitive): the thing itself is finished: でき上がる, 焼き上がる',
      '仕上げる / 仕上がる: to finish (a piece of work) off',
    ],
    x: 'Added to a verb stem, 上げる means you carried the action all the way up to the finish, usually with effort: レポートを書き上げた (“I finished writing the report”). The intransitive 上がる says the thing itself is done: パンが焼き上がった (“the bread has finished baking”). Compare 〜終わる, which only says the action stopped; 上げる adds “completed, and the result is ready”.',
    h: 'Carrying the work up the last step of a staircase: 上げる = it’s done and sitting at the top.',
    e: [
      ['{徹夜|てつや}して、レポートを{書|か}き{上|あ}げた。', 'I stayed up all night and finished writing the report.'],
      ['パンが{焼|や}き{上|あ}がったら、{少|すこ}し{冷|さ}ましてください。', 'When the bread has finished baking, let it cool a little.'],
      ['{料理|りょうり}ができ{上|あ}がりましたよ。さあ、{食|た}べましょう。', 'The meal is ready. Come on, let’s eat.'],
      ['{母|はは}は{一人|ひとり}で{三人|さんにん}の{子|こ}どもを{育|そだ}て{上|あ}げた。', 'My mother raised three children on her own.'],
      ['{明日|あした}までにこの{仕事|しごと}を{仕上|しあ}げなければならない。', 'I have to finish this work by tomorrow.'],
    ],
    cmp: [
      ['V-stem + 終わる', '終わる just ends the action (読み終わる). 上げる means a product is finished (書き上げる a report, 作り上げる a system).'],
      ['V-stem + 切る', '切る = do all of it, to the end (食べ切る). 上げる = finish making something.'],
    ],
    q: [
      ['{三年|さんねん}かけて、{一冊|いっさつ}の{小説|しょうせつ}を{書|か}き＿＿。', ['{上|あ}げた', '{出|だ}した', 'かけた', '{込|こ}んだ'], 0, 'A whole novel, finished → 書き上げた.'],
      ['ケーキが{焼|や}き＿＿まで、あと{十分|じゅっぷん}ぐらいです。', ['{上|あ}がる', '{上|あ}げる', '{出|だ}す', '{直|なお}す'], 0, 'The cake itself gets done (intransitive) → 上がる.'],
      ['★', 'みんなで', ['{協力|きょうりょく}して', 'この', '{作品|さくひん}を', '{作|つく}り{上|あ}げた'], 'んです。', 3, 'We all worked together and finished making this piece.'],
    ],
  },
];
