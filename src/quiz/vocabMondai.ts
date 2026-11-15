/**
 * Generators for the JLPT 文字・語彙 question types that can be built from data:
 *  - 漢字読み (yomi): pick the reading of the underlined kanji word. Distractors use the mistakes the exam
 *    actually tests: voiced/unvoiced (か/が), long vs short vowel (こう/こ), small っ, ゅ/ょ, ん, and other
 *    on/kun readings of the same kanji.
 *  - 表記 (hyouki): pick the kanji for the underlined kana word. Distractors are look-alike kanji, kanji
 *    from the same phonetic family, same-reading kanji, and real homophone words (会う/合う).
 *  - 文脈規定 (bunmyaku): fill the blank. Distractors are words of the same type and level, conjugated to
 *    fit the slot exactly like the real exam.
 */
import type { KanjiEntry, Sentence, Token, VocabEntry } from '../data/types';
import { alignFurigana, hasKanji, isKanjiChar, toHira } from '../lang/jp';
import { conjugate, toConjugable, type Form } from '../lang/conjugate';

export type MondaiKind = 'yomi' | 'hyouki' | 'bunmyaku' | 'iikae' | 'youhou';
/** hand-written question types (content/vocabq), not generated */
export const AUTHORED: MondaiKind[] = ['iikae', 'youhou'];
export const MONDAI_INFO: Record<MondaiKind, { jp: string; title: string; instr: string; en: string; instrWhole?: string; enWhole?: string }> = {
  yomi: { jp: '漢字読み', title: 'Kanji reading', instr: '＿＿＿のことばの読み方として最もよいものを、１・２・３・４から一つえらびなさい。', en: 'Choose the reading of the underlined word.' },
  hyouki: { jp: '表記', title: 'Orthography', instr: '＿＿＿のことばを漢字で書くとき、最もよいものを、１・２・３・４から一つえらびなさい。', en: 'Choose the kanji for the underlined word.' },
  bunmyaku: { jp: '文脈規定', title: 'Context', instr: '（　　）に入れるのに最もよいものを、１・２・３・４から一つえらびなさい。', en: 'Choose the word that fits the blank.' },
  iikae: { jp: '言い換え類義', title: 'Paraphrase', instr: '＿＿＿に意味が最も近いものを、１・２・３・４から一つえらびなさい。', en: 'Choose the option closest in meaning to the underlined part.', instrWhole: '＿＿＿の文とだいたい同じ意味の文があります。１・２・３・４から最もよいものを一つえらんでください。', enWhole: 'Choose the sentence that means about the same as the underlined one.' },
  youhou: { jp: '用法', title: 'Usage', instr: 'つぎのことばの使い方として最もよいものを、１・２・３・４から一つえらびなさい。', en: 'Choose the sentence that uses the word correctly.' },
};

export interface Opt {
  text: string;
  why?: string;
  /** the real word this option is, when it is one (for confusion pairs) */
  vocabId?: string;
  /** 表記: [kanji in the answer, kanji swapped in] */
  kanji?: [string, string];
  /** hand-written options: tokens for furigana (言い換え) or [before, word, after] (用法) */
  t?: Token[];
  parts?: [Token[], Token[], Token[]];
}
export interface MondaiQ {
  kind: MondaiKind;
  /** the level the question is for (the word's level, or the hand-written item's) */
  l: number;
  v: VocabEntry;
  /** hand-written item id; whole = the whole sentence is underlined; note = explanation */
  aid?: string;
  whole?: boolean;
  note?: string;
  /** 言い換え: tokens of the underlined part. 用法: tokens of the headword */
  targetT?: Token[];
  /** sentence split around the target span */
  before: Token[];
  target: { surface: string; reading: string };
  after: Token[];
  sentence?: Sentence;
  options: Opt[];
  answer: number;
}

// ---------------------------------------------------------------- kana mutations (漢字読み distractors)

const VOICE: Record<string, string> = {};
for (const [a, b] of ['かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ', 'ただ', 'てで', 'とど', 'はば', 'ひび', 'ふぶ', 'へべ', 'ほぼ']) { VOICE[a] = b; VOICE[b] = a; }
const HANDAKU: Record<string, string> = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ', ぱ: 'は', ぴ: 'ひ', ぷ: 'ふ', ぺ: 'へ', ぽ: 'ほ' };
const O_ROW = new Set([...'おこそとのほもよろごぞどぼぽょ']);
const U_ROW = new Set([...'うくすつぬふむゆるぐずぶぷゅ']);
const E_ROW = new Set([...'えけせてねへめれげぜでべぺ']);
const I_ROW = new Set([...'きしちにひみりぎじびぴ']);
const GEMINABLE = new Set([...'かきくけこさしすせそたちつてとぱぴぷぺぽ']);

