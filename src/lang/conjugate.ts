/**
 * Conjugation engine for Japanese verbs and adjectives.
 *
 * Works on (written, reading) pairs so kanji forms and kana forms stay in sync: 書く/かく → 書かない/かかない.
 * Every irregularity the JLPT tests is handled explicitly: する, 来る (reading changes), 行く (行って),
 * ある (ない), honorific -aru verbs (いらっしゃいます / いらっしゃい), 問う (問うて), くれる (くれ), いい (よくない).
 */
import type { VocabEntry } from '../data/types';

export interface WR { w: string; r: string }

export type VerbForm =
  | 'dict' | 'masu' | 'masen' | 'mashita' | 'masendeshita'
  | 'nai' | 'ta' | 'nakatta' | 'te' | 'naide' | 'nakute'
  | 'tai' | 'mashou' | 'volitional' | 'imperative' | 'prohibitive'
  | 'ba' | 'nakereba' | 'tara'
  | 'potential' | 'passive' | 'causative' | 'caus-passive';

export type AdjForm = 'a-plain' | 'a-neg' | 'a-past' | 'a-past-neg' | 'a-te' | 'a-adv' | 'a-ba' | 'a-sou' | 'a-naru' | 'a-polite' | 'a-attr';
export type Form = VerbForm | AdjForm;

export type WordClass =
  | { k: 'godan'; end: string; sp?: 'iku' | 'aru' | 'aru-hon' | 'tou' }
  | { k: 'ichidan'; kureru?: boolean }
  | { k: 'suru' }
  | { k: 'kuru' }
  | { k: 'i-adj'; ii?: boolean }
  | { k: 'na-adj' };

export interface Conjugable { id: string; base: WR; cls: WordClass; level: number; meaning: string }

export interface FormInfo { id: Form; jp: string; en: string; verb: boolean; level: 5 | 4 | 3 }
export const FORMS: FormInfo[] = [
  { id: 'masu', jp: 'ます形', en: 'polite present', verb: true, level: 5 },
  { id: 'masen', jp: 'ません', en: 'polite negative', verb: true, level: 5 },
  { id: 'mashita', jp: 'ました', en: 'polite past', verb: true, level: 5 },
  { id: 'masendeshita', jp: 'ませんでした', en: 'polite past negative', verb: true, level: 5 },
  { id: 'nai', jp: 'ない形', en: 'plain negative', verb: true, level: 5 },
  { id: 'ta', jp: 'た形', en: 'plain past', verb: true, level: 5 },
  { id: 'nakatta', jp: 'なかった', en: 'plain past negative', verb: true, level: 5 },
  { id: 'te', jp: 'て形', en: 'te-form', verb: true, level: 5 },
  { id: 'tai', jp: '〜たい', en: 'want to', verb: true, level: 5 },
  { id: 'mashou', jp: '〜ましょう', en: 'let\'s (polite)', verb: true, level: 5 },
  { id: 'naide', jp: '〜ないで', en: 'without / don\'t (please)', verb: true, level: 5 },
  { id: 'dict', jp: '辞書形', en: 'dictionary form', verb: true, level: 5 },
  { id: 'nakute', jp: '〜なくて', en: 'not … and / because not', verb: true, level: 4 },
  { id: 'volitional', jp: '意向形', en: 'volitional (let\'s / I\'ll)', verb: true, level: 4 },
  { id: 'potential', jp: '可能形', en: 'potential (can)', verb: true, level: 4 },
  { id: 'imperative', jp: '命令形', en: 'imperative (do it!)', verb: true, level: 4 },
  { id: 'prohibitive', jp: '禁止形', en: 'prohibitive (don\'t!)', verb: true, level: 4 },
  { id: 'ba', jp: '〜ば', en: 'conditional ば', verb: true, level: 4 },
  { id: 'nakereba', jp: '〜なければ', en: 'if not / must (〜なければならない)', verb: true, level: 4 },
  { id: 'tara', jp: '〜たら', en: 'conditional たら', verb: true, level: 4 },
  { id: 'passive', jp: '受身形', en: 'passive', verb: true, level: 4 },
  { id: 'causative', jp: '使役形', en: 'causative (make / let)', verb: true, level: 4 },
  { id: 'caus-passive', jp: '使役受身形', en: 'causative-passive (be made to)', verb: true, level: 4 },
  { id: 'a-plain', jp: '普通形', en: 'plain present', verb: false, level: 5 },
  { id: 'a-polite', jp: 'です', en: 'polite present', verb: false, level: 5 },
  { id: 'a-neg', jp: '否定', en: 'negative', verb: false, level: 5 },
  { id: 'a-past', jp: '過去', en: 'past', verb: false, level: 5 },
  { id: 'a-past-neg', jp: '過去否定', en: 'past negative', verb: false, level: 5 },
  { id: 'a-te', jp: 'て形', en: 'te-form (and …)', verb: false, level: 5 },
  { id: 'a-adv', jp: '副詞形', en: 'adverb (-ly)', verb: false, level: 5 },
  { id: 'a-attr', jp: '名詞修飾', en: 'before a noun', verb: false, level: 5 },
  { id: 'a-naru', jp: '〜なる', en: 'become …', verb: false, level: 5 },
  { id: 'a-ba', jp: '〜ば / なら', en: 'conditional', verb: false, level: 4 },
  { id: 'a-sou', jp: '〜そう', en: 'looks …', verb: false, level: 4 },
];
export const FORM_INFO = Object.fromEntries(FORMS.map((f) => [f.id, f])) as Record<Form, FormInfo>;
export const VERB_FORMS = FORMS.filter((f) => f.verb).map((f) => f.id as VerbForm);
export const ADJ_FORMS = FORMS.filter((f) => !f.verb).map((f) => f.id as AdjForm);

