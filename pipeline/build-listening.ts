/**
 * Validates the hand-written 聴解 scripts in content/listening/, shuffles options (deterministically per id),
 * writes the narration script for the audio step, tokenizes the transcript, and writes public/data/listening.json.
 * Audio timings from pipeline/build-listening-audio.py are merged in when they match the current script.
 *
 * Usage: tsx pipeline/build-listening.ts [--readings [n3]] [--where 漢字]
 * Full build with audio: npm run build-listening-audio
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type { ListenKind, ListenSrc, Spk } from '../content/listening/_schema';
import type { Level, ListenItem, LSeg, Speaker, Token } from '../src/data/types';
import { fixReadings, ROOT, tokenize } from './tokenize';

const OUT = path.join(ROOT, 'public/data');
const CACHE = path.join(ROOT, 'pipeline/.cache');
const dir = path.join(ROOT, 'content/listening');
let failed = false;
const fail = (id: string, msg: string) => { failed = true; console.error(`[listening] ${id}: ${msg}`); };
const warn = (id: string, msg: string) => console.warn(`[listening] warning ${id}: ${msg}`);
const where = process.argv.includes('--where') ? process.argv[process.argv.indexOf('--where') + 1] : '';
const readings = new Map<string, Map<string, number>>();
/** --readings n3 lists readings from content/listening/n3.ts only */
const readArg = process.argv[process.argv.indexOf('--readings') + 1];
const readOnly = process.argv.includes('--readings') && readArg && !readArg.startsWith('--') ? readArg : '';
let collecting = true;

const FIX: Record<string, string> = { 日本: 'にほん', 一人: 'ひとり', 二人: 'ふたり', 入り口: 'いりぐち', 出口: 'でぐち', 一日中: 'いちにちじゅう', 夜中: 'よなか', 物: 'もの' };
function toks(s: string): Token[] {
  if (!s) return [];
  const keep = new Set([...s.matchAll(/\{([^|}]+)\|/g)].map((m) => m[1]));
  const t = fixReadings(tokenize(s).t, keep);
  for (const tk of t) {
    if (FIX[tk[0]] && !s.includes(`{${tk[0]}|`)) tk[2] = FIX[tk[0]];
    const [surf, , r] = tk;
    if (collecting && /[一-龯々]/.test(surf) && r) {
      const m = readings.get(surf) ?? readings.set(surf, new Map()).get(surf)!;
      m.set(r, (m.get(r) ?? 0) + 1);
    }
    if (where && surf.includes(where)) console.log(`${surf} ${r}: ${s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')}`);
  }
  return t;
}
/** what the voice reads: {漢字|よみ} becomes よみ */
const say = (s: string) => s.replace(/\{([^|}]+)\|([^}]+)\}/g, '$2');
const plain = (s: string) => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1');

const LETTER: Record<string, ListenKind> = { k: 'kadai', p: 'point', g: 'gaiyo', h: 'hatsuwa', s: 'sokuji' };
const KINDS: Record<Level, ListenKind[]> = { 5: ['kadai', 'point', 'hatsuwa', 'sokuji'], 4: ['kadai', 'point', 'hatsuwa', 'sokuji'], 3: ['kadai', 'point', 'gaiyo', 'hatsuwa', 'sokuji'] };
const NOPT: Record<ListenKind, number> = { kadai: 4, point: 4, gaiyo: 4, hatsuwa: 3, sokuji: 3 };

