/**
 * Bundles the recorded clips (pipeline/.cache/clips) into ~120 KB packs in public/data/audio/p/ and writes
 * public/data/audio-index.json, which the app uses to find a sound: hash key → pack + byte range.
 * Each clip is a complete MP3, so the app plays a slice of a pack as-is. Packs are named by their content,
 * so a changed pack gets a new URL and stale copies in the offline cache are never used.
 *
 * Words and kana go in "w" packs, example sentences in "s" packs, so each can be saved for offline separately.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'pipeline', '.cache');
const CLIPS = path.join(CACHE, 'clips');
const OUT = path.join(ROOT, 'public', 'data', 'audio', 'p');
const TARGET = 120 * 1024;

interface Item { h: string; clip: string; text: string; kind: 'w' | 'k' | 's' }
const { items } = JSON.parse(fs.readFileSync(path.join(CACHE, 'audio-texts.json'), 'utf8')) as { items: Item[] };
fs.mkdirSync(OUT, { recursive: true });

interface Pack { f: string; k: 'w' | 's'; n: number; e: string }
const packs: Pack[] = [];
const alias: Record<string, string> = {};
const placed = new Map<string, string>(); // clip → first key that holds it
let missing = 0;

for (const cls of ['w', 's'] as const) {
  let buf: Buffer[] = [], size = 0, entries: [string[], number][] = [];
  const flush = () => {
    if (!buf.length) return;
    const data = Buffer.concat(buf);
    const f = `p/${cls}${packs.filter((p) => p.k === cls).length}-${createHash('sha1').update(data).digest('hex').slice(0, 8)}.mp3`;
    fs.writeFileSync(path.join(ROOT, 'public', 'data', 'audio', f), data);
    packs.push({ f, k: cls, n: data.length, e: entries.map(([ks, n]) => `${ks.join('|')}:${n}`).join(',') });
    buf = []; size = 0; entries = [];
  };
  for (const it of items.filter((i) => (cls === 's' ? i.kind === 's' : i.kind !== 's'))) {
    const first = placed.get(it.clip);
    if (first) { alias[it.h] = first; continue; }
    const file = path.join(CLIPS, `${it.clip}.mp3`);
    if (!fs.existsSync(file)) { missing++; continue; }
    const data = fs.readFileSync(file);
    placed.set(it.clip, it.h);
    buf.push(data); size += data.length; entries.push([[it.h], data.length]);
    if (size >= TARGET) flush();
  }
  flush();
}

// drop packs from earlier runs
const keep = new Set(packs.map((p) => path.basename(p.f)));
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.rmSync(path.join(OUT, f));

fs.writeFileSync(path.join(ROOT, 'public', 'data', 'audio-index.json'), JSON.stringify({ v: 1, packs, alias }));
const mb = (k: string) => (packs.filter((p) => p.k === k).reduce((a, p) => a + p.n, 0) / 1048576).toFixed(1);
console.log(`${packs.length} packs: words+kana ${mb('w')} MB, sentences ${mb('s')} MB; ${placed.size} clips, ${Object.keys(alias).length} shared, ${missing} not recorded`);
