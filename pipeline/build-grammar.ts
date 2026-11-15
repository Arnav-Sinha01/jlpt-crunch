/**
 * Validates content/grammar/*.ts, tokenizes every example, finds extra corpus examples via each point's
 * detection regex, and writes public/data/grammar.json + grammar-sentences.json.
 * Fails (exit 1) on schema errors or depth-parity violations.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import kuromoji from 'kuromoji';
import * as wanakana from 'wanakana';
import { GSrcSchema, type GSrc } from '../content/grammar/_schema';
import type { GrammarExample, GrammarPoint, GrammarQuiz, Level, Sentence, Token } from '../src/data/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/data');
const CACHE = path.join(ROOT, 'pipeline/.cache');
const hira = (s: string) => wanakana.toHiragana(s, { passRomaji: true });
const POS: Record<string, string> = { 名詞: 'n', 動詞: 'v', 形容詞: 'adj', 副詞: 'adv', 助詞: 'prt', 助動詞: 'aux', 連体詞: 'adn', 接続詞: 'conj', 感動詞: 'int', 記号: 'sym', 接頭詞: 'pre', フィラー: 'fil' };

const tokenizer: kuromoji.Tokenizer<kuromoji.IpadicFeatures> = await new Promise((res, rej) =>
  kuromoji.builder({ dicPath: path.join(ROOT, 'node_modules/kuromoji/dict') }).build((e, t) => (e ? rej(e) : res(t))));

type PosTok = { tok: Token; start: number };

/** Tokenizes text with {漢字|よみ} furigana overrides applied. */
export function tokenize(marked: string): { plain: string; t: Token[] } {
  const segs: { text: string; rt: string; start: number }[] = [];
  let plain = '';
  for (const m of marked.matchAll(/\{([^|}]+)\|([^}]+)\}|([^{]+)/g)) {
    if (m[1]) { segs.push({ text: m[1], rt: m[2], start: plain.length }); plain += m[1]; } else plain += m[3];
  }
  let pos = 0;
  let out: PosTok[] = tokenizer.tokenize(plain).map((k) => {
    const base = k.basic_form === '*' ? k.surface_form : k.basic_form;
    const tok: Token = [k.surface_form, base, k.reading ? hira(k.reading) : hira(k.surface_form), POS[k.pos] ?? 'n'];
    if (k.pos_detail_1 !== '*') tok[4] = k.pos_detail_1;
    if (k.conjugated_form !== '*') { tok[4] = tok[4] ?? ''; tok[5] = k.conjugated_form; }
    const r = { tok, start: pos };
    pos += k.surface_form.length;
    return r;
  });
  for (const sg of segs) {
    const end = sg.start + sg.text.length;
    const cover = out.filter((t) => t.start >= sg.start && t.start + t.tok[0].length <= end);
    if (!cover.length) continue;
    if (cover.length === 1 && cover[0].tok[0] === sg.text) { cover[0].tok[2] = sg.rt; continue; }
    const merged: PosTok = { tok: [sg.text, sg.text, sg.rt, cover[0].tok[3]], start: cover[0].start };
    out = out.filter((t) => !cover.includes(t));
    out.push(merged);
    out.sort((a, b) => a.start - b.start);
  }
  return { plain, t: out.map((x) => x.tok) };
}

const levels: Level[] = [5, 4, 3];
const all: GrammarPoint[] = [];
let failed = false;
const report: Record<string, unknown> = {};
const tierOrder = { S: 0, A: 1, B: 2 } as const;

