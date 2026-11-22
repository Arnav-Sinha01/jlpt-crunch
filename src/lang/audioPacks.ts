/**
 * The built-in recordings (pipeline/pack-audio.ts): every word, kana and example sentence, recorded once with a
 * natural Japanese voice, so sound works in any browser, even one without a Japanese voice, and offline.
 * Packs are fetched when first needed and kept in the cache; Settings can save them all for offline.
 */
const url = (p: string) => new URL(`${import.meta.env.BASE_URL}data/${p}`, location.href).href;
const CACHE = 'jlpt-voice-v1';

export interface PackInfo { f: string; k: 'w' | 's'; n: number }
interface Index { packs: PackInfo[]; at: Map<string, [number, number, number]> }

let index: Promise<Index | null> | null = null;
function loadIndex(): Promise<Index | null> {
  return index ??= fetch(url('audio-index.json'))
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { packs: (PackInfo & { e: string })[]; alias: Record<string, string> } | null) => {
      if (!j) { index = null; return null; }
      const at = new Map<string, [number, number, number]>();
      j.packs.forEach((p, i) => {
        let off = 0;
        for (const e of p.e.split(',')) {
          const [keys, n] = e.split(':');
          for (const k of keys.split('|')) at.set(k, [i, off, Number(n)]);
          off += Number(n);
        }
      });
      for (const [k, to] of Object.entries(j.alias)) { const l = at.get(to); if (l) at.set(k, l); }
      const packs = j.packs.map(({ f, k, n }) => ({ f, k, n }));
      void prune(packs);
      return { packs, at };
    })
    .catch(() => { index = null; return null; });
}

/** Removes packs left in the cache by an older version of the app. */
async function prune(packs: PackInfo[]) {
  if (!('caches' in window)) return;
  try {
    const c = await caches.open(CACHE);
    const want = new Set(packs.map((p) => url(`audio/${p.f}`)));
    for (const r of await c.keys()) if (!want.has(r.url)) await c.delete(r);
  } catch { /* storage off */ }
}

// a few recently used packs stay in memory, so replaying is instant
const mem = new Map<number, Promise<Blob>>();
function pack(ix: Index, i: number): Promise<Blob> {
  const hit = mem.get(i);
  if (hit) { mem.delete(i); mem.set(i, hit); return hit; }
  const u = url(`audio/${ix.packs[i].f}`);
  const p = (async () => {
    if ('caches' in window) {
      const c = await caches.open(CACHE);
      let r = await c.match(u);
      if (!r) { r = await fetch(u); if (!r.ok) throw new Error(`pack ${r.status}`); await c.put(u, r.clone()); }
      return r.blob();
    }
    const r = await fetch(u);
    if (!r.ok) throw new Error(`pack ${r.status}`);
    return r.blob();
  })();
  p.catch(() => mem.delete(i));
  mem.set(i, p);
  while (mem.size > 8) mem.delete(mem.keys().next().value!);
  return p;
}

/** The recording for a key (see audioKey.ts), or undefined if there is none or it can't be loaded. */
export async function builtInClip(key: string): Promise<Blob | undefined> {
  const ix = await loadIndex();
  const loc = ix?.at.get(key);
  if (!ix || !loc) return undefined;
  try {
    const b = await pack(ix, loc[0]);
    return b.slice(loc[1], loc[1] + loc[2], 'audio/mpeg');
  } catch { return undefined; }
}

export interface VoiceStatus { kind: 'w' | 's'; total: number; saved: number; bytes: number; savedBytes: number }
/** How much of each kind (words+kana, sentences) is saved for offline use. */
export async function voiceStatus(): Promise<VoiceStatus[] | null> {
  const ix = await loadIndex();
  if (!ix) return null;
  const have = new Set<string>();
  if ('caches' in window) { try { for (const r of await (await caches.open(CACHE)).keys()) have.add(r.url); } catch { /* storage off */ } }
  return (['w', 's'] as const).map((kind) => {
    const ps = ix.packs.filter((p) => p.k === kind);
    const saved = ps.filter((p) => have.has(url(`audio/${p.f}`)));
    return { kind, total: ps.length, saved: saved.length, bytes: ps.reduce((a, p) => a + p.n, 0), savedBytes: saved.reduce((a, p) => a + p.n, 0) };
  });
}

/** Downloads every pack of one kind into the offline cache (skips ones already there). */
export async function saveVoice(kind: 'w' | 's', onProgress: (done: number, total: number) => void, signal?: AbortSignal): Promise<void> {
  const ix = await loadIndex();
  if (!ix || !('caches' in window)) throw new Error('offline storage is not available');
  const c = await caches.open(CACHE);
  const have = new Set((await c.keys()).map((r) => r.url));
  const todo = ix.packs.filter((p) => p.k === kind).map((p) => url(`audio/${p.f}`));
  let done = todo.filter((u) => have.has(u)).length;
  onProgress(done, todo.length);
  const queue = todo.filter((u) => !have.has(u));
  const worker = async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      if (signal?.aborted) return;
      const r = await fetch(u);
      if (!r.ok) throw new Error(`download failed (${r.status})`);
      await c.put(u, r);
      onProgress(++done, todo.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
