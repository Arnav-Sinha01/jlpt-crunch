/**
 * Builds public/data/* from the open datasets in pipeline/.cache (run `npm run fetch-data` first).
 * Outputs: vocab.json, kanji.json, sentences.json, kanjivg/<0-f>.json (16 shards: hex code point -> svg), report.json
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';
import kuromoji from 'kuromoji';
import * as wanakana from 'wanakana';
import type { KanjiEntry, KanjiPart, Level, Sentence, Token, VocabEntry } from '../src/data/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, 'pipeline/.cache');
const OUT = path.join(ROOT, 'public/data');
fs.rmSync(path.join(OUT, 'kanjivg'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'kanjivg'), { recursive: true });

const log = (...a: unknown[]) => console.log('[build]', ...a);
const hira = (s: string) => wanakana.toHiragana(s, { passRomaji: true });
const isKanji = (ch: string) => /[一-龯㐀-䶿々]/.test(ch);

// ---------------------------------------------------------------- CSV
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

/** the source list gives a rare sense for a few words; these are the meanings the test uses */
const MEANING_FIX: Record<string, string> = {
  'より|より': 'than (comparison); from; more ~ (より多く)',
};

// ---------------------------------------------------------------- 1. vocab lists
// r0: the reading as the source list had it, when we corrected it (ids are assigned from the original rows)
interface RawVocab { l: Level; w: string; r: string; m: string; alt?: string[]; r0?: string }
const clean = (s: string) => s.replace(/\s*\(かん\)\s*/g, '').replace(/\s+\(/g, '(').replace(/\)\s+/g, ')').trim();
const trailingKana = (s: string) => (s.match(/[ぁ-ゖ]+$/) ?? [''])[0];
/** One list's words; `row` is the 0-based data row in the file (the extra set's ids come from it, so they stay stable). */
function readList(file: string, l: Level): (RawVocab & { row: number })[] {
  const out: (RawVocab & { row: number })[] = [];
  parseCsv(fs.readFileSync(path.join(CACHE, file), 'utf8')).slice(1).forEach(([w0, r0, m0], row) => {
    const ws = clean(w0).split(/\s*;\s*/).filter(Boolean);
    const rs = clean(r0 || w0).split(/\s*;\s*/).filter(Boolean);
    if (!ws.length) return;
    // "堅; 硬; 固い" -> 堅い, 硬い, 固い
    const tail = trailingKana(ws[ws.length - 1]);
    const wsFull = ws.map((w) => (tail && !trailingKana(w) && /[一-龯]$/.test(w) ? w + tail : w));
    let w = wsFull[0], r = rs[0];
    if (rs.length > 1 && ws.length === 1) r = rs[rs.length - 1]; // お金持ち [かねもち; おかねもち]
    if (w === '行く') r = 'いく'; // list gives いく; ゆく — いく is the standard reading
    if (w === '落る') w = '落ちる'; // typo in the source list (okurigana missing)
    // suru-nouns listed as 運動 / うんどうする: the reading must match the written form
    const rSrc = r;
    if (/.する$/.test(r) && !/する$/.test(w) && /[一-龯]/.test(w)) r = r.slice(0, -2);
    // いただく / 頂く: expression and reading swapped in the source list
    if (!/[一-龯]/.test(w) && /[一-龯]/.test(r)) [w, r] = [r, w];
    const alt = [...new Set(wsFull.slice(1))];
    out.push({ l, w, r, m: MEANING_FIX[`${w}|${r}`] ?? (m0 || '').trim(), ...(alt.length ? { alt } : {}), ...(rSrc !== r ? { r0: rSrc } : {}), row });
  });
  return out;
}
const rawVocab0: RawVocab[] = ([5, 4, 3] as Level[]).flatMap((l) => readList(`vocab-n${l}.csv`, l));
// ---------------------------------------------------------------- 2. JMdict
interface JmWord { kanji: { text: string }[]; kana: { text: string }[]; sense: { partOfSpeech: string[]; misc: string[]; gloss: { text: string }[]; appliesToKanji: string[] }[] }
const jm: { words: JmWord[] } = JSON.parse(fs.readFileSync(path.join(CACHE, 'jmdict-eng-common.json'), 'utf8'));
const jmByKanji = new Map<string, JmWord[]>();
const jmByKana = new Map<string, JmWord[]>();
for (const w of jm.words) {
  for (const k of w.kanji) (jmByKanji.get(k.text) ?? jmByKanji.set(k.text, []).get(k.text)!).push(w);
  for (const k of w.kana) { const h = hira(k.text); (jmByKana.get(h) ?? jmByKana.set(h, []).get(h)!).push(w); }
}
function findJm(w: string, r: string): JmWord | undefined {
  const rh = hira(r);
  const byK = jmByKanji.get(w);
  if (byK) return byK.find((x) => x.kana.some((k) => hira(k.text) === rh)) ?? byK[0];
  const byR = jmByKana.get(hira(w));
  if (byR) return byR.find((x) => x.kanji.length === 0 || x.sense.some((s) => s.misc.includes('uk'))) ?? byR[0];
  return undefined;
}

