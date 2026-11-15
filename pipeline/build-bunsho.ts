/**
 * Validates the hand-written 文章の文法 passages in content/bunsho/, tokenizes them (for furigana and tap-to-
 * look-up) and writes public/data/bunsho.json.
 * Usage: tsx pipeline/build-bunsho.ts [--readings [n3]] [--where 漢字]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { BunshoSrc } from '../content/bunsho/_schema';
import type { Bunsho, BunshoQ, Level, RBlock, RRun, Token } from '../src/data/types';
import { fixReadings, ROOT, tokenize } from './tokenize';

const OUT = path.join(ROOT, 'public/data');
const dir = path.join(ROOT, 'content/bunsho');
let failed = false;
const fail = (id: string, msg: string) => { failed = true; console.error(`[bunsho] ${id}: ${msg}`); };
const warn = (id: string, msg: string) => console.warn(`[bunsho] warning ${id}: ${msg}`);
const where = process.argv.includes('--where') ? process.argv[process.argv.indexOf('--where') + 1] : '';
const readArg = process.argv[process.argv.indexOf('--readings') + 1];
const readOnly = process.argv.includes('--readings') && readArg && !readArg.startsWith('--') ? readArg : '';
let collecting = true;
const readings = new Map<string, Map<string, number>>();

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

/** A line split at __n__ blanks. Text on either side of a blank is tokenized separately. */
function runs(line: string, seen: number[]): RRun[] {
  const out: RRun[] = [];
  for (const part of line.split(/(__\d__)/)) {
    const m = part.match(/^__(\d)__$/);
    if (m) { seen.push(Number(m[1])); out.push({ t: [], x: Number(m[1]) }); } else if (part) out.push({ t: toks(part) });
  }
  return out;
}

const plain = (s: string) => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace(/__\d__/g, '');
/** exam-pace seconds per passage (about a minute a blank, more at N3 for the longer text) */
const SEC: Record<Level, number> = { 5: 240, 4: 270, 3: 330 };
const LEN: Record<Level, [number, number]> = { 5: [120, 300], 4: [200, 440], 3: [280, 620] };
const TAGS = new Set(['conj', 'demo', 'end', 'particle', 'adverb', 'voice', 'give', 'form']);

function build(src: BunshoSrc): Bunsho | undefined {
  const { id } = src;
  const m = id.match(/^n([345])-b(\d\d)$/);
  if (!m) { fail(id, 'id must look like n5-b01'); return; }
  const l = Number(m[1]) as Level;
  const seen: number[] = [];
  const b: RBlock[] = [];
  let gap = false;
  for (const raw of src.text.trim().split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) { gap = true; continue; }
    let blk: RBlock;
    if (line.startsWith('# ')) blk = { k: 'h', c: [runs(line.slice(2), seen)] };
    else if (line.startsWith('>> ')) blk = { k: 'r', c: [runs(line.slice(3), seen)] };
    else blk = { k: 'p', c: [runs(line, seen)] };
    if (gap && b.length) blk.gap = 1;
    gap = false;
    b.push(blk);
  }
  if (seen.join() !== src.qs.map((_, i) => i + 1).join()) fail(id, `blanks in the text are ${seen.join(',') || 'none'}, but there are ${src.qs.length} questions (expected 1..${src.qs.length} in order)`);
  if (src.qs.length !== 4) warn(id, `${src.qs.length} blanks; the current paper has 4`);
  const chars = plain(src.text).replace(/^(# |>> )/gm, '').replace(/\s/g, '').length;
  if (chars < LEN[l][0] || chars > LEN[l][1]) warn(id, `${chars} chars; N${l} is usually ${LEN[l][0]}–${LEN[l][1]}`);
  if (!src.en?.trim()) fail(id, 'no translation');
  const qs: BunshoQ[] = src.qs.map(([o, tag, why], qi) => {
    if (o.length !== 4 || new Set(o.map(plain)).size !== 4) fail(id, `blank ${qi + 1}: options must be 4 different texts`);
    if (!TAGS.has(tag)) fail(id, `blank ${qi + 1}: unknown tag ${tag}`);
    if (!why?.trim()) fail(id, `blank ${qi + 1}: no explanation`);
    return { o: o.map(toks), tag, why };
  });
  return { id, l, title: src.title, b, qs, en: src.en.trim(), chars, sec: SEC[l] };
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).sort();
const all: Bunsho[] = [];
const ids = new Set<string>();
for (const f of files) {
  collecting = !readOnly || f.startsWith(readOnly);
  const list = (await import(pathToFileURL(path.join(dir, f)).href)).items as BunshoSrc[];
  for (const p of list) {
    if (ids.has(p.id)) fail(p.id, `duplicate id (in ${f})`);
    ids.add(p.id);
    const out = build(p);
    if (out) all.push(out);
  }
}
all.sort((a, b) => b.l - a.l || a.id.localeCompare(b.id));

if (process.argv.includes('--readings')) {
  for (const [w, rs] of [...readings.entries()].sort((a, b) => a[0].localeCompare(b[0], 'ja'))) console.log(w, [...rs.entries()].map(([r, n]) => (n > 1 ? `${r}×${n}` : r)).join(' '));
}
const n = (l: Level) => all.filter((p) => p.l === l).length;
const tags: Record<string, number> = {};
for (const p of all) for (const q of p.qs) tags[q.tag] = (tags[q.tag] ?? 0) + 1;
console.log(`[bunsho] N5: ${n(5)} | N4: ${n(4)} | N3: ${n(3)} passages | ${all.reduce((s, p) => s + p.qs.length, 0)} blanks | ${Object.entries(tags).map(([k, v]) => `${k} ${v}`).join(', ')}`);
if (failed) process.exit(1);
fs.writeFileSync(path.join(OUT, 'bunsho.json'), JSON.stringify(all));
