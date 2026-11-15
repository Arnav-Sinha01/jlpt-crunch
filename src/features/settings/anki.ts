/**
 * Anki package import for word audio (.apkg / .colpkg).
 *
 * Handles both package formats:
 *  - legacy: collection.anki2 / collection.anki21 (SQLite), `media` = JSON {"0": "file.mp3"}, files stored plain
 *  - current: collection.anki21b (zstd-compressed SQLite), `media` = zstd-compressed protobuf list, files zstd-compressed
 * Field names come from the `fields` table (current schema) or col.models (legacy schema).
 *
 * Each note's word audio is matched to the app's words by spelling and reading. The audio stays on this device
 * (IndexedDB `media`, key `word:<written>|<reading>`, the key playWord looks up); nothing is uploaded or synced.
 */
import { unzipSync } from 'fflate';
import { decompress } from 'fzstd';
import type { SqlJsStatic } from 'sql.js';

export interface AnkiField { name: string; value: string }
export interface AnkiNote { fields: AnkiField[] }
export interface AnkiPackage { notes: AnkiNote[]; /** media file name → zip entry name */ media: Map<string, string> }
export interface WordRef { w: string; r: string }
export interface AudioMatch { key: string; file: string }

const ZSTD = [0x28, 0xb5, 0x2f, 0xfd];
const isZstd = (b: Uint8Array) => b.length > 4 && ZSTD.every((x, i) => b[i] === x);
const unz = (b: Uint8Array) => (isZstd(b) ? decompress(b) : b);

// ---------------------------------------------------------------- reading the package

function readVarint(b: Uint8Array, pos: number): [number, number] {
  let x = 0, mul = 1;
  for (;;) {
    const c = b[pos++];
    x += (c & 0x7f) * mul;
    if (c < 0x80 || pos >= b.length) return [x, pos];
    mul *= 128;
  }
}
/** Walks protobuf fields: calls fn(field, wireType, bytes | varint). */
function walk(b: Uint8Array, fn: (field: number, wt: number, v: Uint8Array | number) => void) {
  let pos = 0;
  while (pos < b.length) {
    let key: number;
    [key, pos] = readVarint(b, pos);
    const field = Math.floor(key / 8), wt = key % 8;
    if (wt === 0) { let v: number; [v, pos] = readVarint(b, pos); fn(field, wt, v); }
    else if (wt === 2) { let len: number; [len, pos] = readVarint(b, pos); fn(field, wt, b.subarray(pos, pos + len)); pos += len; }
    else if (wt === 1) pos += 8;
    else if (wt === 5) pos += 4;
    else return;
  }
}
/** current format: MediaEntries { repeated MediaEntry entries = 1 }, MediaEntry { string name = 1; ...; uint32 legacy_zip_filename = 255 } */
export function parseMediaList(raw: Uint8Array): Map<string, string> {
  const b = unz(raw);
  const out = new Map<string, string>();
  const text = new TextDecoder().decode(b).trim();
  if (text.startsWith('{')) {
    for (const [k, name] of Object.entries(JSON.parse(text) as Record<string, string>)) out.set(name, k);
    return out;
  }
  let idx = 0;
  const dec = new TextDecoder();
  walk(b, (field, wt, v) => {
    if (field !== 1 || wt !== 2) return;
    let name = '', legacy: number | undefined;
    walk(v as Uint8Array, (f, w, x) => { if (f === 1 && w === 2) name = dec.decode(x as Uint8Array); if (f === 255 && w === 0) legacy = x as number; });
    if (name) out.set(name, String(legacy ?? idx));
    idx++;
  });
  return out;
}

const COLLECTIONS = ['collection.anki21b', 'collection.anki21', 'collection.anki2'];

export function readPackage(bytes: Uint8Array, SQL: SqlJsStatic): AnkiPackage {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes, { filter: (f) => COLLECTIONS.includes(f.name) || f.name === 'media' }); }
  catch { throw new Error('This file isn’t an Anki package. Export the deck from Anki as “Anki Deck Package (.apkg)”.'); }
  const colName = COLLECTIONS.find((n) => files[n]);
  if (!colName) throw new Error('No Anki collection inside this file. Export the deck from Anki as an .apkg.');
  const db = new SQL.Database(unz(files[colName]));
  try {
    const names = new Map<number, string[]>();
    try {
      const r = db.exec('SELECT ntid, ord, name FROM fields ORDER BY ntid, ord');
      for (const [ntid, , name] of r[0]?.values ?? []) {
        const k = Number(ntid);
        (names.get(k) ?? names.set(k, []).get(k)!).push(String(name));
      }
    } catch { /* legacy schema has no fields table */ }
    if (!names.size) {
      const r = db.exec('SELECT models FROM col');
      const models = JSON.parse(String(r[0]?.values[0]?.[0] ?? '{}')) as Record<string, { flds: { name: string; ord: number }[] }>;
      for (const [id, m] of Object.entries(models)) names.set(Number(id), [...m.flds].sort((a, b) => a.ord - b.ord).map((f) => f.name));
    }
    const notes: AnkiNote[] = [];
    for (const [mid, flds] of db.exec('SELECT mid, flds FROM notes')[0]?.values ?? []) {
      const fn = names.get(Number(mid)) ?? [];
      notes.push({ fields: String(flds).split('\x1f').map((value, i) => ({ name: fn[i] ?? `Field ${i + 1}`, value })) });
    }
    return { notes, media: files.media ? parseMediaList(files.media) : new Map() };
  } finally { db.close(); }
}

/** The audio files themselves (decompressed), only the ones asked for. */
export function readMediaFiles(bytes: Uint8Array, entries: Set<string>): Record<string, Uint8Array> {
  const files = unzipSync(bytes, { filter: (f) => entries.has(f.name) });
  const out: Record<string, Uint8Array> = {};
  for (const k of Object.keys(files)) out[k] = unz(files[k]);
  return out;
}