function plausible(s: string): boolean {
  if (!s || /^[んっゃゅょー]/.test(s) || /っ$/.test(s) || /っ[あいうえおなにぬねのまみむめもやゆよらりるれろわをんっ]/.test(s)) return false;
  for (let i = 0; i < s.length; i++) if ('ゃゅょ'.includes(s[i]) && !I_ROW.has(s[i - 1])) return false;
  return !/(.)\1\1/.test(s);
}

export interface Mut { s: string; why: string }
/** All single-step "classic mistake" variants of a reading segment. */
export function kanaMutations(r: string): Mut[] {
  const out: Mut[] = [];
  const add = (s: string, why: string) => { if (s !== r && plausible(s)) out.push({ s, why }); };
  for (let i = 0; i < r.length; i++) {
    const c = r[i], nx = r[i + 1];
    if (VOICE[c]) add(r.slice(0, i) + VOICE[c] + r.slice(i + 1), VOICE[c] > c ? 'voiced (゛) where it should be plain' : 'plain where it should be voiced (゛)');
    if (HANDAKU[c] && (r[i - 1] === 'っ' || r[i - 1] === 'ん' || HANDAKU[c] < c)) add(r.slice(0, i) + HANDAKU[c] + r.slice(i + 1), 'ぱ-row (゜) mix-up');
    if ((O_ROW.has(c) || U_ROW.has(c)) && nx === 'う') add(r.slice(0, i + 1) + r.slice(i + 2), 'long vowel shortened (う dropped)');
    if ((O_ROW.has(c) || U_ROW.has(c)) && nx !== 'う' && nx !== 'ゃ' && nx !== 'ゅ' && nx !== 'ょ') add(r.slice(0, i + 1) + 'う' + r.slice(i + 1), 'long vowel added (extra う)');
    if (E_ROW.has(c) && nx === 'い') add(r.slice(0, i + 1) + r.slice(i + 2), 'long vowel shortened (い dropped)');
    if (c === 'っ') add(r.slice(0, i) + r.slice(i + 1), 'small っ dropped');
    if (i > 0 && GEMINABLE.has(c) && r[i - 1] !== 'っ' && r[i - 1] !== 'ん' && r[i - 1] !== 'う') add(r.slice(0, i) + 'っ' + r.slice(i), 'small っ added');
    if (c === 'ゅ') add(r.slice(0, i) + 'ょ' + r.slice(i + 1), 'ゅ / ょ mixed up');
    if (c === 'ょ') add(r.slice(0, i) + 'ゅ' + r.slice(i + 1), 'ゅ / ょ mixed up');
    if (c === 'ん' && i > 0) add(r.slice(0, i) + r.slice(i + 1), 'ん dropped');
  }
  return out;
}

