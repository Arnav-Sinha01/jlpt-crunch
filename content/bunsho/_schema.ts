/**
 * Hand-written 文章の文法 (passage grammar) items: a student's composition with numbered blanks, as in the
 * JLPT's 言語知識（文法） section (N5 問題3, N4 問題3, N3 問題3). Every file in this folder (except _schema.ts)
 * exports `items: BunshoSrc[]`. All text is original.
 *
 *   N5 ~150–280字 · N4 ~250–420字 · N3 ~380–600字, 4 blanks each (the paper's current count).
 *
 * The blanks test grammar that only makes sense from the whole text: conjunctions, こそあ words that point
 * back, sentence endings (aspect, opinion, hearsay), voice, giving/receiving, and particles.
 *
 * Text markup is the same as content/reading (# heading, >> right-aligned line, blank line = new paragraph,
 * {漢字|よみ} forced reading), plus
 *   __1__   blank number 1 (blanks are numbered 1…n in text order)
 *
 * qs[i] belongs to blank i+1: [[correct, wrong, wrong, wrong], tag, why]. Options are listed correct-first and
 * shuffled by the app. `why` (English) says what the blank tests and why the tempting options fail.
 */
export type Four = [string, string, string, string];
/** what a blank tests */
export type BunshoTag = 'conj' | 'demo' | 'end' | 'particle' | 'adverb' | 'voice' | 'give' | 'form';
export type BQ = [o: Four, tag: BunshoTag, why: string];
export interface BunshoSrc {
  /** stable id, e.g. n5-b01: saved results are keyed by it */
  id: string;
  title: string;
  text: string;
  qs: BQ[];
  en: string;
}