const ROWS: Record<string, [string, string, string, string]> = {
  う: ['わ', 'い', 'え', 'お'], く: ['か', 'き', 'け', 'こ'], ぐ: ['が', 'ぎ', 'げ', 'ご'], す: ['さ', 'し', 'せ', 'そ'],
  つ: ['た', 'ち', 'て', 'と'], ぬ: ['な', 'に', 'ね', 'の'], ぶ: ['ば', 'び', 'べ', 'ぼ'], む: ['ま', 'み', 'め', 'も'], る: ['ら', 'り', 'れ', 'ろ'],
};
const TE: Record<string, string> = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' };
const teToTa = (s: string) => s.replace(/て$/, 'た').replace(/で$/, 'だ');

export interface Result extends WR { alt?: WR[]; note?: string }

/** Suffix for godan verbs (replaces the final kana). null = form not used with this verb. */
function godanSuffix(end: string, f: VerbForm, sp?: string): { s: string; alt?: string[]; note?: string } | null {
  const row = ROWS[end];
  if (!row) return null;
  const [a, i, e, o] = row;
  const iStem = sp === 'aru-hon' ? 'い' : i; // いらっしゃいます, おっしゃいます, ください, なさい
  let te = TE[end];
  if (sp === 'iku') te = 'って';
  if (sp === 'tou') te = 'うて';
  if (sp === 'aru') {
    const neg: Partial<Record<VerbForm, string>> = { nai: 'ない', nakatta: 'なかった', naide: 'ないで', nakute: 'なくて', nakereba: 'なければ' };
    if (f in neg) return { s: neg[f]!, note: 'ある is irregular: its negative is simply ない (not あらない).' };
    if (['potential', 'passive', 'causative', 'caus-passive', 'imperative', 'volitional', 'tai'].includes(f)) return null;
  }
  switch (f) {
    case 'dict': return { s: end };
    case 'masu': return { s: iStem + 'ます' };
    case 'masen': return { s: iStem + 'ません' };
    case 'mashita': return { s: iStem + 'ました' };
    case 'masendeshita': return { s: iStem + 'ませんでした' };
    case 'mashou': return { s: iStem + 'ましょう' };
    case 'tai': return { s: i + 'たい' };
    case 'nai': return { s: a + 'ない' };
    case 'nakatta': return { s: a + 'なかった' };
    case 'naide': return { s: a + 'ないで' };
    case 'nakute': return { s: a + 'なくて' };
    case 'nakereba': return { s: a + 'なければ' };
    case 'te': return { s: te, ...(sp === 'iku' ? { note: '行く is the one く-verb with って: 行って (not 行いて).' } : {}) };
    case 'ta': return { s: teToTa(te), ...(sp === 'iku' ? { note: '行く → 行った (not 行いた).' } : {}) };
    case 'tara': return { s: teToTa(te) + 'ら' };
    case 'potential': return { s: e + 'る' };
    case 'volitional': return { s: o + 'う' };
    case 'imperative': return { s: sp === 'aru-hon' ? 'い' : e };
    case 'prohibitive': return { s: end + 'な' };
    case 'ba': return { s: e + 'ば' };
    case 'passive': return { s: a + 'れる' };
    case 'causative': return { s: a + 'せる' };
    case 'caus-passive':
      return end === 'す'
        ? { s: 'させられる', note: 'す-verbs only take the long form: 話させられる.' }
        : { s: a + 'される', alt: [a + 'せられる'], note: `Short form ${a}される is most common; the long form ${a}せられる is also correct.` };
  }
}

