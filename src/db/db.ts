import Dexie, { type Table } from 'dexie';

export type Track = 'vocab' | 'kanji' | 'kana' | 'grammar';
export const TRACKS: Track[] = ['kana', 'vocab', 'kanji', 'grammar'];

/** FSRS card state stored with plain numbers (ms epoch) so it exports cleanly to JSON. */
export interface CardRow {
  id: string; // `${itemId}#${type}`
  itemId: string;
  track: Track;
  type: string; // 'word' | 'kanji' | 'kana' | 'grammar' ...
  level: number; // 5/4/3 (0 for kana)
  due: number;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number; // ts-fsrs State: 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review?: number;
  createdAt: number;
  origin: 'learn' | 'sweep-known' | 'sweep-unknown';
  suspended?: 0 | 1;
}

export interface ReviewRow {
  id?: number;
  cardId: string;
  itemId: string;
  track: Track;
  ts: number;
  day: string; // YYYY-MM-DD local
  rating: number; // 1..4
  prevState: number;
  ms: number; // time spent on the card
  isNew: 0 | 1; // first review of a newly introduced card
}

/** Per-item learner status (diagnostic sweep result, star, leech flag). */
export interface ProgressRow {
  itemId: string;
  track: Track;
  level: number;
  sweep?: 'known' | 'unknown';
  sweptAt?: number;
  starred?: 0 | 1;
  mnemonic?: string; // user's own memory hook
}

export interface NoteRow {
  id?: number;
  itemId?: string; // attached item, if any
  itemLabel?: string;
  text: string;
  color: 'yellow' | 'pink' | 'blue' | 'green' | 'purple';
  pinned: 0 | 1;
  createdAt: number;
  updatedAt: number;
}

export interface DailyRow {
  day: string;
  /** total across devices */
  activeSec: number;
  /** seconds per device (sync adds them up) */
  by?: Record<string, number>;
}

/** A deleted row, so the deletion reaches other devices instead of the row coming back. */
export interface TombRow {
  id: string; // `${table}|${sync key}`
  t: string;
  k: string;
  ts: number;
}

export interface MistakeRow {
  id?: number;
  itemId: string;
  track: Track | 'reading' | 'listening';
  kind: string; // question type
  prompt: string;
  chosen: string;
  correct: string;
  ts: number;
  /** the word the wrong option belongs to, when it's a real word (confusion pairs) */
  chosenId?: string;
  /** why the chosen option was wrong */
  why?: string;
  /** 表記: [kanji in the answer, look-alike / same-sound kanji picked instead] */
  kanjiPair?: [string, string];
  /** marked as fixed in the mistake notebook */
  resolved?: 1;
}

export interface SettingRow {
  key: string;
  value: unknown;
}

export interface MediaRow {
  key: string; // e.g. "vocab-audio:<expression>|<reading>"
  blob: Blob;
  source: string;
}

class JlptDB extends Dexie {
  cards!: Table<CardRow, string>;
  reviews!: Table<ReviewRow, number>;
  progress!: Table<ProgressRow, string>;
  notes!: Table<NoteRow, number>;
  daily!: Table<DailyRow, string>;
  mistakes!: Table<MistakeRow, number>;
  settings!: Table<SettingRow, string>;
  media!: Table<MediaRow, string>;
  tombs!: Table<TombRow, string>;

  constructor() {
    super('jlpt-crunch');
    this.version(1).stores({
      cards: 'id, itemId, track, due, state, createdAt, [track+state]',
      reviews: '++id, cardId, itemId, track, ts, day, [day+track]',
      progress: 'itemId, track, sweep, starred',
      notes: '++id, itemId, pinned, updatedAt',
      daily: 'day',
      mistakes: '++id, itemId, track, ts',
      settings: 'key',
      media: 'key',
    });
    this.version(2).stores({ tombs: 'id' });
  }
}

export const db = new JlptDB();

export const EXPORT_TABLES = ['cards', 'reviews', 'progress', 'notes', 'daily', 'mistakes', 'settings'] as const;

export async function exportAll(): Promise<string> {
  const out: Record<string, unknown> = { app: 'jlpt-crunch', version: 1, exportedAt: new Date().toISOString() };
  for (const t of EXPORT_TABLES) out[t] = await db.table(t).toArray();
  return JSON.stringify(out);
}

export async function importAll(json: string): Promise<void> {
  const data = JSON.parse(json);
  if (data.app !== 'jlpt-crunch') throw new Error('Not a JLPT Crunch backup file');
  await db.transaction('rw', EXPORT_TABLES.map((t) => db.table(t)), async () => {
    for (const t of EXPORT_TABLES) {
      await db.table(t).clear();
      if (Array.isArray(data[t])) await db.table(t).bulkPut(data[t]);
    }
  });
}