/** Other readings of a single kanji, normalised to hiragana without okurigana. */
export function kanjiReadings(k: KanjiEntry): string[] {
  const on = k.on.slice(0, 2).map((x) => toHira(x));
  const kun = k.kun.slice(0, 2).map((x) => x.replace(/^-|-$/g, '').split('.')[0]).filter(Boolean);
  return [...new Set([...on, ...kun])];
}

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/** Three wrong readings for a word in context (reading of the full span, e.g. たべました). */
export function yomiDistractors(surface: string, reading: string, kanjiByChar: Map<string, KanjiEntry>, avoid: Set<string>): Opt[] {
  const segs = alignFurigana(surface, reading);
  const cands: Opt[] = [];
  const fallback: Opt[] = [];
  const rebuild = (idx: number, rt: string) => segs.map((s, i) => (i === idx ? rt : s.rt ?? toHira(s.text))).join('');
  segs.forEach((seg, i) => {
    if (!seg.rt) return;
    for (const m of kanaMutations(seg.rt)) cands.push({ text: rebuild(i, m.s), why: m.why });
    const single = segs.filter((x) => x.rt).length === 1 && [...surface].filter(isKanjiChar).length === 1 && surface.length <= 2;
    if ([...seg.text].length === 1 && !single) {
      const k = kanjiByChar.get(seg.text);
      if (k) for (const r of kanjiReadings(k)) if (r !== seg.rt && Math.abs(r.length - seg.rt.length) <= 2) cands.push({ text: rebuild(i, r), why: `another reading of ${seg.text} (${r})` });
    } else if ([...seg.text].length === 2) {
      // jukujikun / irregular words: read each kanji with its on-yomi (大人 → だいじん). Fallback only.
      const [a, b] = [...seg.text];
      const ka = kanjiByChar.get(a), kb = kanjiByChar.get(b);
      const ra = ka?.on[0] && toHira(ka.on[0]), rb = kb?.on[0] && toHira(kb.on[0]);
      if (ra && rb && Math.abs(ra.length + rb.length - seg.rt.length) <= 1) fallback.push({ text: rebuild(i, ra + rb), why: `reads each kanji by its on-yomi (${ra}+${rb})` });
    }
  });
  const seen = new Set<string>(avoid);
  const byWhy = new Map<string, Opt[]>();
  for (const c of shuffle(cands)) {
    if (seen.has(c.text) || !plausible(c.text)) continue;
    seen.add(c.text);
    const key = c.why!.split(' (')[0];
    (byWhy.get(key) ?? byWhy.set(key, []).get(key)!).push(c);
  }
  // round-robin over mistake types so the three options test different things
  const groups = shuffle([...byWhy.values()]);
  const out: Opt[] = [];
  for (let round = 0; out.length < 3 && round < 5; round++) for (const g of groups) { if (g[round] && out.length < 3) out.push(g[round]); }
  for (const f of fallback) if (out.length < 3 && !seen.has(f.text) && plausible(f.text)) { seen.add(f.text); out.push(f); }
  return out;
}

/** Three wrong kanji spellings for a word (as it appears in the sentence). */
export function hyoukiDistractors(surface: string, reading: string, v: VocabEntry, kanjiByChar: Map<string, KanjiEntry>, homophones: VocabEntry[], studyKanjiByOn: Map<string, string[]>): Opt[] {
  const avoid = new Set([surface, ...(v.alt ?? [])]);
  const cands: Opt[] = [];
  const chars = [...surface];
  const segs = alignFurigana(surface, reading);
  // reading of each kanji where it's a single-kanji segment
  const rtOf = new Map<number, string>();
  { let pos = 0; for (const s of segs) { const n = [...s.text].length; if (s.rt && n === 1) rtOf.set(pos, s.rt); pos += n; } }
  const spare: Opt[] = []; // weaker traps (rarer kanji, one-kana sounds), used only to fill up
  chars.forEach((c, i) => {
    if (!isKanjiChar(c)) return;
    const k = kanjiByChar.get(c);
    const swap = (to: string, why: string, weak = false) => {
      const kk = kanjiByChar.get(to);
      if (!kk || kk.l < 1 || !kk.m.length || to === c) return; // never unlisted / meaning-less kanji
      const s = [...chars]; s[i] = to;
      // N5–N2 kanji make believable distractors; N1 ones only as a last resort
      (weak || kk.l < 2 ? spare : cands).push({ text: s.join(''), why: `${why} (${to} = ${kk.m[0]})`, kanji: [c, to] });
    };
    for (const x of k?.look ?? []) swap(x, `${x} looks like ${c}`);
    for (const x of k?.fam ?? []) {
      const shared = kanjiByChar.get(x)?.on.find((o) => k?.on.includes(o));
      swap(x, shared ? `${x} shares the sound part ${k?.phon ?? ''} with ${c} and is also read ${toHira(shared)}` : `${x} shares the part ${k?.phon ?? ''} with ${c}`);
    }
    const rt = rtOf.get(i);
    // same-sound swaps: readings of one kana (お, つ) match too many kanji to be a real trap, so they're spare
    if (rt) for (const x of studyKanjiByOn.get(rt) ?? []) swap(x, `${x} is also read ${rt}`, rt.length < 2);
  });
  for (const h of homophones) for (const w of [h.w, ...(h.alt ?? [])]) {
    // keep the sentence's inflection: replace the dictionary-form stem
    const stemV = v.w.replace(/[ぁ-ゖ]+$/, ''), stemH = w.replace(/[ぁ-ゖ]+$/, '');
    if (stemV && surface.startsWith(stemV) && stemH !== stemV && hasKanji(stemH)) cands.push({ text: stemH + surface.slice(stemV.length), why: `${w} is a different word (${h.m})`, vocabId: h.id });
  }
  const seen = new Set(avoid);
  const out: Opt[] = [];
  // prefer real homophones first (most JLPT-like), then mix the rest
  const ordered = [...cands.filter((c) => c.vocabId), ...shuffle(cands.filter((c) => !c.vocabId)), ...shuffle(spare)];
  for (const c of ordered) { if (out.length >= 3) break; if (!seen.has(c.text)) { seen.add(c.text); out.push(c); } }
  return out;
}

