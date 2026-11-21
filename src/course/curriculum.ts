/**
 * The Course: everything in the order it builds up, brick by brick.
 *
 * Kana → N5 → N4 → N3. Each unit is a few bricks in a fixed order:
 *  - `a:<id>`  a "How sentences work" lesson (the mechanics the next points use)
 *  - `g:<id>`  a grammar point (full grammar id, e.g. n5-desu)
 *  - `k:<id>`  a kana set (see KANA_SETS)
 * A unit's lesson comes before the grammar points that rely on it. Within a level, units go from the
 * machinery everything else needs (N5: です, particles, ます, plain forms, て-form) to the expressions built
 * on top. In N3, where points depend less on each other, units with the most S core points come first.
 *
 * B ("if you have time") grammar points sit in the unit they belong to but are optional: "Continue" and
 * "Learn new" take them last. Every grammar point and lesson appears exactly once (checked in tests).
 */
import { DAKUTEN_ROWS, GOJUON_ROWS, KANA, type KanaGroup, type KanaItem } from '../data/kana';

export type StageId = 'kana' | 'n5' | 'n4' | 'n3';
export interface Unit {
  id: string;
  title: string;
  jp: string;
  /** what you can do after this unit */
  goal: string;
  /** one sentence you can say or read after it: [japanese with {漢字|よみ}, english] */
  sample?: [string, string];
  bricks: string[];
}
export interface Stage { id: StageId; level: 0 | 5 | 4 | 3; title: string; jp: string; intro: string; units: Unit[] }

// ------------------------------------------------------------------ kana sets
export interface KanaSet { id: string; title: string; script: 'hiragana' | 'katakana'; rows?: string[]; groups?: KanaGroup[]; note: string }

/** Row heads of the chart, by the first hiragana of each row. */
export const BASIC_ROWS = ['あ', 'か', 'さ', 'た', 'な', 'は', 'ま', 'や', 'ら', 'わ', 'ん'];
export const VOICED_ROWS = ['が', 'ざ', 'だ', 'ば', 'ぱ'];
const ROW_CHARS = new Map<string, string[]>([
  ...GOJUON_ROWS.map((r) => [r[0]!, r.filter((c): c is string => !!c)] as [string, string[]]),
  ...DAKUTEN_ROWS.map((r) => [r[0], r] as [string, string[]]),
]);

export const KANA_SETS: KanaSet[] = [
  { id: 'h-1', title: 'Hiragana あ か さ た な', script: 'hiragana', rows: ['あ', 'か', 'さ', 'た', 'な'], note: 'The first 25. Read the mnemonic for each, then quiz until they come instantly.' },
  { id: 'h-2', title: 'Hiragana は ま や ら わ ん', script: 'hiragana', rows: ['は', 'ま', 'や', 'ら', 'わ', 'ん'], note: 'The other 21, with the look-alikes ぬ/め, ね/れ/わ and る/ろ.' },
  { id: 'h-3', title: 'Hiragana ゛ and ゜: が ざ だ ば ぱ', script: 'hiragana', rows: VOICED_ROWS, note: 'Two dots voice the sound (か → が); the circle makes は-row a p-sound (ぱ).' },
  { id: 'h-4', title: 'Hiragana small ゃ ゅ ょ', script: 'hiragana', groups: ['yoon'], note: 'きゃ, しゅ, ちょ… Also see Kana → Rules for small っ and long vowels.' },
  { id: 'k-1', title: 'Katakana ア カ サ タ ナ', script: 'katakana', rows: ['あ', 'か', 'さ', 'た', 'な'], note: 'Same sounds as hiragana, angular shapes. Watch シ/ツ and ソ/ン.' },
  { id: 'k-2', title: 'Katakana ハ マ ヤ ラ ワ ン', script: 'katakana', rows: ['は', 'ま', 'や', 'ら', 'わ', 'ん'], note: 'Finish the chart. ー in katakana makes a vowel long (コーヒー).' },
  { id: 'k-3', title: 'Katakana ゛ and ゜: ガ ザ ダ バ パ', script: 'katakana', rows: VOICED_ROWS, note: 'The same marks as hiragana.' },
  { id: 'k-4', title: 'Katakana small ャ ュ ョ', script: 'katakana', groups: ['yoon'], note: 'キャ, シュ, チョ… as in hiragana.' },
  { id: 'k-5', title: 'Katakana for foreign sounds: ファ ティ ウィ…', script: 'katakana', groups: ['extended'], note: 'Sounds Japanese doesn’t have, written with small vowels: ファイル, パーティー.' },
];
export const KANA_SET_BY_ID = new Map(KANA_SETS.map((s) => [s.id, s]));

