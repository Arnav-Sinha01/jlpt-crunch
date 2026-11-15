/**
 * Keeps this device and the cloud copy in step: pull → merge → write what changed here → push if the
 * cloud copy is behind. Runs when the app opens, when it comes back to the foreground, ~30 s after you
 * change something, when the app goes to the background, when the network returns, and every 2 minutes.
 */
import { create } from 'zustand';
import { db } from '../db/db';
import { useSettings } from '../lib/settings';
import { AUTO_ID, fingerprint, LOCAL_SETTINGS, localChanges, mergeTables, mergeTombs, SYNC_TABLES, type Row, type Snapshot, type SyncTable, type Tables } from './merge';
import { createGist, decodeSnapshot, encodeSnapshot, findGist, readGist, staleParts, SyncError, writeGist } from './gist';
import { onLocalChange, quietly, REMOTE } from './track';

const LS = { token: 'jlpt-sync-token', gist: 'jlpt-sync-gist', dev: 'jlpt-device-id', name: 'jlpt-device-name', last: 'jlpt-sync-last' };
const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };

const CHANGE_DELAY = 30_000;
const POLL = 120_000;

export interface SyncState {
  connected: boolean;
  busy: boolean;
  last?: number;
  error?: string;
  /** what the last sync did */
  info?: string;
  devices: Record<string, { name: string; at: number }>;
}
export const useSync = create<SyncState>(() => ({ connected: !!lsGet(LS.token), busy: false, last: Number(lsGet(LS.last)) || undefined, devices: {} }));

export function deviceId(): string {
  let id = lsGet(LS.dev);
  if (!id) { id = Math.random().toString(36).slice(2, 10); lsSet(LS.dev, id); }
  return id;
}
export function deviceName(): string {
  return lsGet(LS.name) ?? (/Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : /Windows/i.test(navigator.userAgent) ? 'Windows PC' : 'This device');
}
export const setDeviceName = (n: string) => lsSet(LS.name, n.trim() || null);
export const syncToken = () => lsGet(LS.token);

// ---------------------------------------------------------------- local data

const PK: Record<SyncTable, string> = { cards: 'id', reviews: 'id', progress: 'itemId', notes: 'id', daily: 'day', mistakes: 'id', settings: 'key' };

async function readLocal(): Promise<{ tables: Tables; tombs: Snapshot['tombs'] }> {
  const tables = {} as Tables;
  for (const t of SYNC_TABLES) tables[t] = (await db.table(t).toArray()) as Row[];
  return { tables, tombs: await db.tombs.toArray() };
}

async function applyLocal(ch: ReturnType<typeof localChanges>, tombs: Snapshot['tombs']): Promise<number> {
  let n = 0;
  await quietly(() => db.transaction('rw', [...SYNC_TABLES.map((t) => db.table(t)), db.tombs], async () => {
    for (const t of SYNC_TABLES) {
      const { put, del } = ch[t];
      if (del.length) await db.table(t).bulkDelete(del.map((r) => r[PK[t]]));
      if (put.length) await db.table(t).bulkPut(put.map((r) => ({ ...r, [REMOTE]: 1 })));
      n += put.length + del.length;
    }
    await db.tombs.bulkPut(tombs);
  }));
  return n;
}

// ---------------------------------------------------------------- one sync

interface Cache { remote?: Snapshot; fp?: string; etag?: string | null; parts: number }
const cache: Cache = { parts: 0 };
const emptyTables = () => Object.fromEntries(SYNC_TABLES.map((t) => [t, []])) as unknown as Tables;
let dirty = false;

async function syncOnce(): Promise<string> {
  const token = lsGet(LS.token);
  if (!token) return 'not connected';
  let gistId = lsGet(LS.gist);
  if (!gistId) { gistId = await findGist(token); if (gistId) lsSet(LS.gist, gistId); }

  // pull
  let devices = useSync.getState().devices;
  if (gistId) {
    const r = await readGist(token, gistId, cache.remote ? cache.etag : null);
    // cloud copy unchanged and nothing changed here since the last full sync: nothing to do (keeps polls cheap)
    if (r.status === 304 && !dirty && cache.fp) return 'no changes';
    if (r.status === 404) { gistId = null; lsSet(LS.gist, null); cache.remote = undefined; cache.fp = undefined; }
    else if (r.status === 200) {
      const dec = await decodeSnapshot(r.files);
      cache.remote = dec?.snap; cache.fp = dec ? fingerprint(dec.snap.tables, dec.snap.tombs) : undefined;
      cache.etag = r.etag; cache.parts = Object.keys(r.files).filter((f) => f.startsWith('data-')).length;
      devices = dec?.devices ?? {};
    }
  }
  const wasDirty = dirty;
  dirty = false;

  // merge
  const local = await readLocal();
  const tombs = mergeTombs(local.tombs, cache.remote?.tombs ?? []);
  const merged = mergeTables(local.tables, cache.remote?.tables ?? emptyTables(), tombs);
  const ch = localChanges(local.tables, merged);
  const pulled = await applyLocal(ch, tombs.filter((x) => !local.tombs.some((y) => y.id === x.id && y.ts === x.ts)));
  if (ch.settings.put.length || ch.settings.del.length) void useSettings.getState().load();

  // push
  const fp = fingerprint(merged, tombs);
  let pushed = false;
  if (fp !== cache.fp) {
    const snap: Snapshot = { app: 'jlpt-crunch-sync', v: 1, at: Date.now(), by: deviceId(), tables: merged, tombs };
    devices = { ...devices, [deviceId()]: { name: deviceName(), at: snap.at } };
    const { files, parts } = await encodeSnapshot(snap, devices);
    if (gistId) {
      const w = await writeGist(token, gistId, { ...files, ...staleParts(cache.parts, parts) });
      if ('status' in w) { lsSet(LS.gist, null); throw new SyncError('The sync gist was deleted on GitHub. It will be created again.', 'missing'); }
      cache.etag = w.etag;
    } else {
      const c = await createGist(token, files);
      lsSet(LS.gist, c.id);
      cache.etag = c.etag;
    }
    cache.remote = snap; cache.fp = fp; cache.parts = parts;
    pushed = true;
  }
  useSync.setState({ devices });
  const parts = [pulled ? `${pulled} change${pulled === 1 ? '' : 's'} from your other device${Object.keys(devices).length > 2 ? 's' : ''}` : '', pushed ? 'saved this device’s changes' : ''].filter(Boolean);
  return parts.join(', ') || (wasDirty ? 'up to date' : 'no changes');
}

