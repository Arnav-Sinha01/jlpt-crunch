/**
 * One cheat sheet per level (N5, N4, N3): the test format, the tables you look things up in, the look-alike
 * patterns and the classic traps. Grammar lists come from the app's own grammar data (core points per level).
 * Japanese text uses {漢字|よみ} for readings.
 */
import type { Level } from '../../data/types';

export type CBlock =
  | { k: 'table'; title: string; note?: string; head: string[]; rows: string[][]; wide?: boolean }
  | { k: 'tips'; title: string; items: string[] }
  | { k: 'grammar'; title: string; tiers: ('S' | 'A')[]; note?: string };
export interface Sheet { l: Level; title: string; sub: string; format: string[][]; pass: string; blocks: CBlock[] }

const FORMAT_HEAD = ['Section', 'Time', 'Questions', 'What is in it'];

// ---------------------------------------------------------------- shared tables

const KOSOADO: CBlock = {
  k: 'table', title: 'こそあど', head: ['', 'こ (near me)', 'そ (near you)', 'あ (over there)', 'ど (which?)'],
  rows: [
    ['thing', 'これ', 'それ', 'あれ', 'どれ'],
    ['+ noun', 'この', 'その', 'あの', 'どの'],
    ['place', 'ここ', 'そこ', 'あそこ', 'どこ'],
    ['direction, polite', 'こちら', 'そちら', 'あちら', 'どちら'],
    ['kind of', 'こんな', 'そんな', 'あんな', 'どんな'],
    ['way', 'こう', 'そう', 'ああ', 'どう'],
  ],
  note: 'In a text, その / それ point back to something just written; あの is for something both people already know.',
};

const KEIGO_ROWS = [
  ['いる', 'いらっしゃる', 'おる'],
  ['{行|い}く・{来|く}る', 'いらっしゃる', '{参|まい}る（visit: {伺|うかが}う）'],
  ['{言|い}う', 'おっしゃる', '{申|もう}す・{申|もう}し{上|あ}げる'],
  ['{食|た}べる・{飲|の}む', '{召|め}し{上|あ}がる', 'いただく'],
  ['{見|み}る', 'ご{覧|らん}になる', '{拝見|はいけん}する'],
  ['する', 'なさる', 'いたす'],
  ['{知|し}っている', 'ご{存|ぞん}じだ', '{存|ぞん}じている'],
  ['{会|あ}う', 'お{会|あ}いになる', 'お{目|め}にかかる'],
  ['{聞|き}く (ask)', 'お{聞|き}きになる', '{伺|うかが}う'],
  ['くれる', 'くださる', '—'],
  ['もらう', '—', 'いただく'],
  ['あげる', '—', 'さしあげる'],
];
const KEIGO_NOTE = 'Any other verb: 尊敬 お + stem + になる（お{待|ま}ちになる）or the passive form（{書|か}かれる）· 謙譲 お + stem + する（お{持|も}ちします）, ご + noun + する（ご{案内|あんない}します）· request: お + stem + ください（お{待|ま}ちください）. 尊敬語 is for the other person’s actions, 謙譲語 for your own.';

// ---------------------------------------------------------------- N5

