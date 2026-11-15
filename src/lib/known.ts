import { create } from 'zustand';
import { useEffect } from 'react';
import { liveQuery } from 'dexie';
import { db } from '../db/db';
import { useData } from '../data/store';
import { useSettings } from './settings';
import { toHira } from '../lang/jp';
import type { VocabEntry } from '../data/types';

/**
 * Smart furigana: readings are shown on words you haven't learned yet and hidden (tap to peek)
 * once the word has graduated to review in your SRS. This mirrors the exam, where N3-level words
 * carry no furigana, while still supporting i+1 reading on unfamiliar words.
 */
interface KnownState { vocab: Set<string> }
export const useKnown = create<KnownState>(() => ({ vocab: new Set() }));

/** Keeps the known-word set in sync with the cards table (mount once at the app root). */
export function useKnownSync() {
  useEffect(() => {
    const sub = liveQuery(() => db.cards.where('[track+state]').equals(['vocab', 2]).primaryKeys()).subscribe({
      next: (ids) => useKnown.setState({ vocab: new Set((ids as string[]).map((id) => String(id).split('#')[0])) }),
      error: () => undefined,
    });
    return () => sub.unsubscribe();
  }, []);
}

// index of vocab by leading kanji run, so partial ruby segments like {楽|たの}しい can be matched to 楽しい
let prefixFor: VocabEntry[] | null = null;
let prefixIdx = new Map<string, VocabEntry[]>();
function prefixIndex(vocab: VocabEntry[]) {
  if (prefixFor !== vocab) {
    prefixIdx = new Map();
    for (const v of vocab) for (const w of [v.w, ...(v.alt ?? [])]) {
      const m = w.match(/^[㐀-鿿々]+/);
      if (m) (prefixIdx.get(m[0]) ?? prefixIdx.set(m[0], []).get(m[0])!).push(v);
    }
    prefixFor = vocab;
  }
  return prefixIdx;
}

export type FuriMode = 'always' | 'hover' | 'never' | 'smart';

/** Returns a predicate: should the reading over this text be hidden (smart mode, known word)? */
export function useHideReading(mode?: FuriMode) {
  const global = useSettings((s) => s.s.furigana);
  const m = mode ?? global;
  const known = useKnown((k) => k.vocab);
  const byForm = useData((d) => d.vocabByForm);
  const vocab = useData((d) => d.vocab);
  return (text: string, reading?: string, base?: string): boolean => {
    if (m !== 'smart') return false;
    let cands = (base && byForm.get(base)) || byForm.get(text);
    if (!cands && reading) {
      const rt = toHira(reading);
      cands = prefixIndex(vocab).get(text)?.filter((v) => toHira(v.r.replace(/[～〜]/g, '')).startsWith(rt));
    }
    return !!cands?.some((v) => known.has(v.id));
  };
}
