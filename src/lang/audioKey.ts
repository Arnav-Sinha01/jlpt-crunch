/**
 * Keys for the built-in recordings. The pipeline records a clip under these keys and the app looks it up
 * with the same functions, so a sound recorded at build time is found again at play time.
 */

/** cyrb53: a fast 53-bit string hash (plenty for ~20k clips), as base 36. */
export function hashKey(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** A word as playWord() is called with it (written form + reading). */
export const wordKey = (written: string, reading: string) => hashKey(`w:${written}|${reading}`);
/** Any other text speak() is called with: kana, example sentences. */
export const textKey = (text: string) => hashKey(`t:${text.trim()}`);

/** The written form without 〜 and (notes), as said aloud. */
export const cleanWritten = (w: string) => w.replace(/[～〜]|\(.*?\)/g, '');

/**
 * What to say for a word. Multi-character written forms give better pitch, but a kanji spelling can have
 * more than one reading (今日, 上手), so the written form is used only when `unique` says it reads one way.
 */
export function wordSpeech(written: string, reading: string, unique = true): string {
  const w = cleanWritten(written);
  return w.length >= 2 && !/[;；]/.test(w) && unique ? w : reading || w;
}