// ---------------------------------------------------------------- locating the word in a sentence

export const kindOf = (v: VocabEntry): 'verb' | 'i-adj' | 'na-adj' | 'noun' | 'adv' | 'other' => {
  const p = v.p ?? [];
  if (p.some((x) => /^v[15k]|^vs-[is]$/.test(x))) return 'verb';
  if (p.includes('adj-i') || p.includes('adj-ix')) return 'i-adj';
  if (p.includes('adj-na')) return 'na-adj';
  if (p.includes('adv') || p.includes('adv-to')) return 'adv';
  if (p.includes('n') || p.includes('vs')) return 'noun';
  return 'other';
};

/** Map a kuromoji conjugation tag to the form we can produce for any word of the same kind. */
function slotForm(kind: string, tag: string | undefined, next: Token | undefined): { f: Form; trim: string; takeNext: boolean } | null {
  const ns = next?.[0], nb = next?.[1];
  if (kind === 'verb') {
    if (!tag || tag === '基本形') return { f: 'dict', trim: '', takeNext: false };
    if (tag === '連用形' || tag === '連用タ接続') {
      // the stem before て/た differs between verb groups (食べて / 書いて), so take the て/た into the answer
      if (ns && /^[てで]$/.test(ns)) return { f: 'te', trim: '', takeNext: true };
      if (ns && /^[ただ]$/.test(ns)) return { f: 'ta', trim: '', takeNext: true };
      if (tag === '連用形' && nb && /^(ます|たい|ながら|やすい|にくい|方|始める|出す|続ける|終わる)$/.test(nb)) return { f: 'masu', trim: 'ます', takeNext: false };
      return null;
    }
    if (tag === '未然形' && nb === 'ない') return { f: 'nai', trim: 'ない', takeNext: false };
    if (tag === '仮定形' && ns === 'ば') return { f: 'ba', trim: 'ば', takeNext: false };
    return null;
  }
  if (kind === 'i-adj') {
    if (!tag || tag === '基本形') return { f: 'a-plain', trim: '', takeNext: false };
    if (tag === '連用テ接続') return { f: 'a-adv', trim: '', takeNext: false };
    if (tag === '連用タ接続') return { f: 'a-past', trim: 'た', takeNext: false };
    return null;
  }
  return null;
}

/** The tokenizer's part of speech has to agree with the word's (うなる the verb, not うなり the noun). */
function posFits(kind: ReturnType<typeof kindOf>, pos: string): boolean {
  if (kind === 'verb') return pos === 'v';
  if (kind === 'i-adj') return pos === 'adj';
  if (kind === 'noun' || kind === 'na-adj') return pos === 'n';
  if (kind === 'adv') return pos === 'adv' || pos === 'n';
  return true;
}

export interface Located { before: Token[]; span: Token[]; after: Token[]; surface: string; reading: string; slot?: { f: Form; trim: string } }

