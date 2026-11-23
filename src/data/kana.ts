// Kana inventory with original mnemonics, rules and confusable sets.

export type KanaGroup = 'basic' | 'dakuten' | 'handakuten' | 'yoon' | 'extended';
export type Script = 'hiragana' | 'katakana';

export interface KanaItem {
  id: string; // "kana:あ"
  ch: string;
  script: Script;
  group: KanaGroup;
  romaji: string[]; // accepted answers, first = preferred (Hepburn)
  mnemonic?: string;
  row: string; // gojūon row label, e.g. "k"
}

// [kana, romaji alternatives, mnemonic]
type Row = [string, string, string][];

const HIRA_BASIC: Row = [
  ['あ', 'a', 'A cross with a swirl around it: you bite an apple and say "Ah!".'],
  ['い', 'i', 'Two eels swimming side by side: "ii" (ee-ls).'],
  ['う', 'u', 'A person bending over with a sore stomach: "oooh".'],
  ['え', 'e', 'A ninja dashing with a feather on his head: "Eh?! Where did he go?"'],
  ['お', 'o', 'A golfer swings and the ball (the dot) flies off: "Oh!".'],
  ['か', 'ka', 'A karate blade (the bent stroke) with a spark flying off: "Ka!".'],
  ['き', 'ki', 'An old key with two teeth: "key".'],
  ['く', 'ku', 'An open bird beak going "cuckoo".'],
  ['け', 'ke', 'A keg standing next to a tap.'],
  ['こ', 'ko', 'Two worms cohabiting, one above the other ("co-").'],
  ['さ', 'sa', 'A samurai’s face with a sword slash on his forehead. Its bottom curve bulges LEFT like a "c" (ち bulges right like a 5).'],
  ['し', 'shi', 'A fishing hook: "she" goes fishing.'],
  ['す', 'su', 'A swing with a loop: "swing → su".'],
  ['せ', 'se', 'A mouth with a fang that is about to "say" something.'],
  ['そ', 'so', 'A zig-zag thread: you "sew" with it.'],
  ['た', 'ta', 'It literally looks like the letters "t" + "a" (た).'],
  ['ち', 'chi', 'A cheerleader with a big "chin": it looks like the number 5. The bottom bulges RIGHT (さ bulges left).'],
  ['つ', 'tsu', 'A tsunami wave curling over.'],
  ['て', 'te', 'An outstretched arm (te 手 = hand) reaching out.'],
  ['と', 'to', 'A toe with a thorn stuck in it: "ow, my toe!".'],
  ['な', 'na', 'A nun kneeling by a cross, praying with a knot of rope.'],
  ['に', 'ni', 'A stick next to a knee (knee = "ni").'],
  ['ぬ', 'nu', 'Noodles twisted around chopsticks, with a loop at the end (め has none).'],
  ['ね', 'ne', 'A cat (neko) with a curled tail: the loop at the end is the tail.'],
  ['の', 'no', 'A "No entry" sign: a circle with a slash.'],
  ['は', 'ha', 'Someone laughing "Ha!" next to a pole.'],
  ['ひ', 'hi', 'A big grin going "hee-hee".'],
  ['ふ', 'fu', 'Mount Fuji with clouds and birds around it.'],
  ['へ', 'he', 'A small mountain: "hey, I climbed it!" (same shape in katakana).'],
  ['ほ', 'ho', 'Like は with an extra bar: a "ho"use with a chimney on top.'],
  ['ま', 'ma', 'A mast with two sails and a loop: "ma"st.'],
  ['み', 'mi', 'Looks like "21" in cursive: "me" (I) turned 21.'],
  ['む', 'mu', 'A cow’s face going "moo", with a dot for the nose ring.'],
  ['め', 'me', 'An eye (目 me) with a squiggle. No loop at the end, unlike ぬ.'],
  ['も', 'mo', 'A fishing hook with more worms on it: "more".'],
  ['や', 'ya', 'A yak with horns.'],
  ['ゆ', 'yu', 'A unique fish swimming in a U-turn.'],
  ['よ', 'yo', 'A yo-yo on a string.'],
  ['ら', 'ra', 'A rabbit with one ear up.'],
  ['り', 'ri', 'Two reeds by a river.'],
  ['る', 'ru', 'A route with a loop at the end. ろ has no loop.'],
  ['れ', 're', 'A man kneeling as if to retch. Same start as ね and わ, but the tail kicks out.'],
  ['ろ', 'ro', 'A road with no loop, unlike る.'],
  ['わ', 'wa', 'Like ね, but the tail curves inward like a wall.'],
  ['を', 'wo|o', 'Someone shouting "Whoa!" at a stop sign. Only used as the object particle を.'],
  ['ん', 'n|nn', 'A lowercase "n".'],
];