const rawVocab: RawVocab[] = [];
/** rows that only became duplicates after a reading fix: they keep their id slot but aren't output */
const droppedRow = new Set<number>();
const dedupKeys = (w: string, r: string) => {
  const j = findJm(w.replace(/[～〜]/g, ''), r.replace(/[～〜]/g, '')) as (JmWord & { id?: string }) | undefined;
  return [w + '|' + hira(r), ...(j?.id ? ['jm' + j.id + '|' + hira(r)] : [])];
};
{
  // pass 1 on the source readings: decides which rows exist, and so the ids (saved progress is keyed by id)
  const seen0 = new Set<string>();
  for (const v of rawVocab0) {
    const keys = dedupKeys(v.w, v.r0 ?? v.r);
    if (keys.some((k) => seen0.has(k))) continue;
    keys.forEach((k) => seen0.add(k));
    rawVocab.push(v);
  }
  // pass 2 on the corrected readings: 運転/うんてんする (N4) and 運転/うんてん (N3) are the same word
  const seen = new Set<string>();
  rawVocab.forEach((v, i) => {
    const keys = dedupKeys(v.w, v.r);
    if (keys.some((k) => seen.has(k))) droppedRow.add(i);
    keys.forEach((k) => seen.add(k));
  });
}
log('vocab rows', rawVocab0.length, '-> deduped', rawVocab.length, '- merged after reading fixes', droppedRow.size);

// ---------------------------------------------------------------- 3. pitch accent
const accent = new Map<string, number[]>();
for (const line of fs.readFileSync(path.join(CACHE, 'accents.txt'), 'utf8').split('\n')) {
  const [w, r, a] = line.trim().split('\t');
  if (!w || !a) continue;
  const nums = a.split(',').map((x) => parseInt(x.replace(/\D/g, ''), 10)).filter((n) => !isNaN(n));
  if (!nums.length) continue;
  accent.set(w + '|' + hira(r || w), nums);
  if (!r || r === w) accent.set(w + '|' + hira(w), nums);
}

// ---------------------------------------------------------------- 4. Tatoeba + tokenization
async function readTsv(file: string, onRow: (cols: string[]) => void) {
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(CACHE, file), 'utf8'), crlfDelay: Infinity });
  for await (const line of rl) onRow(line.split('\t'));
}
const jpn = new Map<number, string>();
await readTsv('jpn_sentences.tsv', ([id, , text]) => {
  if (!text) return;
  const t = text.trim();
  if (t.length < 3 || t.length > 40) return;
  if (/[a-zA-Zａ-ｚＡ-Ｚ]{3,}/.test(t)) return; // skip sentences with embedded English
  jpn.set(+id, t);
});
const j2e = new Map<number, number>();
await readTsv('jpn-eng_links.tsv', ([a, b]) => { const ja = +a; if (jpn.has(ja) && !j2e.has(ja)) j2e.set(ja, +b); });
const neededEng = new Set(j2e.values());
const eng = new Map<number, string>();
await readTsv('eng_sentences.tsv', ([id, , text]) => { if (neededEng.has(+id) && text) eng.set(+id, text.trim()); });
log('jpn sentences with eng', j2e.size);

