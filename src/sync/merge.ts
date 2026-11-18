/**
 * Merging two copies of the study data (this device and the cloud copy). Pure functions, no IndexedDB.
 *
 * Rules:
 *  - Rows are matched by a sync key that is the same on every device. Rows in auto-increment tables
 *    (reviews, notes, mistakes) are matched by their content (card + time, item + time + kind,
 *    note creation time), never by local id, because each device numbers them on its own.
 *  - When both sides have a row, the one modified last (`mt`) wins.
 *  - Study time (daily) is counted per device and summed, so time on the PC and the phone adds up.
 *  - Counters and flags in settings (quiz stats, done marks) are merged entry by entry.
 *  - Deletions travel as tombstones; a row is dropped if it was deleted after its last change.
 */
import type { CardRow, DailyRow, MistakeRow, NoteRow, ProgressRow, ReviewRow, SettingRow, TombRow } from '../db/db';

export const SYNC_TABLES = ['cards', 'reviews', 'progress', 'notes', 'daily', 'mistakes', 'settings'] as const;
export type SyncTable = (typeof SYNC_TABLES)[number];
/** tables whose primary key is a local auto-increment number */
export const AUTO_ID: SyncTable[] = ['reviews', 'notes', 'mistakes'];
/** device-only settings: voices differ per device; the local LLM runs on the PC only; sound and vibration are per device */
export const LOCAL_SETTINGS = new Set(['ttsVoice', 'llmEndpoint', 'llmModel', 'gameSound', 'gameVibrate', 'gameFx']);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any> & { mt?: number };
export type Tables = Record<SyncTable, Row[]>;
export interface Snapshot {
  app: 'jlpt-crunch-sync';
  v: 1;
  /** when and on which device this copy was written */
  at: number;
  by: string;
  tables: Tables;
  tombs: TombRow[];
}

export function syncKey(t: SyncTable, r: Row): string {
  switch (t) {
    case 'cards': return (r as CardRow).id;
    case 'reviews': return `${(r as ReviewRow).cardId}|${(r as ReviewRow).ts}`;
    case 'progress': return (r as ProgressRow).itemId;
    case 'notes': return `n${(r as NoteRow).createdAt}`;
    case 'daily': return (r as DailyRow).day;
    case 'mistakes': return `${(r as MistakeRow).itemId}|${(r as MistakeRow).ts}|${(r as MistakeRow).kind}`;
    case 'settings': return (r as SettingRow).key;
  }
}

/** When a row last changed. Rows written before sync existed have no mt; use their own timestamps. */
export function modTime(t: SyncTable, r: Row): number {
  if (typeof r.mt === 'number') return r.mt;
  switch (t) {
    case 'cards': return r.last_review ?? r.createdAt ?? 0;
    case 'reviews': return r.ts ?? 0;
    case 'progress': return r.sweptAt ?? 0;
    case 'notes': return r.updatedAt ?? r.createdAt ?? 0;
    case 'mistakes': return r.ts ?? 0;
    default: return 0;
  }
}

