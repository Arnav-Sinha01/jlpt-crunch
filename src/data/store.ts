import { create } from 'zustand';
import type { AnatomyLesson, Bunsho, GrammarPoint, KanjiEntry, ListenItem, Passage, Sentence, VocabEntry, VocabQData } from './types';
import { KANA, type KanaItem } from './kana';
import { courseRank } from '../course/curriculum';

const base = import.meta.env.BASE_URL;
export const dataUrl = (p: string) => `${base}data/${p}`;

interface DataState {
  ready: boolean;
  error?: string;
  vocab: VocabEntry[];
  /** optional “N3+ extra” words (N2 in the unofficial lists, seen on N3 tests): only studied when chosen */
  extraVocab: VocabEntry[];
  kanji: KanjiEntry[]; // includes reference kanji beyond N3 (l not in 5/4/3)
  studyKanji: KanjiEntry[];
  vocabById: Map<string, VocabEntry>; // list words and extra words
  vocabByForm: Map<string, VocabEntry[]>; // written form and reading
  kanjiByChar: Map<string, KanjiEntry>;
  sentences?: Map<number, Sentence>;
  grammar: GrammarPoint[];
  grammarById: Map<string, GrammarPoint>;
  grammarSentences?: Map<number, Sentence>;
  anatomy?: AnatomyLesson[];
  vocabq?: VocabQData;
  reading?: Passage[];
  listening?: ListenItem[];
  bunsho?: Bunsho[];
  load: () => Promise<void>;
  loadAnatomy: () => Promise<AnatomyLesson[]>;
  loadVocabQ: () => Promise<VocabQData>;
  loadReading: () => Promise<Passage[]>;
  loadListening: () => Promise<ListenItem[]>;
  loadBunsho: () => Promise<Bunsho[]>;
  loadSentences: () => Promise<Map<number, Sentence>>;
  loadGrammarSentences: () => Promise<Map<number, Sentence>>;
}

let sentencesPromise: Promise<Map<number, Sentence>> | undefined;
let grammarSentPromise: Promise<Map<number, Sentence>> | undefined;
let anatomyPromise: Promise<AnatomyLesson[]> | undefined;
let vocabqPromise: Promise<VocabQData> | undefined;
let readingPromise: Promise<Passage[]> | undefined;
let listeningPromise: Promise<ListenItem[]> | undefined;
let bunshoPromise: Promise<Bunsho[]> | undefined;

