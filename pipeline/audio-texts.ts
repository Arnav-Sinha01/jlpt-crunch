/**
 * Lists every sound the app can play from built-in recordings: each word (as playWord is called), each kana,
 * the kana-rule examples, and every example sentence in the data files. Writes pipeline/.cache/audio-texts.json,
 * which build-audio.py records and pack-audio.ts bundles.
 *
 * Usage: npm run build-audio (runs all three steps)
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { KANA, KANA_RULES } from '../src/data/kana';
import { textKey, wordKey, wordSpeech, cleanWritten } from '../src/lang/audioKey';
import { SAMPLE_SENTENCE } from '../src/lang/sample';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'public', 'data');
const CACHE = path.join(ROOT, 'pipeline', '.cache');
const VOICE = 'ja-JP-NanamiNeural';

type Kind = 'w' | 'k' | 's';
interface Item { h: string; clip: string; text: string; kind: Kind }
const items: Item[] = [];
const seen = new Set<string>();
const clipId = (text: string) => createHash('sha1').update(`${VOICE}|${text}`).digest('hex').slice(0, 16);
// A bare い makes the voice add a hiss and a squeak after the vowel; said as a short sentence it is one clean "i".
// (Every other lone kana was checked and records cleanly.) This also covers words said by reading い: 胃, 異, 意.
const SAY: Record<string, string> = { い: 'い。', イ: 'イ。' };
function add(h: string, text: string, kind: Kind) {
  text = text.trim();
  if (!text || seen.has(h) || !/[぀-ヿ一-鿿]/.test(text)) return;
  text = SAY[text] ?? text;
  seen.add(h);
  items.push({ h, clip: clipId(text), text, kind });
}

// ---- which kanji spellings read only one way (JMdict common): those are said as written, the rest by reading
type JWord = { kanji: { text: string }[]; kana: { text: string; appliesToKanji: string[] }[] };
const jm = JSON.parse(fs.readFileSync(path.join(CACHE, 'jmdict-eng-common.json'), 'utf8')) as { words: JWord[] };
const readingsOf = new Map<string, Set<string>>();
for (const w of jm.words) for (const k of w.kanji) {
  const s = readingsOf.get(k.text) ?? readingsOf.set(k.text, new Set()).get(k.text)!;
  for (const r of w.kana) if (r.appliesToKanji.includes('*') || r.appliesToKanji.includes(k.text)) s.add(r.text);
}
const hasKanji = (s: string) => /[一-鿿々]/.test(s);
let byReading = 0;

// ---- words (the lists, then the optional extras)
for (const f of ['vocab.json', 'vocab-extra.json']) {
  const p = path.join(DATA, f);
  if (!fs.existsSync(p)) continue;
  for (const v of JSON.parse(fs.readFileSync(p, 'utf8')) as { w: string; r: string }[]) {
    const w = cleanWritten(v.w);
    const rs = readingsOf.get(w);
    const unique = !hasKanji(w) || (!!rs && rs.size === 1 && rs.has(v.r));
    if (!unique) byReading++;
    add(wordKey(v.w, v.r), wordSpeech(v.w, v.r, unique), 'w');
  }
}

// ---- kana, and the kana-rule examples (the page says the part after →)
// A katakana on its own is often misread (デ as the letter D, ダ with the wrong vowel), so each one with a hiragana twin
// is said as that hiragana: the sound is the same. Extended ones (ティ, ファ, ヴ…) have no twin and are said as written.
const HIRA = new Set(KANA.map((k) => k.ch));
const twin = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
for (const k of KANA) add(textKey(k.ch), HIRA.has(twin(k.ch)) ? twin(k.ch) : k.ch, 'k');
for (const r of KANA_RULES) for (const [jp] of r.examples) { const t = jp.split(/[→/]/).pop()!.trim(); add(textKey(t), t, 'k'); }

// ---- every example sentence ({ j, e } objects in any data file)
const walk = (o: unknown): void => {
  if (Array.isArray(o)) { o.forEach(walk); return; }
  if (!o || typeof o !== 'object') return;
  const r = o as Record<string, unknown>;
  if (typeof r.j === 'string' && typeof r.e === 'string') add(textKey(r.j), r.j, 's');
  Object.values(r).forEach(walk);
};
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.json') && x !== 'audio-index.json').sort()) walk(JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')));
add(textKey(SAMPLE_SENTENCE), SAMPLE_SENTENCE, 's');

fs.writeFileSync(path.join(CACHE, 'audio-texts.json'), JSON.stringify({ voice: VOICE, items }));
const by = (k: Kind) => items.filter((i) => i.kind === k).length;
console.log(`${items.length} sounds (${by('w')} words, ${by('k')} kana, ${by('s')} sentences), ${new Set(items.map((i) => i.clip)).size} distinct clips; ${byReading} words said by reading`);