const N5: Sheet = {
  l: 5, title: 'N5', sub: 'The basics every later level is built on: particles, the three verb groups, adjectives, numbers and counters.',
  format: [
    ['言語知識（文字・語彙）', '20 min', '21', 'kanji reading 7 · writing 5 · context 6 · paraphrase 3'],
    ['言語知識（文法）・読解', '40 min', '22', 'grammar 9 + ★ order 4 + passage 4 · reading 2 + 2 + 1 notice'],
    ['聴解', '30 min', '24', 'task 7 · key point 6 · what to say 5 · quick reply 6'],
  ],
  pass: 'Pass: 80 / 180, with at least 38 / 120 in 言語知識・読解 and 19 / 60 in 聴解.',
  blocks: [
    {
      k: 'table', title: 'Particles', head: ['', 'Use', 'Example'], wide: true,
      rows: [
        ['は', 'topic: “as for …”', '{私|わたし}は {学生|がくせい}です。'],
        ['が', 'subject; after question words; with {好|す}き・{上手|じょうず}・ある・いる・わかる', 'だれが {来|き}ましたか。 / {犬|いぬ}が {好|す}きです。'],
        ['を', 'object; the place you walk through or leave', 'パンを {食|た}べる。 / {公園|こうえん}を {歩|ある}く。 / {家|いえ}を {出|で}る。'],
        ['に', 'time · destination · where something is · the person you meet or give to', '{7時|しちじ}に {起|お}きる。 / {学校|がっこう}に {行|い}く。 / {机|つくえ}の {上|うえ}に ある。 / {友|とも}だちに {会|あ}う。'],
        ['で', 'where an action happens · by means of', '{図書館|としょかん}で {読|よ}む。 / バスで {行|い}く。 / はしで {食|た}べる。'],
        ['へ', 'direction (read え)', '{日本|にほん}へ {行|い}きます。'],
        ['と', 'and (the full list) · with · quoting', '{父|ちち}と {母|はは} / {友|とも}だちと {話|はな}す / 「はい」と {言|い}う'],
        ['も', 'also, too (replaces は・が・を)', '{私|わたし}も {行|い}きます。'],
        ['の', 'of, ’s; links two nouns', '{私|わたし}の {本|ほん} / {日本語|にほんご}の {先生|せんせい}'],
        ['から・まで', 'from · until', '{9時|くじ}から {5時|ごじ}まで'],
        ['や', 'and (examples, not the full list)', 'りんごや バナナ など'],
        ['か', 'question · or', '{行|い}きますか。 / コーヒーか {紅茶|こうちゃ}'],
        ['より・ほう', 'comparing', '{兄|あに}は {私|わたし}より {高|たか}い。 / バスの ほうが {安|やす}い。'],
        ['ね・よ', 'ね: “isn’t it?” · よ: telling something new', 'いい {天気|てんき}ですね。 / {明日|あした}は {休|やす}みですよ。'],
      ],
    },
    {
      k: 'table', title: 'Verbs: the three groups', head: ['Group', 'Dictionary', 'ます', 'て', 'た', 'ない'],
      rows: [
        ['1', '{書|か}く', '{書|か}きます', '{書|か}いて', '{書|か}いた', '{書|か}かない'],
        ['1', '{泳|およ}ぐ', '{泳|およ}ぎます', '{泳|およ}いで', '{泳|およ}いだ', '{泳|およ}がない'],
        ['1', '{話|はな}す', '{話|はな}します', '{話|はな}して', '{話|はな}した', '{話|はな}さない'],
        ['1', '{待|ま}つ', '{待|ま}ちます', '{待|ま}って', '{待|ま}った', '{待|ま}たない'],
        ['1', '{買|か}う', '{買|か}います', '{買|か}って', '{買|か}った', '{買|か}わない'],
        ['1', '{帰|かえ}る', '{帰|かえ}ります', '{帰|かえ}って', '{帰|かえ}った', '{帰|かえ}らない'],
        ['1', '{飲|の}む', '{飲|の}みます', '{飲|の}んで', '{飲|の}んだ', '{飲|の}まない'],
        ['1', '{遊|あそ}ぶ', '{遊|あそ}びます', '{遊|あそ}んで', '{遊|あそ}んだ', '{遊|あそ}ばない'],
        ['1', '{死|し}ぬ', '{死|し}にます', '{死|し}んで', '{死|し}んだ', '{死|し}なない'],
        ['2', '{食|た}べる', '{食|た}べます', '{食|た}べて', '{食|た}べた', '{食|た}べない'],
        ['2', '{見|み}る', '{見|み}ます', '{見|み}て', '{見|み}た', '{見|み}ない'],
        ['3', 'する', 'します', 'して', 'した', 'しない'],
        ['3', '{来|く}る', '{来|き}ます', '{来|き}て', '{来|き}た', '{来|こ}ない'],
        ['!', '{行|い}く', '{行|い}きます', '{行|い}って', '{行|い}った', '{行|い}かない'],
        ['!', 'ある', 'あります', 'あって', 'あった', 'ない'],
      ],
      note: 'Group 1 て/た: う・つ・る → って · む・ぶ・ぬ → んで · く → いて · ぐ → いで · す → して. ない: う → わない ({買|か}わない). {帰|かえ}る, {入|はい}る, {走|はし}る, {知|し}る, {切|き}る end in -iru/-eru but are group 1 ({帰|かえ}って, {入|はい}って).',
    },
    {
      k: 'table', title: 'Adjectives and nouns', head: ['', 'い-adjective', 'な-adjective', 'noun'],
      rows: [
        ['now', '{高|たか}い', '{静|しず}かだ', '{学生|がくせい}だ'],
        ['not', '{高|たか}くない', '{静|しず}かじゃない', '{学生|がくせい}じゃない'],
        ['past', '{高|たか}かった', '{静|しず}かだった', '{学生|がくせい}だった'],
        ['past, not', '{高|たか}くなかった', '{静|しず}かじゃなかった', '{学生|がくせい}じゃなかった'],
        ['て (and)', '{高|たか}くて', '{静|しず}かで', '{学生|がくせい}で'],
        ['+ noun', '{高|たか}い {山|やま}', '{静|しず}かな {部屋|へや}', '{学生|がくせい}の {本|ほん}'],
        ['adverb', '{高|たか}く', '{静|しず}かに', '—'],
      ],
      note: 'いい → よくない, よかった, よくて. きれい, {有名|ゆうめい}, {嫌|きら}い end in い but are な-adjectives: きれいな, きれいじゃない.',
    },
    KOSOADO,
    {
      k: 'table', title: 'Numbers and counters', head: ['', 'things', 'people 人', 'long things 本', 'minutes 分', 'day of month 日'],
      rows: [
        ['1', 'ひとつ', 'ひとり', 'いっぽん', 'いっぷん', 'ついたち'],
        ['2', 'ふたつ', 'ふたり', 'にほん', 'にふん', 'ふつか'],
        ['3', 'みっつ', 'さんにん', 'さんぼん', 'さんぷん', 'みっか'],
        ['4', 'よっつ', 'よにん', 'よんほん', 'よんぷん', 'よっか'],
        ['5', 'いつつ', 'ごにん', 'ごほん', 'ごふん', 'いつか'],
        ['6', 'むっつ', 'ろくにん', 'ろっぽん', 'ろっぷん', 'むいか'],
        ['7', 'ななつ', 'しちにん', 'ななほん', 'ななふん', 'なのか'],
        ['8', 'やっつ', 'はちにん', 'はっぽん', 'はっぷん', 'ようか'],
        ['9', 'ここのつ', 'きゅうにん', 'きゅうほん', 'きゅうふん', 'ここのか'],
        ['10', 'とお', 'じゅうにん', 'じゅっぽん', 'じゅっぷん', 'とおか'],
        ['?', 'いくつ', 'なんにん', 'なんぼん', 'なんぷん', 'なんにち'],
      ],
      note: 'Also: 4時 よじ · 7時 しちじ · 9時 くじ · 14日 じゅうよっか · 20日 はつか · 24日 にじゅうよっか · 3階 さんがい · 1杯 いっぱい, 3杯 さんばい · 1匹 いっぴき, 3匹 さんびき · 1回 いっかい · 20歳 はたち.',
    },
    {
      k: 'table', title: 'Time words', head: ['', 'before last', 'last', 'this', 'next', 'after next'],
      rows: [
        ['day', 'おととい', 'きのう', 'きょう', 'あした', 'あさって'],
        ['week', 'せんせんしゅう', 'せんしゅう', 'こんしゅう', 'らいしゅう', 'さらいしゅう'],
        ['month', 'せんせんげつ', 'せんげつ', 'こんげつ', 'らいげつ', 'さらいげつ'],
        ['year', 'おととし', 'きょねん', 'ことし', 'らいねん', 'さらいねん'],
      ],
      note: '{月|げつ}・{火|か}・{水|すい}・{木|もく}・{金|きん}・{土|ど}・{日|にち}ようび. {毎朝|まいあさ}, {毎日|まいにち}, {毎週|まいしゅう}, {毎月|まいつき}, {毎年|まいとし}.',
    },
    { k: 'grammar', title: 'Core N5 grammar', tiers: ['S'] },
    {
      k: 'tips', title: 'Classic N5 traps',
      items: [
        'Readings: {一日|ついたち} (1st of the month) vs {一日|いちにち} (one day) · {今日|きょう} · {明日|あした} · {昨日|きのう} · {一人|ひとり} · {二人|ふたり} · {大人|おとな} · {上手|じょうず} · {下手|へた} · {時計|とけい} · {二十歳|はたち}.',
        'Long vowels and small っ decide the answer: {学校|がっこう} (not がこう), {先生|せんせい}, {大きい|おおきい}, {切手|きって}, {一分|いっぷん}.',
        'に or で? Being somewhere takes に ({部屋|へや}に いる), doing something there takes で ({部屋|へや}で {勉強|べんきょう}する).',
        'A question word as subject takes が, never は: だれが {来|き}ましたか → {田中|たなか}さんが {来|き}ました.',
        '〜ませんか invites (won’t you…?), 〜ましょう suggests (let’s), 〜ましょうか offers (shall I…?).',
        'あまり and ぜんぜん need a negative: あまり {食|た}べません. もう = already, まだ〜ていません = not yet.',
        '{知|し}っています = I know; I don’t know is {知|し}りません (not {知|し}っていません).',
        'Purpose with a verb stem + に: {本|ほん}を {買|か}いに {行|い}きます (go to buy a book).',
      ],
    },
  ],
};