function ichidanSuffix(f: VerbForm, kureru?: boolean): { s: string; alt?: string[]; note?: string } | null {
  const m: Record<VerbForm, string> = {
    dict: 'る', masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', mashou: 'ましょう', tai: 'たい',
    nai: 'ない', nakatta: 'なかった', naide: 'ないで', nakute: 'なくて', nakereba: 'なければ', te: 'て', ta: 'た', tara: 'たら',
    potential: 'られる', volitional: 'よう', imperative: kureru ? '' : 'ろ', prohibitive: 'るな', ba: 'れば',
    passive: 'られる', causative: 'させる', 'caus-passive': 'させられる',
  };
  if (f === 'potential') return { s: m[f], alt: ['れる'], note: 'Potential and passive look the same for る-verbs (られる). The ら-less form (食べれる) is common in speech but the exam uses られる.' };
  if (f === 'passive') return { s: m[f], note: 'Same shape as the potential; context decides.' };
  if (f === 'imperative' && kureru) return { s: '', note: 'くれる → くれ (irregular imperative).' };
  return { s: m[f] };
}

const SURU: Record<VerbForm, string> = {
  dict: 'する', masu: 'します', masen: 'しません', mashita: 'しました', masendeshita: 'しませんでした', mashou: 'しましょう', tai: 'したい',
  nai: 'しない', nakatta: 'しなかった', naide: 'しないで', nakute: 'しなくて', nakereba: 'しなければ', te: 'して', ta: 'した', tara: 'したら',
  potential: 'できる', volitional: 'しよう', imperative: 'しろ', prohibitive: 'するな', ba: 'すれば',
  passive: 'される', causative: 'させる', 'caus-passive': 'させられる',
};
// readings of 来る forms; the written form swaps the first kana for 来
const KURU: Record<VerbForm, string> = {
  dict: 'くる', masu: 'きます', masen: 'きません', mashita: 'きました', masendeshita: 'きませんでした', mashou: 'きましょう', tai: 'きたい',
  nai: 'こない', nakatta: 'こなかった', naide: 'こないで', nakute: 'こなくて', nakereba: 'こなければ', te: 'きて', ta: 'きた', tara: 'きたら',
  potential: 'こられる', volitional: 'こよう', imperative: 'こい', prohibitive: 'くるな', ba: 'くれば',
  passive: 'こられる', causative: 'こさせる', 'caus-passive': 'こさせられる',
};

