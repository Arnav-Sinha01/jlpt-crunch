/**
 * Change tracking for sync. Every write to a synced table gets a modified-time (`mt`), every delete leaves
 * a tombstone, and listeners hear that something changed. Writes that come from the cloud copy carry a
 * REMOTE marker so they keep their own `mt` and don't count as local changes.
 */
import Dexie from 'dexie';
import { db } from '../db/db';
import { SYNC_TABLES, syncKey, type Row } from './merge';

export const REMOTE = '__r';
const listeners = new Set<() => void>();
let quiet = 0;

export function onLocalChange(f: () => void): () => void {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
const changed = () => listeners.forEach((f) => f());

/** Run writes that must not stamp mt, leave tombstones, or count as local changes (sync, backup import). */
export async function quietly<T>(fn: () => Promise<T>): Promise<T> {
  quiet++;
  try { return await fn(); } finally { quiet--; }
}

let installed = false;
export function installTracking(): void {
  if (installed) return;
  installed = true;
  for (const t of SYNC_TABLES) {
    const table = db.table(t);
    table.hook('creating', (_pk, obj: Row) => {
      if (obj[REMOTE]) { delete obj[REMOTE]; return; }
      if (quiet) return;
      obj.mt = Date.now();
      changed();
    });
    table.hook('updating', (mods: object) => {
      if (REMOTE in mods) return { [REMOTE]: undefined };
      if (quiet || !Object.keys(mods).some((k) => k !== 'mt')) return undefined;
      changed();
      return { mt: Date.now() };
    });
    table.hook('deleting', (_pk, obj: Row) => {
      if (quiet || !obj) return;
      const k = syncKey(t, obj);
      const ts = Date.now();
      void Dexie.ignoreTransaction(() => db.tombs.put({ id: `${t}|${k}`, t, k, ts }));
      changed();
    });
  }
}