const KATA_BASIC: Row = [
  ['ア', 'a', 'An axe.'], ['イ', 'i', 'An easel.'], ['ウ', 'u', 'う with a hat on: "ooh" in a hat.'],
  ['エ', 'e', 'An I-beam for an elevator shaft. Same shape as the kanji 工.'], ['オ', 'o', 'An opera singer with arms out: "Oh~".'],
  ['カ', 'ka', 'か without the spark. Same shape as the kanji 力 (power).'], ['キ', 'ki', 'A key with two teeth.'],
  ['ク', 'ku', 'A cook’s hat. The first stroke is short; タ has an extra dash.'], ['ケ', 'ke', 'A "K" that fell over.'],
  ['コ', 'ko', 'A corner (コーナー).'], ['サ', 'sa', 'A saddle seen from the front.'],
  ['シ', 'shi', 'A smiling face looking up. The strokes rise up from the left, unlike ツ.'], ['ス', 'su', 'A stick figure skiing downhill.'],
  ['セ', 'se', 'Like せ, missing one vertical stroke.'], ['ソ', 'so', 'A sewing needle dropping straight down. The long stroke falls from the top, unlike ン.'],
  ['タ', 'ta', 'A taco with a dash: ク plus an extra stroke.'], ['チ', 'chi', 'A cheerleader with arms out.'],
  ['ツ', 'tsu', 'Two eyes looking down at a tsunami. The strokes fall from the top, unlike シ.'], ['テ', 'te', 'A telephone pole.'],
  ['ト', 'to', 'A totem pole with one branch.'], ['ナ', 'na', 'A knife (ナイフ) cross.'],
  ['ニ', 'ni', 'Two lines: ni = 2 (like the kanji 二).'], ['ヌ', 'nu', 'Chopsticks holding a noodle. ス has no crossing stroke.'],
  ['ネ', 'ne', 'A necktie on a hanger.'], ['ノ', 'no', 'A single slash: "No."'],
  ['ハ', 'ha', 'Two lines spreading out like a laugh: "Ha!" (like the kanji 八).'], ['ヒ', 'hi', 'A heel kicking.'],
  ['フ', 'fu', 'A hook like the slope of Mount Fuji. It is ワ without its left stroke.'], ['ヘ', 'he', 'Same as hiragana へ.'],
  ['ホ', 'ho', 'A holy cross with two candles.'], ['マ', 'ma', 'A mama’s apron.'],
  ['ミ', 'mi', 'Three lines: mi = 3 (mittsu).'], ['ム', 'mu', 'A cow’s nose: "moo".'],
  ['メ', 'me', 'An X marking the spot. Mark it with your eye (me).'], ['モ', 'mo', 'Like も, but more square.'],
  ['ヤ', 'ya', 'A yak’s horn.'], ['ユ', 'yu', 'A U-turn sign.'], ['ヨ', 'yo', 'A backwards E: "Yo!".'],
  ['ラ', 'ra', 'A rabbit’s ears over a hook.'], ['リ', 'ri', 'Same as り, straighter.'],
  ['ル', 'ru', 'Two roots growing down.'], ['レ', 're', 'A bent ruler / check mark.'],
  ['ロ', 'ro', 'A square road (same shape as 口 "mouth").'], ['ワ', 'wa', 'A wine glass. It is ウ without the top dot.'],
  ['ヲ', 'wo|o', 'Like ヨ with a slash: rarely used.'], ['ン', 'n|nn', 'Like ソ, but the long stroke sweeps up from the bottom.'],
];

