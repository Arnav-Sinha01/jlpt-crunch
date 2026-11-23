/**
 * Romaji for kana words, built on the app's own kana table (data/kana.ts), so loanword sounds come out right:
 * パーティー → pātī, ディズニー → dizunī, フォーク → fōku (a generic converter gives "paateii", "deizunii", "fuooku").
 */
import { KANA } from '../data/kana';

const SMALL: Record<string, string> = { ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o', ャ: 'ya', ュ: 'yu', ョ: 'yo', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo' };
const MACRON: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };

let table: Map<string, string[]> | null = null;
function alts(ch: string): string[] | undefined {
  if (!table) {
    table = new Map();
    for (const k of KANA) table.set(k.ch, k.romaji);
    for (const [c, r] of Object.entries(SMALL)) if (!table.has(c)) table.set(c, [r]);
  }
  return table.get(ch);
}

type Seg = { k: 'kana'; alts: string[] } | { k: 'sokuon' } | { k: 'long' } | { k: 'n' } | { k: 'sep' } | { k: 'raw'; ch: string };

function segments(word: string): Seg[] {
  const out: Seg[] = [];
  const cs = [...word];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (c === 'っ' || c === 'ッ') { out.push({ k: 'sokuon' }); continue; }
    if (c === 'ー') { out.push({ k: 'long' }); continue; }
    if (c === 'ん' || c === 'ン') { out.push({ k: 'n' }); continue; }
    if (c === '・' || c === ' ' || c === '　') { out.push({ k: 'sep' }); continue; }
    const two = i + 1 < cs.length ? alts(c + cs[i + 1]) : undefined;
    if (two) { out.push({ k: 'kana', alts: two }); i++; continue; }
    const one = alts(c);
    out.push(one ? { k: 'kana', alts: one } : { k: 'raw', ch: c });
  }
  return out;
}

const doubled = (r: string) => (r.startsWith('ch') ? 't' + r : /^[aeiou]/.test(r) ? r : r[0] + r);

/** Hepburn romaji with macrons for ー: コーヒー → kōhī, ベッド → beddo, ホンヤ → hon'ya. */
export function kanaToRomaji(word: string): string {
  const seg = segments(word);
  let s = '';
  seg.forEach((g, i) => {
    const nx = seg[i + 1];
    if (g.k === 'kana') s += g.alts[0];
    else if (g.k === 'sokuon') s += nx?.k === 'kana' ? doubled(nx.alts[0]).slice(0, -nx.alts[0].length) : '';
    else if (g.k === 'long') s = /[aeiou]$/.test(s) ? s.slice(0, -1) + MACRON[s.slice(-1)] : s + '-';
    else if (g.k === 'n') s += nx?.k === 'kana' && /^[aeiouy]/.test(nx.alts[0]) ? "n'" : 'n';
    else if (g.k === 'sep') s += ' ';
    else s += g.ch;
  });
  return s;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whether typed romaji reads the word. ー can be typed as the doubled vowel, a hyphen or a macron
 * (koohii / ko-hi- / kōhī), and the usual alternatives are fine (ji/zi, thi for ティ).
 */
export function romajiMatches(word: string, typed: string): boolean {
  const t = typed.trim().toLowerCase().normalize('NFC')
    .replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu').replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'oo')
    .replace(/ー/g, '-').replace(/[\s'’・]/g, '');
  if (!t) return false;
  const seg = segments(word);
  let re = '';
  seg.forEach((g, i) => {
    const prev = seg[i - 1], nx = seg[i + 1];
    if (g.k === 'kana') {
      if (prev?.k === 'sokuon') re += `(?:${g.alts.map((a) => esc(doubled(a))).join('|')}${g.alts.some((a) => a.startsWith('ch')) ? '|' + g.alts.filter((a) => a.startsWith('ch')).map((a) => 'c' + esc(a)).join('|') : ''})`;
      else re += `(?:${g.alts.map(esc).join('|')})`;
    } else if (g.k === 'sokuon') { if (nx?.k !== 'kana') re += '(?:xtsu|ltu)?'; }
    else if (g.k === 'long') {
      const v = prev?.k === 'kana' ? prev.alts[0].slice(-1) : '';
      re += /[aeiou]/.test(v) ? `(?:-|${v})` : '-?';
    } else if (g.k === 'n') re += "(?:nn|n)";
    else if (g.k === 'sep') re += '-?';
    else re += esc(g.ch.toLowerCase());
  });
  return new RegExp(`^${re}$`).test(t);
}
