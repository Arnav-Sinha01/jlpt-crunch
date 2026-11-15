/**
 * The cloud copy lives in one secret GitHub Gist owned by the learner. The data is gzipped and stored as
 * base64 text split into parts (gist files over 1 MB come back truncated). A small readable meta file
 * says which devices wrote it and when.
 */
import type { Snapshot } from './merge';

const API = 'https://api.github.com';
export const GIST_DESC = 'JLPT Crunch sync: study progress (written by the app; do not edit)';
const META = 'jlpt-crunch-sync.json';
const PART = (i: number) => `data-${i}.txt`;
const CHUNK = 800_000;

export class SyncError extends Error {
  constructor(msg: string, public kind: 'auth' | 'network' | 'rate' | 'missing' | 'other') { super(msg); }
}

async function gh(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      ...init,
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers ?? {}) },
    });
  } catch {
    throw new SyncError('No connection to GitHub. Will retry.', 'network');
  }
  if (res.status === 401) throw new SyncError('GitHub rejected the token. It may have expired: make a new one and reconnect.', 'auth');
  if (res.status === 403 || res.status === 429) {
    if (res.headers.get('x-ratelimit-remaining') === '0' || res.status === 429) throw new SyncError('GitHub rate limit reached. Will retry later.', 'rate');
    throw new SyncError('The token can’t use gists. Create it with the "gist" permission.', 'auth');
  }
  return res;
}

// ---------------------------------------------------------------- encoding

function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function gunzip(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

export type GistFiles = Record<string, { content: string } | null>;

export async function encodeSnapshot(s: Snapshot, devices: Record<string, { name: string; at: number }>): Promise<{ files: GistFiles; parts: number }> {
  const b64 = toB64(await gzip(JSON.stringify(s)));
  const files: GistFiles = {};
  let parts = 0;
  for (let i = 0; i < b64.length || i === 0; i += CHUNK) files[PART(parts++)] = { content: b64.slice(i, i + CHUNK) };
  const counts = Object.fromEntries(Object.entries(s.tables).map(([t, rows]) => [t, rows.length]));
  files[META] = { content: JSON.stringify({ app: 'jlpt-crunch-sync', v: 1, at: new Date(s.at).toISOString(), by: s.by, parts, rows: counts, devices }, null, 1) };
  return { files, parts };
}

interface GistFile { content?: string; truncated?: boolean; raw_url?: string }

export async function decodeSnapshot(files: Record<string, GistFile>): Promise<{ snap: Snapshot; devices: Record<string, { name: string; at: number }> } | null> {
  const meta = files[META];
  if (!meta?.content) return null;
  const m = JSON.parse(meta.content) as { parts: number; devices?: Record<string, { name: string; at: number }> };
  let b64 = '';
  for (let i = 0; i < m.parts; i++) {
    const f = files[PART(i)];
    if (!f) throw new SyncError('The cloud copy is incomplete. It will be rewritten from this device.', 'other');
    b64 += f.truncated && f.raw_url ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content ?? '';
  }
  const snap = JSON.parse(await gunzip(fromB64(b64))) as Snapshot;
  if (snap.app !== 'jlpt-crunch-sync') return null;
  return { snap, devices: m.devices ?? {} };
}

// ---------------------------------------------------------------- gist calls

/** The learner's sync gist, found by its description (so a second device finds the first one's copy). */
export async function findGist(token: string): Promise<string | null> {
  for (let page = 1; page <= 10; page++) {
    const res = await gh(token, `/gists?per_page=100&page=${page}`);
    if (!res.ok) throw new SyncError(`GitHub said ${res.status} while looking for the sync gist.`, 'other');
    const list = (await res.json()) as { id: string; description: string | null; files: Record<string, unknown> }[];
    const hit = list.find((g) => g.description === GIST_DESC || META in g.files);
    if (hit) return hit.id;
    if (list.length < 100) return null;
  }
  return null;
}

export async function createGist(token: string, files: GistFiles): Promise<{ id: string; etag: string | null }> {
  const res = await gh(token, '/gists', { method: 'POST', body: JSON.stringify({ description: GIST_DESC, public: false, files }) });
  if (!res.ok) throw new SyncError(`Couldn't create the sync gist (GitHub said ${res.status}).`, 'other');
  return { id: ((await res.json()) as { id: string }).id, etag: res.headers.get('etag') };
}

export type ReadResult = { status: 304 } | { status: 404 } | { status: 200; files: Record<string, GistFile>; etag: string | null };

export async function readGist(token: string, id: string, etag?: string | null): Promise<ReadResult> {
  const res = await gh(token, `/gists/${id}`, { headers: etag ? { 'If-None-Match': etag } : {} });
  if (res.status === 304) return { status: 304 };
  if (res.status === 404) return { status: 404 };
  if (!res.ok) throw new SyncError(`GitHub said ${res.status} while reading the sync gist.`, 'other');
  return { status: 200, files: ((await res.json()) as { files: Record<string, GistFile> }).files, etag: res.headers.get('etag') };
}

export async function writeGist(token: string, id: string, files: GistFiles): Promise<{ etag: string | null } | { status: 404 }> {
  const res = await gh(token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) });
  if (res.status === 404) return { status: 404 };
  if (!res.ok) throw new SyncError(`Couldn't save to the sync gist (GitHub said ${res.status}).`, 'other');
  return { etag: res.headers.get('etag') };
}

/** File names of data parts beyond `parts`, to delete when the data shrinks. */
export const staleParts = (oldParts: number, parts: number): GistFiles =>
  Object.fromEntries(Array.from({ length: Math.max(0, oldParts - parts) }, (_, i) => [PART(parts + i), null]));