const POS: Record<string, string> = { 名詞: 'n', 動詞: 'v', 形容詞: 'adj', 副詞: 'adv', 助詞: 'prt', 助動詞: 'aux', 連体詞: 'adn', 接続詞: 'conj', 感動詞: 'int', 記号: 'sym', 接頭詞: 'pre', フィラー: 'fil' };
const tokenizer: kuromoji.Tokenizer<kuromoji.IpadicFeatures> = await new Promise((res, rej) =>
  kuromoji.builder({ dicPath: path.join(ROOT, 'node_modules/kuromoji/dict') }).build((err, t) => (err ? rej(err) : res(t))));

const TOK_CACHE = path.join(CACHE, 'tokenized.json');
let tokenized: Record<number, Token[]>;
if (fs.existsSync(TOK_CACHE)) tokenized = JSON.parse(fs.readFileSync(TOK_CACHE, 'utf8'));
else {
  tokenized = {};
  let n = 0;
  const t0 = Date.now();
  for (const id of j2e.keys()) {
    const toks = tokenizer.tokenize(jpn.get(id)!);
    tokenized[id] = toks.map((t) => {
      const base = t.basic_form === '*' ? t.surface_form : t.basic_form;
      const reading = t.reading ? hira(t.reading) : hira(t.surface_form);
      const tok: Token = [t.surface_form, base, reading, POS[t.pos] ?? 'n'];
      if (t.pos_detail_1 !== '*') tok[4] = t.pos_detail_1;
      if (t.conjugated_form !== '*') { tok[4] = tok[4] ?? ''; tok[5] = t.conjugated_form; }
      return tok;
    });
    if (++n % 50000 === 0) log('tokenized', n, `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  fs.writeFileSync(TOK_CACHE, JSON.stringify(tokenized));
}

// ---------------------------------------------------------------- 5. match vocab in sentences
const vocabIdx = new Map<string, number[]>(); // form -> raw vocab indexes
const addIdx = (k: string, i: number) => (vocabIdx.get(k) ?? vocabIdx.set(k, []).get(k)!).push(i);
const jmFor: (JmWord | undefined)[] = rawVocab.map((v) => findJm(v.w.replace(/[～〜]/g, ''), v.r.replace(/[～〜]/g, '')));
rawVocab.forEach((v, i) => {
  if (droppedRow.has(i)) return;
  const forms = new Set<string>([v.w, ...(v.alt ?? [])].map((x) => x.replace(/[～〜]|\(.*?\)/g, '')));
  const uk = jmFor[i]?.sense.some((s) => s.misc.includes('uk')) || !/[一-龯]/.test(v.w);
  if (uk) forms.add(hira(v.r));
  for (const f of forms) if (f) addIdx(f, i);
});
const contentPos = new Set(['n', 'v', 'adj', 'adv', 'adn', 'conj', 'int']);
/**
 * One kana token can match several list words: なる → なる (become) / 鳴る / 生る, ある → 在る / 或, いる → 居る / 要る.
 * Crediting all of them gave rare kanji spellings the frequency of the common word (生る ranked 3rd in N3).
 * Credit the word the list writes exactly that way; else the ones whose part of speech fits; for verbs, the
 * conjugation class the surface shows (い-て is 居る, いっ-て is 要る). A tie that is left splits the count, and
 * such a sentence isn't used as an example for either word.
 */
const POS_FIT: Record<string, RegExp> = { n: /^(n|pn|adj-na|adj-no|vs)/, v: /^v/, adj: /^adj-i/, adn: /^adj-(pc|f)/, adv: /^adv/, conj: /^conj/, int: /^int/, prt: /^prt/, aux: /^(aux|cop)/ };
/** Credits each word with the corpus sentences it appears in: frequency, the sentences, and how readable each sentence is. */
function matchCorpus(L: RawVocab[], J: (JmWord | undefined)[], idx: Map<string, number[]>) {
  const posOf = (vi: number) => J[vi]?.sense[0]?.partOfSpeech ?? [];
  function whichWord(ids: number[], form: string, tk: Token): Map<number, number> {
    const all = (xs: number[], share = 1) => new Map(xs.map((vi) => [vi, share]));
    // a token written in kanji (円, 時間, 開く) already names its word: 円 and ～円 are the same word listed twice
    if (ids.length < 2 || /[一-龯々〆ヶ]/.test(form)) return all(ids);
    const exact = ids.filter((vi) => [L[vi].w, ...(L[vi].alt ?? [])].some((w) => w.replace(/[～〜]|\(.*?\)/g, '') === form));
    if (exact.length) return all(exact);
    const re = POS_FIT[tk[3]];
    let fit = re ? ids.filter((vi) => posOf(vi).some((x) => re.test(x))) : [];
    if (!fit.length) return new Map();
    if (fit.length > 1 && tk[3] === 'v' && tk[1].endsWith('る') && tk[0] !== tk[1]) {
      const stem = tk[1].slice(0, -1);
      const cls = tk[0] === stem ? /^v1/ : tk[0].startsWith(stem) && 'らりっ'.includes(tk[0][stem.length]) ? /^v5/ : null;
      const byCls = cls ? fit.filter((vi) => posOf(vi).some((x) => cls.test(x))) : [];
      if (byCls.length) fit = byCls;
    }
    return all(fit, 1 / fit.length);
  }
  const hits: Map<number, Set<number>> = new Map(); // vocab index -> sentence ids
  const freq = new Array(L.length).fill(0);
  const sentenceKnown = new Map<number, { unknown: number; maxLevel: number; words: Set<number> }>();
  for (const [idStr, toks] of Object.entries(tokenized)) {
    const id = +idStr;
    const found = new Map<number, number>(); // vocab index -> share of this sentence's credit
    let unknown = 0;
    for (let i = 0; i < toks.length; i++) {
      let matched = false;
      for (let len = 3; len >= 1 && !matched; len--) {
        if (i + len > toks.length) continue;
        const span = toks.slice(i, i + len);
        const surf = span.map((t) => t[0]).join('');
        const based = span.slice(0, -1).map((t) => t[0]).join('') + span[len - 1][1];
        for (const form of len === 1 ? [toks[i][1], toks[i][0], hira(toks[i][1])] : [based, surf]) {
          const ids0 = idx.get(form);
          const tk = toks[i];
          const ids = ids0?.filter((vi) => {
            if (len > 1) return true;
            const jpos = J[vi]?.sense[0]?.partOfSpeech ?? [];
            if ((tk[3] === 'prt' || tk[3] === 'aux') && !jpos.some((x) => /^(prt|aux|cop|conj)/.test(x))) return false;
            const conj = !!tk[5] && tk[0] !== tk[1];
            if (conj) return form !== tk[0]; // conjugated: only base-form matches
            return hira(L[vi].r.replace(/[～〜]|\(.*?\)/g, '')) === tk[2]; // reading must agree
          });
          if (ids?.length) {
            for (const [vi, w] of len === 1 ? whichWord(ids, form, toks[i]) : new Map(ids.map((x) => [x, 1]))) found.set(vi, Math.max(found.get(vi) ?? 0, w));
            matched = true;
            if (len > 1) i += len - 1;
            break;
          }
        }
      }
      if (!matched && contentPos.has(toks[i][3]) && !/^[\d０-９]+$/.test(toks[i][0]) && toks[i][4] !== '固有名詞' && toks[i][4] !== '非自立' && toks[i][4] !== '数') unknown++;
    }
    let maxLevel = 5;
    for (const [vi, w] of found) { freq[vi] += w; if (w === 1) (hits.get(vi) ?? hits.set(vi, new Set()).get(vi)!).add(id); maxLevel = Math.min(maxLevel, L[vi].l); }
    sentenceKnown.set(id, { unknown, maxLevel, words: new Set(found.keys()) });
  }
  return { freq, hits, sentenceKnown };
}
const { freq, hits, sentenceKnown } = matchCorpus(rawVocab, jmFor, vocabIdx);

// pick up to 3 sentences per word: no unknown words, nothing harder than the word's own level, ~8–25 chars
const chosen = new Map<number, number[]>();
const usedSentences = new Set<number>();
rawVocab.forEach((v, vi) => {
  const cands = [...(hits.get(vi) ?? [])];
  const scored = cands.map((sid) => {
    const k = sentenceKnown.get(sid)!;
    const len = jpn.get(sid)!.length;
    let harder = 0;
    for (const w of k.words) if (rawVocab[w].l < v.l) harder++;
    const lenPen = len < 6 ? 6 - len : len > 25 ? (len - 25) * 0.7 : 0;
    const e = eng.get(j2e.get(sid)!) ?? '';
    return { sid, score: k.unknown * 4 + harder * 1.5 + lenPen + (e.length > 90 ? 3 : 0) + (usedSentences.has(sid) ? 0.5 : 0) };
  }).filter((x) => eng.has(j2e.get(x.sid)!));
  scored.sort((a, b) => a.score - b.score);
  const pick: number[] = [];
  const texts = new Set<string>();
  for (const s of scored) {
    if (pick.length >= 3) break;
    const t = jpn.get(s.sid)!.replace(/[。！？!?、]/g, '');
    if (texts.has(t)) continue;
    texts.add(t); pick.push(s.sid); usedSentences.add(s.sid);
  }
  chosen.set(vi, pick);
});

// ---------------------------------------------------------------- 6. vocab output
function decorate(e: VocabEntry, v: RawVocab, j: JmWord | undefined, ss: number[] | undefined) {
  if (v.alt) e.alt = v.alt;
  if (j) {
    const senses = j.sense.filter((s) => !s.appliesToKanji.length || s.appliesToKanji.includes('*') || s.appliesToKanji.includes(v.w));
    const g = senses.slice(0, 4).map((s) => s.gloss.slice(0, 3).map((x) => x.text).join('; '));
    if (g.length) e.g = g;
    if (senses[0]?.partOfSpeech.length) e.p = senses[0].partOfSpeech;
    // 'usually kana' only when the main sense is: JMdict often flags a minor sense (行く 'to do…', 猿, 桜) which must not hide the kanji
    if (senses[0]?.misc.includes('uk')) e.uk = 1;
  }
  const a = accent.get(v.w + '|' + hira(v.r)) ?? accent.get(v.w + '|' + hira(v.w));
  if (a) e.a = a;
  const ks = [...new Set([...v.w].filter(isKanji))].filter((c) => c !== '々');
  if (ks.length) e.k = ks;
  if (ss?.length) e.s = ss;
}
const vocab: VocabEntry[] = [];
const rankCounter: Record<number, number> = {};
const order = rawVocab.map((v, i) => i).sort((a, b) => rawVocab[a].l !== rawVocab[b].l ? rawVocab[b].l - rawVocab[a].l : freq[b] - freq[a]);
const idOf = new Array<string>(rawVocab.length);
const levelCount: Record<number, number> = {};
rawVocab.forEach((v, i) => { levelCount[v.l] = (levelCount[v.l] ?? 0) + 1; idOf[i] = `v${v.l}-${String(levelCount[v.l]).padStart(4, '0')}`; });
for (const i of order) {
  if (droppedRow.has(i)) continue;
  const v = rawVocab[i];
  const j = jmFor[i];
  rankCounter[v.l] = (rankCounter[v.l] ?? 0) + 1;
  const e: VocabEntry = { id: idOf[i], l: v.l, w: v.w, r: v.r, m: v.m, f: Math.round(freq[i]), rank: rankCounter[v.l] };
  decorate(e, v, j, chosen.get(i));
  vocab.push(e);
}
vocab.sort((a, b) => (a.id < b.id ? -1 : 1));

// ---------------------------------------------------------------- 6b. optional "N3+ extra" words
// The official sample tests use a fair number of words the unofficial lists file under N2 (出張, 余る, 曲げる, 慰める…).
// The most frequent N2-list words become an optional set: learned only when chosen, never part of the daily quota,
// the Learn order or coverage. A second corpus pass, so nothing about the lists' own words changes.
const EXTRA_N = 500;
const mainKeys = new Set(rawVocab.flatMap((v) => [...dedupKeys(v.w, v.r0 ?? v.r), ...dedupKeys(v.w, v.r)]));
const extraRaw: (RawVocab & { row: number })[] = [];
for (const v of readList('vocab-n2.csv', 3)) {
  if (/[()（）～〜…・]/.test(v.w + v.r)) continue; // affixes and set phrases
  if (vocabIdx.has(v.w)) continue; // same spelling as a list word: its sentences can't be told apart
  const keys = dedupKeys(v.w, v.r);
  if (keys.some((k) => mainKeys.has(k))) continue;
  keys.forEach((k) => mainKeys.add(k));
  extraRaw.push(v);
}
const jmX = extraRaw.map((v) => findJm(v.w, v.r));
const idxX = new Map<string, number[]>();
extraRaw.forEach((v, i) => {
  const forms = new Set<string>([v.w, ...(v.alt ?? [])]);
  if (jmX[i]?.sense.some((s) => s.misc.includes('uk')) || !/[一-龯]/.test(v.w)) forms.add(hira(v.r));
  // a kana form a list word also has would steal that word's sentences
  for (const f of forms) if (f && !vocabIdx.has(f)) (idxX.get(f) ?? idxX.set(f, []).get(f)!).push(i);
});
const mX = matchCorpus(extraRaw, jmX, idxX);
const pickX = extraRaw.map((_, i) => i).filter((i) => mX.freq[i] > 0).sort((a, b) => mX.freq[b] - mX.freq[a] || a - b).slice(0, EXTRA_N);
const extraVocab: VocabEntry[] = pickX.map((i, n) => {
  const v = extraRaw[i];
  // sentences: few words outside the lists, and as few other extra words as possible
  const scored = [...(mX.hits.get(i) ?? [])].filter((sid) => eng.has(j2e.get(sid)!)).map((sid) => {
    const nX = mX.sentenceKnown.get(sid)!.words.size;
    const len = jpn.get(sid)!.length;
    const lenPen = len < 6 ? 6 - len : len > 25 ? (len - 25) * 0.7 : 0;
    const e = eng.get(j2e.get(sid)!) ?? '';
    return { sid, score: Math.max(0, sentenceKnown.get(sid)!.unknown - nX) * 4 + (nX - 1) * 1.5 + lenPen + (e.length > 90 ? 3 : 0) + (usedSentences.has(sid) ? 0.5 : 0) };
  }).sort((a, b) => a.score - b.score);
  const pick: number[] = [];
  const texts = new Set<string>();
  for (const x of scored) {
    if (pick.length >= 3) break;
    const t = jpn.get(x.sid)!.replace(/[。！？!?、]/g, '');
    if (texts.has(t)) continue;
    texts.add(t); pick.push(x.sid); usedSentences.add(x.sid);
  }
  const e: VocabEntry = { id: `vx-${String(v.row + 1).padStart(4, '0')}`, l: 3, x: 1, w: v.w, r: v.r, m: v.m, f: Math.round(mX.freq[i]), rank: n + 1 };
  decorate(e, v, jmX[i], pick);
  return e;
});

// ---------------------------------------------------------------- 7. kanji
interface KD { strokes: number; grade: number | null; freq: number | null; jlpt_new: number | null; meanings: string[]; readings_on: string[]; readings_kun: string[] }
const kd: Record<string, KD> = JSON.parse(fs.readFileSync(path.join(CACHE, 'kanji-data.json'), 'utf8'));
const krad: Record<string, string[]> = JSON.parse(fs.readFileSync(path.join(CACHE, 'kradfile.json'), 'utf8')).kanji;
const kvgZip = unzipSync(new Uint8Array(fs.readFileSync(path.join(CACHE, 'kanjivg-main.zip'))));
const hex = (ch: string) => ch.codePointAt(0)!.toString(16).padStart(5, '0');
const kvgRaw = (ch: string) => { const f = kvgZip[`kanji/${hex(ch)}.svg`]; return f ? strFromU8(f) : undefined; };

const studyKanji = Object.keys(kd).filter((c) => [5, 4, 3].includes(kd[c].jlpt_new ?? 0));
const vocabKanji = new Set([...vocab, ...extraVocab].flatMap((v) => v.k ?? []));
const allChars = new Set([...studyKanji, ...vocabKanji]);
// for phonetic families, look at all jouyou-ish kanji in kanji-data with a level or grade
const familyPool = Object.keys(kd).filter((c) => kd[c].jlpt_new || kd[c].grade);

function parseParts(ch: string): { parts: KanjiPart[]; phon?: string } {
  const svg = kvgRaw(ch);
  if (!svg) return { parts: [] };
  const lines = svg.split('\n');
  const parts: KanjiPart[] = [];
  let phon: string | undefined;
  for (const line of lines) {
    const m = line.match(/^\t<g id="kvg:[0-9a-f]+-g\d+" kvg:element="([^"]+)"(.*)>/); // depth-1 children only (single tab)
    if (m) {
      const p: KanjiPart = { e: m[1] };
      const pos = m[2].match(/kvg:position="([^"]+)"/); if (pos) p.pos = pos[1];
      if (/kvg:phon=/.test(m[2])) { p.phon = 1; phon = m[1]; }
      if (/kvg:radical=/.test(m[2])) p.rad = 1;
      parts.push(p);
    }
    if (!phon) { const pm = line.match(/kvg:element="([^"]+)"[^>]*kvg:phon="/); if (pm && pm[1] !== ch) phon = pm[1]; }
  }
  return { parts, phon };
}
const phonOf = new Map<string, string>();
for (const c of familyPool) { const { phon } = parseParts(c); if (phon) phonOf.set(c, phon); }
const famByPhon = new Map<string, string[]>();
for (const [c, p] of phonOf) (famByPhon.get(p) ?? famByPhon.set(p, []).get(p)!).push(c);

const kata = (s: string) => wanakana.toKatakana(s);
const kanjiOut: KanjiEntry[] = [];
const studySet = new Set(studyKanji);
for (const c of allChars) {
  const d = kd[c];
  const { parts, phon } = parseParts(c);
  const e: KanjiEntry = {
    c, l: d?.jlpt_new ?? 0, m: (d?.meanings ?? []).filter((x) => !/radical \(no/i.test(x)).map((x) => x.toLowerCase()),
    on: (d?.readings_on ?? []).map(kata), kun: d?.readings_kun ?? [], st: d?.strokes ?? 0, rank: 0,
  };
  if (d?.grade) e.gr = d.grade;
  if (d?.freq) e.fr = d.freq;
  if (parts.length) e.parts = parts;
  if (krad[c]) e.comp = krad[c];
  const ph = phon ?? phonOf.get(c);
  if (ph) {
    e.phon = ph;
    const fam = (famByPhon.get(ph) ?? []).filter((x) => x !== c);
    // also include the phonetic itself if it is a kanji
    if (kd[ph] && ph !== c) fam.unshift(ph);
    if (fam.length) e.fam = [...new Set(fam)].sort((a, b) => (kd[b]?.jlpt_new ?? 0) - (kd[a]?.jlpt_new ?? 0)).slice(0, 12);
  }
  const vs = vocab.filter((v) => v.k?.includes(c)).sort((a, b) => b.l - a.l || b.f - a.f).map((v) => v.id);
  if (vs.length) e.v = vs.slice(0, 30);
  kanjiOut.push(e);
}
// look-alikes: Jaccard over KRADFILE components among study kanji + curated pairs
const CURATED_LOOKALIKES = [
  '待持特時', '未末', '険検験', '土士', '人入八', '大犬太', '日目白', '問間聞開閉', '話語読', '午牛', '天夫', '右石',
  '力刀万方', '休体', '貝見', '雪雲電', '住注柱', '使便', '働動', '晴清精情静', '借措', '暑署著', '鳥島烏', '幸辛',
  '己巳已', '失矢', '王玉主', '本木', '千干于', '名各', '会合', '計試', '低底', '輪論', '練線', '績積', '測側則',
  '識織職', '授受', '慣貫', '復複', '倍部', '経軽', '理埋', '昨作', '性姓', '飯飲', '洗流', '紙級組', '若苦',
];
const lookMap = new Map<string, Set<string>>();
for (const g of CURATED_LOOKALIKES) for (const a of g) for (const b of g) if (a !== b) (lookMap.get(a) ?? lookMap.set(a, new Set()).get(a)!).add(b);
const studyList = kanjiOut.filter((k) => studySet.has(k.c));
for (const a of studyList) {
  const ca = new Set(a.comp ?? []);
  if (ca.size < 2) continue;
  const sims: [string, number][] = [];
  for (const b of studyList) {
    if (a === b || !b.comp) continue;
    const cb = new Set(b.comp);
    let inter = 0; for (const x of ca) if (cb.has(x)) inter++;
    const j = inter / (ca.size + cb.size - inter);
    if (j >= 0.6 && Math.abs(a.st - b.st) <= 3) sims.push([b.c, j]);
  }
  sims.sort((x, y) => y[1] - x[1]);
  for (const [b] of sims.slice(0, 4)) (lookMap.get(a.c) ?? lookMap.set(a.c, new Set()).get(a.c)!).add(b);
}
for (const k of kanjiOut) { const s = lookMap.get(k.c); if (s?.size) k.look = [...s].slice(0, 6); }
// ranks within level by newspaper frequency
for (const l of [5, 4, 3]) {
  kanjiOut.filter((k) => k.l === l).sort((a, b) => (a.fr ?? 9999) - (b.fr ?? 9999)).forEach((k, i) => (k.rank = i + 1));
}
kanjiOut.sort((a, b) => b.l - a.l || a.rank - b.rank);

// ---------------------------------------------------------------- 8. KanjiVG export (kanji + kana)
const kanaChars: string[] = [];
for (let cp = 0x3041; cp <= 0x3096; cp++) kanaChars.push(String.fromCodePoint(cp));
for (let cp = 0x30a1; cp <= 0x30fa; cp++) kanaChars.push(String.fromCodePoint(cp));
kanaChars.push('ー');
let svgCount = 0;
// packed into 16 shards (by the last hex digit) so the site stays a few dozen files, small enough for drag-and-drop hosting
const kvgShards: Record<string, Record<string, string>> = {};
for (const ch of [...allChars, ...kanaChars]) {
  const raw = kvgRaw(ch);
  if (!raw) continue;
  const svg = raw.slice(raw.indexOf('<svg'))
    .replace(/\s*kvg:[a-zA-Z]+="[^"]*"/g, '').replace(/ xmlns:kvg="[^"]*"/, '').replace(/id="kvg:/g, 'id="')
    .replace(/\n\s*/g, '');
  const h = hex(ch);
  (kvgShards[h.slice(-1)] ??= {})[h] = svg;
  svgCount++;
}
for (const [k, m] of Object.entries(kvgShards)) fs.writeFileSync(path.join(OUT, 'kanjivg', `${k}.json`), JSON.stringify(m));

// ---------------------------------------------------------------- 9. sentences + write
const sentIds = new Set([...vocab, ...extraVocab].flatMap((v) => v.s ?? []));
const sentences: Sentence[] = [...sentIds].map((id) => ({ id, j: jpn.get(id)!, e: eng.get(j2e.get(id)!)!, t: tokenized[id] }));
fs.writeFileSync(path.join(OUT, 'vocab.json'), JSON.stringify(vocab));
fs.writeFileSync(path.join(OUT, 'vocab-extra.json'), JSON.stringify(extraVocab));
fs.writeFileSync(path.join(OUT, 'kanji.json'), JSON.stringify(kanjiOut));
fs.writeFileSync(path.join(OUT, 'sentences.json'), JSON.stringify(sentences));

const report = {
  builtAt: new Date().toISOString(),
  vocab: Object.fromEntries([5, 4, 3].map((l) => [`N${l}`, vocab.filter((v) => v.l === l).length])),
  vocabWithSentences: vocab.filter((v) => v.s?.length).length,
  extraVocab: extraVocab.length,
  extraWithSentences: extraVocab.filter((v) => v.s?.length).length,
  extraMinCorpusCount: extraVocab.at(-1)?.f ?? 0,
  vocabWithAccent: vocab.filter((v) => v.a).length,
  vocabWithJmdict: vocab.filter((v) => v.p).length,
  kanjiStudy: Object.fromEntries([5, 4, 3].map((l) => [`N${l}`, kanjiOut.filter((k) => k.l === l).length])),
  kanjiTotal: kanjiOut.length,
  kanjiWithFamily: kanjiOut.filter((k) => k.fam).length,
  sentences: sentences.length,
  svgs: svgCount,
};
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
log(report);