/** Conjugate a classified word into a form. Returns null if the form doesn't exist for that word. */
export function conjugate(c: Conjugable, f: Form): Result | null {
  const { w, r } = c.base;
  const cls = c.cls;
  const isVerbForm = (VERB_FORMS as string[]).includes(f);
  if ((cls.k === 'i-adj' || cls.k === 'na-adj') === isVerbForm) return null;

  if (cls.k === 'godan' || cls.k === 'ichidan') {
    const sw = w.slice(0, -1), sr = r.slice(0, -1); // drop the final う-row kana / る
    const sfx = cls.k === 'godan' ? godanSuffix(cls.end, f as VerbForm, cls.sp) : ichidanSuffix(f as VerbForm, cls.kureru);
    if (!sfx) return null;
    if (cls.k === 'godan' && cls.sp === 'aru' && /^な/.test(sfx.s)) return { w: sfx.s, r: sfx.s, ...(sfx.note ? { note: sfx.note } : {}) }; // ある → ない (whole word)
    return { w: sw + sfx.s, r: sr + sfx.s, ...(sfx.alt ? { alt: sfx.alt.map((s) => ({ w: sw + s, r: sr + s })) } : {}), ...(sfx.note ? { note: sfx.note } : {}) };
  }
  if (cls.k === 'suru') {
    const pw = w.replace(/する$/, ''), pr = r.replace(/する$/, '');
    const s = SURU[f as VerbForm];
    const res: Result = { w: pw + s, r: pr + s };
    if (f === 'potential') res.note = pw ? `する-verbs: ${pw}する → ${pw}できる.` : 'する → できる (a different verb).';
    if (f === 'imperative') res.alt = [{ w: pw + 'せよ', r: pr + 'せよ' }];
    return res;
  }
  if (cls.k === 'kuru') {
    const rr = KURU[f as VerbForm];
    const ww = w.startsWith('来') ? '来' + rr.slice(1) : rr;
    const res: Result = { w: ww, r: rr, note: '来る changes its vowel: こ (ない, よう, られる, させる, い), き (ます, て, た), く (る, れば).' };
    if (f === 'potential') res.alt = [{ w: w.startsWith('来') ? '来れる' : 'これる', r: 'これる' }];
    return res;
  }
  if (cls.k === 'i-adj') {
    const isIi = cls.ii || /いい$/.test(r);
    const sr = isIi ? r.slice(0, -2) + 'よ' : r.slice(0, -1);
    const sw = isIi ? (/いい$/.test(w) ? w.slice(0, -2) + 'よ' : w.slice(0, -1)) : w.slice(0, -1);
    const nai = r === 'ない';
    const m: Record<AdjForm, string | null> = {
      'a-plain': null, 'a-polite': null, 'a-attr': null, 'a-neg': 'くない', 'a-past': 'かった', 'a-past-neg': 'くなかった', 'a-te': 'くて',
      'a-adv': 'く', 'a-ba': 'ければ', 'a-sou': isIi || nai ? 'さそう' : 'そう', 'a-naru': 'くなる',
    };
    if (f === 'a-plain' || f === 'a-attr') return { w, r, ...(f === 'a-attr' ? { note: 'い-adjectives go straight before a noun: 高い山.' } : {}) };
    if (f === 'a-polite') return { w: w + 'です', r: r + 'です' };
    const s = m[f as AdjForm];
    if (s === null || s === undefined) return null;
    const res: Result = { w: sw + s, r: sr + s };
    if (isIi) res.note = 'いい conjugates from よい: よくない, よかった, よくて, よければ, よさそう.';
    else if (f === 'a-sou' && nai) res.note = 'ない → なさそう.';
    return res;
  }
  // na-adjective
  const bw = w.replace(/な$/, ''), br = r.replace(/な$/, '');
  const m: Record<AdjForm, [string, string[]?]> = {
    'a-plain': ['だ'], 'a-polite': ['です'], 'a-attr': ['な'], 'a-neg': ['じゃない', ['ではない']], 'a-past': ['だった'],
    'a-past-neg': ['じゃなかった', ['ではなかった']], 'a-te': ['で'], 'a-adv': ['に'], 'a-ba': ['なら', ['であれば']], 'a-sou': ['そう'], 'a-naru': ['になる'],
  };
  const [s, alts] = m[f as AdjForm];
  return { w: bw + s, r: br + s, ...(alts ? { alt: alts.map((a) => ({ w: bw + a, r: br + a })) } : {}), ...(f === 'a-attr' ? { note: 'な-adjectives need な before a noun: 静かな町.' } : {}) };
}

