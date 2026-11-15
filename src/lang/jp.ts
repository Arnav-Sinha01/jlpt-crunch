import * as wanakana from 'wanakana';

export const isKanjiChar = (ch: string) => /[一-龯㐀-䶿々〆]/.test(ch);
export const hasKanji = (s: string) => [...s].some(isKanjiChar);
export const toHira = (s: string) => wanakana.toHiragana(s, { passRomaji: true });
export const toKata = (s: string) => wanakana.toKatakana(s, { passRomaji: true });
export const stripAffix = (s: string) => s.replace(/[～〜]/g, '').replace(/\(.*?\)|（.*?）/g, '');

export interface RubySeg { text: string; rt?: string }

/**
 * Aligns a word with its reading so furigana sits only over the kanji:
 * 食べ物 / たべもの → [食|た][べ][物|もの].
 * Kana runs in the written form are matched literally; each kanji run captures the reading between them.
 */
export function alignFurigana(written: string, reading: string): RubySeg[] {
  const w = stripAffix(written), r = toHira(stripAffix(reading));
  if (!hasKanji(w)) return [{ text: written }];
  const runs: { text: string; kanji: boolean }[] = [];
  for (const ch of w) {
    const k = isKanjiChar(ch);
    const last = runs[runs.length - 1];
    if (last && last.kanji === k) last.text += ch; else runs.push({ text: ch, kanji: k });
  }
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = '^' + runs.map((x) => (x.kanji ? '(.+?)' : `(${esc(toHira(x.text))})`)).join('') + '$';
  const m = r.match(new RegExp(pattern));
  if (!m) return [{ text: w, rt: r }];
  return runs.map((x, i) => (x.kanji ? { text: x.text, rt: m[i + 1] } : { text: x.text }));
}

const SMALL = new Set([...'ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ']);
/** Splits kana into morae (small ゃ etc. attach to the previous kana; っ, ん and ー count as morae). */
export function morae(kana: string): string[] {
  const out: string[] = [];
  for (const ch of kana) {
    if (SMALL.has(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

/** Pitch pattern for a word with downstep at `n` (0 = heiban). Returns high/low per mora plus the particle that follows. */
export function pitchPattern(moraCount: number, n: number): { highs: boolean[]; particleHigh: boolean } {
  const highs: boolean[] = [];
  for (let i = 0; i < moraCount; i++) {
    if (n === 0) highs.push(i > 0);
    else if (n === 1) highs.push(i === 0);
    else highs.push(i > 0 && i < n);
  }
  return { highs, particleHigh: n === 0 };
}

export const PITCH_NAMES = (n: number, moraCount: number) =>
  n === 0 ? 'heiban (flat)' : n === 1 ? 'atamadaka (head-high)' : n === moraCount ? 'odaka (tail-high)' : 'nakadaka (middle-high)';

/** Normalises an answer for comparison: romaji → hiragana, katakana → hiragana, strips spaces and punctuation. */
export function normalizeKanaAnswer(s: string): string {
  return wanakana.toHiragana(s.trim().toLowerCase()).replace(/[\s・.,、。〜～\-]/g, '');
}

/** Accepts a typed reading if it matches any variant (handles "；" separated alternatives and long vowel ー). */
export function readingMatches(input: string, reading: string): boolean {
  const a = normalizeKanaAnswer(input);
  if (!a) return false;
  return stripAffix(reading).split(/[;；,、]/).map((x) => normalizeKanaAnswer(x)).some((r) => r === a || r.replace(/ー/g, '') === a.replace(/ー/g, ''));
}

export function isKanaOnly(s: string) {
  return wanakana.isKana(stripAffix(s).replace(/[ー・]/g, '')) || /^[぀-ヿー・]+$/.test(stripAffix(s));
}

/** Authored text uses {漢字|よみ} furigana markup. */
export type MarkSeg = { text: string; rt?: string };
export function parseMarks(s: string): MarkSeg[] {
  const out: MarkSeg[] = [];
  for (const m of s.matchAll(/\{([^|}]+)\|([^}]*)\}|([^{]+|\{)/g)) out.push(m[1] ? { text: m[1], rt: m[2] || undefined } : { text: m[3] });
  return out;
}
export function stripMarks(s: string): string {
  return s.replace(/\{([^|}]+)\|[^}]*\}/g, '$1');
}