/** Find the vocab word inside a tokenised sentence (handles compounds split into several tokens). */
export function locate(s: Sentence, v: VocabEntry): Located | null {
  const forms = new Set([v.w, ...(v.alt ?? []), v.uk ? v.r : ''].filter(Boolean).map((x) => x.replace(/[～〜]/g, '')));
  const kind = kindOf(v);
  const t = s.t;
  for (let i = 0; i < t.length; i++) {
    // single token by base form
    if (forms.has(t[i][1]) || forms.has(t[i][0])) {
      const vr = toHira(v.r.replace(/[～〜]/g, '')), tr = toHira(t[i][2]);
      const inflects = kind === 'verb' || kind === 'i-adj';
      if (!(inflects ? tr.startsWith(vr.slice(0, -1)) || /^(する|くる)$/.test(vr) : tr === vr)) continue;
      let end = i + 1;
      if (!posFits(kind, t[i][3])) continue;
      const slot = slotForm(kind, t[i][5], t[i + 1]);
      if ((kind === 'verb' || kind === 'i-adj') && !slot && t[i][1] !== t[i][0]) continue;
      if (slot?.takeNext) end = i + 2;
      const span = t.slice(i, end);
      return { before: t.slice(0, i), span, after: t.slice(end), surface: span.map((x) => x[0]).join(''), reading: span.map((x) => x[2]).join(''), ...(slot ? { slot: { f: slot.f, trim: slot.trim } } : {}) };
    }
    // compound noun split by the tokenizer (礼儀 + 作法)
    for (let j = i + 2; j <= Math.min(t.length, i + 4); j++) {
      const sur = t.slice(i, j).map((x) => x[0]).join('');
      if (forms.has(sur) && toHira(t.slice(i, j).map((x) => x[2]).join('')) === toHira(v.r.replace(/[～〜]/g, ''))) return { before: t.slice(0, i), span: t.slice(i, j), after: t.slice(j), surface: sur, reading: t.slice(i, j).map((x) => x[2]).join('') };
    }
  }
  return null;
}

// ---------------------------------------------------------------- building questions

export interface MondaiData {
  vocab: VocabEntry[];
  kanjiByChar: Map<string, KanjiEntry>;
  sentences: Map<number, Sentence>;
  byReading: Map<string, VocabEntry[]>;
  studyKanjiByOn: Map<string, string[]>;
  /** word (base form) → the contexts it was seen in, so a 文脈規定 distractor that also fits can be dropped */
  ctx?: Map<string, Set<string>>;
}

const CONTENT = new Set(['n', 'v', 'adj', 'adv']);
/** Two-token contexts on each side of the span i..j, skipping ones made only of particles and symbols. */
function contextKeys(t: Token[], i: number, j: number): string[] {
  const keys: string[] = [];
  const b = (k: number) => (k < 0 || k >= t.length ? '^' : t[k][1]);
  const content = (k: number) => k >= 0 && k < t.length && CONTENT.has(t[k][3]);
  if (content(j) || content(j + 1)) keys.push(`>${b(j)}|${b(j + 1)}`);
  if (content(i - 1) || content(i - 2)) keys.push(`<${b(i - 2)}|${b(i - 1)}`);
  return keys;
}

export function indexContexts(sentences: Iterable<Sentence>): Map<string, Set<string>> {
  const ctx = new Map<string, Set<string>>();
  for (const s of sentences) s.t.forEach((tk, i) => {
    if (!CONTENT.has(tk[3])) return;
    const set = ctx.get(tk[1]) ?? ctx.set(tk[1], new Set()).get(tk[1])!;
    for (const k of contextKeys(s.t, i, i + 1)) set.add(k);
  });
  return ctx;
}

export function indexMondaiData(vocab: VocabEntry[], kanji: KanjiEntry[]): Pick<MondaiData, 'byReading' | 'studyKanjiByOn'> {
  const byReading = new Map<string, VocabEntry[]>();
  for (const v of vocab) { const r = toHira(v.r.replace(/[～〜]/g, '')); (byReading.get(r) ?? byReading.set(r, []).get(r)!).push(v); }
  const studyKanjiByOn = new Map<string, string[]>();
  for (const k of kanji) if (k.l >= 3 && k.l <= 5) for (const on of k.on) { const h = toHira(on); (studyKanjiByOn.get(h) ?? studyKanjiByOn.set(h, []).get(h)!).push(k.c); }
  return { byReading, studyKanjiByOn };
}

export function pickSentence(v: VocabEntry, sentences: Map<number, Sentence>, cloze: boolean): { s: Sentence; loc: Located } | null {
  for (const id of shuffle(v.s ?? [])) {
    const s = sentences.get(id);
    if (!s || s.j.length > 45) continue;
    const loc = locate(s, v);
    if (!loc) continue;
    // the word shown elsewhere in the sentence gives the answer away
    const rest = s.j.replace(loc.surface, '');
    const stem = v.w.replace(/[ぁ-ゖ～〜]+$/, '');
    if (rest.includes(loc.surface) || (stem && hasKanji(stem) && rest.includes(stem))) continue;
    // a blank needs enough context around it to have only one answer
    if (cloze && rest.replace(/[。、！？「」『』（）・\s]/g, '').length < 8) continue;
    return { s, loc };
  }
  return null;
}