// ---------------------------------------------------------------- N4

const N4: Sheet = {
  l: 4, title: 'N4', sub: 'All the verb forms, conditionals, giving and receiving, polite language and the pairs of verbs that trip people up.',
  format: [
    ['言語知識（文字・語彙）', '25 min', '28', 'kanji reading 7 · writing 5 · context 8 · paraphrase 4 · usage 4'],
    ['言語知識（文法）・読解', '55 min', '29', 'grammar 13 + ★ order 4 + passage 4 · reading 3 + 3 + 2 notice'],
    ['聴解', '35 min', '28', 'task 8 · key point 7 · what to say 5 · quick reply 8'],
  ],
  pass: 'Pass: 90 / 180, with at least 38 / 120 in 言語知識・読解 and 19 / 60 in 聴解.',
  blocks: [
    {
      k: 'table', title: 'Verb forms', head: ['Form', 'group 1 {書|か}く', 'group 2 {食|た}べる', 'する', '{来|く}る', 'Meaning'], wide: true,
      rows: [
        ['potential', '{書|か}ける', '{食|た}べられる', 'できる', '{来|こ}られる', 'can do'],
        ['volitional', '{書|か}こう', '{食|た}べよう', 'しよう', '{来|こ}よう', 'let’s · I’ll (〜と{思|おも}う)'],
        ['imperative', '{書|か}け', '{食|た}べろ', 'しろ', '{来|こ}い', 'do it! (signs, orders)'],
        ['prohibitive', '{書|か}くな', '{食|た}べるな', 'するな', '{来|く}るな', 'don’t!'],
        ['ば', '{書|か}けば', '{食|た}べれば', 'すれば', '{来|く}れば', 'if'],
        ['たら', '{書|か}いたら', '{食|た}べたら', 'したら', '{来|き}たら', 'if · when'],
        ['passive', '{書|か}かれる', '{食|た}べられる', 'される', '{来|こ}られる', 'be done (to)'],
        ['causative', '{書|か}かせる', '{食|た}べさせる', 'させる', '{来|こ}させる', 'make · let do'],
        ['causative-passive', '{書|か}かされる', '{食|た}べさせられる', 'させられる', '{来|こ}させられる', 'be made to do'],
      ],
      note: 'Group 1 verbs ending in す use the long form: {話|はな}させられる. For group 2 verbs potential and passive look the same ({食|た}べられる = can eat / be eaten): context decides. Adjectives: {高|たか}ければ, {静|しず}かなら.',
    },
    {
      k: 'table', title: 'If / when: と · ば · たら · なら', head: ['', 'Use it for', 'Example'], wide: true,
      rows: [
        ['と', 'always / automatic results, directions; no request or wish after it', '{春|はる}に なると、{桜|さくら}が {咲|さ}く。 / {右|みぎ}に {曲|ま}がると、{駅|えき}が あります。'],
        ['ば', 'a general condition; the focus is on the condition', '{安|やす}ければ {買|か}います。 / {急|いそ}げば {間|ま}に{合|あ}う。'],
        ['たら', 'one event after another; the most flexible; requests are fine', '{駅|えき}に {着|つ}いたら、{電話|でんわ}してください。'],
        ['なら', '“if that’s the case”: replying to what someone said, giving advice', '{京都|きょうと}へ {行|い}くなら、{秋|あき}が いいですよ。'],
      ],
      note: 'Trap: after と you can’t ask, invite or want (〜てください, 〜ましょう, 〜たい). たら works in almost every case, so pick it when unsure in your own writing.',
    },
    {
      k: 'table', title: 'Giving and receiving', head: ['', 'Who → who', 'Polite form', 'Doing a favour'], wide: true,
      rows: [
        ['あげる', 'I / my side → someone else', 'さしあげる', '〜てあげる: I do it for someone'],
        ['くれる', 'someone → me / my side', 'くださる', '〜てくれる: someone does it for me'],
        ['もらう', 'I receive from someone (に / から)', 'いただく', '〜てもらう: I get someone (に) to do it'],
      ],
      note: 'Same event, two ways: {友|とも}だちが {手伝|てつだ}ってくれた = {友|とも}だちに {手伝|てつだ}ってもらった. やる = give to animals, plants or someone younger.',
    },
    { k: 'table', title: 'Polite language (敬語)', head: ['Plain', '尊敬語 (their actions)', '謙譲語 (my actions)'], rows: KEIGO_ROWS, note: KEIGO_NOTE },
    {
      k: 'table', title: 'Transitive and intransitive pairs', head: ['他動詞: someone does it (を)', '自動詞: it happens (が)', ''],
      rows: [
        ['{開|あ}ける', '{開|あ}く', 'open'], ['{閉|し}める', '{閉|し}まる', 'close'], ['{始|はじ}める', '{始|はじ}まる', 'begin'],
        ['{止|と}める', '{止|と}まる', 'stop'], ['つける', 'つく', 'switch on'], ['{消|け}す', '{消|き}える', 'switch off · disappear'],
        ['{入|い}れる', '{入|はい}る', 'put in · go in'], ['{出|だ}す', '{出|で}る', 'take out · go out'], ['{落|お}とす', '{落|お}ちる', 'drop · fall'],
        ['{壊|こわ}す', '{壊|こわ}れる', 'break'], ['{集|あつ}める', '{集|あつ}まる', 'gather'], ['{決|き}める', '{決|き}まる', 'decide'],
        ['{変|か}える', '{変|か}わる', 'change'], ['{続|つづ}ける', '{続|つづ}く', 'continue'], ['{届|とど}ける', '{届|とど}く', 'deliver · arrive'],
        ['{起|お}こす', '{起|お}きる', 'wake someone · wake up'], ['{直|なお}す', '{直|なお}る', 'fix · get fixed'], ['{見|み}つける', '{見|み}つかる', 'find · be found'],
        ['{汚|よご}す', '{汚|よご}れる', 'make dirty · get dirty'], ['{並|なら}べる', '{並|なら}ぶ', 'line up'],
      ],
      note: '自動詞 + ている = the state now ({窓|まど}が {開|あ}いている). 他動詞 + てある = someone did it on purpose ({窓|まど}が {開|あ}けてある). 他動詞 + ておく = do it in advance.',
    },
    { k: 'grammar', title: 'Core N4 grammar', tiers: ['S'] },
    {
      k: 'table', title: 'Look-alike patterns', head: ['', 'Difference', 'Example'], wide: true,
      rows: [
        ['〜そうだ', 'stem + そうだ = looks like · plain form + そうだ = I heard', '{雨|あめ}が {降|ふ}りそうだ (looks like rain) / {雨|あめ}が {降|ふ}るそうだ (I heard it will rain)'],
        ['ように · ために', 'ために: an action you control · ように: potential, ない, or things you can’t control', '{行|い}くために / {聞|き}こえるように / {忘|わす}れないように'],
        ['まで · までに', 'until (it goes on) · by (a deadline)', '{5時|ごじ}まで {待|ま}つ / {5時|ごじ}までに {帰|かえ}る'],
        ['〜るところ · 〜ているところ · 〜たところ', 'about to · in the middle of · just did', '{出|で}かけるところです / {食|た}べているところです / {着|つ}いたところです'],
        ['〜たばかり · 〜たところ', 'ばかり: feels recent, even days ago · ところ: right now', '{先月|せんげつ} {来|き}たばかりです'],
        ['ことにする · ことになる', 'I decided · it was decided (by others / circumstances)', '{行|い}くことにした / {転勤|てんきん}することになった'],
        ['〜ている · 〜てある · 〜ておく', 'state / ongoing · someone did it on purpose · do in advance', '{電気|でんき}が ついている / つけてある / つけておく'],
        ['のに · ので', 'のに: even though (surprise, complaint) · ので: because', '{寒|さむ}いのに {半袖|はんそで}だ / {寒|さむ}いので {帰|かえ}る'],
        ['〜ないで · 〜なくて', 'without doing; please don’t · because … not', '{朝|あさ}ご{飯|はん}を {食|た}べないで {来|き}た / わからなくて {困|こま}った'],
        ['はず · かもしれない · だろう', 'I have reasons (high) · maybe (50%) · probably', '{来|く}るはずだ / {来|く}るかもしれない / {来|く}るだろう'],
      ],
    },
    {
      k: 'tips', title: 'Classic N4 traps',
      items: [
        'Potential verbs take が: {日本語|にほんご}が {話|はな}せる.',
        '〜すぎる: {食|た}べすぎる, {高|たか}すぎる (drop い), {静|しず}かすぎる; いい → よすぎる.',
        'Other people’s feelings need がる: {子|こ}どもが おもちゃを ほしがっている (not ほしい).',
        'Passive of suffering: {雨|あめ}に {降|ふ}られた, {弟|おとうと}に ケーキを {食|た}べられた: something annoying happened to me.',
        'One kanji, several readings: {方|かた}/{方|ほう} · {上手|じょうず}/{上|うえ} · {荷物|にもつ}/{動物|どうぶつ}/{物|もの} · {行|い}く/{銀行|ぎんこう}/{旅行|りょこう}.',
        'Same sound, different kanji (表記): {会|あ}う/{合|あ}う · {早|はや}い/{速|はや}い · {暑|あつ}い/{熱|あつ}い · {聞|き}く/{聴|き}く.',
        '用法 questions: the wrong sentences use the word with the wrong partner. Ask “what does this word usually go with?”',
      ],
    },
  ],
};

