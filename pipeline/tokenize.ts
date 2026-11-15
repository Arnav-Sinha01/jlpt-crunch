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