/** JSON with object keys sorted, so equal data always gives equal text whatever order it was built in. */
export function canon(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canon).join(',')}]`;
  if (x && typeof x === 'object') return `{${Object.keys(x).filter((k) => (x as Record<string, unknown>)[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canon((x as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(x) ?? 'null';
}

const isPlainObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isPrimArray = (x: unknown): x is (string | number)[] => Array.isArray(x) && x.every((y) => typeof y === 'string' || typeof y === 'number');

/** One entry of a stats record: [right, answered] counters, {ts} marks, {n} counters. */
function mergeEntry(a: unknown, b: unknown, bNewer: boolean): unknown {
  if (Array.isArray(a) && Array.isArray(b) && a.length === 2 && b.length === 2 && typeof a[1] === 'number' && typeof b[1] === 'number') {
    return b[1] > a[1] || (b[1] === a[1] && bNewer) ? b : a;
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    if (typeof a.ts === 'number' && typeof b.ts === 'number') return b.ts > a.ts ? b : a;
    if (typeof a.n === 'number' && typeof b.n === 'number') return b.n > a.n || (b.n === a.n && bNewer) ? b : a;
  }
  return bNewer ? b : a;
}

/** A setting's value: lists are unioned, stats records merged per entry, anything else last-write-wins. */
export function mergeSettingValue(a: unknown, b: unknown, bNewer: boolean): unknown {
  if (isPrimArray(a) && isPrimArray(b)) return [...new Set([...a, ...b])];
  if (isPlainObject(a) && isPlainObject(b)) {
    const out: Record<string, unknown> = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = k in a ? mergeEntry(a[k], v, bNewer) : v;
    return out;
  }
  return bNewer ? b : a;
}

function mergeDaily(a: Row, b: Row): Row {
  // rows from before sync have no per-device split: keep that old total under one key
  const by: Record<string, number> = { ...(a.by ?? { _: a.activeSec ?? 0 }) };
  for (const [dev, sec] of Object.entries((b.by ?? { _: b.activeSec ?? 0 }) as Record<string, number>)) by[dev] = Math.max(by[dev] ?? 0, sec);
  const activeSec = Object.values(by).reduce((x, y) => x + y, 0);
  return { day: a.day, activeSec, by, mt: Math.max(a.mt ?? 0, b.mt ?? 0) };
}

const strip = (t: SyncTable, r: Row): Row => {
  if (!AUTO_ID.includes(t)) return r;
  const { id: _id, ...rest } = r; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
};

/** Two versions of the same row → the merged row. */
export function mergeRow(t: SyncTable, a: Row, b: Row): Row {
  if (t === 'daily') return mergeDaily(a, b);
  const ma = modTime(t, a), mb = modTime(t, b);
  if (t === 'settings') {
    const value = mergeSettingValue(a.value, b.value, mb > ma);
    return { key: a.key, value, mt: Math.max(ma, mb) };
  }
  return mb > ma ? b : a;
}

export function mergeTombs(a: TombRow[], b: TombRow[]): TombRow[] {
  const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b) { const y = m.get(x.id); if (!y || x.ts > y.ts) m.set(x.id, x); }
  return [...m.values()];
}

/** Merge whole copies. Rows are returned without local ids (they mean nothing on another device). */
export function mergeTables(a: Tables, b: Tables, tombs: TombRow[]): Tables {
  const dead = new Map(tombs.map((x) => [x.id, x.ts]));
  const out = {} as Tables;
  for (const t of SYNC_TABLES) {
    const m = new Map<string, Row>();
    for (const r of a[t] ?? []) m.set(syncKey(t, r), strip(t, r));
    for (const r of b[t] ?? []) {
      const k = syncKey(t, r), cur = m.get(k);
      m.set(k, cur ? mergeRow(t, cur, strip(t, r)) : strip(t, r));
    }
    out[t] = [...m.entries()].filter(([k, r]) => {
      const ts = dead.get(`${t}|${k}`);
      return ts === undefined || modTime(t, r) > ts;
    }).map(([, r]) => r);
    if (t === 'settings') out[t] = out[t].filter((r) => !LOCAL_SETTINGS.has(r.key));
  }
  return out;
}

/** Stable text of the data part, to tell whether anything changed. */
export function fingerprint(tables: Tables, tombs: TombRow[]): string {
  const parts: string[] = [];
  for (const t of SYNC_TABLES) {
    const rows = (tables[t] ?? []).map((r) => [syncKey(t, r), canon(strip(t, r))] as const).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
    parts.push(t, ...rows.map((r) => r[1]));
  }
  parts.push('tombs', ...tombs.map((x) => `${x.id}@${x.ts}`).sort());
  return parts.join('\n');
}

/** Which rows this device must write or delete to match the merged copy. */
export function localChanges(local: Tables, merged: Tables): Record<SyncTable, { put: Row[]; del: Row[] }> {
  const out = {} as Record<SyncTable, { put: Row[]; del: Row[] }>;
  for (const t of SYNC_TABLES) {
    const have = new Map((local[t] ?? []).map((r) => [syncKey(t, r), r]));
    const put: Row[] = [];
    const keep = new Set<string>();
    for (const r of merged[t]) {
      const k = syncKey(t, r);
      keep.add(k);
      const cur = have.get(k);
      if (!cur) { put.push(r); continue; }
      if (canon(strip(t, cur)) !== canon(r)) put.push(AUTO_ID.includes(t) ? { ...r, id: cur.id } : r);
    }
    const del = (local[t] ?? []).filter((r) => !keep.has(syncKey(t, r)) && !(t === 'settings' && LOCAL_SETTINGS.has(r.key)));
    out[t] = { put, del };
  }
  return out;
}