/** The word as it would appear in a slot: conjugated like the original for verbs and i-adjectives. */
export function fillSlot(x: VocabEntry, kind: ReturnType<typeof kindOf>, slot: Located['slot']): string | null {
  let text: string | null;
  if (kind === 'verb' || kind === 'i-adj') {
    if (!slot || kindOf(x) !== kind) return null;
    const c = toConjugable(x);
    const res = c && conjugate(c, slot.f);
    if (!res) return null;
    text = slot.trim && res.w.endsWith(slot.trim) ? res.w.slice(0, -slot.trim.length) : res.w;
  } else text = (x.uk ? x.r : x.w).replace(/[～〜]/g, '');
  return text && !/[（(;]/.test(text) ? text : null;
}

export const wordGloss = (x: VocabEntry) => `${x.w}${x.uk || x.w === x.r ? '' : '（' + x.r + '）'} = ${x.m}`;

/** Build one question of the given kind for a word, or null if the word doesn't suit that question type. */
export function buildMondai(kind: MondaiKind, v: VocabEntry, d: MondaiData): MondaiQ | null {
  const wordHasKanji = hasKanji(v.w) && !v.uk;
  if ((kind === 'yomi' || kind === 'hyouki') && !wordHasKanji) return null;
  const found = pickSentence(v, d.sentences, kind === 'bunmyaku');
  // fall back to the bare word for reading/orthography questions
  const loc: Located = found?.loc ?? { before: [], span: [], after: [], surface: v.w.replace(/[～〜]/g, ''), reading: toHira(v.r.replace(/[～〜]/g, '')) };
  if ((kind === 'yomi' || kind === 'hyouki') && !hasKanji(loc.surface)) return null;
  const reading = toHira(loc.reading);
  let options: Opt[] = [];
  let target = { surface: loc.surface, reading };

  if (kind === 'yomi') {
    // readings of other words written the same way are valid answers too, so never offer them
    const sameWritten = d.vocab.filter((x) => x.id !== v.id && (x.w === v.w || x.alt?.includes(v.w))).map((x) => toHira(x.r));
    const wrong = yomiDistractors(loc.surface, reading, d.kanjiByChar, new Set([reading, ...sameWritten]));
    if (wrong.length < 3) return null;
    options = [{ text: reading }, ...wrong];
  } else if (kind === 'hyouki') {
    const homs = (d.byReading.get(toHira(v.r.replace(/[～〜]/g, ''))) ?? []).filter((h) => h.id !== v.id && hasKanji(h.w) && kindOf(h) === kindOf(v));
    const wrong = hyoukiDistractors(loc.surface, reading, v, d.kanjiByChar, homs, d.studyKanjiByOn);
    if (wrong.length < 3) return null;
    options = [{ text: loc.surface }, ...wrong];
  } else {
    if (!found) return null;
    const kind2 = kindOf(v);
    if (kind2 === 'other') return null;
    const slot = loc.slot;
    const pool = d.vocab.filter((x) => x.id !== v.id && x.l === v.l && kindOf(x) === kind2 && !/[～〜（(]/.test(x.w)
      && (!v.p?.includes('vt') || !x.p?.includes('vi')) && (!v.p?.includes('vi') || !x.p?.includes('vt')));
    const i0 = loc.before.length, keys = contextKeys(found.s.t, i0, i0 + loc.span.length);
    const fitsToo = (x: VocabEntry) => { const c = d.ctx?.get(x.w) ?? d.ctx?.get(x.r); return !!c && keys.some((k) => c.has(k)); };
    const wrong: Opt[] = [];
    const seen = new Set([loc.surface]);
    for (const x of shuffle(pool).slice(0, 60)) {
      if (wrong.length >= 3) break;
      if (fitsToo(x)) continue;
      const text = fillSlot(x, kind2, slot);
      if (!text || seen.has(text)) continue;
      seen.add(text);
      wrong.push({ text, vocabId: x.id, why: wordGloss(x) });
    }
    if (wrong.length < 3) return null;
    options = [{ text: loc.surface, vocabId: v.id }, ...wrong];
    target = { surface: loc.surface, reading };
  }
  const shuffled = shuffle(options);
  return { kind, l: v.l, v, before: loc.before, target, after: loc.after, sentence: found?.s, options: shuffled, answer: shuffled.findIndex((o) => o === options[0]) };
}