for (const l of levels) {
  const dir = path.join(ROOT, 'content/grammar');
  const files = fs.readdirSync(dir).filter((f) => new RegExp(`^n${l}[a-z]?\\.ts$`).test(f)).sort();
  const pts: GSrc[] = [];
  for (const f of files) pts.push(...((await import(pathToFileURL(path.join(dir, f)).href)).points as GSrc[]));
  const ids = new Set<string>();
  let rank = 0;
  const sorted = pts.map((p, i) => ({ p, i })).sort((a, b) => tierOrder[a.p.t] - tierOrder[b.p.t] || a.i - b.i);
  for (const { p } of sorted) {
    const r = GSrcSchema.safeParse(p);
    if (!r.success) { failed = true; console.error(`[N${l}] ${p.id ?? '?'}: ${r.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join('; ')}`); continue; }
    if (ids.has(p.id)) { failed = true; console.error(`[N${l}] duplicate id ${p.id}`); }
    ids.add(p.id);
    for (const q of p.q) {
      if (q[0] === '★') {
        if (new Set(q[2]).size !== 4 || q[2].some((s) => !s.trim())) { failed = true; console.error(`[N${l}] ${p.id}: ★ parts must be 4 distinct non-empty strings (${q[2].join('/')})`); }
      } else {
        if (q[1].some((s) => !s.trim())) { failed = true; console.error(`[N${l}] ${p.id}: empty option in "${q[0]}"`); }
        if (new Set(q[1]).size !== 4) { failed = true; console.error(`[N${l}] ${p.id}: duplicate options in "${q[0]}"`); }
        if ((q[0].match(/＿＿/g) ?? []).length !== 1) { failed = true; console.error(`[N${l}] ${p.id}: choice sentence needs exactly one ＿＿: "${q[0]}"`); }
      }
    }
    for (const [j] of p.e) {
      if (/\{[^|}]*\|\}|\{\|/.test(j)) { failed = true; console.error(`[N${l}] ${p.id}: empty furigana override in "${j}"`); }
    }
    const kanaRuby = JSON.stringify(p).match(/\{[぀-ヿ]+\|[^}]*\}/);
    if (kanaRuby) { failed = true; console.error(`[N${l}] ${p.id}: furigana on kana-only text ${kanaRuby[0]}`); }
    const ex: GrammarExample[] = p.e.map(([j, e, lit]) => { const { plain, t } = tokenize(j); return { j: plain, e, ...(lit ? { lit } : {}), t }; });
    const q: GrammarQuiz[] = p.q.map((x) => (x[0] === '★'
      ? { k: 'o' as const, b: x[1], parts: [...x[2]], af: x[3], star: x[4], ...(x[5] ? { en: x[5] } : {}) }
      : { k: 'c' as const, s: x[0], o: [...x[1]], a: x[2], ...(x[3] ? { x: x[3] } : {}) }));
    all.push({
      id: `n${l}-${p.id}`, l, tier: p.t, p: p.p, m: p.m, f: p.f, x: p.x, h: p.h, ...(p.n ? { n: p.n } : {}), ex,
      ...(p.mis ? { mis: p.mis } : {}), ...(p.cmp ? { cmp: p.cmp } : {}), q, ...(p.d ? { d: p.d } : {}), ...(p.tags ? { tags: p.tags } : {}), rank: ++rank,
    });
  }
  const lv = all.filter((g) => g.l === l);
  const avg = (f: (g: GrammarPoint) => number) => +(lv.reduce((a, g) => a + f(g), 0) / (lv.length || 1)).toFixed(1);
  report[`N${l}`] = { points: lv.length, avgExamples: avg((g) => g.ex.length), avgQuiz: avg((g) => g.q.length), withCompare: lv.filter((g) => g.cmp?.length).length, withMistakes: lv.filter((g) => g.mis?.length).length };
}

// extra corpus examples through detection regexes (from the tokenized Tatoeba cache)
const extra = new Map<number, Sentence>();
const tokCache = path.join(CACHE, 'tokenized.json');
if (fs.existsSync(tokCache)) {
  const tokenized: Record<string, Token[]> = JSON.parse(fs.readFileSync(tokCache, 'utf8'));
  const jpn = new Map<number, string>(), eng = new Map<number, string>(), j2e = new Map<number, number>();
  for (const line of fs.readFileSync(path.join(CACHE, 'jpn_sentences.tsv'), 'utf8').split('\n')) { const [id, , t] = line.split('\t'); if (t && tokenized[id]) jpn.set(+id, t.trim()); }
  for (const line of fs.readFileSync(path.join(CACHE, 'jpn-eng_links.tsv'), 'utf8').split('\n')) { const [a, b] = line.split('\t'); if (jpn.has(+a) && !j2e.has(+a)) j2e.set(+a, +b); }
  const need = new Set(j2e.values());
  for (const line of fs.readFileSync(path.join(CACHE, 'eng_sentences.tsv'), 'utf8').split('\n')) {
    const i = line.indexOf('\t'); const id = +line.slice(0, i);
    if (need.has(id)) eng.set(id, line.slice(line.indexOf('\t', i + 1) + 1).trim());
  }
  const cands = [...jpn.entries()].filter(([id, t]) => t.length >= 6 && t.length <= 28 && eng.has(j2e.get(id)!)).sort((a, b) => a[1].length - b[1].length);
  for (const g of all) {
    if (!g.d) continue;
    let re: RegExp;
    try { re = new RegExp(g.d); } catch { failed = true; console.error(`${g.id}: bad regex ${g.d}`); continue; }
    const own = new Set(g.ex.map((x) => x.j));
    const hits = cands.filter(([, t]) => re.test(t) && !own.has(t)).slice(0, 400);
    const step = Math.max(1, Math.floor(hits.length / 6));
    const pick = hits.filter((_, i) => i % step === 0).slice(0, 6);
    if (pick.length) g.corpus = pick.map(([id]) => id);
    for (const [id, t] of pick) extra.set(id, { id, j: t, e: eng.get(j2e.get(id)!)!, t: tokenized[id] });
  }
}

fs.writeFileSync(path.join(OUT, 'grammar.json'), JSON.stringify(all));
fs.writeFileSync(path.join(OUT, 'grammar-sentences.json'), JSON.stringify([...extra.values()]));
console.log('[grammar]', JSON.stringify(report, null, 1), '\ncorpus sentences', extra.size);
if (failed) { console.error('[grammar] FAILED validation'); process.exit(1); }
