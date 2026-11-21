import type { GSrc } from './_schema';

// N4 — part F: found missing when checking against the official 2018 sample papers and the common N4 lists
// (Nov 2026): なかなか〜ない (in both the N4 and N3 samples), and で／から作る.
export const points: GSrc[] = [
  {
    id: 'nakanaka-nai', d: 'なかなか', t: 'A', p: 'なかなか + negative', m: 'not easily; (it) just won’t … · (with a positive word) quite, pretty',
    f: [
      'なかなか + V-ない / V-ません: it just won’t …; not easily, even though you try or wait',
      'なかなか + V-potential-ない: can’t manage to … (なかなか覚えられない)',
      'なかなか + positive adjective: quite / pretty (better than expected): なかなかおいしい',
    ],
    x: 'With a negative verb, なかなか says something is taking longer or is harder than you expected, even though you are trying or waiting: バスがなかなか来ない = “the bus just won’t come”. With a positive word it is praise with a little surprise: なかなか上手ですね = “you’re pretty good!”. Both the N4 and the N3 official sample papers test the negative use, so learn なかなか together with the ない at the end of the sentence.',
    h: '“Na-ka-na-ka…” sounds like tapping your foot while you wait: なかなか来ない.',
    n: 'なかなか〜ない is about effort or waiting. For a flat “not at all”, use ぜんぜん〜ない; for “finally (after waiting)”, use やっと.',
    e: [
      ['バスがなかなか{来|こ}ないので、タクシーで{行|い}きました。', 'The bus just wouldn’t come, so I went by taxi.'],
      ['{漢字|かんじ}がなかなか{覚|おぼ}えられません。', 'I just can’t seem to memorise kanji.'],
      ['{夜|よる}、なかなか{眠|ねむ}れなかった。', 'I couldn’t get to sleep for a long time last night.'],
      ['{風邪|かぜ}がなかなか{治|なお}らない。', 'My cold just won’t go away.'],
      ['この{店|みせ}のラーメンはなかなかおいしいですね。', 'The ramen at this shop is pretty good, isn’t it?'],
    ],
    mis: ['×バスがなかなか来た — for “finally came” (positive, past), use やっと: バスがやっと来た.'],
    cmp: [
      ['ぜんぜん〜ない', 'ぜんぜん = not at all (zero). なかなか〜ない = not yet / not easily, despite trying or waiting.'],
      ['やっと', 'やっと = finally, after waiting. It is often the happy end of a なかなか〜ない story: なかなか来なかったバスが、やっと来た.'],
      ['とても', 'とても + positive is a plain “very”. なかなか + positive adds “more than I expected”.'],
    ],
    q: [
      ['{今朝|けさ}は{電車|でんしゃ}が＿＿{来|こ}なかったので、{学校|がっこう}に{遅|おく}れました。', ['なかなか', 'やっと', 'きっと', 'もうすぐ'], 0, 'A negative verb and a long wait → なかなか.'],
      ['{日本語|にほんご}の{発音|はつおん}は＿＿{上手|じょうず}になりません。', ['なかなか', 'とても', 'たくさん', 'だんだん'], 0],
      ['{三十分|さんじゅっぷん}{待|ま}って、＿＿バスが{来|き}ました。', ['やっと', 'なかなか', 'まだ', 'あまり'], 0, 'It finally came (positive, past) → やっと.'],
      ['★', 'この{問題|もんだい}は', ['{難|むずか}しくて', 'なかなか', '{答|こた}え', 'が'], '{出|で}ません。', 1, 'This problem is hard, and I just can’t find the answer.'],
    ],
  },
  {
    id: 'kara-de-tsukuru', d: '((木|紙|石|鉄|布|竹|革|ガラス|プラスチック|何)で|(米|ぶどう|牛乳|大豆|小麦|豆|石油|何)から)(作|つく|でき|出来)', t: 'A', p: 'N で / N から + 作る・できている', m: 'made of (you can still see it) / made from (it changed)',
    f: [
      'Material you can still see + で作る / でできている: 木で作った机',
      'Raw material that has changed + から作る / からできている: 米から作るお酒',
      'Passive for products and facts: ワインはぶどうから作られる',
    ],
    x: 'Both mean “made with”, and the exam likes to make you choose. Use で when the material is still visible in the finished thing: a wooden desk is obviously wood. Use から when the material has been transformed so you can’t see it any more: sake is made from rice, but it is a liquid. The same rule works with できている (“is made of”) and the passive 作られる.',
    h: 'で = you can see it IN the thing; から = it came FROM somewhere and changed on the way.',
    e: [
      ['この{机|つくえ}は{木|き}で{作|つく}りました。', 'I made this desk out of wood.'],
      ['{日本酒|にほんしゅ}は{米|こめ}から{作|つく}ります。', 'Sake is made from rice.'],
      ['ワインはぶどうから{作|つく}られます。', 'Wine is made from grapes.'],
      ['この{人形|にんぎょう}は{紙|かみ}でできています。', 'This doll is made of paper.'],
      ['バターは{牛乳|ぎゅうにゅう}から{作|つく}られる。', 'Butter is made from milk.'],
    ],
    mis: ['×ワインはぶどうで作られます — the grapes are no longer visible in the wine, so から.'],
    cmp: [
      ['N で (means: バスで, ペンで)', 'The same で as “by bus / with a pen”: the material is the tool you build with.'],
      ['N から (from: 駅から)', 'The same から as “from the station”: the product started out as that material.'],
    ],
    q: [
      ['このいすはプラスチック＿＿{作|つく}られています。', ['で', 'から', 'に', 'を'], 0, 'You can still see the plastic → で.'],
      ['しょうゆは{大豆|だいず}＿＿{作|つく}ります。', ['から', 'で', 'に', 'と'], 0, 'The soybeans are transformed into a liquid → から.'],
      ['この{箱|はこ}は{古|ふる}い{紙|かみ}＿＿できています。', ['で', 'から', 'に', 'が'], 0, 'The box is visibly made of paper → で.'],
      ['★', 'この', ['{紙|かみ}', 'は', '{古|ふる}い{新聞|しんぶん}', 'から'], '{作|つく}られました。', 3, 'This paper was made from old newspapers.'],
    ],
  },
];