/** Kana in chart rows (row heads in hiragana) and/or groups, for one script or both. */
export function kanaByRows(script: 'hiragana' | 'katakana' | 'both', rows: string[] = [], groups: KanaGroup[] = []): KanaItem[] {
  const chars = new Set(rows.flatMap((r) => ROW_CHARS.get(r) ?? []));
  const out: KanaItem[] = [];
  for (const k of KANA) {
    if (script !== 'both' && k.script !== script) continue;
    const hira = k.script === 'katakana' ? hiraOf(k.ch) : k.ch;
    if ((k.group === 'basic' || k.group === 'dakuten' || k.group === 'handakuten') && chars.has(hira)) out.push(k);
    else if (groups.includes(k.group)) out.push(k);
  }
  return out;
}
const hiraOf = (s: string) => [...s].map((c) => { const cp = c.codePointAt(0)!; return cp >= 0x30a1 && cp <= 0x30f6 ? String.fromCodePoint(cp - 0x60) : c; }).join('');
export const kanaSetItems = (s: KanaSet) => kanaByRows(s.script, s.rows, s.groups);

// ------------------------------------------------------------------ the course
export const STAGES: Stage[] = [
  {
    id: 'kana', level: 0, title: 'Kana', jp: 'かな',
    intro: 'Everything on the exam is written in kana and kanji, so both scripts have to come instantly. If you can already read them, take each set’s quiz once and move on.',
    units: [
      { id: 'kana-hira', title: 'Hiragana', jp: 'ひらがな', goal: 'Read every hiragana, including ゛ ゜ and small ゃ ゅ ょ, without stopping to think.', bricks: ['k:h-1', 'k:h-2', 'k:h-3', 'k:h-4'] },
      { id: 'kana-kata', title: 'Katakana', jp: 'カタカナ', goal: 'Read katakana words like コーヒー, パソコン and ファイル.', bricks: ['k:k-1', 'k:k-2', 'k:k-3', 'k:k-4', 'k:k-5'] },
    ],
  },
  {
    id: 'n5', level: 5, title: 'N5: the core machinery', jp: '基礎',
    intro: 'How a sentence is built, the particles, polite and plain verbs, adjectives and the て-form. Everything in N4 and N3 is built on these.',
    units: [
      { id: 'n5-1', title: 'Your first sentence: A は B です', jp: 'はじめの文', goal: 'Say what something is or isn’t, ask a question and say whose it is.', sample: ['{私|わたし}は{学生|がくせい}です。これは{私|わたし}の{本|ほん}じゃありません。', 'I’m a student. This isn’t my book.'],
        bricks: ['a:word-order', 'g:n5-desu', 'g:n5-wa-topic', 'g:n5-ja-nai', 'g:n5-ka-question', 'g:n5-no-possessive', 'g:n5-mo-also', 'g:n5-deshita'] },
      { id: 'n5-2', title: 'This, that, and question words', jp: 'こそあど・疑問詞', goal: 'Point at things near and far, and ask who, what, where and how much.', sample: ['あれは{何|なん}ですか。トイレはどこですか。', 'What’s that? Where’s the toilet?'],
        bricks: ['a:kosoado', 'g:n5-kosoado', 'g:n5-question-words', 'g:n5-ka-or', 'g:n5-tachi-plural'] },
      { id: 'n5-3', title: 'Verbs with ます and the core particles', jp: '動詞と助詞', goal: 'Say what you do, when, where, with whom and how.', sample: ['{毎朝|まいあさ}、{駅|えき}で{友達|ともだち}とコーヒーを{飲|の}みます。', 'Every morning I drink coffee with a friend at the station.'],
        bricks: ['g:n5-masu', 'g:n5-wo-object', 'g:n5-ni-time', 'g:n5-ni-he-destination', 'g:n5-de-place', 'g:n5-de-means', 'g:n5-to-and-with', 'g:n5-kara-made', 'a:particles'] },
      { id: 'n5-4', title: 'There is: が, ある and いる', jp: '存在', goal: 'Say what is where, and know when the subject must take が.', sample: ['{机|つくえ}の{上|うえ}に{猫|ねこ}がいます。', 'There’s a cat on the desk.'],
        bricks: ['g:n5-ga-subject', 'a:wa-ga', 'g:n5-aru-iru', 'g:n5-ya-nado'] },
      { id: 'n5-5', title: 'Describing things: adjectives', jp: '形容詞', goal: 'Describe people and things, now and in the past, and say what you like.', sample: ['この{店|みせ}は{安|やす}くて、おいしいです。', 'This place is cheap and good.'],
        bricks: ['a:adjectives', 'g:n5-i-adj', 'g:n5-na-adj', 'g:n5-ga-suki', 'g:n5-adj-te', 'g:n5-adverb-ku-ni', 'g:n5-naru', 'g:n5-to-onaji'] },
      { id: 'n5-6', title: 'Want, invite, offer', jp: '希望・誘い', goal: 'Say what you want, invite someone and offer to help.', sample: ['{一緒|いっしょ}に{映画|えいが}を{見|み}に{行|い}きませんか。', 'Would you like to go and see a film together?'],
        bricks: ['g:n5-tai', 'g:n5-hoshii', 'g:n5-mashou', 'g:n5-masen-ka', 'g:n5-mashou-ka', 'g:n5-ni-iku', 'g:n5-onegai-kudasai', 'g:n5-wakaru-dekiru', 'g:n5-ni-suru'] },
      { id: 'n5-7', title: 'Numbers, amounts and how often', jp: '数と量', goal: 'Count things, give amounts and say how often or how much.', sample: ['りんごを{三|みっ}つだけ{買|か}いました。', 'I bought only three apples.'],
        bricks: ['a:counters', 'g:n5-counters', 'g:n5-gurai-goro', 'g:n5-dake', 'g:n5-shika-nai', 'g:n5-amari-zenzen', 'g:n5-mou-mada'] },
      { id: 'n5-8', title: 'Plain forms: dictionary, ない, た', jp: '普通形', goal: 'Use the plain forms that every longer sentence is built from.', sample: ['{明日|あした}は{行|い}かない。{昨日|きのう}は{雨|あめ}だった。', 'I’m not going tomorrow. Yesterday it rained.'],
        bricks: ['a:verb-groups', 'g:n5-verb-groups', 'g:n5-nai-form', 'a:conjugation-map', 'g:n5-ta-form', 'g:n5-da'] },
      { id: 'n5-9', title: 'The て-form: requests, permission, rules', jp: 'て形', goal: 'Ask, allow and forbid, say what is happening now and what you must do.', sample: ['ここで{写真|しゃしん}を{撮|と}ってはいけません。', 'You mustn’t take photos here.'],
        bricks: ['g:n5-te-form', 'g:n5-te-kudasai', 'g:n5-naide-kudasai', 'g:n5-te-iru', 'g:n5-te-kara', 'g:n5-te-mo-ii', 'g:n5-te-wa-ikenai', 'g:n5-nakute-mo-ii', 'g:n5-nakereba-naranai'] },
      { id: 'n5-10', title: 'Before, after, when, while', jp: '時の表現', goal: 'Put actions in order, and say what you have done before.', sample: ['{日本|にほん}に{行|い}ったことがあります。', 'I have been to Japan.'],
        bricks: ['g:n5-mae-ni', 'g:n5-ato-de', 'g:n5-toki', 'g:n5-nagara', 'g:n5-tari-tari', 'g:n5-ta-koto-ga-aru'] },
      { id: 'n5-11', title: 'Because, but, and comparing', jp: '理由・比較', goal: 'Give reasons, contrast two ideas and compare things.', sample: ['バスより{電車|でんしゃ}のほうが{速|はや}いです。', 'The train is faster than the bus.'],
        bricks: ['g:n5-kara-because', 'g:n5-ga-kedo-but', 'g:n5-conjunctions', 'g:n5-yori-hou-ga', 'g:n5-ichiban'] },
      { id: 'n5-12', title: 'Sounding natural: ね, よ, んです, でしょう', jp: '話し方', goal: 'Share a feeling, explain a situation, guess, and say what you plan to do.', sample: ['どうしたんですか。――{頭|あたま}が{痛|いた}いんです。', 'What’s wrong? — I have a headache.'],
        bricks: ['g:n5-ne-yo', 'g:n5-deshou', 'g:n5-n-desu', 'g:n5-tsumori', 'g:n5-no-nominalizer', 'g:n5-kata', 'g:n5-to-iu'] },
    ],
  },
  {
    id: 'n4', level: 4, title: 'N4: building longer sentences', jp: '文を広げる',
    intro: 'Plain style inside sentences, clauses that describe nouns, new verb forms (can, passive, causative), conditionals, giving and receiving, and keigo. This is what makes long N3 sentences readable.',
    units: [
      { id: 'n4-1', title: 'Plain style everywhere', jp: '普通体', goal: 'Speak casually, say what you think, and ask “whether” inside a sentence.', sample: ['{明日|あした}は{雨|あめ}が{降|ふ}ると{思|おも}う。', 'I think it’ll rain tomorrow.'],
        bricks: ['g:n4-plain-speech', 'g:n4-to-omou', 'g:n4-embedded-question', 'g:n4-kadouka', 'g:n4-kana-kashira'] },
      { id: 'n4-2', title: 'Clauses that describe nouns', jp: '名詞修飾', goal: 'Put a whole clause in front of a noun: “the book I bought yesterday”.', sample: ['{昨日|きのう}{買|か}った{本|ほん}はとても{面白|おもしろ}い。', 'The book I bought yesterday is really interesting.'],
        bricks: ['a:relative-clauses', 'g:n4-relative-clauses', 'g:n4-wa-ga', 'g:n4-konna'] },
      { id: 'n4-3', title: 'Turning verbs into nouns: の and こと', jp: 'の・こと', goal: 'Talk about actions as things: “I like cooking”, “I can swim”.', sample: ['{日本語|にほんご}を{話|はな}すことができます。', 'I can speak Japanese.'],
        bricks: ['a:nominalizers', 'g:n4-koto-nominalizer', 'g:n4-koto-ga-dekiru', 'g:n4-koto-ga-aru-sometimes', 'g:n4-to-iu-koto', 'g:n4-sa-mi'] },
      { id: 'n4-4', title: 'New verb forms: can, let’s, do it!', jp: '可能・意向・命令', goal: 'Say what you can do, what you’re going to do, and give orders.', sample: ['この{漢字|かんじ}が{読|よ}めますか。', 'Can you read this kanji?'],
        bricks: ['g:n4-potential', 'g:n4-volitional', 'g:n4-you-to-suru', 'g:n4-imperative', 'g:n4-nasai'] },
      { id: 'n4-5', title: 'Passive and causative', jp: '受身・使役', goal: 'Say what was done to you, and who made or let someone do something.', sample: ['{先生|せんせい}に{褒|ほ}められました。', 'I was praised by the teacher.'],
        bricks: ['g:n4-passive', 'g:n4-kara-de-tsukuru', 'g:n4-suffering-passive', 'g:n4-causative', 'g:n4-causative-passive', 'g:n4-sasete-kudasai'] },
      { id: 'n4-6', title: 'Doing vs happening: transitive pairs', jp: '自動詞・他動詞', goal: 'Tell “the door opened” from “I opened the door”, and describe the state left behind.', sample: ['{窓|まど}が{開|あ}いています。{窓|まど}を{開|あ}けておきました。', 'The window is open. I opened it in advance.'],
        bricks: ['a:transitivity', 'g:n4-transitive-intransitive', 'g:n4-te-aru', 'g:n4-te-iru-state', 'g:n4-te-oku', 'g:n4-mama'] },
      { id: 'n4-7', title: 'More て-form helpers', jp: 'て形の補助動詞', goal: 'Say you tried something, ended up doing it, or did it without something.', sample: ['{財布|さいふ}を{忘|わす}れてしまいました。', 'I’ve gone and left my wallet behind.'],
        bricks: ['g:n4-te-shimau', 'g:n4-te-miru', 'g:n4-te-iku-kuru', 'g:n4-zu-ni', 'g:n4-te-yokatta'] },
      { id: 'n4-8', title: 'Giving, receiving and favours', jp: '授受', goal: 'Say who gives what to whom, and who does whom a favour.', sample: ['{友達|ともだち}が{駅|えき}まで{送|おく}ってくれました。', 'My friend kindly took me to the station.'],
        bricks: ['a:giving', 'g:n4-ageru-kureru-morau', 'g:n4-te-ageru-kureru-morau', 'g:n4-requests-polite', 'g:n4-te-hoshii'] },
      { id: 'n4-9', title: 'If and when: と, ば, たら, なら', jp: '条件', goal: 'Say “if” and “when” with the one of the four that fits.', sample: ['{春|はる}になると、{桜|さくら}が{咲|さ}きます。', 'When spring comes, the cherry trees bloom.'],
        bricks: ['a:conditionals', 'g:n4-to-conditional', 'g:n4-ba-conditional', 'g:n4-tara', 'g:n4-nara', 'g:n4-ba-hodo', 'g:n4-baai'] },
      { id: 'n4-10', title: 'Even if, advice and permission', jp: '逆接・助言', goal: 'Say “even if”, give advice and say what’s fine.', sample: ['{雨|あめ}が{降|ふ}っても{行|い}きます。', 'I’ll go even if it rains.'],
        bricks: ['g:n4-temo', 'g:n4-ta-hou-ga-ii', 'g:n4-tara-dou', 'g:n4-temo-kamawanai'] },
      { id: 'n4-11', title: 'Looks like, I heard, probably', jp: '様子・伝聞・推量', goal: 'Say how things look, what you heard, and how sure you are.', sample: ['{雨|あめ}が{降|ふ}りそうです。', 'It looks like it’s going to rain.'],
        bricks: ['g:n4-sou-appearance', 'g:n4-sou-hearsay', 'g:n4-you-da', 'g:n4-mitai', 'g:n4-rashii', 'g:n4-kamoshirenai', 'g:n4-hazu', 'g:n4-ga-suru'] },
      { id: 'n4-12', title: 'Quoting and telling', jp: '引用', goal: 'Report what someone said, and what they told or asked you to do.', sample: ['{田中|たなか}さんは{来|こ}ないと{言|い}っていました。', 'Tanaka said he isn’t coming.'],
        bricks: ['a:quoting', 'g:n4-quoting', 'g:n4-you-ni-iu'] },
      { id: 'n4-13', title: 'Purpose, reason and “even though”', jp: '目的・理由', goal: 'Say why, what for, and “even though”.', sample: ['{日本|にほん}で{働|はたら}くために、{日本語|にほんご}を{勉強|べんきょう}しています。', 'I’m studying Japanese so I can work in Japan.'],
        bricks: ['g:n4-you-ni-purpose', 'g:n4-tame-ni', 'g:n4-node', 'g:n4-noni-despite', 'g:n4-shi', 'g:n4-noni-purpose'] },
      { id: 'n4-14', title: 'Timing: about to, just did, while, by', jp: '時の表現', goal: 'Pin down when: about to, just did, during, by a deadline.', sample: ['{今|いま}、{家|いえ}を{出|で}るところです。', 'I’m just about to leave home.'],
        bricks: ['g:n4-tokoro', 'g:n4-ta-bakari', 'g:n4-aida', 'g:n4-made-ni', 'g:n4-juu-chuu', 'g:n4-yotei', 'g:n4-okini-goto'] },
      { id: 'n4-15', title: 'Decisions, rules and changes', jp: '決定・変化', goal: 'Talk about what you decided, what was decided for you, and how things changed.', sample: ['{毎朝|まいあさ}{走|はし}ることにしました。', 'I’ve decided to run every morning.'],
        bricks: ['g:n4-koto-ni-suru', 'g:n4-koto-ni-naru', 'g:n4-you-ni-naru', 'g:n4-you-ni-suru', 'g:n4-adj-suru', 'g:n4-tagaru'] },
      { id: 'n4-16', title: 'Verb + verb: compounds', jp: '複合動詞', goal: 'Join two verbs: start, finish, too much, easy or hard to.', sample: ['このペンは{書|か}きやすいです。', 'This pen is easy to write with.'],
        bricks: ['a:compound-verbs', 'g:n4-hajimeru-owaru', 'g:n4-sugiru', 'g:n4-yasui-nikui'] },
      { id: 'n4-17', title: 'Keigo: polite language', jp: '敬語', goal: 'Recognise respectful and humble language in shops, at work and in announcements.', sample: ['{先生|せんせい}は{何|なに}を{召|め}し{上|あ}がりますか。', 'What will you have, Professor?'],
        bricks: ['a:keigo', 'g:n4-sonkeigo', 'g:n4-kenjougo', 'g:n4-teineigo'] },
      { id: 'n4-18', title: 'Emphasis, limits and amounts', jp: '強調・限定', goal: 'Stress amounts and limits: nothing but, even, as many as, not as … as.', sample: ['{弟|おとうと}はゲームばかりしている。', 'My little brother does nothing but play games.'],
        bricks: ['g:n4-bakari', 'g:n4-demo', 'g:n4-mo-emphasis', 'g:n4-hodo-nai', 'g:n4-nakanaka-nai', 'g:n4-ni-tsuite', 'g:n4-toka-nado', 'g:n4-zutsu', 'g:n4-me-ordinal'] },
      { id: 'n4-19', title: 'How people really talk', jp: '話し言葉', goal: 'Follow fast casual speech: ちゃう, とく, なきゃ, って, and the endings that decide listening answers.', sample: ['{早|はや}く{行|い}かなきゃ。', 'I’ve got to go.'],
        bricks: ['a:endings', 'g:n4-casual-contractions'] },
    ],
  },
  {
    id: 'n3', level: 3, title: 'N3: the expressions on top', jp: '応用',
    intro: 'Mostly fixed expressions built on N4 grammar: judgements, cause, viewpoint, concession, time. Units with the most S core points come first, starting with the linking words every reading passage uses.',
    units: [
      { id: 'n3-1', title: 'Linking words for long passages', jp: '接続詞', goal: 'Follow the logic of a passage: however, besides, in other words, so.', sample: ['{雨|あめ}が{降|ふ}っていた。それでも{試合|しあい}は{続|つづ}いた。', 'It was raining. Even so, the match went on.'],
        bricks: ['a:long-sentences', 'g:n3-conj-contrast', 'g:n3-conj-addition', 'g:n3-conj-explanation', 'g:n3-conj-result', 'g:n3-conj-switch'] },
      { id: 'n3-2', title: 'わけ and other judgements', jp: '判断', goal: 'Say what something does and doesn’t mean, and how sure you are.', sample: ['{嫌|きら}いなわけではない。', 'It’s not that I dislike it.'],
        bricks: ['g:n3-wake-da', 'g:n3-wake-dewanai', 'g:n3-wake-ga-nai', 'g:n3-to-wa-kagiranai', 'g:n3-ni-chigainai', 'g:n3-ni-kimatte-iru', 'g:n3-no-de-wa-nai-ka', 'g:n3-wake-niwa-ikanai', 'g:n3-nai-koto-wa-nai'] },
      { id: 'n3-3', title: 'Should, no choice, no need', jp: '義務・助言', goal: 'Say what one should do, has no choice but to do, or needn’t do.', sample: ['{約束|やくそく}は{守|まも}るべきだ。', 'You should keep your promises.'],
        bricks: ['g:n3-beki', 'g:n3-mono-da', 'g:n3-koto-da', 'g:n3-koto-instruction', 'g:n3-shika-nai', 'g:n3-koto-wa-nai', 'g:n3-nai-de-sumu', 'g:n3-niwa-purpose'] },
      { id: 'n3-4', title: 'Because of, thanks to, by means of', jp: '原因・手段', goal: 'Say what caused a result, good or bad, and by what means.', sample: ['{先生|せんせい}のおかげで{合格|ごうかく}できました。', 'Thanks to my teacher, I passed.'],
        bricks: ['g:n3-sei-de', 'g:n3-okage-de', 'g:n3-ni-yotte', 'g:n3-mono-dakara', 'g:n3-no-wa-kara-da', 'g:n3-wo-kikkake-ni', 'g:n3-koto-kara', 'g:n3-kekka'] },
      { id: 'n3-5', title: 'For, as, toward: viewpoint and role', jp: '立場・対象', goal: 'Say from whose point of view, in what role, toward whom, and compared with what.', sample: ['{私|わたし}にとって、{家族|かぞく}が{一番|いちばん}{大切|たいせつ}です。', 'For me, family matters most.'],
        bricks: ['g:n3-ni-totte', 'g:n3-toshite', 'g:n3-ni-taishite', 'g:n3-ni-kanshite', 'g:n3-ni-kurabete', 'g:n3-ni-shite-wa', 'g:n3-wari-ni', 'g:n3-kara-miru-to'] },
      { id: 'n3-6', title: 'Even if, no matter how, supposing', jp: '仮定・逆接', goal: 'Say what happens even if, no matter how, or supposing something.', sample: ['たとえ{雨|あめ}が{降|ふ}っても、{行|い}きます。', 'Even if it rains, I’ll go.'],
        bricks: ['g:n3-tatoe-temo', 'g:n3-donnani-temo', 'g:n3-kara-to-itte', 'g:n3-sae-ba', 'g:n3-to-shitara', 'g:n3-to-shitemo', 'g:n3-ni-shitemo', 'g:n3-tatte'] },
      { id: 'n3-7', title: 'Not only… even… precisely', jp: '強調・追加', goal: 'Add and stress: not only … but also, even, precisely, on top of that.', sample: ['{彼|かれ}は{英語|えいご}だけでなく、{中国語|ちゅうごくご}も{話|はな}せる。', 'He speaks not only English but Chinese too.'],
        bricks: ['g:n3-dake-de-naku', 'g:n3-sae', 'g:n3-koso', 'g:n3-nante', 'g:n3-ue-ni', 'g:n3-wa-mochiron', 'g:n3-made-even', 'g:n3-mo-ba-mo', 'g:n3-ni-kuwaete', 'g:n3-wo-hajime', 'g:n3-dokoro-ka', 'g:n3-suuryou-wa'] },
      { id: 'n3-8', title: 'The moment, every time, while', jp: '時点', goal: 'Tie events to a moment: while still, the moment, every time, as soon as.', sample: ['{家|いえ}を{出|で}たとたん、{雨|あめ}が{降|ふ}り{出|だ}した。', 'The moment I left the house, it started to rain.'],
        bricks: ['g:n3-uchi-ni', 'g:n3-tabi-ni', 'g:n3-totan-ni', 'g:n3-saichuu', 'g:n3-tokoro-ni', 'g:n3-ta-tokoro', 'g:n3-tokoro-datta', 'g:n3-shidai', 'g:n3-sai-ni', 'g:n3-tsuide-ni', 'g:n3-tochuu'] },
      { id: 'n3-9', title: 'Since, until, over a period', jp: '期間', goal: 'Say since when, not until when, and over what period.', sample: ['{日本|にほん}に{来|き}て{以来|いらい}、ずっと{東京|とうきょう}に{住|す}んでいる。', 'I’ve lived in Tokyo ever since I came to Japan.'],
        bricks: ['g:n3-te-hajimete', 'g:n3-te-kara-denai-to', 'g:n3-te-irai', 'g:n3-buri', 'g:n3-ta-kiri', 'g:n3-kara-ni-kakete', 'g:n3-to-douji-ni', 'g:n3-ue-de', 'g:n3-ni-watatte'] },
      { id: 'n3-10', title: 'Change: as … so …, keeps getting', jp: '変化', goal: 'Describe change: as one thing changes, so does another.', sample: ['{年|とし}をとるにつれて、{体|からだ}が{弱|よわ}くなる。', 'As you get older, your body gets weaker.'],
        bricks: ['g:n3-ni-tsurete', 'g:n3-ni-shitagatte', 'g:n3-ippou-da', 'g:n3-tsutsu-aru', 'g:n3-you-ni-natte-iru'] },
      { id: 'n3-11', title: 'Instead of, on the other hand, even though', jp: '対比', goal: 'Contrast two things: instead of, while, even though, as long as.', sample: ['{肉|にく}のかわりに{魚|さかな}を{食|た}べる。', 'I eat fish instead of meat.'],
        bricks: ['g:n3-kawari-ni', 'g:n3-ippou-de', 'g:n3-kuse-ni', 'g:n3-to-iu-yori', 'g:n3-kagiri', 'g:n3-nagara-mo', 'g:n3-ni-hanshite', 'g:n3-wa-betsu-to-shite'] },
      { id: 'n3-12', title: 'N3 compound verbs', jp: '複合動詞', goal: 'Read verb + verb compounds: half-done, to the end, redo, do to each other.', sample: ['{本|ほん}を{最後|さいご}まで{読|よ}みきった。', 'I read the book right to the end.'],
        bricks: ['g:n3-kakeru', 'g:n3-kiru', 'g:n3-ageru-finish', 'g:n3-dasu', 'g:n3-au', 'g:n3-naosu', 'g:n3-komu', 'g:n3-zurai', 'g:n3-toosu', 'g:n3-gatai', 'g:n3-ppanashi', 'g:n3-tate'] },
      { id: 'n3-13', title: 'Word endings: -ish, full of, prone to', jp: '接尾語', goal: 'Read endings that change a word: -ish, prone to, full of, aimed at.', sample: ['この{作文|さくぶん}は{間違|まちが}いだらけだ。', 'This essay is full of mistakes.'],
        bricks: ['g:n3-ppoi', 'g:n3-gachi', 'g:n3-darake', 'g:n3-teki', 'g:n3-muke-muki', 'g:n3-gimi', 'g:n3-me-ish', 'g:n3-suffix-ka-sei'] },
      { id: 'n3-14', title: 'I heard, they say, speaking of', jp: '伝聞・と言う', goal: 'Report what you heard and use the と言う family of phrases.', sample: ['{明日|あした}は{休|やす}みだということだ。', 'I hear tomorrow is a day off.'],
        bricks: ['g:n3-toiu-koto-da', 'g:n3-ni-yoru-to', 'g:n3-tte-hearsay', 'g:n3-to-iu-no-wa', 'g:n3-to-ieba', 'g:n3-to-ittemo', 'g:n3-to-iwarete-iru'] },
      { id: 'n3-15', title: 'Feelings, wishes and intentions', jp: '気持ち・意図', goal: 'Say what you did on purpose or by accident, what you wish, and what you can’t help.', sample: ['つい{食|た}べすぎてしまった。', 'I couldn’t help eating too much.'],
        bricks: ['g:n3-wazato-tsui', 'g:n3-sasete-morau', 'g:n3-te-moraitai', 'g:n3-tara-ii-noni', 'g:n3-you-ni-wish', 'g:n3-te-shouganai', 'g:n3-zu-niwa-irarenai', 'g:n3-furi-wo-suru', 'g:n3-koto-ni-emotion', 'g:n3-ta-tsumori', 'g:n3-te-miseru'] },
      { id: 'n3-16', title: 'Adverbs the exam loves', jp: '副詞', goal: 'Use the adverbs N3 tests: never, finally, at least, surely not, and sound words.', sample: ['{決|けっ}して{忘|わす}れません。', 'I will never forget.'],
        bricks: ['a:onomatopoeia', 'g:n3-neg-adverbs', 'g:n3-tsuini-kekkyoku', 'g:n3-semete-mushiro', 'g:n3-masaka-ittai'] },
      { id: 'n3-17', title: 'Seems, as if, there’s a risk', jp: '推量・様子', goal: 'Say it seems, as if, it’s unlikely, or there’s a risk.', sample: ['{台風|たいふう}が{来|く}るおそれがある。', 'There’s a risk a typhoon will hit.'],
        bricks: ['g:n3-ki-ga-suru', 'g:n3-ka-no-you-ni', 'g:n3-sou-mo-nai', 'g:n3-osore-ga-aru', 'g:n3-you-ga-nai', 'g:n3-you-to-shinai'] },
      { id: 'n3-18', title: 'Spoken endings', jp: '話し言葉', goal: 'Catch the endings of casual speech: っけ, じゃないか, かなにか.', sample: ['{会議|かいぎ}は{何時|なんじ}だっけ。', 'What time was the meeting again?'],
        bricks: ['g:n3-kke', 'g:n3-ja-nai-ka', 'g:n3-ka-nanika', 'g:n3-te-goran', 'g:n3-temo-shouganai', 'g:n3-koto-wa-ga'] },
      { id: 'n3-19', title: 'Formal phrases and degree', jp: '書き言葉・程度', goal: 'Read formal written phrases (based on, through, on behalf of) and degree words.', sample: ['{説明書|せつめいしょ}のとおりに{作|つく}った。', 'I made it exactly as the instructions said.'],
        bricks: ['g:n3-toori', 'g:n3-wo-moto-ni', 'g:n3-wo-komete', 'g:n3-wo-tooshite', 'g:n3-ni-kawatte', 'g:n3-hodo-degree', 'g:n3-kurai-degree', 'g:n3-ni-oite', 'g:n3-wo-chuushin-ni', 'g:n3-amari-excess', 'g:n3-dake-as-much'] },
    ],
  },
];

