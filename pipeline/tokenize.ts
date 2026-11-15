/** Build-time tokenizer shared by the content pipelines (kuromoji + {漢字|よみ} furigana overrides). */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import kuromoji from 'kuromoji';
import * as wanakana from 'wanakana';
import type { Token } from '../src/data/types';
import { alignFurigana } from '../src/lang/jp';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const hira = (s: string) => wanakana.toHiragana(s, { passRomaji: true });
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
    if (!cover.length) {
      // the override sits inside a longer token (来 in 来させ): use it, and read the kana around it as written
      const host = out.find((t) => t.start <= sg.start && t.start + t.tok[0].length >= end);
      if (host) {
        const before = host.tok[0].slice(0, sg.start - host.start), after = host.tok[0].slice(end - host.start);
        if (/^[ぁ-ゖァ-ヺー]*$/.test(before + after)) host.tok[2] = hira(before) + sg.rt + hira(after);
      }
      continue;
    }
    if (cover.length === 1 && cover[0].tok[0] === sg.text) { cover[0].tok[2] = sg.rt; continue; }
    const merged: PosTok = { tok: [sg.text, sg.text, sg.rt, cover[0].tok[3]], start: cover[0].start };
    out = out.filter((t) => !cover.includes(t));
    out.push(merged);
    out.sort((a, b) => a.start - b.start);
  }
  return { plain, t: out.map((x) => x.tok) };
}

/** Turns tokens back into {漢字|よみ} marked text, so Japanese inside prose shows furigana too. */
export function markFurigana(marked: string): string {
  const { t } = tokenize(marked);
  return t.map(([s, , r]) => (/[一-龯々]/.test(s) && r && r !== s ? alignFurigana(s, r).map((g) => (g.rt ? `{${g.text}|${g.rt}}` : g.text)).join('') : s)).join('');
}

const DAY: Record<string, string> = { 月: 'げつ', 火: 'か', 水: 'すい', 木: 'もく', 金: 'きん', 土: 'ど', 日: 'にち' };
const DATE: Record<number, string> = { 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
/** counters after which 一 becomes いっ (and は-row sounds become ぱ-row) */
const COUNTER_GEM = new Set(['週間', '週', '冊', '曲', '回', '階', '個', '杯', '本', '分', '歳', '足', '軒', '匹', '着', '通', '泊', '点', '辺', '頭', '歩', '品', '切れ']);
const isNum = (s?: string) => !!s && /^[0-9０-９]+$/.test(s);
const num = (s: string) => Number(s.replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10)));
const BOUND = new Set([undefined, '・', '～', '〜', '（', '）', '(', ')', '、', ' ', '　', '/']);

/**
 * Readings kuromoji gets wrong around numbers and in timetables: 4月 (がつ), 3日 (みっか), 10分 (ぷん),
 * 2本 (ほん), 一人/二人 (ひとり/ふたり), 何時 (なんじ), weekday abbreviations 月・火 / （土）, and 行って read as
 * おこなって. Words in `keep` (the text gave their reading) are left as they are.
 */
export function fixReadings(t: Token[], keep = new Set<string>()): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < t.length; i++) {
    const tk = t[i], prev = out[out.length - 1], next = t[i + 1];
    const [s] = tk;
    if (keep.has(s) || (prev && keep.has(prev[0]))) { out.push(tk); continue; }
    if (s === '何時' && tk[2] === 'いつ') tk[2] = 'なんじ';
    else if (s === '行っ' && tk[2] === 'おこなっ') tk[2] = 'いっ';
    else if (s === '来る' && tk[2] === 'きたる') tk[2] = 'くる';
    else if (s === '間' && tk[2] === 'ま') tk[2] = 'あいだ';
    else if (s === '後' && tk[2] === 'のち') tk[2] = 'あと';
    else if (s === '日本人' && tk[2] === 'にっぽんじん') tk[2] = 'にほんじん';
    else if (s === '一' && tk[2] === 'いち' && next && COUNTER_GEM.has(next[0])) {
      // 一週間 いっしゅうかん, 一冊 いっさつ, 一本 いっぽん, 一辺 いっぺん
      tk[2] = 'いっ';
      next[2] = next[2].replace(/^[はひふへほ]/, (c) => 'ぱぴぷぺぽ'['はひふへほ'.indexOf(c)]);
    }
    else if (s === '正しく' && tk[2] === 'まさしく') tk[2] = 'ただしく';
    else if (s === '人' && (prev?.[0] === '一' || prev?.[0] === '二' || (isNum(prev?.[0]) && num(prev[0]) <= 2))) {
      const one = prev[0] === '一' || (isNum(prev[0]) && num(prev[0]) === 1);
      out[out.length - 1] = [prev[0] + s, prev[0] + s, one ? 'ひとり' : 'ふたり', 'n'];
      continue;
    } else if (isNum(prev?.[0])) {
      const n = num(prev[0]), last = n % 10;
      if (s === '月') tk[2] = 'がつ';
      else if (s === '日') {
        const reading = n === 1 ? (out[out.length - 2]?.[0] === '月' ? 'ついたち' : 'いちにち') : DATE[n];
        if (reading) { out[out.length - 1] = [prev[0] + s, prev[0] + s, reading, 'n']; continue; }
        tk[2] = 'にち';
      } else if (s === '分') tk[2] = [1, 3, 4, 6, 8, 0].includes(last) ? 'ぷん' : 'ふん';
      else if (s === '本') tk[2] = [1, 6, 8, 0].includes(last) ? 'ぽん' : last === 3 ? 'ぼん' : 'ほん';
    } else if (DAY[s] && BOUND.has(prev?.[0]) && BOUND.has(next?.[0])) tk[2] = DAY[s];
    out.push(tk);
  }
  return out;
}
