/**
 * Sentence anatomy lessons: how Japanese sentences are built. Files in this folder (except _schema.ts)
 * export `lessons: ASrc[]`, shown in file order then array order.
 *
 * Japanese anywhere in the text gets furigana automatically at build time; write `{漢字|よみ}` only where
 * the automatic reading could be wrong (何, 今日, 方, 上手 …).
 *
 * Blocks:
 *  ['h', heading]                    sub-heading
 *  ['p', text]                       paragraph; **bold** allowed
 *  ['list', [items]]                 bullet list
 *  ['tip', text]                     memory hook / analogy box
 *  ['ex', [[jp, en, lit?], ...]]     example sentences (tokenized: tap a word to see its form)
 *  ['table', [head], [[cells]]]      table
 *  ['parse', [[chunk, role], ...], en]  a sentence cut into its parts with the job of each part
 */
import type { ChoiceQ, Ex } from '../grammar/_schema';

export type Block =
  | ['h', string]
  | ['p', string]
  | ['list', string[]]
  | ['tip', string]
  | ['ex', Ex[]]
  | ['table', string[], string[][]]
  | ['parse', [string, string][], string];

export interface ASrc {
  id: string;
  title: string;
  jp: string;
  /** the level where this first matters */
  lv: 5 | 4 | 3;
  /** why it matters on the exam, one line */
  why: string;
  b: Block[];
  /** check questions (>= 3), same format as grammar choice items */
  q: ChoiceQ[];
  /** related grammar point ids (n5-…) or app routes (/practice/…) */
  see?: string[];
}