// ---------------------------------------------------------------- N3

const N3: Sheet = {
  l: 3, title: 'N3', sub: 'The look-alike patterns the test loves, adverbs that decide the ending, linking words for reading, and full polite language.',
  format: [
    ['言語知識（文字・語彙）', '30 min', '35', 'kanji reading 8 · writing 6 · context 11 · paraphrase 5 · usage 5'],
    ['言語知識（文法）・読解', '70 min', '38', 'grammar 13 + ★ order 5 + passage 4 · reading 4 short + 6 mid + 4 long + 2 notice'],
    ['聴解', '40 min', '28', 'task 6 · key point 6 · summary 3 · what to say 4 · quick reply 9'],
  ],
  pass: 'Pass: 95 / 180, and at least 19 / 60 in each of 言語知識（文字・語彙・文法）, 読解 and 聴解.',
  blocks: [
    { k: 'grammar', title: 'N3 grammar', tiers: ['S', 'A'], note: '★ core points first, then important ones. Tap any point for the full lesson.' },
    {
      k: 'table', title: 'Look-alike patterns', head: ['', 'Meaning', 'Example'], wide: true,
      rows: [
        ['わけだ', 'so that’s why · no wonder (a conclusion from facts)', '{10年|じゅうねん} {住|す}んでいたから、{日本語|にほんご}が {上手|じょうず}なわけだ。'],
        ['わけがない', 'there’s no way …', 'あの{人|ひと}が うそを つくわけがない。'],
        ['わけではない', 'it’s not (necessarily) that …', '{嫌|きら}いなわけではないが、あまり {食|た}べない。'],
        ['わけにはいかない', 'can’t (for social or moral reasons)', '{明日|あした}は {試験|しけん}だから、{休|やす}むわけにはいかない。'],
        ['はずだ · はずがない', 'should be (I have reasons) · can’t be', 'もう {着|つ}いたはずだ。 / {彼|かれ}が {知|し}らないはずがない。'],
        ['らしい', 'apparently (from what I heard or read) · typical of', '{来週|らいしゅう} {雪|ゆき}が {降|ふ}るらしい。 / {男|おとこ}らしい'],
        ['ようだ · みたいだ', 'seems (my own judgement from what I see); みたい is casual', 'だれも いないようだ。'],
        ['stem + そうだ', 'looks like · about to (from appearance)', '{雨|あめ}が {降|ふ}りそうだ。 / おいしそうだ。'],
        ['plain form + そうだ', 'I heard that …', '{雨|あめ}が {降|ふ}るそうだ。'],
        ['〜っぽい · 〜がち · 〜{気味|ぎみ}', '-ish, seems like · tends to (bad things) · a touch of', '{子|こ}どもっぽい / {病気|びょうき}がちだ / {風邪|かぜ}{気味|ぎみ}だ'],
        ['〜うちに', 'while (still) … · before it changes', '{温|あたた}かいうちに {食|た}べて。'],
        ['〜{間|あいだ}に · 〜{間|あいだ}', 'at some point during · the whole time', '{留守|るす}の{間|あいだ}に {泥棒|どろぼう}が {入|はい}った。 / {夏休|なつやす}みの{間|あいだ}、ずっと {働|はたら}いた。'],
        ['ようにする · ようになる', 'make a habit / effort of · come to (a change)', '{毎日|まいにち} {歩|ある}くようにしている。 / {泳|およ}げるようになった。'],
        ['ことにする · ことになる', 'I decide to · it has been decided', '{留学|りゅうがく}することにした。 / {転勤|てんきん}することになった。'],
        ['おかげで · せいで', 'thanks to (good result) · because of (bad result)', '{先生|せんせい}のおかげで {合格|ごうかく}した。 / {雨|あめ}のせいで {遅|おく}れた。'],
        ['について · に{対|たい}して', 'about (a topic) · toward, against, in contrast to', '{文化|ぶんか}について {話|はな}す。 / {質問|しつもん}に{対|たい}して {答|こた}える。'],
        ['にとって · として', 'for, from the viewpoint of · as, in the role of', '{私|わたし}にとって {大切|たいせつ}だ。 / {通訳|つうやく}として {働|はたら}く。'],
        ['によって · によると', 'by, depending on, because of · according to', '{人|ひと}によって {違|ちが}う。 / {予報|よほう}によると {雨|あめ}だ。'],
        ['〜たばかり · 〜てばかりいる', 'have just done · do nothing but', '{来|き}たばかりだ。 / {遊|あそ}んでばかりいる。'],
        ['ことはない · ことがある', 'there’s no need to · there are times when; have done', '{心配|しんぱい}することはない。 / {遅|おく}れることがある。'],
        ['たびに · ごとに', 'every time … · every (interval), each', '{会|あ}うたびに {話|はな}す。 / {一時間|いちじかん}ごとに {休|やす}む。'],
      ],
    },
    {
      k: 'table', title: 'Adverbs that decide the ending', head: ['Adverb', 'Goes with', 'Meaning'],
      rows: [
        ['{決|けっ}して', '〜ない', 'never (strong)'],
        ['{必|かなら}ずしも', '〜とは{限|かぎ}らない · 〜わけではない', 'not necessarily'],
        ['めったに', '〜ない', 'rarely'],
        ['{少|すこ}しも · ちっとも · {全然|ぜんぜん}', '〜ない', 'not at all'],
        ['{別|べつ}に', '〜ない', 'not particularly'],
        ['なかなか', '〜ない', '(not) easily'],
        ['まるで', '〜ようだ · みたいだ', 'just like, as if'],
        ['たとえ', '〜ても · 〜でも', 'even if'],
        ['どんなに · いくら', '〜ても', 'no matter how'],
        ['もし', '〜たら · 〜ば · 〜なら', 'if'],
        ['どうも', '〜らしい · 〜ようだ', 'somehow it seems'],
        ['きっと · たぶん', '〜だろう · 〜と{思|おも}う', 'surely · probably'],
        ['もしかしたら', '〜かもしれない', 'maybe'],
        ['せっかく', '〜のに · 〜のだから', 'after going to the trouble'],
        ['まさか', '〜ないだろう', 'surely not'],
        ['ぜひ', '〜たい · 〜てください', 'by all means'],
        ['なぜなら · というのは', '〜からだ', 'the reason is'],
      ],
    },
    {
      k: 'table', title: 'Linking words (reading and 文章の文法)', head: ['Relation', 'Words'],
      rows: [
        ['but, however', 'しかし · でも · けれども · ところが (something unexpected) · それなのに (and yet: a complaint)'],
        ['so, therefore', 'だから · それで · そのため · したがって (formal)'],
        ['and then (what happened)', 'すると · そこで (so, to deal with it)'],
        ['and also', 'そして · それに · そのうえ · また · さらに'],
        ['in other words', 'つまり · すなわち · {要|よう}するに'],
        ['for example', 'たとえば'],
        ['on the other hand', '{一方|いっぽう} · それに{対|たい}して · {逆|ぎゃく}に'],
        ['or', 'または · それとも (in questions)'],
        ['changing the topic', 'ところで · さて'],
        ['in that case', 'それなら · では · じゃあ'],
        ['after all', 'やはり · {結局|けっきょく}'],
      ],
      note: 'In reading, the writer’s opinion usually follows しかし / つまり / {結局|けっきょく} or ends with 〜と{思|おも}う, 〜のではないだろうか, 〜べきだ.',
    },
    { k: 'table', title: 'Polite language (敬語)', head: ['Plain', '尊敬語 (their actions)', '謙譲語 (my actions)'], rows: [...KEIGO_ROWS, ['{思|おも}う', '—', '{存|ぞん}じる'], ['ある · です', '—', 'ござる · でございます']], note: KEIGO_NOTE + ' Asking permission: 〜させていただけませんか. Shop and station announcements use these all the time in 聴解.' },
    {
      k: 'table', title: 'Paraphrases that come up (言い換え)', head: ['Word', '≈ means about the same as'],
      rows: [
        ['たまに', 'ときどき'], ['ほぼ', 'だいたい'], ['{至急|しきゅう} · {直|ただ}ちに', 'すぐに'], ['{支度|したく}', '{準備|じゅんび}'],
        ['{不安|ふあん}', '{心配|しんぱい}'], ['くたくた', 'とても {疲|つか}れた'], ['がっかりする', '{残念|ざんねん}に {思|おも}う'], ['{済|す}ませる', '{終|お}える'],
        ['{用心|ようじん}する', '{気|き}を つける'], ['あいまいな', 'はっきりしない'], ['{再|ふたた}び', 'もう {一度|いちど}'], ['{思|おも}いがけない', '{意外|いがい}な'],
        ['{話|はな}し{合|あ}う', '{相談|そうだん}する'], ['ぶつける', '{当|あ}てる'], ['{確|たし}かめる', 'チェックする'], ['{磨|みが}く', 'きれいにする'],
      ],
    },
    {
      k: 'tips', title: 'Classic N3 traps',
      items: [
        'One kanji, different readings in compounds: {生活|せいかつ}/{一生|いっしょう} · {銀行|ぎんこう}/{行動|こうどう} · {物価|ぶっか}/{荷物|にもつ} · {家族|かぞく}/{家賃|やちん} · {市場|いちば}/{市場|しじょう}.',
        'Small っ and long vowels: {結果|けっか} · {出発|しゅっぱつ} · {発表|はっぴょう} · {一般|いっぱん} · {到着|とうちゃく} · {予約|よやく} (not ようやく).',
        'Same sound, different kanji (表記): {暑|あつ}い/{熱|あつ}い/{厚|あつ}い · {早|はや}い/{速|はや}い · {直|なお}る/{治|なお}る · {計|はか}る/{測|はか}る/{量|はか}る · {写|うつ}す/{映|うつ}す · {変|か}える/{代|か}える/{換|か}える.',
        '★ ordering: join the obvious pairs first (noun + particle, verb + ように, 〜ば〜ほど), then place the rest. Only the ★ slot is scored.',
        'Passive vs causative-passive in 聴解: {待|ま}たされた = I was made to wait (annoyed); {待|ま}たせた = I made someone wait.',
        'Reading: answer from the text, not from common sense. The option that is “true in general” but not in the passage is the classic wrong answer.',
        'Listening 課題理解: plans change. The answer is the last decision (じゃあ / それなら / 〜にします), not the first idea.',
      ],
    },
  ],
};

export const SHEETS: Record<Level, Sheet> = { 5: N5, 4: N4, 3: N3 };
export const SHEET_FORMAT_HEAD = FORMAT_HEAD;
