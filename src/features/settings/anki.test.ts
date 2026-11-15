/// <reference types="node" />
import zlib from 'node:zlib';
import { zipSync } from 'fflate';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { matchNotes, parseMediaList, readMediaFiles, readPackage, type WordRef } from './anki';

let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await initSqlJs(); });

const US = '\x1f';
const NOTES = [
  // Kaishi-style: word, reading, furigana, word audio, sentence, sentence audio
  ['食べる', 'たべる', '食[た]べる', '[sound:taberu.mp3]', 'パンを食べる。', '[sound:s1.mp3]'],
  ['日本語', 'にほんご', '日本[にほん]語[ご]', '[sound:nihongo.mp3]', '', ''],
  ['たばこ', 'たばこ', 'たばこ', '[sound:tabako.mp3]', '', ''],
  ['橋', 'はし', '橋[はし]', '', '', '[sound:only-sentence.mp3]'],
  ['犬', 'いぬ', '犬[いぬ]', '[sound:inu.mp3]', '', ''],
];
const FIELDS = ['Word', 'Word Reading', 'Word Furigana', 'Word Audio', 'Sentence', 'Sentence Audio'];
const VOCAB: WordRef[] = [
  { w: '食べる', r: 'たべる' }, { w: '日本語', r: 'にほんご' }, { w: '煙草', r: 'たばこ' }, { w: '橋', r: 'はし' }, { w: '箸', r: 'はし' }, { w: '猫', r: 'ねこ' },
];
const enc = new TextEncoder();
const audio = (name: string) => enc.encode(`fake audio ${name}`);
const MEDIA_FILES = ['taberu.mp3', 's1.mp3', 'nihongo.mp3', 'tabako.mp3', 'only-sentence.mp3', 'inu.mp3'];

function collection(current: boolean): Uint8Array {
  const db = new SQL.Database();
  db.run('CREATE TABLE notes (id integer primary key, mid integer, flds text)');
  if (current) {
    db.run('CREATE TABLE fields (ntid integer, ord integer, name text)');
    FIELDS.forEach((n, i) => db.run('INSERT INTO fields VALUES (?,?,?)', [1700000000001, i, n]));
    db.run('CREATE TABLE col (models text)');
    db.run("INSERT INTO col VALUES ('{}')");
  } else {
    db.run('CREATE TABLE col (models text)');
    db.run('INSERT INTO col VALUES (?)', [JSON.stringify({ 1700000000001: { flds: FIELDS.map((name, ord) => ({ name, ord })).reverse() } })]);
  }
  NOTES.forEach((n, i) => db.run('INSERT INTO notes VALUES (?,?,?)', [i + 1, 1700000000001, n.join(US)]));
  const out = db.export();
  db.close();
  return out;
}
function varint(n: number): number[] { const o: number[] = []; while (n >= 128) { o.push((n % 128) | 128); n = Math.floor(n / 128); } o.push(n); return o; }
function protoMedia(names: string[]): Uint8Array {
  const out: number[] = [];
  for (const name of names) {
    const nb = [...enc.encode(name)];
    const entry = [0x0a, ...varint(nb.length), ...nb, 0x10, ...varint(10)]; // name = 1, size = 2
    out.push(0x0a, ...varint(entry.length), ...entry);
  }
  return Uint8Array.from(out);
}
const zstd = (b: Uint8Array) => new Uint8Array(zlib.zstdCompressSync(b));

function legacyPackage(): Uint8Array {
  const files: Record<string, Uint8Array> = { 'collection.anki2': collection(false), media: enc.encode(JSON.stringify(Object.fromEntries(MEDIA_FILES.map((n, i) => [String(i), n])))) };
  MEDIA_FILES.forEach((n, i) => { files[String(i)] = audio(n); });
  return zipSync(files);
}
function currentPackage(): Uint8Array {
  // like a modern export: a dummy legacy collection plus the real zstd one
  const files: Record<string, Uint8Array> = { 'collection.anki2': new SQL.Database().export(), 'collection.anki21b': zstd(collection(true)), media: zstd(protoMedia(MEDIA_FILES)) };
  MEDIA_FILES.forEach((n, i) => { files[String(i)] = zstd(audio(n)); });
  return zipSync(files);
}

describe('Anki package reading', () => {
  for (const [name, make] of [['legacy .apkg', legacyPackage], ['current .apkg (anki21b + zstd)', currentPackage]] as const) {
    it(`${name}: notes, field names and media list`, () => {
      const bytes = make();
      const pkg = readPackage(bytes, SQL);
      expect(pkg.notes).toHaveLength(5);
      expect(pkg.notes[0].fields.map((f) => f.name)).toEqual(FIELDS);
      expect(pkg.media.get('nihongo.mp3')).toBe('2');
      const files = readMediaFiles(bytes, new Set(['2']));
      expect(new TextDecoder().decode(files['2'])).toBe('fake audio nihongo.mp3');
    });
  }
  it('rejects files that are not Anki packages', () => {
    expect(() => readPackage(enc.encode('not a zip'), SQL)).toThrow(/Anki/);
  });
  it('parses JSON and protobuf media lists', () => {
    expect([...parseMediaList(enc.encode('{"0":"a.mp3","1":"b.ogg"}'))]).toEqual([['a.mp3', '0'], ['b.ogg', '1']]);
    expect([...parseMediaList(zstd(protoMedia(['x.mp3', 'y.mp3'])))]).toEqual([['x.mp3', '0'], ['y.mp3', '1']]);
  });
});

describe('matching audio to words', () => {
  const pkg = () => readPackage(legacyPackage(), SQL);
  it('uses the word audio, not the sentence audio, keyed by the app’s spelling and reading', () => {
    const { matches, withAudio } = matchNotes(pkg().notes, VOCAB);
    expect(withAudio).toBe(4); // the 橋 note only has sentence audio
    expect(Object.fromEntries(matches.map((m) => [m.key, m.file]))).toEqual({
      'word:食べる|たべる': 'taberu.mp3',
      'word:日本語|にほんご': 'nihongo.mp3',
      'word:煙草|たばこ': 'tabako.mp3', // written in kana by the deck, in kanji by the list
    });
  });
  it('never guesses between homophones', () => {
    const notes = [{ fields: [{ name: 'Word', value: 'はし' }, { name: 'Audio', value: '[sound:hashi.mp3]' }] }];
    expect(matchNotes(notes, VOCAB).matches).toEqual([]);
  });
  it('picks the right homograph by reading', () => {
    const v: WordRef[] = [{ w: '上手', r: 'じょうず' }, { w: '上手', r: 'うわて' }];
    const notes = [{ fields: [{ name: 'Expression', value: '上手' }, { name: 'Reading', value: 'じょうず' }, { name: 'Audio', value: '[sound:jouzu.mp3]' }] }];
    expect(matchNotes(notes, v).matches).toEqual([{ key: 'word:上手|じょうず', file: 'jouzu.mp3' }]);
  });
});
