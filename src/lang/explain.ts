/**
 * "Why is this sentence built like this?" for any tokenized sentence:
 *  - the phrases (文節) and the job each one does, read off the particle that ends it
 *    (は = topic, を = object, に = time/target/place …), the main verb at the end, and clauses that
 *    describe the noun after them
 *  - each verb or adjective broken into dictionary form + the endings stacked on it
 *  - the grammar points it uses, from the endings and particles plus each point's detection pattern
 * Labels are worked out automatically from the tokenizer, so they are a guide, not a parse tree.
 */
import type { GrammarPoint, Token } from '../data/types';

// ------------------------------------------------------------------ phrases
const INDEPENDENT = new Set(['n', 'v', 'adj', 'adv', 'adn', 'conj', 'int', 'pre']);
const isHead = (t: Token) => INDEPENDENT.has(t[3]) && t[4] !== '非自立' && t[4] !== '接尾';

/**
 * Cuts a tokenized sentence into phrase-sized chunks (文節): each content word with the particles,
 * endings and helper verbs that hang off it. Nouns in a row stay together (日本 + 語), and a word after
 * この/お stays with it.
 */
export function chunkTokens(t: Token[]): Token[][] {
  const out: Token[][] = [];
  for (const tok of t) {
    const cur = out[out.length - 1];
    const prev = cur?.[cur.length - 1];
    const start = isHead(tok) && !!cur
      && prev![3] !== 'pre' && prev![3] !== 'adn'
      && !(tok[3] === 'n' && prev![3] === 'n' && prev![4] !== '非自立')
      && !(tok[3] === 'v' && tok[1] === 'する' && prev![3] === 'n' && prev![4] === 'サ変接続');
    if (!cur || start) out.push([tok]); else cur.push(tok);
  }
  // a leading symbol (「) belongs to the next chunk
  if (out.length > 1 && out[0].every((x) => x[3] === 'sym')) out.splice(0, 2, [...out[0], ...out[1]]);
  return out;
}

/** Joins the shortest neighbouring chunks until there are at most `max`. */
export function capChunks(chunks: Token[][], max = 6): Token[][] {
  const c = chunks.map((x) => [...x]);
  const len = (x: Token[]) => x.reduce((a, t) => a + t[0].length, 0);
  while (c.length > max) {
    let best = 0;
    for (let i = 1; i < c.length - 1; i++) if (len(c[i]) + len(c[i + 1]) < len(c[best]) + len(c[best + 1])) best = i;
    c.splice(best, 2, [...c[best], ...c[best + 1]]);
  }
  return c;
}
export const chunkText = (c: Token[]) => c.map((t) => t[0]).join('');

