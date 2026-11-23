import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KANA } from '../data/kana';
import { textKey } from './audioKey';

// public/data/audio-index.json, as the app reads it (audioPacks.ts): key → [pack, offset, length]
const j = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', 'audio-index.json'), 'utf8')) as {
  packs: { f: string; e: string }[];
  alias: Record<string, string>;
};
const at = new Map<string, string>();
j.packs.forEach((p) => {
  let off = 0;
  for (const e of p.e.split(',')) {
    const [keys, n] = e.split(':');
    for (const k of keys.split('|')) at.set(k, `${p.f}@${off}+${n}`);
    off += Number(n);
  }
});
for (const [k, to] of Object.entries(j.alias)) { const l = at.get(to); if (l) at.set(k, l); }

const hira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const kanaSet = new Set(KANA.map((k) => k.ch));

describe('built-in kana recordings', () => {
  it('every kana has one', () => {
    expect(KANA.filter((k) => !at.has(textKey(k.ch))).map((k) => k.ch)).toEqual([]);
  });

  it('a katakana plays the same recording as its hiragana twin', () => {
    // read on its own, a katakana can be misread by the voice (デ as the letter D, ダ as "pe")
    const twins = KANA.filter((k) => k.ch !== hira(k.ch) && kanaSet.has(hira(k.ch)));
    expect(twins.length).toBeGreaterThan(100);
    expect(twins.filter((k) => at.get(textKey(k.ch)) !== at.get(textKey(hira(k.ch)))).map((k) => k.ch)).toEqual([]);
  });
});
