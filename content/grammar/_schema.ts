/**
 * Grammar authoring format (compact). Each level file exports `points: GSrc[]`.
 *
 * Example sentence: [japanese, english, literal gloss?]. Japanese may contain furigana overrides
 * `{漢字|よみ}` where the automatic reader could guess wrong (何, 今日, 方 …).
 *
 * Quiz items:
 *  - choice: [sentence with ＿＿, [4 options], correct index, explanation?]
 *  - order (★ question): ['★', before, [4 parts IN CORRECT ORDER], after, star position 0-3, english?]
 */
import { z } from 'zod';

export type Ex = [string, string, string?];
export type ChoiceQ = [string, [string, string, string, string], 0 | 1 | 2 | 3, string?];
export type OrderQ = ['★', string, [string, string, string, string], string, 0 | 1 | 2 | 3, string?];

export interface GSrc {
  id: string; // unique slug within level, e.g. "wa-topic"
  t: 'S' | 'A' | 'B'; // exam importance tier within the level
  p: string; // pattern, e.g. "V-dict + ように"
  m: string; // short meaning
  f: string[]; // formation / connection rules
  x: string; // explanation (plain English)
  h: string; // analogy / memory hook
  n?: string; // nuance, register
  e: Ex[]; // examples (>= 4)
  mis?: string[]; // common mistakes
  cmp?: [string, string][]; // [other pattern, how it differs]
  q: (ChoiceQ | OrderQ)[]; // quiz items (>= 3)
  d?: string; // detection regex (source) to find this grammar in sentences
  tags?: string[];
}

const ex = z.tuple([z.string().min(2), z.string().min(2)]).rest(z.string());
const choice = z.tuple([z.string().includes('＿＿'), z.tuple([z.string(), z.string(), z.string(), z.string()]), z.number().int().min(0).max(3)]).rest(z.string());
const order = z.tuple([z.literal('★'), z.string(), z.tuple([z.string(), z.string(), z.string(), z.string()]), z.string(), z.number().int().min(0).max(3)]).rest(z.string());

export const GSrcSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  t: z.enum(['S', 'A', 'B']),
  p: z.string().min(1),
  m: z.string().min(2),
  f: z.array(z.string()).min(1),
  x: z.string().min(40),
  h: z.string().min(10),
  n: z.string().optional(),
  e: z.array(ex).min(4),
  mis: z.array(z.string()).optional(),
  cmp: z.array(z.tuple([z.string(), z.string()])).optional(),
  q: z.array(z.union([choice, order])).min(3),
  d: z.string().optional(),
  tags: z.array(z.string()).optional(),
});
