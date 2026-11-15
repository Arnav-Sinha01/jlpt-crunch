/**
 * Hand-written 読解 passages in JLPT format. Every file in this folder (except _schema.ts) exports
 * `passages: PassageSrc[]`. All text is original.
 *
 * kind (JLPT mondai)       N5                  N4                    N3
 *   short 内容理解(短文)    ~80–150字, 1 q      ~100–200字, 1 q       ~150–250字, 1 q
 *   mid   内容理解(中文)    ~250字, 2 q         ~350–450字, 3 q       ~350字, 3 q
 *   long  内容理解(長文)    —                   —                     ~550字, 4 q
 *   info  情報検索          ~200字, 1 q         ~300–400字, 2 q       ~500字, 2 q
 *
 * Text markup (one block per line):
 *   blank line        extra space before the next block (new paragraph / section)
 *   # text            centred heading (notices, posters)
 *   >> text           right-aligned line (date, sender, signature)
 *   - text            bullet item
 *   | a | b |         table row; |* a | b | is a header row
 *   （注）…           footnote line (small), as the exam glosses words above the level
 *   [1:text]          underlined part numbered ①; questions refer to it as ①. [text] = plain underline.
 *   {漢字|よみ}       force a reading where the automatic one could be wrong
 *
 * qs: [question, [correct, wrong, wrong, wrong], why]. Options are listed correct-first and shuffled by
 * the app. `why` (English) says where in the text the answer is and why the tempting wrong option fails.
 * en: a natural English translation of the passage, shown after answering.
 */
export type Four = [string, string, string, string];
export type RQ = [q: string, o: Four, why: string];
export interface PassageSrc {
  /** stable id, e.g. n5-s01 (level, kind letter, number): saved results are keyed by it */
  id: string;
  kind: 'short' | 'mid' | 'long' | 'info';
  /** short label for the list (English or Japanese) */
  title: string;
  text: string;
  qs: RQ[];
  en: string;
}