// ------------------------------------------------------------------ what particles do
export type Tone = 'topic' | 'subject' | 'object' | 'place' | 'time' | 'link' | 'main' | 'describe' | 'other';
interface P { tone: Tone; short: string; long: string; g?: string }
const PRT: Record<string, P> = {
  'は|係助詞': { tone: 'topic', short: 'topic', long: 'は marks the topic: “as for …”. The rest of the sentence comments on it.', g: 'n5-wa-topic' },
  'も|係助詞': { tone: 'topic', short: '“also”', long: 'も = “also / too”, or “even” with numbers. It replaces は, が or を.', g: 'n5-mo-also' },
  'が|格助詞': { tone: 'subject', short: 'subject', long: 'が marks the subject: who or what does it, or is it.', g: 'n5-ga-subject' },
  'が|接続助詞': { tone: 'link', short: '“…, but”', long: 'が after a full clause = “…, but” (or a soft “and”).', g: 'n5-ga-kedo-but' },
  'を|格助詞': { tone: 'object', short: 'object', long: 'を marks the object: what the verb acts on (or the route you move through).', g: 'n5-wo-object' },
  'に|格助詞': { tone: 'place', short: 'target / time / place', long: 'に points at a target: the time something happens, where something is, where you go, or who you give to.' },
  'に|副詞化': { tone: 'describe', short: 'how (adverb)', long: 'に after a な-adjective makes it an adverb: 静かに = quietly.', g: 'n5-adverb-ku-ni' },
  'へ|格助詞': { tone: 'place', short: 'direction', long: 'へ = “toward”, the direction of movement.', g: 'n5-ni-he-destination' },
  'で|格助詞': { tone: 'place', short: 'where / by what', long: 'で marks where an action happens, or the tool, means or language used.', g: 'n5-de-place' },
  'と|格助詞': { tone: 'other', short: '“with” / quote', long: 'と = “with” someone, or marks what was said or thought (〜と言う / 〜と思う).', g: 'n5-to-and-with' },
  'と|並立助詞': { tone: 'other', short: '“and”', long: 'と between nouns = “and” (a complete list).', g: 'n5-to-and-with' },
  'と|接続助詞': { tone: 'link', short: '“when / if”', long: 'と after a verb = “when / whenever / if”: the result follows naturally.', g: 'n4-to-conditional' },
  'から|格助詞': { tone: 'place', short: '“from”', long: 'から after a noun = “from” (a place, time or person).', g: 'n5-kara-made' },
  'から|接続助詞': { tone: 'link', short: '“because”', long: 'から after a clause = “because / so”: the reason comes first.', g: 'n5-kara-because' },
  'まで|副助詞': { tone: 'place', short: '“until / as far as”', long: 'まで = “until” (time) or “as far as” (place).', g: 'n5-kara-made' },
  'より|格助詞': { tone: 'other', short: '“than”', long: 'より = “than” in comparisons (or a formal “from”).', g: 'n5-yori-hou-ga' },
  'の|連体化': { tone: 'describe', short: '→ next noun', long: 'の links to the next noun: “X’s …” / “… of X”.', g: 'n5-no-possessive' },
  'の|格助詞': { tone: 'subject', short: 'subject in a clause', long: 'の inside a describing clause works like が: 母の作った料理 = the food mother made.', g: 'n4-relative-clauses' },
  'や|並立助詞': { tone: 'other', short: '“and” (examples)', long: 'や = “A, B and so on”: a list of examples.', g: 'n5-ya-nado' },
  'て|接続助詞': { tone: 'link', short: 'て-form: “and…”', long: 'The て-form links this action to what follows: “… and then”, a reason, or a helper verb.', g: 'n5-te-form' },
  'で|接続助詞': { tone: 'link', short: 'て-form: “and…”', long: 'The て-form (で after ん/ぐ/ぶ/む verbs) links this action to what follows.', g: 'n5-te-form' },
  'ば|接続助詞': { tone: 'link', short: '“if”', long: 'ば = “if”: a condition for what follows.', g: 'n4-ba-conditional' },
  'ので|接続助詞': { tone: 'link', short: '“because”', long: 'ので = “because / since”: a softer, more objective reason than から.', g: 'n4-node' },
  'のに|接続助詞': { tone: 'link', short: '“even though”', long: 'のに = “even though” (and the speaker is surprised or unhappy).', g: 'n4-noni-despite' },
  'けど|接続助詞': { tone: 'link', short: '“but”', long: 'けど = “but / although”.', g: 'n5-ga-kedo-but' },
  'けれど|接続助詞': { tone: 'link', short: '“but”', long: 'けれど = “but / although”.', g: 'n5-ga-kedo-but' },
  'けれども|接続助詞': { tone: 'link', short: '“but”', long: 'けれども = “but / although”.', g: 'n5-ga-kedo-but' },
  'ながら|接続助詞': { tone: 'link', short: '“while”', long: 'ながら = doing two things at once: “while …”.', g: 'n5-nagara' },
  'し|接続助詞': { tone: 'link', short: '“and also”', long: 'し lists reasons or points: “… and also …”.', g: 'n4-shi' },
  'たり|並立助詞': { tone: 'link', short: '“things like”', long: '〜たり〜たりする = do things like A and B.', g: 'n5-tari-tari' },
  'だり|並立助詞': { tone: 'link', short: '“things like”', long: '〜たり〜たりする = do things like A and B.', g: 'n5-tari-tari' },
  'だけ|副助詞': { tone: 'other', short: '“only”', long: 'だけ = “only / just”.', g: 'n5-dake' },
  'しか|係助詞': { tone: 'other', short: '“only” + neg.', long: 'しか + negative = “nothing but / only”, stressing too little.', g: 'n5-shika-nai' },
  'ばかり|副助詞': { tone: 'other', short: '“nothing but”', long: 'ばかり = “nothing but / always”.', g: 'n4-bakari' },
  'ほど|副助詞': { tone: 'other', short: '“to the extent”', long: 'ほど = “to the extent / about”; with a negative, “not as … as”.', g: 'n4-hodo-nai' },
  'くらい|副助詞': { tone: 'other', short: '“about”', long: 'くらい = “about” (an amount) or “so … that”.', g: 'n5-gurai-goro' },
  'ぐらい|副助詞': { tone: 'other', short: '“about”', long: 'ぐらい = “about” (an amount) or “so … that”.', g: 'n5-gurai-goro' },
  'でも|副助詞': { tone: 'other', short: '“even / … or so”', long: 'でも = “even”, or “… or something” in suggestions.', g: 'n4-demo' },
  'さえ|係助詞': { tone: 'other', short: '“even”', long: 'さえ = “even” (an extreme example).', g: 'n3-sae' },
  'こそ|係助詞': { tone: 'other', short: '“precisely”', long: 'こそ = “precisely this (and not anything else)”.', g: 'n3-koso' },
  'など|副助詞': { tone: 'other', short: '“and so on”', long: 'など = “and so on / things like”.', g: 'n4-toka-nado' },
  'ずつ|副助詞': { tone: 'other', short: '“each”', long: 'ずつ = “… each / … at a time”.', g: 'n4-zutsu' },
  'という|格助詞': { tone: 'describe', short: '“called / that”', long: 'という = “called …” or “the … that says …”, linking to the next noun.', g: 'n5-to-iu' },
  'って|格助詞': { tone: 'other', short: 'quote (casual)', long: 'って = casual と (quote) or は (topic).', g: 'n4-quoting' },
};
/** Particles made of several words (kuromoji keeps them as one token). */
const COMPOUND: Record<string, P> = {
  として: { tone: 'other', short: '“as” (role)', long: 'として = “as” (in the role of).', g: 'n3-toshite' },
  について: { tone: 'other', short: '“about”', long: 'について = “about / concerning”.', g: 'n4-ni-tsuite' },
  によって: { tone: 'other', short: '“by / depending on”', long: 'によって = “by” (agent or means), “due to”, or “depending on”.', g: 'n3-ni-yotte' },
  により: { tone: 'other', short: '“by / due to”', long: 'により = formal によって.', g: 'n3-ni-yotte' },
  にとって: { tone: 'other', short: '“for” (viewpoint)', long: 'にとって = “for X / from X’s point of view”.', g: 'n3-ni-totte' },
  に対して: { tone: 'other', short: '“toward / against”', long: 'に対して = “toward, against, in contrast to”.', g: 'n3-ni-taishite' },
  において: { tone: 'place', short: '“in / at” (formal)', long: 'において = formal で: “in, at”.', g: 'n3-ni-oite' },
  に関して: { tone: 'other', short: '“regarding”', long: 'に関して = “regarding / concerning”.', g: 'n3-ni-kanshite' },
  に関する: { tone: 'describe', short: '“about” → noun', long: 'に関する + noun = “… about X”.', g: 'n3-ni-kanshite' },
  を通して: { tone: 'other', short: '“through”', long: 'を通して = “through” (a medium or a whole period).', g: 'n3-wo-tooshite' },
  を通じて: { tone: 'other', short: '“through”', long: 'を通じて = “through / throughout”.', g: 'n3-wo-tooshite' },
  に従って: { tone: 'other', short: '“as / following”', long: 'に従って = “in accordance with”, or “as X changes, …”.', g: 'n3-ni-shitagatte' },
  につれて: { tone: 'other', short: '“as … changes”', long: 'につれて = “as X changes, Y changes too”.', g: 'n3-ni-tsurete' },
  にかけて: { tone: 'time', short: '“through”', long: 'AからBにかけて = “from A through B”.', g: 'n3-kara-ni-kakete' },
  にわたって: { tone: 'time', short: '“over” (a period)', long: 'にわたって = “over / throughout” a whole period or area.', g: 'n3-ni-watatte' },
  をはじめ: { tone: 'other', short: '“starting with”', long: 'をはじめ = “starting with / including”.', g: 'n3-wo-hajime' },
  どころか: { tone: 'link', short: '“far from”', long: 'どころか = “far from … / let alone”.', g: 'n3-dokoro-ka' },
  つつ: { tone: 'link', short: '“while”', long: 'つつ = formal ながら: “while”.', g: 'n3-tsutsu-aru' },
};
/** Grammar nouns (形式名詞): the noun carries a pattern, not a thing. */
const NOMINAL: Record<string, { label: string; g?: string }> = {
  わけ: { label: 'わけ: “it means / it’s not that”' }, はず: { label: 'はず: “should be”', g: 'n4-hazu' }, つもり: { label: 'つもり: “intend to”', g: 'n5-tsumori' },
  ところ: { label: 'ところ: “about to / just”', g: 'n4-tokoro' }, まま: { label: 'まま: “as it is”', g: 'n4-mama' }, うち: { label: 'うち: “while still”', g: 'n3-uchi-ni' },
  よう: { label: 'よう: “so that / like”' }, ため: { label: 'ため: “to / because”', g: 'n4-tame-ni' }, こと: { label: 'こと: “the act of”' }, の: { label: 'の: “-ing” (verb → noun)', g: 'n5-no-nominalizer' },
  せい: { label: 'せい: “because of” (bad)', g: 'n3-sei-de' }, おかげ: { label: 'おかげ: “thanks to”', g: 'n3-okage-de' }, たび: { label: 'たび: “every time”', g: 'n3-tabi-ni' },
  ほう: { label: 'ほう: “the … side / better”' }, もの: { label: 'もの: “thing / naturally”' }, かわり: { label: 'かわり: “instead”', g: 'n3-kawari-ni' }, とおり: { label: 'とおり: “just as”', g: 'n3-toori' },
};
/** Fixed strings that reliably mean one grammar point. */
const KEY: [RegExp, string][] = [
  [/わけでは(な|あり)|わけじゃな/, 'n3-wake-dewanai'], [/わけが(な|あり)/, 'n3-wake-ga-nai'], [/わけ(だ|です)/, 'n3-wake-da'],
  [/はず(だ|です|が|は)/, 'n4-hazu'], [/ことができ/, 'n4-koto-ga-dekiru'], [/[ただ]ことが(ある|あり)/, 'n5-ta-koto-ga-aru'],
  [/ことにし/, 'n4-koto-ni-suru'], [/ことにな/, 'n4-koto-ni-naru'], [/ようにな/, 'n4-you-ni-naru'], [/ようにし/, 'n4-you-ni-suru'],
  [/によると|によれば/, 'n3-ni-yoru-to'], [/かもしれ/, 'n4-kamoshirenai'], [/なければ(なら|いけ)|なくては(なら|いけ)|なきゃ/, 'n5-nakereba-naranai'],
  [/[たい]ほうが(いい|よい)/, 'n4-ta-hou-ga-ii'], [/に違いな/, 'n3-ni-chigainai'], [/とは限らな/, 'n3-to-wa-kagiranai'], [/べき/, 'n3-beki'],
  [/ばかり/, 'n4-bakari'], [/前に/, 'n5-mae-ni'], [/後で|あとで/, 'n5-ato-de'], [/ことがある/, 'n4-koto-ga-aru-sometimes'],
  [/(^|[。」])(そして|それから|しかし|だから|ですから)、|^でも、/, 'n5-conjunctions'],
  [/(書き|作り|仕|でき|出来|焼き|育て|まとめ)(上げ|上が|あげ|あが)/, 'n3-ageru-finish'],
];
const ENDING: Record<string, string> = { か: 'question', ね: '“…, right?”', よ: '“I tell you”', な: 'feeling / “don’t”', っけ: '“was it…?”', の: 'soft question/explanation', わ: 'soft emphasis', ぞ: 'strong emphasis' };