/** deterministic shuffle so the spoken option order is fixed in the audio */
function seeded(id: string) {
  let h = crypto.createHash('sha1').update(id).digest().readUInt32LE(0);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface ScriptSeg { k: LSeg['k']; i: number; spk: Speaker; text: string; gap: number }
interface ScriptItem { id: string; l: Level; hash: string; segs: ScriptSeg[] }

function build(src: ListenSrc): { item: ListenItem; script: ScriptItem } | undefined {
  const { id } = src;
  const m = id.match(/^n([345])-([kpghs])(\d\d)$/);
  if (!m) { fail(id, 'id must look like n5-k01 (level, k/p/g/h/s, two digits)'); return; }
  const l = Number(m[1]) as Level;
  const kind = LETTER[m[2]];
  if (!KINDS[l].includes(kind)) { fail(id, `${kind} is not a section at N${l}`); return; }
  if (src.o.length !== NOPT[kind]) fail(id, `${kind} needs ${NOPT[kind]} options, has ${src.o.length}`);
  if (new Set(src.o.map(plain)).size !== src.o.length) fail(id, 'duplicate options');
  if (!src.why || !src.en) fail(id, 'missing why / en');
  if (kind === 'sokuji') { if (src.lines.length !== 1 || src.setup || src.q) fail(id, 'sokuji: one line, no setup/q'); }
  else if (kind === 'hatsuwa') { if (src.lines.length || !src.q.includes('何と言いますか') || !src.scene) fail(id, 'hatsuwa: no lines, q ends in 何と言いますか, needs scene'); }
  else {
    if (!src.setup || !src.q) fail(id, 'needs setup and q');
    if (src.lines.length < (kind === 'gaiyo' ? 1 : 3)) fail(id, 'dialogue too short');
  }
  const chars = src.lines.reduce((a, [, t]) => a + plain(t).length, 0);
  const minChars: Record<ListenKind, number> = { kadai: l === 5 ? 60 : 100, point: l === 5 ? 60 : 100, gaiyo: 150, hatsuwa: 0, sokuji: 4 };
  if (chars < minChars[kind]) warn(id, `script is short (${chars} chars)`);

  // shuffle options; remember where the answer went
  const rnd = seeded(id);
  const order = src.o.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const opts = order.map((i) => src.o[i]);
  const a = order.indexOf(0);

  // narration script, in the order the real test plays it
  const segs: ScriptSeg[] = [];
  const add = (k: ScriptSeg['k'], i: number, spk: Speaker, text: string, gap: number) => segs.push({ k, i, spk, text: say(text), gap });
  const dialogue = (lastGap: number) => src.lines.forEach(([s, t], i) => add('l', i, s, t, i === src.lines.length - 1 ? lastGap : 0.35));
  const optSpk: Speaker = src.oSpk ?? (kind === 'sokuji' ? (src.lines[0]?.[0].startsWith('F') ? 'M' : 'F') : 'F');
  const spokenOpts = (spk: Speaker) => opts.forEach((o, i) => add('o', i, spk, `${i + 1}、${o}`, 0.7));
  if (kind === 'kadai') { add('s', 0, 'N', src.setup, 0.2); add('q', 0, 'N', src.q, 1.0); dialogue(1.0); add('q2', 0, 'N', src.q, 0); }
  if (kind === 'point') { add('s', 0, 'N', src.setup, 0.2); add('q', 0, 'N', src.q, 2.5); dialogue(1.0); add('q2', 0, 'N', src.q, 0); }
  if (kind === 'gaiyo') { add('s', 0, 'N', src.setup, 0.8); dialogue(1.0); add('q', 0, 'N', src.q, 0.8); spokenOpts('N'); }
  if (kind === 'hatsuwa') { add('s', 0, 'N', src.setup, 0.2); add('q', 0, 'N', src.q, 0.8); spokenOpts(optSpk); }
  if (kind === 'sokuji') { dialogue(0.8); spokenOpts(optSpk); }
  const hash = crypto.createHash('sha1').update(JSON.stringify(segs) + l).digest('hex').slice(0, 12);

  const item: ListenItem = {
    id, l, kind,
    setup: toks(src.setup), q: toks(src.q),
    lines: src.lines.map(([s, t]) => ({ s: s as Spk, t: toks(t) })),
    o: opts.map(toks), a, why: src.why, en: src.en, scene: src.scene,
    spoken: kind === 'gaiyo' || kind === 'hatsuwa' || kind === 'sokuji',
  };
  return { item, script: { id, l, hash, segs } };
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).sort();
const items: ListenItem[] = [];
const scripts: ScriptItem[] = [];
const seen = new Set<string>();
for (const f of files) {
  collecting = !readOnly || f.startsWith(readOnly);
  const mod = await import(pathToFileURL(path.join(dir, f)).href);
  for (const src of (mod.items ?? []) as ListenSrc[]) {
    if (seen.has(src.id)) fail(src.id, `duplicate id (${f})`);
    seen.add(src.id);
    const r = build(src);
    if (r) { items.push(r.item); scripts.push(r.script); }
  }
}

// merge audio timings that match the current script
const timingsPath = path.join(CACHE, 'listening-timings.json');
const timings: Record<string, { hash: string; dur: number; segs: LSeg[] }> = fs.existsSync(timingsPath) ? JSON.parse(fs.readFileSync(timingsPath, 'utf8')) : {};
let withAudio = 0;
for (const it of items) {
  const s = scripts.find((x) => x.id === it.id)!;
  const tm = timings[it.id];
  if (tm && tm.hash === s.hash && fs.existsSync(path.join(OUT, 'audio/listening', `${it.id}.mp3`))) {
    it.audio = `audio/listening/${it.id}.mp3`; it.dur = tm.dur; it.segs = tm.segs; withAudio++;
  }
}

if (failed) process.exit(1);
const order: Record<ListenKind, number> = { kadai: 0, point: 1, gaiyo: 2, hatsuwa: 3, sokuji: 4 };
items.sort((x, y) => y.l - x.l || order[x.kind] - order[y.kind] || x.id.localeCompare(y.id));
fs.mkdirSync(CACHE, { recursive: true });
fs.writeFileSync(path.join(CACHE, 'listening-script.json'), JSON.stringify(scripts));
fs.writeFileSync(path.join(OUT, 'listening.json'), JSON.stringify(items));

const count = (l: number) => (Object.keys(order) as ListenKind[]).filter((k) => KINDS[l as Level].includes(k)).map((k) => `${k} ${items.filter((i) => i.l === l && i.kind === k).length}`).join(', ');
console.log(`listening.json: N5: ${count(5)} | N4: ${count(4)} | N3: ${count(3)} | ${items.length} items, ${withAudio} with audio`);
const dist = [0, 1, 2, 3].map((i) => items.filter((x) => x.a === i).length);
console.log(`answer positions: ${dist.join(' / ')}`);
if (process.argv.includes('--readings')) {
  for (const [w, m] of [...readings].sort()) console.log(`${w}\t${[...m].map(([r, n]) => `${r}${n > 1 ? `×${n}` : ''}`).join(', ')}`);
}
