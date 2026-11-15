/**
 * Validates the hand-written 読解 passages in content/reading/, tokenizes them (for furigana and tap-to-
 * look-up), and writes public/data/reading.json.
 * Usage: tsx pipeline/build-reading.ts [--readings] [--where 漢字]
 *   --readings  prints every kanji word with the reading it got, to proofread furigana
 *   --where X   prints the lines where X occurs with its reading
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { PassageSrc } from '../content/reading/_schema';
import type { Level, Passage, RBlock, RQuestion, RRun, Token } from '../src/data/types';
import { fixReadings, ROOT, tokenize } from './tokenize';

const OUT = path.join(ROOT, 'public/data');
const dir = path.join(ROOT, 'content/reading');
let failed = false;
const fail = (id: string, msg: string) => { failed = true; console.error(`[reading] ${id}: ${msg}`); };
const warn = (id: string, msg: string) => console.warn(`[reading] warning ${id}: ${msg}`);
const where = process.argv.includes('--where') ? process.argv[process.argv.indexOf('--where') + 1] : '';
const readings = new Map<string, Map<string, number>>();

/** kuromoji readings that are wrong in everyday text like this */
const FIX: Record<string, string> = { 日本: 'にほん', 一人: 'ひとり', 二人: 'ふたり', 入り口: 'いりぐち', 出口: 'でぐち', 一日中: 'いちにちじゅう', 夜中: 'よなか', 物: 'もの' };

function toks(s: string): Token[] {
  if (!s) return [];
  // words the text gives a reading for ({漢字|よみ}) are left exactly as written
  const keep = new Set([...s.matchAll(/\{([^|}]+)\|/g)].map((m) => m[1]));
  const t = fixReadings(tokenize(s).t, keep);
  for (const tk of t) {
    if (FIX[tk[0]] && !s.includes(`{${tk[0]}|`)) tk[2] = FIX[tk[0]];
    const [surf, , r] = tk;
    if (/[一-龯々]/.test(surf) && r) {
      const m = readings.get(surf) ?? readings.set(surf, new Map()).get(surf)!;
      m.set(r, (m.get(r) ?? 0) + 1);
    }
    if (where && surf.includes(where)) console.log(`${surf} ${r}: ${s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')}`);
  }
  return t;
}

/** Splits a line into runs at [n:underlined] / [underlined] marks and tokenizes each run. */
function runs(line: string, id: string, used: Set<number>): RRun[] {
  const out: RRun[] = [];
  let rest = line;
  for (;;) {
    const m = rest.match(/\[(?:(\d):)?([^[\]]+)\]/);
    if (!m) { if (rest) out.push({ t: toks(rest) }); break; }
    if (m.index) out.push({ t: toks(rest.slice(0, m.index)) });
    const u = m[1] ? Number(m[1]) : 0;
    if (u) { if (used.has(u)) fail(id, `underline ${u} used twice`); used.add(u); }
    out.push({ t: toks(m[2]), u });
    rest = rest.slice(m.index! + m[0].length);
  }
  if (/[[\]]/.test(out.map((r) => r.t.map((t) => t[0]).join('')).join(''))) fail(id, `unbalanced [ ] in: ${line}`);
  return out;
}

const plain = (s: string) => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace(/\[(?:\d:)?([^[\]]+)\]/g, '$1');
const CIRCLED = '①②③④⑤⑥⑦⑧⑨';

/** exam-pace seconds per passage kind and level */
const SEC: Record<Level, Record<string, number>> = {
  5: { short: 120, mid: 300, info: 240 },
  4: { short: 150, mid: 420, info: 300 },
  3: { short: 180, mid: 360, long: 600, info: 420 },
};
/** expected questions and length ranges (characters of passage text) */
const SHAPE: Record<Level, Record<string, [q: number[], min: number, max: number]>> = {
  5: { short: [[1], 60, 200], mid: [[2], 150, 380], info: [[1, 2], 70, 400] },
  4: { short: [[1], 90, 260], mid: [[3, 4], 300, 560], info: [[2], 180, 600] },
  3: { short: [[1], 130, 300], mid: [[3], 300, 480], long: [[4], 480, 800], info: [[2], 250, 800] },
};
const LETTER: Record<string, string> = { s: 'short', m: 'mid', l: 'long', i: 'info' };