// ------------------------------------------------------------------ verb and adjective endings
interface E { label: string; g?: string }
const AUX: Record<string, E> = {
  ます: { label: 'polite', g: 'n5-masu' }, ない: { label: 'not', g: 'n5-nai-form' }, ぬ: { label: 'not' }, ん: { label: 'not' },
  た: { label: 'past', g: 'n5-ta-form' }, たい: { label: 'want to', g: 'n5-tai' }, らしい: { label: 'apparently', g: 'n4-rashii' },
  です: { label: 'is (polite)', g: 'n5-desu' }, べし: { label: 'should', g: 'n3-beki' }, まい: { label: 'won’t' }, ござる: { label: 'is (very polite)', g: 'n4-teineigo' },
};
const SUFFIX_VERB: Record<string, E> = {
  れる: { label: 'passive or “can”', g: 'n4-passive' }, られる: { label: 'passive or “can”', g: 'n4-passive' },
  せる: { label: 'make / let (causative)', g: 'n4-causative' }, させる: { label: 'make / let (causative)', g: 'n4-causative' },
  たがる: { label: 'shows signs of wanting', g: 'n4-tagaru' }, がる: { label: 'shows signs of feeling', g: 'n4-tagaru' },
};
const HELPER: Record<string, E> = {
  いる: { label: '-ing / state (ている)', g: 'n5-te-iru' }, ある: { label: 'done and left (てある)', g: 'n4-te-aru' },
  しまう: { label: 'completely / by accident (てしまう)', g: 'n4-te-shimau' }, ちゃう: { label: 'completely / by accident (ちゃう)', g: 'n4-te-shimau' }, じゃう: { label: 'completely / by accident (じゃう)', g: 'n4-te-shimau' },
  おく: { label: 'in advance (ておく)', g: 'n4-te-oku' }, とく: { label: 'in advance (とく)', g: 'n4-te-oku' }, みる: { label: 'try (てみる)', g: 'n4-te-miru' },
  いく: { label: 'goes on (ていく)', g: 'n4-te-iku-kuru' }, くる: { label: 'comes / up to now (てくる)', g: 'n4-te-iku-kuru' },
  くださる: { label: 'please (てください)', g: 'n5-te-kudasai' }, くれる: { label: 'for me (てくれる)', g: 'n4-te-ageru-kureru-morau' },
  もらう: { label: 'have someone do it (てもらう)', g: 'n4-te-ageru-kureru-morau' }, いただく: { label: 'have someone do it, humbly (ていただく)', g: 'n4-te-ageru-kureru-morau' },
  あげる: { label: 'for someone (てあげる)', g: 'n4-te-ageru-kureru-morau' }, ほしい: { label: 'want someone to (てほしい)', g: 'n4-te-hoshii' },
  みせる: { label: 'show / I’ll definitely (てみせる)', g: 'n3-te-miseru' }, なさる: { label: 'do (respectful)', g: 'n4-sonkeigo' },
  いける: { label: 'allowed (いけない = must not)', g: 'n5-te-wa-ikenai' }, いい: { label: 'OK / good', g: 'n5-te-mo-ii' }, よい: { label: 'OK / good', g: 'n5-te-mo-ii' },
  すぎる: { label: 'too much', g: 'n4-sugiru' }, やすい: { label: 'easy to', g: 'n4-yasui-nikui' }, にくい: { label: 'hard to', g: 'n4-yasui-nikui' },
  はじめる: { label: 'start to', g: 'n4-hajimeru-owaru' }, 始める: { label: 'start to', g: 'n4-hajimeru-owaru' }, おわる: { label: 'finish', g: 'n4-hajimeru-owaru' }, 終わる: { label: 'finish', g: 'n4-hajimeru-owaru' },
  続ける: { label: 'keep on', g: 'n4-hajimeru-owaru' }, 出す: { label: 'suddenly start', g: 'n3-dasu' }, だす: { label: 'suddenly start', g: 'n3-dasu' },
  かける: { label: 'half-done / about to', g: 'n3-kakeru' }, きる: { label: 'completely', g: 'n3-kiru' }, 切る: { label: 'completely', g: 'n3-kiru' },
  づらい: { label: 'hard to', g: 'n3-zurai' }, がたい: { label: 'hard to', g: 'n3-gatai' }, 合う: { label: 'each other', g: 'n3-au' }, 直す: { label: 're-do', g: 'n3-naosu' }, 込む: { label: 'into / deeply', g: 'n3-komu' },
  なる: { label: 'become', g: 'n5-naru' },
};

