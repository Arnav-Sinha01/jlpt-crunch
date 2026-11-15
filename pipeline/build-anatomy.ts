/**
 * Validates content/anatomy/*.ts, adds furigana to every piece of Japanese, tokenizes the example
 * sentences, and writes public/data/anatomy.json. Fails (exit 1) on any content error.
 * Usage: tsx pipeline/build-anatomy.ts [--readings]   (--readings lists every kanji reading used, for checking)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ASrc, Block } from '../content/anatomy/_schema';
import type { ABlock, AnatomyLesson, GrammarPoint, GrammarQuiz } from '../src/data/types';
import { ROOT, tokenize } from './tokenize';
import { alignFurigana } from '../src/lang/jp';

const OUT = path.join(ROOT, 'public/data');
const dir = path.join(ROOT, 'content/anatomy');
const grammarIds = new Set((JSON.parse(fs.readFileSync(path.join(OUT, 'grammar.json'), 'utf8')) as GrammarPoint[]).map((g) => g.id));
let failed = false;
const fail = (id: string, msg: string) => { failed = true; console.error(`[anatomy] ${id}: ${msg}`); };
const readings = new Map<string, Set<string>>();

/** Adds {漢字|よみ} to every kanji word; keeps authored overrides; leaves English and **bold** alone. */
function furi(text: string): string {
  // work segment by segment so ** markers and English don't disturb the tokenizer
  return text.split(/(\*\*)/).map((part) => {
    if (part === '**' || !/[一-龯々〆]/.test(part)) return part;
    const { plain, t } = tokenize(part);
    if (t.map((x) => x[0]).join('') !== plain) return part; // tokenizer dropped something: keep authored marks only
    return t.map(([s, , r]) => {
      if (!/[一-龯々〆]/.test(s) || !r || r === s) return s;
      (readings.get(s) ?? readings.set(s, new Set()).get(s)!).add(r);
      return alignFurigana(s, r).map((g) => (g.rt ? `{${g.text}|${g.rt}}` : g.text)).join('');
    }).join('');
  }).join('');
}

function checkChoice(id: string, q: ASrc['q'][number]) {
  if ((q[0].match(/＿＿/g) ?? []).length !== 1) fail(id, `quiz needs exactly one ＿＿: ${q[0]}`);
  if (q[1].length !== 4 || new Set(q[1]).size !== 4 || q[1].some((o) => !o.trim())) fail(id, `quiz needs 4 distinct options: ${q[1].join('/')}`);
  if (q[2] < 0 || q[2] > 3) fail(id, 'answer index out of range');
}

const files = fs.readdirSync(dir).filter((f) => /^[a-z]\.ts$/.test(f)).sort();
const src: ASrc[] = [];
for (const f of files) src.push(...((await import(pathToFileURL(path.join(dir, f)).href)).lessons as ASrc[]));

const ids = new Set<string>();
const out: AnatomyLesson[] = [];
for (const [i, l] of src.entries()) {
  if (!/^[a-z0-9-]+$/.test(l.id)) fail(l.id, 'bad id');
  if (ids.has(l.id)) fail(l.id, 'duplicate id');
  ids.add(l.id);
  if (![5, 4, 3].includes(l.lv)) fail(l.id, 'lv must be 5, 4 or 3');
  if (!l.title || !l.jp || l.why.length < 20) fail(l.id, 'title, jp and why are required');
  if (l.b.length < 4) fail(l.id, 'needs at least 4 blocks');
  if (l.q.length < 3) fail(l.id, 'needs at least 3 quiz items');
  l.q.forEach((q) => checkChoice(l.id, q));
  for (const s of l.see ?? []) if (!s.startsWith('/') && !grammarIds.has(s)) fail(l.id, `unknown grammar id in see: ${s}`);
  const kanaRuby = JSON.stringify(l).match(/\{[぀-ヿ]+\|[^}]*\}/);
  if (kanaRuby) fail(l.id, `furigana on kana-only text ${kanaRuby[0]}`);
  if (/\{[^|}]*\|\}|\{\|/.test(JSON.stringify(l))) fail(l.id, 'empty furigana override');

  const blocks: ABlock[] = l.b.map((b: Block): ABlock => {
    switch (b[0]) {
      case 'h': case 'p': case 'tip': return { k: b[0], t: furi(b[1]) };
      case 'list': return { k: 'list', items: b[1].map(furi) };
      case 'ex': return { k: 'ex', e: b[1].map(([j, e, lit]) => { const { plain, t } = tokenize(j); return { j: plain, e, ...(lit ? { lit } : {}), t }; }) };
      case 'table':
        for (const r of b[2]) if (r.length !== b[1].length) fail(l.id, `table row has ${r.length} cells, header has ${b[1].length}: ${r.join(' | ')}`);
        return { k: 'table', head: b[1].map(furi), rows: b[2].map((r) => r.map(furi)) };
      case 'parse':
        if (b[1].length < 2) fail(l.id, 'parse needs at least 2 parts');
        return { k: 'parse', parts: b[1].map(([c, role]) => [furi(c), role]), en: b[2] };
    }
  });
  const q: GrammarQuiz[] = l.q.map((x) => ({ k: 'c', s: furi(x[0]), o: x[1].map(furi), a: x[2], ...(x[3] ? { x: x[3] } : {}) }));
  out.push({ id: l.id, n: i + 1, title: l.title, jp: l.jp, lv: l.lv, why: l.why, b: blocks, q, ...(l.see ? { see: l.see } : {}) });
}

fs.writeFileSync(path.join(OUT, 'anatomy.json'), JSON.stringify(out));
console.log(`[anatomy] ${out.length} lessons · ${out.reduce((a, l) => a + l.q.length, 0)} quiz items · ${out.reduce((a, l) => a + l.b.filter((b) => b.k === 'ex').reduce((n, b) => n + (b.k === 'ex' ? b.e.length : 0), 0), 0)} examples`);
if (process.argv.includes('--readings')) for (const [k, v] of [...readings].sort()) console.log(k, [...v].join(' / '));
if (failed) { console.error('[anatomy] FAILED validation'); process.exit(1); }