// ---------------------------------------------------------------- matching notes to words

const toHira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;
const norm = (s: string) => s.replace(/[～〜~\s　]/g, '');

function clean(html: string): string {
  return html
    .replace(/\[sound:[^\]]*\]/g, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .trim();
}
const sounds = (html: string) => [...html.matchAll(/\[sound:([^\]]+)\]/g)].map((m) => m[1]);
/** Anki furigana: 日本[にほん]語[ご] → surface 日本語, reading にほんご */
function furigana(t: string): { surface: string; reading: string } | null {
  if (!t.includes('[')) return null;
  const surface = norm(t.replace(/\[[^\]]*\]/g, ''));
  const reading = norm(t.replace(/[一-龯々〆ヶ]+\[([^\]]+)\]/g, '$1').replace(/\[[^\]]*\]/g, ''));
  return { surface, reading: toHira(reading) };
}

const WORD_AUDIO = /(word|vocab|expression|term|単語|語彙).*(audio|sound|音)|(audio|sound|音声?)(?!.*(sentence|example|例文))/i;
const SENTENCE = /sentence|example|例文|文/i;

/** The note's word recording: a field named like word audio first, then any audio field that isn't a sentence's. */
function wordSound(fields: AnkiField[]): string | null {
  const withSound = fields.filter((f) => sounds(f.value).length);
  if (!withSound.length) return null;
  const named = withSound.find((f) => WORD_AUDIO.test(f.name) && !SENTENCE.test(f.name));
  if (named) return sounds(named.value)[0];
  const notSentence = withSound.find((f) => !SENTENCE.test(f.name));
  return notSentence ? sounds(notSentence.value)[0] : null;
}

export function matchNotes(notes: AnkiNote[], vocab: WordRef[]): { matches: AudioMatch[]; withAudio: number } {
  const byW = new Map<string, WordRef[]>();
  const byReading = new Map<string, WordRef[]>();
  for (const v of vocab) {
    const w = norm(v.w), r = toHira(norm(v.r));
    (byW.get(w) ?? byW.set(w, []).get(w)!).push(v);
    (byReading.get(r) ?? byReading.set(r, []).get(r)!).push(v);
  }
  const out = new Map<string, AudioMatch>();
  let withAudio = 0;
  for (const n of notes) {
    const file = wordSound(n.fields);
    if (!file) continue;
    withAudio++;
    const surfaces = new Set<string>(), readings = new Set<string>();
    for (const f of n.fields) {
      if (SENTENCE.test(f.name)) continue;
      const t = clean(f.value);
      if (!t || t.length > 30) continue;
      const fg = furigana(t);
      if (fg) { surfaces.add(fg.surface); if (fg.reading && KANA_ONLY.test(fg.reading)) readings.add(fg.reading); continue; }
      const s = norm(t);
      surfaces.add(s);
      if (KANA_ONLY.test(s)) readings.add(toHira(s));
    }
    const hit: WordRef[] = [];
    for (const s of surfaces) {
      const refs = byW.get(s);
      if (!refs) continue;
      const sameReading = refs.filter((v) => readings.has(toHira(norm(v.r))));
      if (sameReading.length) hit.push(...sameReading);
      else if (!readings.size && refs.length === 1) hit.push(refs[0]);
    }
    // a word the deck writes in kana (たばこ) that the list writes in kanji (煙草): only when the reading is unambiguous
    if (!hit.length) for (const s of surfaces) { if (!KANA_ONLY.test(s)) continue; const refs = byReading.get(toHira(s)); if (refs?.length === 1) hit.push(refs[0]); }
    for (const v of hit) {
      const key = `word:${v.w}|${v.r}`;
      if (!out.has(key)) out.set(key, { key, file });
    }
  }
  return { matches: [...out.values()], withAudio };
}

// ---------------------------------------------------------------- in the browser

const AUDIO_TYPE: Record<string, string> = { mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', webm: 'audio/webm', flac: 'audio/flac' };

export async function loadSql(): Promise<SqlJsStatic> {
  const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([import('sql.js'), import('sql.js/dist/sql-wasm.wasm?url')]);
  return initSqlJs({ locateFile: () => wasmUrl });
}

export interface ImportResult { notes: number; withAudio: number; matched: number; saved: number }

/** Reads the package, matches its audio to the app's words and stores the recordings. */
export async function importAnkiAudio(file: File, vocab: WordRef[], put: (rows: { key: string; blob: Blob; source: string }[]) => Promise<void>, step: (s: string) => void): Promise<ImportResult> {
  step('Opening the deck…');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const SQL = await loadSql();
  step('Reading the notes…');
  const pkg = readPackage(bytes, SQL);
  const { matches, withAudio } = matchNotes(pkg.notes, vocab);
  step(`Matching ${matches.length} recordings…`);
  const entries = new Set(matches.map((m) => pkg.media.get(m.file)).filter((x): x is string => !!x));
  const media = readMediaFiles(bytes, entries);
  const rows = matches.flatMap((m) => {
    const entry = pkg.media.get(m.file);
    const data = entry ? media[entry] : undefined;
    if (!data?.length) return [];
    const ext = m.file.split('.').pop()?.toLowerCase() ?? '';
    return [{ key: m.key, blob: new Blob([data as Uint8Array<ArrayBuffer>], { type: AUDIO_TYPE[ext] ?? 'audio/mpeg' }), source: file.name }];
  });
  step(`Saving ${rows.length} recordings…`);
  await put(rows);
  return { notes: pkg.notes.length, withAudio, matched: matches.length, saved: rows.length };
}
