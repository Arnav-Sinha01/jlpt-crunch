// Lightweight grammar index for search. Filled from content/grammar in Phase 2.
export interface GrammarIndexEntry { id: string; level: number; pattern: string; meaning: string }
export const GRAMMAR_INDEX: GrammarIndexEntry[] = [];