// ---------------------------------------------------------------- scheduling

let running: Promise<void> | null = null;
let again = false;
let timer: number | undefined;
let retryAt = 0;

export async function syncNow(_reason = 'manual'): Promise<void> {
  if (!lsGet(LS.token)) return;
  if (running) { again = true; return running; }
  useSync.setState({ busy: true });
  running = (async () => {
    try {
      const info = await syncOnce();
      const last = Date.now();
      lsSet(LS.last, String(last));
      useSync.setState({ last, error: undefined, info });
    } catch (e) {
      const err = e instanceof SyncError ? e : new SyncError(String((e as Error)?.message ?? e), 'other');
      useSync.setState({ error: err.message });
      if (err.kind === 'missing') again = true;
      if (err.kind === 'rate') retryAt = Date.now() + 10 * 60_000;
      if (err.kind !== 'auth') dirty = true;
    } finally {
      useSync.setState({ busy: false });
    }
  })();
  try { await running; } finally {
    running = null;
    if (again) { again = false; void syncNow('again'); }
  }
}

function later(ms: number) {
  if (timer !== undefined || !lsGet(LS.token)) return;
  timer = window.setTimeout(() => { timer = undefined; if (Date.now() >= retryAt) void syncNow('change'); else later(ms); }, ms);
}

let started = false;
/** Call once at startup. Also picks up a setup link (#sync=TOKEN) opened from the other device. */
export function startSync(): void {
  if (started) return;
  started = true;
  const m = location.hash.match(/[#&]sync=([A-Za-z0-9_]+)/);
  if (m) {
    lsSet(LS.token, m[1]);
    useSync.setState({ connected: true });
    history.replaceState(null, '', location.pathname + location.search);
  }
  onLocalChange(() => { dirty = true; later(CHANGE_DELAY); });
  const ok = () => !!lsGet(LS.token) && Date.now() >= retryAt;
  document.addEventListener('visibilitychange', () => {
    if (!ok()) return;
    if (document.visibilityState === 'visible') void syncNow('focus');
    else if (dirty) void syncNow('hide');
  });
  window.addEventListener('online', () => { if (ok()) void syncNow('online'); });
  window.setInterval(() => { if (ok() && document.visibilityState === 'visible') void syncNow('poll'); }, POLL);
  if (ok()) void syncNow('open');
}

/** Save a token, find (or later create) the sync gist, and sync. */
export async function connect(token: string): Promise<void> {
  const t = token.trim();
  if (!/^[A-Za-z0-9_]{20,}$/.test(t)) throw new SyncError('That doesn’t look like a GitHub token (it starts with ghp_ or github_pat_).', 'auth');
  const id = await findGist(t); // also checks the token works
  lsSet(LS.token, t);
  lsSet(LS.gist, id);
  cache.remote = undefined; cache.fp = undefined; cache.etag = null; cache.parts = 0;
  useSync.setState({ connected: true, error: undefined });
  await syncNow('connect');
}

export function disconnect(): void {
  lsSet(LS.token, null); lsSet(LS.gist, null); lsSet(LS.last, null);
  cache.remote = undefined; cache.fp = undefined; cache.etag = null;
  useSync.setState({ connected: false, last: undefined, error: undefined, info: undefined, devices: {} });
}

export const setupLink = () => `${location.origin}${import.meta.env.BASE_URL}settings#sync=${lsGet(LS.token) ?? ''}`;
export const isAutoId = (t: SyncTable) => AUTO_ID.includes(t);
export const localOnlySetting = (k: string) => LOCAL_SETTINGS.has(k);