export interface Form { surface: string; base: string; parts: string[] }
export interface Explained {
  chunks: { t: Token[]; tone: Tone; label: string }[];
  forms: Form[];
  notes: { key: string; text: string }[];
  grammar: string[];
}

const content = (t: Token) => t[3] !== 'sym';
const startsForm = (c: Token[], k: number) => {
  const t = c[k];
  if ((t[3] === 'v' || t[3] === 'adj') && t[4] !== '非自立' && t[4] !== '接尾') return true;
  // 静か + だ/な, 勉強 + する: the noun-like stem carries the ending
  const nx = c[k + 1];
  if (t[3] !== 'n' || !nx || t[4] === '非自立') return false;
  if ((t[4] === '形容動詞語幹' || t[4] === 'サ変接続') && (nx[3] === 'aux' || nx[1] === 'する')) return true;
  return nx[3] === 'aux' && (nx[1] === 'です' || nx[1] === 'だ') && c.slice(k + 1).every((x) => x[3] !== 'n');
};

/** The endings stacked on a verb or adjective: 書いてください → 書く + て-form + please (てください). */
function formOf(c: Token[], from: number, grammar: Set<string>): { f: Form | null; end: number } {
  const head = c[from];
  const parts: string[] = [];
  let surface = head[0];
  let base = head[1];
  let end = from;
  for (let i = from + 1; i < c.length; i++) {
    const [s, b, , pos, detail, conj] = c[i];
    const prev = c[i - 1];
    let e: E | undefined;
    let take = true;
    if (pos === 'aux') {
      if (b === 'だ') e = conj === '体言接続' ? { label: 'な before a noun', g: 'n5-na-adj' }
        : prev[3] === 'v' ? { label: 'past', g: 'n5-ta-form' }
        : conj === '仮定形' ? { label: '“if” (なら)', g: 'n4-nara' }
        : conj === '連用形' ? { label: 'で: “is, and …”' }
        : { label: 'is (plain)', g: 'n5-da' };
      else if (b === 'た' && conj === '仮定形') e = { label: '“if / when” (たら)', g: 'n4-tara' };
      else if (b === 'う') e = prev[1] === 'です' || prev[1] === 'だ' ? { label: 'probably (でしょう / だろう)', g: 'n5-deshou' } : { label: '“let’s / I will” (volitional)', g: 'n4-volitional' };
      else e = AUX[b];
    } else if (pos === 'v' && detail === '接尾') e = SUFFIX_VERB[b];
    else if ((pos === 'v' || pos === 'adj') && detail === '非自立') e = HELPER[b];
    else if (pos === 'v' && b === 'する' && i === from + 1) base = head[0] + 'する';
    else if (pos === 'adj' && b === 'ない') e = { label: 'not', g: 'n5-ja-nai' };
    else if (pos === 'prt' && (s === 'て' || s === 'で') && detail === '接続助詞') e = { label: 'て-form', g: 'n5-te-form' };
    else if (pos === 'prt' && s === 'ば') e = { label: '“if” (ば)', g: 'n4-ba-conditional' };
    else if (pos === 'prt' && (s === 'たり' || s === 'だり')) e = { label: '“things like” (たり)', g: 'n5-tari-tari' };
    else if (pos === 'prt' && s === 'ながら') e = { label: '“while”', g: 'n5-nagara' };
    else if (pos === 'prt' && s === 'も' && (c[i + 1]?.[1] === 'いい' || c[i + 1]?.[1] === 'よい')) e = { label: 'even if → may (てもいい)', g: 'n5-te-mo-ii' };
    else if (pos === 'prt' && s === 'は' && c[i + 1]?.[1] === 'いける') e = { label: 'must not (てはいけない)', g: 'n5-te-wa-ikenai' };
    else take = pos === 'v' && detail !== '自立';
    if (!take) break;
    surface += s; end = i;
    if (e) { if (parts[parts.length - 1] !== e.label) parts.push(e.label); if (e.g) grammar.add(e.g); }
  }
  return { f: parts.length ? { surface, base, parts } : null, end };
}