const DAKU: [string, string][] = [
  ['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go'],
  ['ざ', 'za'], ['じ', 'ji|zi'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo'],
  ['だ', 'da'], ['ぢ', 'ji|di'], ['づ', 'zu|du'], ['で', 'de'], ['ど', 'do'],
  ['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo'],
];
const HANDAKU: [string, string][] = [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']];
const YOON_BASE: [string, string][] = [
  ['き', 'ky'], ['し', 'sh'], ['ち', 'ch'], ['に', 'ny'], ['ひ', 'hy'], ['み', 'my'], ['り', 'ry'],
  ['ぎ', 'gy'], ['じ', 'j'], ['び', 'by'], ['ぴ', 'py'],
];
const KATA_EXT: [string, string][] = [
  ['ファ', 'fa'], ['フィ', 'fi'], ['フェ', 'fe'], ['フォ', 'fo'], ['ティ', 'ti|thi'], ['ディ', 'di|dhi'], ['トゥ', 'tu|twu'], ['ドゥ', 'du|dwu'],
  ['ウィ', 'wi'], ['ウェ', 'we'], ['ウォ', 'wo'], ['ヴァ', 'va'], ['ヴィ', 'vi'], ['ヴ', 'vu'], ['ヴェ', 've'], ['ヴォ', 'vo'],
  ['シェ', 'she'], ['ジェ', 'je'], ['チェ', 'che'], ['ツァ', 'tsa'], ['デュ', 'dyu|dhu'], ['フュ', 'fyu'],
];

const toKata = (s: string) => [...s].map((c) => { const cp = c.codePointAt(0)!; return cp >= 0x3041 && cp <= 0x3096 ? String.fromCodePoint(cp + 0x60) : c; }).join('');
const rowOf = (romaji: string) => (romaji === 'n' || romaji.startsWith('n|') ? 'n' : romaji.length === 1 ? 'vowel' : romaji.replace(/[aeiou].*$/, '') || 'vowel');

function build(): KanaItem[] {
  const out: KanaItem[] = [];
  const add = (ch: string, script: Script, group: KanaGroup, romaji: string, mnemonic?: string) =>
    out.push({ id: `kana:${ch}`, ch, script, group, romaji: romaji.split('|'), mnemonic, row: rowOf(romaji.split('|')[0]) });
  for (const [ch, r, m] of HIRA_BASIC) add(ch, 'hiragana', 'basic', r, m);
  for (const [ch, r] of DAKU) add(ch, 'hiragana', 'dakuten', r);
  for (const [ch, r] of HANDAKU) add(ch, 'hiragana', 'handakuten', r);
  for (const [base, r] of YOON_BASE) for (const [small, v] of [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o']]) add(base + small, 'hiragana', 'yoon', r + v);
  for (const [ch, r, m] of KATA_BASIC) add(ch, 'katakana', 'basic', r, m);
  for (const [ch, r] of DAKU) add(toKata(ch), 'katakana', 'dakuten', r);
  for (const [ch, r] of HANDAKU) add(toKata(ch), 'katakana', 'handakuten', r);
  for (const [base, r] of YOON_BASE) for (const [small, v] of [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o']]) add(toKata(base + small), 'katakana', 'yoon', r + v);
  for (const [ch, r] of KATA_EXT) add(ch, 'katakana', 'extended', r);
  return out;
}

export const KANA: KanaItem[] = build();
export const KANA_BY_ID = new Map(KANA.map((k) => [k.id, k]));

/** Grid layout of the basic gojūon chart (null = empty cell). */
export const GOJUON_ROWS: (string | null)[][] = [
  ['あ', 'い', 'う', 'え', 'お'], ['か', 'き', 'く', 'け', 'こ'], ['さ', 'し', 'す', 'せ', 'そ'], ['た', 'ち', 'つ', 'て', 'と'],
  ['な', 'に', 'ぬ', 'ね', 'の'], ['は', 'ひ', 'ふ', 'へ', 'ほ'], ['ま', 'み', 'む', 'め', 'も'], ['や', null, 'ゆ', null, 'よ'],
  ['ら', 'り', 'る', 'れ', 'ろ'], ['わ', null, null, null, 'を'], ['ん', null, null, null, null],
];
export const DAKUTEN_ROWS: string[][] = [
  ['が', 'ぎ', 'ぐ', 'げ', 'ご'], ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], ['だ', 'ぢ', 'づ', 'で', 'ど'], ['ば', 'び', 'ぶ', 'べ', 'ぼ'], ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'],
];
export const toKatakana = toKata;

/** Sets of characters that learners commonly confuse. Each set is drilled together. */
export const CONFUSABLE_SETS: { chars: string[]; tip: string }[] = [
  { chars: ['ぬ', 'め'], tip: 'ぬ has a loop at the end (noodle knot); め does not.' },
  { chars: ['わ', 'れ', 'ね'], tip: 'Same left stroke. わ curves in, れ kicks out, ね ends with a loop (cat tail).' },
  { chars: ['る', 'ろ'], tip: 'る ends with a loop; ろ is open.' },
  { chars: ['さ', 'ち'], tip: 'さ’s bottom curve bulges left like a "c"; ち bulges right like the number 5.' },
  { chars: ['は', 'ほ'], tip: 'ほ has an extra horizontal bar on top (house with a chimney).' },
  { chars: ['き', 'さ'], tip: 'き has two horizontal bars; さ has one.' },
  { chars: ['い', 'り'], tip: 'り’s right stroke is long and drops down; い’s strokes are about the same height.' },
  { chars: ['こ', 'に'], tip: 'に has a vertical stroke on the left (knee + stick).' },
  { chars: ['あ', 'お', 'め'], tip: 'あ has a cross and a swirl, お has a dot (golf ball), and め has no cross.' },
  { chars: ['シ', 'ツ'], tip: 'シ: the dots sit to the left and the long stroke sweeps UP. ツ: the dots sit on top and the long stroke falls DOWN.' },
  { chars: ['ソ', 'ン'], tip: 'ソ: the long stroke falls from the top. ン: it sweeps up from the bottom.' },
  { chars: ['ク', 'ケ', 'タ'], tip: 'ク = hat. タ = ク plus an inner dash. ケ = a K lying down, with its stroke going through.' },
  { chars: ['ウ', 'ワ', 'フ'], tip: 'ウ has a top dot plus a box, ワ is the box without the dot, and フ is just the hook (no left stroke).' },
  { chars: ['コ', 'ユ', 'ロ'], tip: 'コ is open on the left, ユ is open on the top, and ロ is closed.' },
  { chars: ['チ', 'テ', 'ナ'], tip: 'チ has a slanted top, テ has two flat bars, and ナ is a simple cross.' },
  { chars: ['ス', 'ヌ'], tip: 'ヌ has an extra crossing stroke (a chopstick).' },
  { chars: ['マ', 'ム', 'ア'], tip: 'マ: hook + dot. ム: triangle + dot. ア: hook + a long slash.' },
  { chars: ['ル', 'レ'], tip: 'ル has two strokes (roots), レ has one.' },
  { chars: ['ノ', 'メ'], tip: 'メ is ノ with a second, crossing stroke.' },
];

/** Rules pages — compact reference for the kana module. */
export const KANA_RULES: { title: string; body: string; examples: [string, string][] }[] = [
  {
    title: 'Dakuten ゛ (voicing)',
    body: 'Two small marks voice the consonant: k→g, s→z, t→d, h→b (ほ ho → ぼ bo). The p-sounds use a small circle instead (see ゜ below). じ and ぢ both sound "ji", and ず and づ both sound "zu". In modern words じ/ず are the normal spelling; ぢ/づ appear mainly in compounds (はな+ち → はなぢ "nosebleed") and in repeated sounds (つづく).',
    examples: [['かき → かぎ', 'oyster → key'], ['さる → ざる', 'monkey → strainer'], ['てんき → でんき', 'weather → electricity'], ['はか → ばか', 'grave → fool']],
  },
  {
    title: 'Handakuten ゜ (p-sound)',
    body: 'A small circle on the h-row makes a p-sound: は→ぱ, ほ→ぽ. Only the h-row takes it, so the h-row is the only one with two marks: ほ ho, ぼ bo (゛), ぽ po (゜). It is common in onomatopoeia (ぺらぺら fluent, ぴかぴか sparkling) and in loanwords (パン bread).',
    examples: [['ほ / ぼ / ぽ', 'ho / bo / po'], ['パン', 'bread'], ['ぺらぺら', 'fluently'], ['ピアノ', 'piano']],
  },
  {
    title: 'Yōon: small ゃ ゅ ょ',
    body: 'A small ゃゅょ after an i-column kana merges with it into ONE syllable (one beat): き+ゃ = きゃ "kya". If the ゃ is full size, it is a separate beat: きや = "ki-ya". The JLPT 漢字読み section tests exactly this difference (びょういん hospital vs びよういん beauty salon).',
    examples: [['びょういん', 'hospital (byō-in)'], ['びよういん', 'beauty salon (bi-yō-in)'], ['しゃしん', 'photo'], ['りょこう', 'travel']],
  },
  {
    title: 'Sokuon: small っ (double consonant)',
    body: 'A small っ is a one-beat pause before the next consonant, so that consonant is doubled: きって "kit-te". The JLPT tests whether you hear and see it: きて (come) vs きって (stamp), いた (was) vs いった (went).',
    examples: [['きって', 'stamp'], ['きて', 'come (te-form)'], ['がっこう', 'school'], ['ちょっと', 'a little']],
  },
  {
    title: 'Long vowels',
    body: 'A long vowel takes 2 beats. In hiragana: ああ, いい, うう, ええ/えい, おお/おう. Most long "ō" sounds are written おう (がっこう), and most long "ē" sounds are written えい (せんせい). A few words use おお (おおきい, とおい, こおり). In katakana a dash ー lengthens the vowel (コーヒー). Long vs short is a top JLPT trap: おばさん aunt vs おばあさん grandmother, ここ here vs こうこう high school.',
    examples: [['おばさん / おばあさん', 'aunt / grandmother'], ['ゆき / ゆうき', 'snow / courage'], ['え / ええ', 'picture / yes'], ['ビル / ビール', 'building / beer']],
  },
  {
    title: 'Particles は, へ, を',
    body: 'As particles, は is read "wa", へ is read "e", and を is read "o". Everywhere else they keep their normal sounds (は = ha, へ = he).',
    examples: [['わたしは', 'watashi wa'], ['がっこうへ', 'gakkō e'], ['パンをたべる', 'pan o taberu']],
  },
  {
    title: 'Katakana for loanwords: reading rules',
    body: 'Loanwords fit English into Japanese sounds. Every consonant needs a vowel: "cup" → カップ. L and R both become the r-row: "rice/lice" → ライス. A final "-er" or "-or" becomes ー: "computer" → コンピューター. "ti/di" become ティ/ディ: "party" → パーティー. "v" becomes the b-row or ヴ: "violin" → バイオリン. "th" becomes s/z: "three" → スリー. Sound the katakana out loud and you will usually hear the English word.',
    examples: [['コンピューター', 'computer'], ['パーティー', 'party'], ['テレビ', 'TV'], ['アルバイト', 'part-time job (from German Arbeit)'], ['スマホ', 'smartphone (shortened)']],
  },
  {
    title: 'Extended katakana combinations',
    body: 'Small ァィゥェォ after a katakana create sounds Japanese did not have: ファ (fa), ティ (ti), ウィ (wi), ヴ (vu), シェ (she), チェ (che), ジェ (je). They are used only in loanwords and foreign names.',
    examples: [['フォーク', 'fork'], ['ウィンドウ', 'window'], ['シェフ', 'chef'], ['チェック', 'check']],
  },
];
