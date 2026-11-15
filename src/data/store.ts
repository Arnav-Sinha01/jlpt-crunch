import { create } from 'zustand';
import type { KanjiEntry, Sentence, VocabEntry } from './types';
import { KANA, type KanaItem } from './kana';

const base = import.meta.env.BASE_URL;
export const dataUrl = (p: string) => `${base}data/${p}`;

interface DataState {
  ready: boolean;
  error?: string;
  vocab: VocabEntry[];
  kanji: KanjiEntry[]; // includes reference kanji beyond N3 (l not in 5/4/3)
  studyKanji: KanjiEntry[];
  vocabById: Map<string, VocabEntry>;
  vocabByForm: Map<string, VocabEntry[]>; // written form and reading
  kanjiByChar: Map<string, KanjiEntry>;
  sentences?: Map<number, Sentence>;
  load: () => Promise<void>;
  loadSentences: () => Promise<Map<number, Sentence>>;
}

let sentencesPromise: Promise<Map<number, Sentence>> | undefined;

export const useData = create<DataState>((set, get) => ({
  ready: false,
  vocab: [],
  kanji: [],
  studyKanji: [],
  vocabById: new Map(),
  vocabByForm: new Map(),
  kanjiByChar: new Map(),
  async load() {
    if (get().ready) return;
    try {
      const [vocab, kanji] = await Promise.all([
        fetch(dataUrl('vocab.json')).then((r) => r.json() as Promise<VocabEntry[]>),
        fetch(dataUrl('kanji.json')).then((r) => r.json() as Promise<KanjiEntry[]>),
      ]);
      const vocabById = new Map(vocab.map((v) => [v.id, v]));
      const vocabByForm = new Map<string, VocabEntry[]>();
      const add = (k: string, v: VocabEntry) => { const key = k.replace(/[～〜]/g, ''); (vocabByForm.get(key) ?? vocabByForm.set(key, []).get(key)!).push(v); };
      for (const v of vocab) { add(v.w, v); add(v.r, v); v.alt?.forEach((a) => add(a, v)); }
      const kanjiByChar = new Map(kanji.map((k) => [k.c, k]));
      const studyKanji = kanji.filter((k) => k.l >= 3 && k.l <= 5);
      set({ ready: true, vocab, kanji, studyKanji, vocabById, vocabByForm, kanjiByChar });
    } catch (e) {
      set({ error: String(e) });
    }
  },
  loadSentences() {
    if (!sentencesPromise) {
      sentencesPromise = fetch(dataUrl('sentences.json'))
        .then((r) => r.json() as Promise<Sentence[]>)
        .then((list) => {
          const m = new Map(list.map((s) => [s.id, s]));
          set({ sentences: m });
          return m;
        });
    }
    return sentencesPromise;
  },
}));

// ---------------------------------------------------------------- unified study items
export type ItemTrack = 'vocab' | 'kanji' | 'kana';

export interface StudyRef {
  itemId: string;
  track: ItemTrack;
  level: number;
  rank: number;
}

export function kanjiItemId(c: string) { return `k:${c}`; }

export function allStudyRefs(track: ItemTrack): StudyRef[] {
  const s = useData.getState();
  if (track === 'vocab') return s.vocab.map((v) => ({ itemId: v.id, track, level: v.l, rank: v.rank }));
  if (track === 'kanji') return s.studyKanji.map((k) => ({ itemId: kanjiItemId(k.c), track, level: k.l, rank: k.rank }));
  return KANA.map((k, i) => ({ itemId: k.id, track, level: 0, rank: i + 1 }));
}

export type ResolvedItem =
  | { track: 'vocab'; id: string; v: VocabEntry }
  | { track: 'kanji'; id: string; k: KanjiEntry }
  | { track: 'kana'; id: string; kana: KanaItem };

const kanaById = new Map(KANA.map((k) => [k.id, k]));

export function resolveItem(itemId: string): ResolvedItem | undefined {
  const s = useData.getState();
  if (itemId.startsWith('kana:')) { const kana = kanaById.get(itemId); return kana && { track: 'kana', id: itemId, kana }; }
  if (itemId.startsWith('k:')) { const k = s.kanjiByChar.get(itemId.slice(2)); return k && { track: 'kanji', id: itemId, k }; }
  const v = s.vocabById.get(itemId);
  return v && { track: 'vocab', id: itemId, v };
}

export function itemLabel(itemId: string): string {
  const r = resolveItem(itemId);
  if (!r) return itemId;
  if (r.track === 'vocab') return `${r.v.w}（${r.v.r}）`;
  if (r.track === 'kanji') return r.k.c;
  return r.kana.ch;
}

export function itemHref(itemId: string): string {
  if (itemId.startsWith('kana:')) return `/kana`;
  if (itemId.startsWith('k:')) return `/kanji/${encodeURIComponent(itemId.slice(2))}`;
  if (itemId.startsWith('g:')) return `/grammar/${encodeURIComponent(itemId.slice(2))}`;
  return `/vocab/${itemId}`;
}
