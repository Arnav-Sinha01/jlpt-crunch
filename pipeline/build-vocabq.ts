/**
 * Validates the hand-written 言い換え類義 / 用法 items in content/vocabq/, tokenizes every sentence and
 * option (for furigana), links each item to its list word, and writes public/data/vocabq.json.
 * Usage: tsx pipeline/build-vocabq.ts [--readings]   (--readings lists every kanji reading used)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IkSrc, YhSrc } from '../content/vocabq/_schema';
import type { IkItem, Token, VocabEntry, VocabQData, YhItem } from '../src/data/types';
import { ROOT, tokenize } from './tokenize';

const OUT = path.join(ROOT, 'public/data');
const dir = path.join(ROOT, 'content/vocabq');
const extraFile = path.join(OUT, 'vocab-extra.json');
const vocab = [
  ...(JSON.parse(fs.readFileSync(path.join(OUT, 'vocab.json'), 'utf8')) as VocabEntry[]),
  // the optional N3+ extra words: tested words in that set link to their entry
  ...(fs.existsSync(extraFile) ? (JSON.parse(fs.readFileSync(extraFile, 'utf8')) as VocabEntry[]) : []),
];
let failed = false;
const fail = (id: string, msg: string) => { failed = true; console.error(`[vocabq] ${id}: ${msg}`); };
const warn = (id: string, msg: string) => console.warn(`[vocabq] warning ${id}: ${msg}`);
const readings = new Map<string, Set<string>>();

/** Short stable id from the item's text, so stats and flags survive reordering. */
function hashId(s: string): string {
  let h = 0x811c9dc5;
  for (const c of s) { h ^= c.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).padStart(7, '0');
}

const plainOf = (s: string) => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace(/[[\]]/g, '');

/** kuromoji readings that are wrong in everyday sentences like these */
const FIX: Record<string, string> = { 夜中: 'よなか', 日本: 'にほん', 一人: 'ひとり', 二人: 'ふたり', 入り口: 'いりぐち', 物: 'もの', 十分: 'じゅっぷん', 一日中: 'いちにちじゅう' };
const where = process.argv.includes('--where') ? process.argv[process.argv.indexOf('--where') + 1] : '';

function toks(s: string): Token[] {
  if (!s) return [];
  const { t } = tokenize(s);
  for (const tk of t) {
    if (FIX[tk[0]] && !s.includes(`{${tk[0]}|`)) tk[2] = FIX[tk[0]];
    const [surf, , r] = tk;
    if (/[一-龯々]/.test(surf) && r) (readings.get(surf) ?? readings.set(surf, new Set()).get(surf)!).add(r);
    if (where && surf === where) console.log(`${surf} ${r}: ${plainOf(s)}`);
  }
  return t;
}

/** [before, inside, after] of the one [bracketed] span, or null. */
function split3(s: string): [string, string, string] | null {
  const m = s.match(/^([^[\]]*)\[([^[\]]+)\]([^[\]]*)$/);
  return m ? [m[1], m[2], m[3]] : null;
}

const offList: string[] = [];
/** The word an item tests: "上手" or "上手|じょうず" to pick one of several. Words that aren't on the
 *  JLPT lists (the lists are unofficial and miss some exam words) are kept, with their reading. */
function findWord(word: string, l: number): { v?: VocabEntry; w: string; wr: string } {
  const [w, r] = word.split('|');
  const bare = (x: string) => x.replace(/^[～〜]|[～〜]$/g, '');
  let hits = vocab.filter((v) => (v.w === w || bare(v.w) === w || v.w === w + 'する' || v.w === w + 'と' || v.alt?.includes(w) || (v.r === w && !/[一-龯]/.test(w))) && (!r || v.r === r));
  // other okurigana (落とす / 落す): same reading and same first kanji
  if (!hits.length && /[一-龯]/.test(w)) {
    const wr0 = r ?? tokenize(w).t.map((t) => t[2]).join('');
    hits = vocab.filter((v) => v.r === wr0 && v.w[0] === w[0]);
  }
  const v = hits.find((x) => x.l === l) ?? hits.sort((a, b) => b.l - a.l)[0];
  if (v) return { v, w: v.w === w + 'と' ? w : bare(v.w), wr: bare(v.r) };
  offList.push(w);
  return { w, wr: r ?? tokenize(w).t.map((t) => t[2]).join('') };
}

/** A vocab id for an option that is itself a list word (so confusion pairs can be drilled). */
function optionWord(text: string): string | undefined {
  const p = plainOf(text).replace(/[。、]$/, '');
  for (const cand of [p, p.replace(/だ$/, ''), p.replace(/な$/, ''), p.replace(/に$/, '')]) {
    const v = vocab.find((x) => x.w === cand || (x.uk && x.r === cand));
    if (v) return v.id;
  }
  return undefined;
}