/** Work out the conjugation class of a vocab entry, or null if it isn't a conjugable verb/adjective. */
export function classify(v: Pick<VocabEntry, 'w' | 'r' | 'p' | 'uk'>, opts: { suruNouns?: boolean } = {}): { base: WR; cls: WordClass } | null {
  const p = v.p ?? [];
  const w0 = (v.uk ? v.r : v.w).replace(/[～〜]/g, '').trim();
  const r0 = v.r.replace(/[～〜]/g, '').trim();
  if (!w0 || !r0 || /[;、（(]/.test(w0 + r0)) return null;
  const sameEnd = (n: number) => w0.slice(-n) === r0.slice(-n);
  if (p.includes('vk')) return /くる$/.test(r0) ? { base: { w: w0, r: r0 }, cls: { k: 'kuru' } } : null;
  if (p.includes('vs-i') || p.includes('vs-s')) return /する$/.test(r0) && sameEnd(2) ? { base: { w: w0, r: r0 }, cls: { k: 'suru' } } : null;
  if (p.includes('v1') || p.includes('v1-s')) return /[いきしちにひみりえけせてねへめれぎじびぴげぜでべぺ]る$/.test(r0) && sameEnd(1) ? { base: { w: w0, r: r0 }, cls: { k: 'ichidan', ...(p.includes('v1-s') ? { kureru: true } : {}) } } : null;
  const g = p.find((x) => /^v5/.test(x));
  if (g) {
    const end = r0.slice(-1);
    if (!ROWS[end] || !sameEnd(1)) return null;
    const sp = g === 'v5k-s' ? 'iku' : g === 'v5r-i' ? 'aru' : g === 'v5aru' ? 'aru-hon' : g === 'v5u-s' ? 'tou' : undefined;
    return { base: { w: w0, r: r0 }, cls: { k: 'godan', end, ...(sp ? { sp } : {}) } };
  }
  if (p.includes('adj-i') || p.includes('adj-ix')) return /い$/.test(r0) && sameEnd(1) ? { base: { w: w0, r: r0 }, cls: { k: 'i-adj', ...(p.includes('adj-ix') ? { ii: true } : {}) } } : null;
  if (p.includes('adj-na')) return { base: { w: w0.replace(/な$/, ''), r: r0.replace(/な$/, '') }, cls: { k: 'na-adj' } };
  if (opts.suruNouns && p.includes('vs')) return { base: { w: w0 + 'する', r: r0 + 'する' }, cls: { k: 'suru' } };
  return null;
}

export function toConjugable(v: VocabEntry, opts: { suruNouns?: boolean } = {}): Conjugable | null {
  const c = classify(v, opts);
  return c ? { id: v.id, base: c.base, cls: c.cls, level: v.l, meaning: v.m } : null;
}

/** Human-readable class label, e.g. "う-verb (godan) ending in く". */
export function classLabel(cls: WordClass): string {
  switch (cls.k) {
    case 'godan': return cls.sp === 'iku' ? 'う-verb (godan), く: irregular te/ta (行って)' : cls.sp === 'aru' ? 'う-verb (godan), irregular negative (ない)' : cls.sp === 'aru-hon' ? 'honorific う-verb: ます-stem in い (いらっしゃいます)' : `う-verb (godan / group 1) ending in ${cls.end}`;
    case 'ichidan': return 'る-verb (ichidan / group 2)';
    case 'suru': return 'する-verb (irregular / group 3)';
    case 'kuru': return '来る (irregular / group 3)';
    case 'i-adj': return cls.ii ? 'い-adjective (いい → よ-)' : 'い-adjective';
    case 'na-adj': return 'な-adjective';
  }
}

/** One-line rule explaining how a form is built for this class (shown after an answer). */
export function ruleFor(cls: WordClass, f: Form): string {
  if (cls.k === 'godan') {
    const [a, i, e, o] = ROWS[cls.end];
    const R: Partial<Record<VerbForm, string>> = {
      masu: `う-verbs: change ${cls.end} to the い-row (${i}) + ます`, masen: `${cls.end} → ${i} + ません`, mashita: `${cls.end} → ${i} + ました`, masendeshita: `${cls.end} → ${i} + ませんでした`,
      mashou: `${cls.end} → ${i} + ましょう`, tai: `${cls.end} → ${i} + たい`,
      nai: cls.end === 'う' ? 'う → わ + ない (not あ: 買わない)' : `${cls.end} → the あ-row (${a}) + ない`, nakatta: `${cls.end} → ${a} + なかった`, naide: `${cls.end} → ${a} + ないで`, nakute: `${cls.end} → ${a} + なくて`, nakereba: `${cls.end} → ${a} + なければ`,
      te: 'う・つ・る → って | む・ぶ・ぬ → んで | く → いて | ぐ → いで | す → して (行く → 行って)', ta: 'Same as the て-form with た/だ: って→った, んで→んだ, いて→いた, いで→いだ, して→した',
      tara: 'た-form + ら', potential: `${cls.end} → the え-row (${e}) + る`, volitional: `${cls.end} → the お-row (${o}) + う`, imperative: `${cls.end} → the え-row (${e})`, prohibitive: 'dictionary form + な',
      ba: `${cls.end} → the え-row (${e}) + ば`, passive: `${cls.end} → the あ-row (${a}) + れる`, causative: `${cls.end} → the あ-row (${a}) + せる`,
      'caus-passive': cls.end === 'す' ? 'す-verbs: さ + せられる' : `${cls.end} → ${a} + される (short) or ${a} + せられる (long)`, dict: 'the plain dictionary form',
    };
    return R[f as VerbForm] ?? '';
  }
  if (cls.k === 'ichidan') {
    const R: Partial<Record<VerbForm, string>> = {
      potential: 'drop る + られる', passive: 'drop る + られる', causative: 'drop る + させる', 'caus-passive': 'drop る + させられる', volitional: 'drop る + よう',
      imperative: cls.kureru ? 'くれる → くれ' : 'drop る + ろ', ba: 'drop る + れば', te: 'drop る + て', ta: 'drop る + た', nai: 'drop る + ない',
    };
    return R[f as VerbForm] ?? 'る-verbs: just drop る and add the ending';
  }
  if (cls.k === 'suru') return 'する is irregular: し (ない/ます/て/た/よう), さ (せる/れる), す (れば), でき (potential)';
  if (cls.k === 'kuru') return '来る: こ (ない/よう/られる/させる/い), き (ます/て/た), く (る/れば)';
  if (cls.k === 'i-adj') return cls.ii ? 'いい uses よ-: よくない, よかった, よくて, よければ, よさそう' : 'い-adjectives: drop い + くない / かった / くて / く / ければ / そう';
  return 'な-adjectives work like nouns: だ / じゃない / だった / で / に / なら';
}

/**
 * Plausible wrong answers for multiple choice: other forms of the same word (the JLPT's favourite
 * trap: passive vs causative vs potential) plus classic group mistakes (書って, 食べって, 帰て, 来ない→くない).
 */
export function distractors(c: Conjugable, f: Form, n = 3): string[] {
  const right = conjugate(c, f);
  if (!right) return [];
  const bad = new Set([right.r, ...(right.alt ?? []).map((a) => a.r)]);
  const out: string[] = [];
  const push = (s?: string | null) => { if (s && !bad.has(s) && !out.includes(s)) out.push(s); };
  const FAMILY: Record<string, Form[]> = {
    voice: ['potential', 'passive', 'causative', 'caus-passive'],
    polite: ['masu', 'masen', 'mashita', 'masendeshita', 'mashou'],
    plain: ['nai', 'ta', 'nakatta', 'dict', 'nakute'],
    cond: ['ba', 'tara', 'nakereba', 'volitional', 'imperative'],
    te: ['te', 'ta', 'naide', 'tara'],
    adj: ['a-neg', 'a-past', 'a-past-neg', 'a-te', 'a-adv', 'a-ba', 'a-sou', 'a-naru'],
  };
  const fam = Object.values(FAMILY).find((fs) => fs.includes(f)) ?? [];
  // 1) group/irregularity mistakes
  const { w: _w, r } = c.base; void _w;
  if (c.cls.k === 'godan') {
    // treat as る-verb (only plausible for る-ending godan like 帰る), or apply the wrong て-rule
    if (c.cls.end === 'る') push(conjugate({ ...c, cls: { k: 'ichidan' } }, f)?.r);
    if (f === 'te' || f === 'ta' || f === 'tara') {
      const stem = r.slice(0, -1), i = ROWS[c.cls.end][1];
      const wrongTe = [stem + i + 'て', stem + 'って', stem + 'いて', stem + 'んで'];
      for (const x of wrongTe) push(f === 'te' ? x : f === 'ta' ? teToTa(x) : teToTa(x) + 'ら');
    }
    if (f === 'nai' && c.cls.end === 'う') push(r.slice(0, -1) + 'あない');
    if (f === 'volitional') { push(r.slice(0, -1) + ROWS[c.cls.end][1] + 'よう'); push(r.slice(0, -1) + ROWS[c.cls.end][3] + 'よう'); }
    if (f === 'potential') push(r.slice(0, -1) + ROWS[c.cls.end][0] + 'れる');
    if (c.cls.sp === 'aru' && f === 'nai') push('あらない');
  } else if (c.cls.k === 'ichidan') {
    push(conjugate({ ...c, cls: { k: 'godan', end: 'る' } }, f)?.r);
    if (f === 'potential') push(r.slice(0, -1) + 'させる');
  } else if (c.cls.k === 'kuru') {
    const wrong: Partial<Record<Form, string[]>> = { nai: ['きない', 'くない'], masu: ['こます', 'くます'], te: ['こて', 'くて'], ta: ['こた', 'くた'], volitional: ['きよう', 'くよう'], potential: ['きられる', 'くられる'], causative: ['きさせる', 'くさせる'], ba: ['これば', 'きれば'], imperative: ['きろ', 'こよ'] };
    for (const x of wrong[f] ?? []) push(x);
  } else if (c.cls.k === 'suru') {
    const p = r.replace(/する$/, '');
    const wrong: Partial<Record<Form, string[]>> = { potential: ['すれる', 'しられる'], passive: ['しられる', 'すられる'], causative: ['しさせる', 'すさせる'], volitional: ['すよう', 'しろう'], nai: ['さない', 'すない'], ba: ['しれば', 'せば'] };
    for (const x of wrong[f] ?? []) push(p + x);
  } else if (c.cls.k === 'i-adj') {
    const stem = r.slice(0, -1);
    if (c.cls.ii || /いい$/.test(r)) { push(r.slice(0, -2) + 'いくない'); push(r.slice(0, -2) + 'いかった'); }
    const wrong: Partial<Record<Form, string[]>> = { 'a-neg': [r + 'じゃない', stem + 'じゃない'], 'a-past': [r + 'だった', r + 'でした'], 'a-te': [stem + 'で', r + 'で'], 'a-adv': [r + 'に', stem + 'に'], 'a-ba': [r + 'なら', stem + 'えば'], 'a-sou': [r + 'そう'] };
    for (const x of wrong[f] ?? []) push(x);
  } else if (c.cls.k === 'na-adj') {
    const wrong: Partial<Record<Form, string[]>> = { 'a-neg': [r + 'くない', r + 'ない'], 'a-past': [r + 'かった', r + 'でした'], 'a-te': [r + 'くて', r + 'て'], 'a-adv': [r + 'く', r + 'な'], 'a-attr': [r + 'の', r + 'だ'] };
    for (const x of wrong[f] ?? []) push(x);
  }
  // 2) sibling forms from the same family
  for (const g of fam) if (g !== f) push(conjugate(c, g)?.r);
  // 3) anything else
  for (const g of c.cls.k === 'i-adj' || c.cls.k === 'na-adj' ? ADJ_FORMS : VERB_FORMS) push(conjugate(c, g)?.r);
  // candidates are ordered by how tempting they are (classic mistakes, then sibling forms); keep the
  // strongest n+1 and drop one at random so the set varies without falling back to easy fillers
  const head = out.slice(0, n + 1).sort(() => Math.random() - 0.5);
  return head.slice(0, n);
}

/** Does a typed answer (romaji / kana / kanji via IME) match the result? */
export function answerMatches(input: string, res: Result, toHira: (s: string) => string): boolean {
  const s = input.trim().replace(/\s+/g, '');
  if (!s) return false;
  const h = toHira(s);
  const ok = [res, ...(res.alt ?? [])];
  return ok.some((x) => h === toHira(x.r) || s === x.w || h === toHira(x.w));
}