/** Explains one tokenized sentence. `points` (all grammar) supplies the detection patterns. */
export function explainSentence(t: Token[], text: string, points: GrammarPoint[]): Explained {
  const chunks = chunkTokens(t);
  const grammar = new Set<string>();
  const notes = new Map<string, string>();
  const forms: Form[] = [];
  const lastContent = chunks.map((c) => c.some(content)).lastIndexOf(true);
  const out = chunks.map((c, i) => {
    const body = c.filter(content);
    const local: Form[] = [];
    for (let k = 0; k < c.length; k++) if (startsForm(c, k)) { const r = formOf(c, k, grammar); if (r.f) local.push(r.f); k = r.end; }
    forms.push(...local);
    if (!body.length) return { t: c, tone: 'other' as Tone, label: '' };
    // particles at the end (sentence-final ones are endings, not roles)
    const trail: Token[] = [];
    for (let k = body.length - 1; k >= 0 && body[k][3] === 'prt'; k--) trail.unshift(body[k]);
    const finals = trail.filter((x) => !!x[4]?.includes('終助詞') && (i === lastContent || x[0] !== 'か'));
    const roleP = trail.filter((x) => !finals.includes(x));
    const pd = (p: Token) => PRT[`${p[0]}|${p[4] ?? ''}`] ?? COMPOUND[p[0]];
    const yoruto = c[0][1] === 'よる' && trail[0]?.[0] === 'と';
    for (const p of trail) { const d = pd(p); if (d && !yoruto) { notes.set(p[0], d.long); if (d.g) grammar.add(d.g); } }
    const nom = c.find((x) => x[3] === 'n' && x[4] === '非自立' && NOMINAL[x[1]]);
    if (nom?.[1] && NOMINAL[nom[1]].g) grammar.add(NOMINAL[nom[1]].g!);
    if (i === lastContent) {
      const end = finals.map((x) => ENDING[x[0]]).filter(Boolean);
      const f = local[local.length - 1];
      const kind = body.some((x) => x[3] === 'v') ? 'verb' : body.some((x) => x[3] === 'adj') ? 'adjective' : 'noun + です/だ';
      return { t: c, tone: 'main' as Tone, label: `MAIN ${kind}${f ? ': ' + f.parts.join(', ') : ''}${end.length ? ' · ' + end.join(', ') : ''}` };
    }
    if (roleP.length) {
      const ds = roleP.map(pd).filter((d): d is P => !!d);
      if (ds.length) {
        const main = ds[ds.length - 1];
        const label = ds.length > 1 ? `${roleP.map((x) => x[0]).join('')}: ${ds.map((d) => d.short).join(' + ')}` : `${main.short} (${roleP[roleP.length - 1][0]})`;
        if (nom) return { t: c, tone: 'link' as Tone, label: `${NOMINAL[nom[1]].label} + ${roleP.map((x) => x[0]).join('')}` };
        if (yoruto) return { t: c, tone: 'other' as Tone, label: '“according to” (によると)' };
        return { t: c, tone: ds.length > 1 && main.tone === 'topic' ? ds[0].tone : main.tone, label };
      }
      return { t: c, tone: 'other' as Tone, label: roleP.map((x) => x[0]).join('') };
    }
    const last = body[body.length - 1];
    if (body.every((x) => x[3] === 'conj')) return { t: c, tone: 'link' as Tone, label: 'linking word' };
    if (body[0][3] === 'adv' && body.length <= 2) return { t: c, tone: 'describe' as Tone, label: 'adverb: how / how much' };
    if (body.length === 1 && last[3] === 'n' && last[4] === '副詞可能') return { t: c, tone: 'time' as Tone, label: 'time / amount (no particle)' };
    if (nom) return { t: c, tone: 'link' as Tone, label: NOMINAL[nom[1]].label };
    if (last[3] === 'v' || last[3] === 'adj' || last[3] === 'aux' || (last[3] === 'n' && last[4] === '形容動詞語幹')) {
      const nx = chunks[i + 1]?.find(content);
      const comma = c[c.length - 1][3] === 'sym';
      // a plain form (dictionary / た / ない / な) right before a real noun describes that noun
      const attributive = !comma && last[3] !== 'n' && (!last[5] || last[5] === '基本形' || last[5] === '体言接続');
      if (nx && nx[3] === 'n' && attributive && nx[4] !== '非自立' && nx[4] !== '特殊') { grammar.add('n4-relative-clauses'); return { t: c, tone: 'describe' as Tone, label: `describes ${nx[0]} →` }; }
      if (nx && nx[0] === 'そう' && attributive) { grammar.add('n4-sou-hearsay'); return { t: c, tone: 'link' as Tone, label: 'plain form + そう = “I heard”' }; }
      if (nx && nx[3] === 'n' && attributive) return { t: c, tone: 'link' as Tone, label: `plain form + ${nx[0]}…` };
      return { t: c, tone: 'link' as Tone, label: comma ? 'condition / reason, then a pause (、)' : 'links to what follows' };
    }
    if (last[3] === 'adn') return { t: c, tone: 'describe' as Tone, label: 'points at the next noun' };
    return { t: c, tone: 'other' as Tone, label: '' };
  });
  for (const [re, g] of KEY) if (re.test(text)) grammar.add(g);
  // the authored detection patterns, where they are specific: N4/N3 points with a literal of 3+ characters
  // (the N5 ones are short and broad, and the endings above already find those)
  for (const g of points) {
    if (!g.d || grammar.has(g.id) || g.l === 5 || NOISY.has(g.id)) continue;
    let re = REGEX.get(g.id);
    if (re === undefined) { re = specific(g.d) ? safeRe(g.d) : null; REGEX.set(g.id, re); }
    if (re && re.test(text)) grammar.add(g.id);
  }
  return { chunks: out, forms, notes: [...notes].map(([key, text]) => ({ key, text })), grammar: [...grammar] };
}
const REGEX = new Map<string, RegExp | null>();
const NOISY = new Set(['n4-zu-ni', 'n4-ageru-kureru-morau', 'n4-te-ageru-kureru-morau', 'n4-imperative', 'n4-you-da', 'n4-transitive-intransitive', 'n4-adj-suru', 'n4-te-iku-kuru']);
const safeRe = (s: string) => { try { return new RegExp(s); } catch { return null; } };
/** Longest run of plain characters in a pattern. */
const specific = (src: string) => Math.max(0, ...src.replace(/\\./g, '|').replace(/\[[^\]]*\]/g, '|').replace(/[()|?*+{}^$.]/g, '|').split('|').map((x) => x.length)) >= 3;