function common(id: string, raw: unknown[]) {
  const s = JSON.stringify(raw);
  const kanaRuby = s.match(/\{[぀-ヿ]+\|[^}]*\}/);
  if (kanaRuby) fail(id, `furigana on kana-only text ${kanaRuby[0]}`);
  if (/\{[^|}]*\|\}|\{\|/.test(s)) fail(id, 'empty furigana override');
}

const iikae: IkItem[] = [];
const youhou: YhItem[] = [];
const ids = new Set<string>();
const files = fs.readdirSync(dir).filter((f) => /^(iikae|youhou)-n[345][a-z]?\.ts$/.test(f)).sort();
for (const f of files) {
  const [, type, lv] = f.match(/^(iikae|youhou)-n([345])/)!;
  const l = Number(lv) as 3 | 4 | 5;
  const items = (await import(pathToFileURL(path.join(dir, f)).href)).items as (IkSrc | YhSrc)[];
  for (const [n, it] of items.entries()) {
    const where = `${f}#${n + 1}`;
    if (type === 'iikae') {
      const [s, o, g, word, x] = it as IkSrc;
      const id = 'ik' + hashId(plainOf(s));
      if (ids.has(id)) fail(where, `duplicate sentence: ${s}`);
      ids.add(id);
      common(where, it);
      if (o.length !== 4 || new Set(o.map(plainOf)).size !== 4 || o.some((t) => !t.trim())) fail(where, `needs 4 distinct options: ${o.join(' / ')}`);
      if (g.length !== 4 || g.some((t) => !t.trim())) fail(where, 'needs an English gloss for each option');
      const brackets = (s.match(/\[/g) ?? []).length;
      if (brackets > 1 || (brackets === 1 && !split3(s))) fail(where, `bad [underline]: ${s}`);
      if (l === 3 && !brackets) fail(where, 'N3 言い換え underlines a word or phrase: add [brackets]');
      if (o.some((t) => /[[\]]/.test(t))) fail(where, 'no brackets inside options');
      const { v, w, wr } = findWord(word, l);
      const parts = split3(s) ?? ['', s, ''];
      if (plainOf(o[0]) === plainOf(parts[1])) fail(where, 'the answer repeats the underlined text');
      iikae.push({
        id, l, ...(v ? { v: v.id } : {}), w, wr, whole: !brackets,
        before: toks(parts[0]), target: toks(parts[1]), after: toks(parts[2]),
        o: o.map((t, i) => { const vid = optionWord(t); return { text: plainOf(t), t: toks(t), g: g[i], ...(vid ? { vid } : {}) }; }),
        ...(x ? { x } : {}),
      });
    } else {
      const [word, o, fx, x] = it as YhSrc;
      const id = 'yh' + hashId(word + '|' + plainOf(o[0]));
      if (ids.has(id)) fail(where, `duplicate item: ${word}`);
      ids.add(id);
      common(where, it);
      if (o.length !== 4 || new Set(o.map(plainOf)).size !== 4) fail(where, 'needs 4 distinct sentences');
      if (fx.length !== 3 || fx.some((t) => !t.trim())) fail(where, 'needs a fix for each of the 3 wrong sentences');
      if (x.length < 15) fail(where, 'explain what the word means and how it is used');
      const { v, w, wr } = findWord(word, l);
      const stem = (w.match(/[一-龯々]/) ?? [wr.slice(0, 2)])[0];
      const opts = o.map((sent, i) => {
        const p = split3(sent);
        if (!p) { fail(where, `option ${i + 1} needs exactly one [word]: ${sent}`); return null; }
        if (!plainOf(p[1]).includes(stem) && !plainOf(p[1]).includes(wr.slice(0, 1))) warn(where, `option ${i + 1}: [${p[1]}] doesn't look like ${w}`);
        return { text: plainOf(sent), before: toks(p[0]), word: toks(p[1]), after: toks(p[2]), ...(i ? { fix: fx[i - 1] } : {}) };
      });
      if (opts.some((x) => !x)) continue;
      youhou.push({ id, l, ...(v ? { v: v.id } : {}), w, wr, wt: toks(word.split('|')[0]), o: opts as YhItem['o'], x });
    }
  }
}

const data: VocabQData = { iikae, youhou };
fs.writeFileSync(path.join(OUT, 'vocabq.json'), JSON.stringify(data));
const count = (xs: { l: number }[]) => [5, 4, 3].map((l) => `N${l} ${xs.filter((x) => x.l === l).length}`).join(', ');
console.log(`[vocabq] 言い換え: ${count(iikae)} · 用法: ${count(youhou)}`);
if (offList.length) console.log(`[vocabq] ${offList.length} tested words not on the JLPT lists or the extra set (kept): ${offList.join(' ')}`);
if (process.argv.includes('--readings')) for (const [k, v] of [...readings].sort()) console.log(k, [...v].join(' / '));
if (failed) { console.error('[vocabq] FAILED validation'); process.exit(1); }