export const useData = create<DataState>((set, get) => ({
  ready: false,
  vocab: [],
  extraVocab: [],
  kanji: [],
  studyKanji: [],
  vocabById: new Map(),
  vocabByForm: new Map(),
  kanjiByChar: new Map(),
  grammar: [],
  grammarById: new Map(),
  async load() {
    if (get().ready) return;
    try {
      const [vocab, kanji, grammar, extraVocab] = await Promise.all([
        fetch(dataUrl('vocab.json')).then((r) => r.json() as Promise<VocabEntry[]>),
        fetch(dataUrl('kanji.json')).then((r) => r.json() as Promise<KanjiEntry[]>),
        fetch(dataUrl('grammar.json')).then((r) => (r.ok ? (r.json() as Promise<GrammarPoint[]>) : [])).catch(() => [] as GrammarPoint[]),
        fetch(dataUrl('vocab-extra.json')).then((r) => (r.ok ? (r.json() as Promise<VocabEntry[]>) : [])).catch(() => [] as VocabEntry[]),
      ]);
      const vocabById = new Map([...vocab, ...extraVocab].map((v) => [v.id, v]));
      const vocabByForm = new Map<string, VocabEntry[]>();
      const add = (k: string, v: VocabEntry) => { const key = k.replace(/[～〜]/g, ''); (vocabByForm.get(key) ?? vocabByForm.set(key, []).get(key)!).push(v); };
      // list words first, so a form both share finds the list word
      for (const v of [...vocab, ...extraVocab]) { add(v.w, v); add(v.r, v); v.alt?.forEach((a) => add(a, v)); }
      const kanjiByChar = new Map(kanji.map((k) => [k.c, k]));
      const studyKanji = kanji.filter((k) => k.l >= 3 && k.l <= 5);
      // grammar is taught in course order: each point after the ones it builds on, B points last in their level
      for (const g of grammar) g.rank = courseRank(g.id, g.tier, g.rank);
      set({ ready: true, vocab, extraVocab, kanji, studyKanji, vocabById, vocabByForm, kanjiByChar, grammar, grammarById: new Map(grammar.map((g) => [g.id, g])) });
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
  loadGrammarSentences() {
    if (!grammarSentPromise) {
      grammarSentPromise = fetch(dataUrl('grammar-sentences.json'))
        .then((r) => r.json() as Promise<Sentence[]>)
        .then((list) => {
          const m = new Map(list.map((s) => [s.id, s]));
          set({ grammarSentences: m });
          return m;
        });
    }
    return grammarSentPromise;
  },
  loadAnatomy() {
    if (!anatomyPromise) {
      anatomyPromise = fetch(dataUrl('anatomy.json'))
        .then((r) => r.json() as Promise<AnatomyLesson[]>)
        .then((list) => { set({ anatomy: list }); return list; });
    }
    return anatomyPromise;
  },
  loadVocabQ() {
    if (!vocabqPromise) {
      vocabqPromise = fetch(dataUrl('vocabq.json'))
        .then((r) => r.json() as Promise<VocabQData>)
        .then((d) => { set({ vocabq: d }); return d; });
    }
    return vocabqPromise;
  },
  loadListening() {
    if (!listeningPromise) {
      listeningPromise = fetch(dataUrl('listening.json'))
        .then((r) => r.json() as Promise<ListenItem[]>)
        .then((d) => { set({ listening: d }); return d; })
        .catch((e) => { listeningPromise = undefined; throw e; });
    }
    return listeningPromise;
  },
  loadBunsho() {
    if (!bunshoPromise) {
      bunshoPromise = fetch(dataUrl('bunsho.json'))
        .then((r) => r.json() as Promise<Bunsho[]>)
        .then((d) => { set({ bunsho: d }); return d; })
        .catch((e) => { bunshoPromise = undefined; throw e; });
    }
    return bunshoPromise;
  },
  loadReading() {
    if (!readingPromise) {
      readingPromise = fetch(dataUrl('reading.json'))
        .then((r) => r.json() as Promise<Passage[]>)
        .then((d) => { set({ reading: d }); return d; });
    }
    return readingPromise;
  },
}));

// ---------------------------------------------------------------- unified study items
export type ItemTrack = 'vocab' | 'kanji' | 'kana' | 'grammar';

export interface StudyRef {
  itemId: string;
  track: ItemTrack;
  level: number;
  rank: number;
}

export function kanjiItemId(c: string) { return `k:${c}`; }
export function grammarItemId(id: string) { return `g:${id}`; }

export function allStudyRefs(track: ItemTrack): StudyRef[] {
  const s = useData.getState();
  if (track === 'vocab') return s.vocab.map((v) => ({ itemId: v.id, track, level: v.l, rank: v.rank }));
  if (track === 'kanji') return s.studyKanji.map((k) => ({ itemId: kanjiItemId(k.c), track, level: k.l, rank: k.rank }));
  if (track === 'grammar') return s.grammar.map((g) => ({ itemId: grammarItemId(g.id), track, level: g.l, rank: g.rank }));
  return KANA.map((k, i) => ({ itemId: k.id, track, level: 0, rank: i + 1 }));
}

export type ResolvedItem =
  | { track: 'vocab'; id: string; v: VocabEntry }
  | { track: 'kanji'; id: string; k: KanjiEntry }
  | { track: 'kana'; id: string; kana: KanaItem }
  | { track: 'grammar'; id: string; g: GrammarPoint };

const kanaById = new Map(KANA.map((k) => [k.id, k]));

export function resolveItem(itemId: string): ResolvedItem | undefined {
  const s = useData.getState();
  if (itemId.startsWith('kana:')) { const kana = kanaById.get(itemId); return kana && { track: 'kana', id: itemId, kana }; }
  if (itemId.startsWith('g:')) { const g = s.grammarById.get(itemId.slice(2)); return g && { track: 'grammar', id: itemId, g }; }
  if (itemId.startsWith('k:')) { const k = s.kanjiByChar.get(itemId.slice(2)); return k && { track: 'kanji', id: itemId, k }; }
  const v = s.vocabById.get(itemId);
  return v && { track: 'vocab', id: itemId, v };
}

export const anatomyItemId = (id: string) => `a:${id}`;

/** Mistake-notebook id for a word tested by a hand-written question but missing from the word lists. */
export const extraWordId = (w: string, r: string) => `w:${w}|${r}`;

export function itemLabel(itemId: string): string {
  if (itemId.startsWith('w:')) { const [w, r] = itemId.slice(2).split('|'); return w === r ? w : `${w}（${r}）`; }
  if (itemId.startsWith('r:')) { const p = useData.getState().reading?.find((x) => x.id === itemId.slice(2)); return p ? `読解 N${p.l}: ${p.title}` : `読解 ${itemId.slice(2)}`; }
  if (itemId.startsWith('b:')) { const p = useData.getState().bunsho?.find((x) => x.id === itemId.slice(2)); return p ? `文章の文法 N${p.l}: ${p.title}` : `文章の文法 ${itemId.slice(2)}`; }
  if (itemId.startsWith('l:')) { const id = itemId.slice(2); return `聴解 N${id[1]} ${LISTEN_KIND_JP[LISTEN_LETTER[id[3]]] ?? ''} ${Number(id.slice(4))}`; }
  if (itemId.startsWith('a:')) return `${useData.getState().anatomy?.find((l) => l.id === itemId.slice(2))?.title ?? itemId.slice(2)} (sentence anatomy)`;
  const r = resolveItem(itemId);
  if (!r) return itemId;
  if (r.track === 'vocab') return `${r.v.w}（${r.v.r}）`;
  if (r.track === 'kanji') return r.k.c;
  if (r.track === 'grammar') return r.g.p;
  return r.kana.ch;
}

export function itemHref(itemId: string): string {
  if (itemId.startsWith('kana:')) return `/kana`;
  if (itemId.startsWith('k:')) return `/kanji/${encodeURIComponent(itemId.slice(2))}`;
  if (itemId.startsWith('g:')) return `/grammar/${encodeURIComponent(itemId.slice(2))}`;
  if (itemId.startsWith('a:')) return `/anatomy/${itemId.slice(2)}`;
  if (itemId.startsWith('r:')) return `/practice/reading/${itemId.slice(2)}`;
  if (itemId.startsWith('l:')) return `/practice/listening/${itemId.slice(2)}`;
  if (itemId.startsWith('b:')) return `/practice/bunsho/${itemId.slice(2)}`;
  if (itemId.startsWith('w:')) return `/practice/vocab?set=weak&l=0`;
  return `/vocab/${itemId}`;
}

export const LISTEN_LETTER: Record<string, string> = { k: 'kadai', p: 'point', g: 'gaiyo', h: 'hatsuwa', s: 'sokuji' };
export const LISTEN_KIND_JP: Record<string, string> = { kadai: '課題理解', point: 'ポイント理解', gaiyo: '概要理解', hatsuwa: '発話表現', sokuji: '即時応答' };
