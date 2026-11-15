// Totals per level for practice content, used by Today's priorities without loading the big data files.
// src/data/practiceCounts.test.ts checks these against public/data/*.json, so a content change can't leave them stale.
export const READING_TOTAL: Record<number, number> = { 5: 20, 4: 25, 3: 40 };
/** listening questions per level */
export const LISTENING_TOTAL: Record<number, number> = { 5: 48, 4: 56, 3: 60 };
/** passage-grammar (文章の文法) passages per level */
export const PASSAGE_GRAMMAR_TOTAL: Record<number, number> = { 5: 10, 4: 10, 3: 10 };