export const UNITS: Unit[] = STAGES.flatMap((s) => s.units);
export const UNIT_BY_ID = new Map(UNITS.map((u) => [u.id, u]));
export const STAGE_OF_UNIT = new Map(STAGES.flatMap((s) => s.units.map((u) => [u.id, s] as [string, Stage])));

/** Where a brick sits: its unit and index (the first place it appears). */
export const BRICK_POS = new Map<string, { unit: Unit; i: number }>();
for (const u of UNITS) u.bricks.forEach((b, i) => { if (!BRICK_POS.has(b)) BRICK_POS.set(b, { unit: u, i }); });

/** Position of each grammar point in the course (0-based, across all levels). */
export const GRAMMAR_ORDER = new Map<string, number>();
for (const u of UNITS) for (const b of u.bricks) if (b.startsWith('g:') && !GRAMMAR_ORDER.has(b.slice(2))) GRAMMAR_ORDER.set(b.slice(2), GRAMMAR_ORDER.size);

/** Study rank for a grammar point: course order, with B points after every S/A point of their level. */
export function courseRank(id: string, tier: string, fallback: number): number {
  const pos = GRAMMAR_ORDER.get(id);
  return (tier === 'B' ? 10000 : 0) + (pos ?? 5000 + fallback);
}

export const brickKind = (b: string) => b.slice(0, 1) as 'a' | 'g' | 'k';
export const brickRef = (b: string) => b.slice(2);
/** The card item id a brick is tracked by (grammar and kana), if any. */
export const brickItemId = (b: string) => (b.startsWith('g:') ? `g:${b.slice(2)}` : undefined);
