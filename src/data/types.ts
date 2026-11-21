// Shared data types — used by both the build pipeline and the app.

export type Level = 5 | 4 | 3;
export const LEVELS: Level[] = [5, 4, 3];

/** [surface, base form, reading (hiragana), pos code, pos detail, conjugation form] */
export type Token = [string, string, string, string, string?, string?];

export interface VocabEntry {
  id: string; // e.g. "v5-0001"
  l: Level;
  w: string; // written form as in the JLPT list
  r: string; // reading
  m: string; // concise meaning
  alt?: string[]; // alternative written forms
  g?: string[]; // extra dictionary senses
  p?: string[]; // JMdict part-of-speech codes (first sense)
  uk?: 1; // usually written in kana
  a?: number[]; // pitch accent (downstep mora; 0 = heiban)
  f: number; // corpus frequency (# example sentences containing it)
  k?: string[]; // kanji used in the word
  s?: number[]; // example sentence ids
  rank: number; // study priority within level (1 = first); for extra words, within the extra set
  x?: 1; // optional "N3+ extra" word (N2 in the unofficial lists, used by N3 tests): never in the quota
}

export interface KanjiPart {
  e: string; // element
  pos?: string; // left/right/top/bottom/...
  phon?: 1; // phonetic (sound) component
  rad?: 1; // radical
}

export interface KanjiEntry {
  c: string;
  l: number; // 5/4/3 = study level, 2/1 = beyond N3, 0 = unlisted
  m: string[];
  on: string[]; // katakana
  kun: string[]; // hiragana, '.' marks okurigana
  st: number; // strokes
  gr?: number; // school grade
  fr?: number; // newspaper frequency rank
  parts?: KanjiPart[];
  comp?: string[]; // all components (KRADFILE)
  phon?: string; // phonetic component
  fam?: string[]; // kanji sharing the phonetic component
  look?: string[]; // look-alike kanji
  v?: string[]; // vocab ids (N5–N3) containing this kanji
  rank: number;
}

export interface Sentence {
  id: number;
  j: string;
  e: string;
  t: Token[];
}

export const POS_LABEL: Record<string, string> = {
  n: 'noun', v: 'verb', adj: 'i-adjective', adv: 'adverb', prt: 'particle', aux: 'auxiliary',
  adn: 'pre-noun adjectival', conj: 'conjunction', int: 'interjection', sym: 'symbol', pre: 'prefix', fil: 'filler',
};

// ---------------------------------------------------------------- grammar (built from content/grammar)
export interface GrammarExample { j: string; e: string; lit?: string; t: Token[] }
export type GrammarQuiz =
  | { k: 'c'; s: string; o: string[]; a: number; x?: string }
  | { k: 'o'; b: string; parts: string[]; af: string; star: number; en?: string };

// ---------------------------------------------------------------- sentence anatomy (built from content/anatomy)
/** Text fields carry {漢字|よみ} furigana marks and **bold**. */
export type ABlock =
  | { k: 'h' | 'p' | 'tip'; t: string }
  | { k: 'list'; items: string[] }
  | { k: 'ex'; e: GrammarExample[] }
  | { k: 'table'; head: string[]; rows: string[][] }
  | { k: 'parse'; parts: [string, string][]; en: string };
export interface AnatomyLesson { id: string; n: number; title: string; jp: string; lv: Level; why: string; b: ABlock[]; q: GrammarQuiz[]; see?: string[] }

/** 言い換え類義: underlined part + 4 options (first is correct), each with its English. */
export interface IkItem {
  /** v: list word id; w/wr: the word tested (also set when it isn't on the list) */
  id: string; l: Level; v?: string; w: string; wr: string; whole: boolean;
  before: Token[]; target: Token[]; after: Token[];
  o: { text: string; t: Token[]; g: string; vid?: string }[];
  x?: string;
}
/** 用法: 4 sentences using the word (first is correct); wrong ones carry the fix. */
export interface YhItem {
  id: string; l: Level; v?: string; w: string; wr: string; wt: Token[];
  o: { text: string; before: Token[]; word: Token[]; after: Token[]; fix?: string }[];
  x: string;
}
export interface VocabQData { iikae: IkItem[]; youhou: YhItem[] }

export interface GrammarPoint {
  id: string; // "n5-wa-topic"
  l: Level;
  tier: 'S' | 'A' | 'B';
  p: string;
  m: string;
  f: string[];
  x: string;
  h: string;
  n?: string;
  ex: GrammarExample[];
  mis?: string[];
  cmp?: [string, string][];
  q: GrammarQuiz[];
  d?: string;
  tags?: string[];
  corpus?: number[]; // extra Tatoeba sentence ids that match this pattern
  rank: number;
}

/** 読解: a run of tokens, underlined (u = 0 plain underline, 1.. numbered ①②) or not; x = a numbered blank (文章の文法) */
export interface RRun { t: Token[]; u?: number; x?: number }
/** one line of a passage: p text, h heading, r right-aligned, li bullet, tr/th table row, note footnote */
export interface RBlock { k: 'p' | 'h' | 'r' | 'li' | 'tr' | 'th' | 'note'; c: RRun[][]; gap?: 1 }
export interface RQuestion { q: Token[]; o: Token[][]; why: string } // o[0] is the answer
export type PassageKind = 'short' | 'mid' | 'long' | 'info';
export interface Passage {
  id: string;
  l: Level;
  kind: PassageKind;
  title: string;
  b: RBlock[];
  qs: RQuestion[];
  en: string;
  /** length in characters and the exam-pace time for it */
  chars: number;
  sec: number;
}

// ---------------------------------------------------------------- 文章の文法 (public/data/bunsho.json)
export type BunshoTag = 'conj' | 'demo' | 'end' | 'particle' | 'adverb' | 'voice' | 'give' | 'form';
/** one blank: o[0] is the answer */
export interface BunshoQ { o: Token[][]; tag: BunshoTag; why: string }
export interface Bunsho {
  id: string;
  l: Level;
  title: string;
  /** passage blocks; blanks are runs with x = 1..n */
  b: RBlock[];
  qs: BunshoQ[];
  en: string;
  chars: number;
  sec: number;
}

// ---------------------------------------------------------------- listening (public/data/listening.json)
export type ListenKind = 'kadai' | 'point' | 'gaiyo' | 'hatsuwa' | 'sokuji';
export type Speaker = 'N' | 'F' | 'M' | 'F2' | 'M2';
/** a timed stretch of the audio: k = setup / question / second question / line / option, i = its index */
export interface LSeg { k: 's' | 'q' | 'q2' | 'l' | 'o'; i: number; a: number; b: number }
export interface ListenItem {
  id: string;
  l: Level;
  kind: ListenKind;
  setup: Token[];
  q: Token[];
  lines: { s: Speaker; t: Token[] }[];
  /** options in the order they are printed / spoken */
  o: Token[][];
  /** index of the correct option */
  a: number;
  why: string;
  en: string;
  scene?: string;
  /** options are only heard, not printed (gaiyo, hatsuwa, sokuji) */
  spoken: boolean;
  /** audio file under data/, present once audio is built */
  audio?: string;
  dur?: number;
  segs?: LSeg[];
}