function build(src: PassageSrc): Passage | undefined {
  const { id } = src;
  const m = id.match(/^n([345])-([smli])(\d\d)$/);
  if (!m) { fail(id, 'id must look like n5-s01 (level, s/m/l/i, two digits)'); return; }
  const l = Number(m[1]) as Level;
  if (LETTER[m[2]] !== src.kind) fail(id, `id letter ${m[2]} doesn't match kind ${src.kind}`);
  const shape = SHAPE[l][src.kind];
  if (!shape) { fail(id, `N${l} has no ${src.kind} passages`); return; }

  const used = new Set<number>();
  const b: RBlock[] = [];
  let gap = false;
  for (const raw of src.text.trim().split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) { gap = true; continue; }
    let blk: RBlock;
    if (line.startsWith('# ')) blk = { k: 'h', c: [runs(line.slice(2), id, used)] };
    else if (line.startsWith('>> ')) blk = { k: 'r', c: [runs(line.slice(3), id, used)] };
    else if (line.startsWith('- ')) blk = { k: 'li', c: [runs(line.slice(2), id, used)] };
    else if (line.startsWith('|')) {
      const head = line.startsWith('|*');
      const cells = line.replace(/^\|\*?/, '').replace(/\|$/, '').split(/\|(?![^{]*\})/).map((c) => c.trim());
      blk = { k: head ? 'th' : 'tr', c: cells.map((c) => runs(c, id, used)) };
    } else if (line.startsWith('（注')) blk = { k: 'note', c: [runs(line, id, used)] };
    else blk = { k: 'p', c: [runs(line, id, used)] };
    if (gap && b.length) blk.gap = 1;
    gap = false;
    b.push(blk);
  }
  // table rows in one table must have the same number of cells
  for (let i = 1; i < b.length; i++) {
    const a = b[i - 1], c = b[i];
    if ((a.k === 'tr' || a.k === 'th') && (c.k === 'tr' || c.k === 'th') && !c.gap && a.c.length !== c.c.length) fail(id, `table row ${i} has ${c.c.length} cells, previous has ${a.c.length}`);
  }
  const chars = plain(src.text).replace(/^(# |>> |- )/gm, '').replace(/[|*\s]/g, '').length;
  if (chars < shape[1] || chars > shape[2]) warn(id, `${chars} chars; N${l} ${src.kind} is usually ${shape[1]}–${shape[2]}`);
  if (!shape[0].includes(src.qs.length)) warn(id, `${src.qs.length} questions; N${l} ${src.kind} usually has ${shape[0].join(' or ')}`);
  if (!src.qs.length) fail(id, 'no questions');
  if (!src.en?.trim()) fail(id, 'no translation');

  const qs: RQuestion[] = src.qs.map(([q, o, why], qi) => {
    if (new Set(o.map(plain)).size !== 4) fail(id, `q${qi + 1}: options must be 4 different texts`);
    if (!why?.trim()) fail(id, `q${qi + 1}: no explanation`);
    for (const ch of q) { const n = CIRCLED.indexOf(ch) + 1; if (n && !used.has(n)) fail(id, `q${qi + 1} refers to ${ch} but the text has no [${n}:…]`); }
    return { q: toks(q), o: o.map(toks), why };
  });
  for (const n of used) if (!src.qs.some(([q]) => q.includes(CIRCLED[n - 1]))) warn(id, `underline ${CIRCLED[n - 1]} is never asked about`);
  return { id, l, kind: src.kind, title: src.title, b, qs, en: src.en.trim(), chars, sec: SEC[l][src.kind] };
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).sort();
const all: Passage[] = [];
const ids = new Set<string>();
for (const f of files) {
  const list = (await import(pathToFileURL(path.join(dir, f)).href)).passages as PassageSrc[];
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
const count = (l: Level) => ['short', 'mid', 'long', 'info'].map((k) => `${k} ${all.filter((p) => p.l === l && p.kind === k).length}`).filter((x) => !x.endsWith(' 0')).join(', ');
console.log(`[reading] N5: ${count(5)} | N4: ${count(4)} | N3: ${count(3)} | ${all.reduce((n, p) => n + p.qs.length, 0)} questions`);
if (failed) process.exit(1);
fs.writeFileSync(path.join(OUT, 'reading.json'), JSON.stringify(all));
