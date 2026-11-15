/**
 * Hand-written 聴解 scripts. Everything is original; audio is generated with edge-tts by
 * pipeline/build-listening-audio.py.
 *
 * Speakers: F / M are the main woman and man, F2 / M2 a second woman / man. The narrator (situation and
 * question) is implicit. Write {漢字|よみ} for any word whose reading could be misread: the voice reads
 * the よみ and the transcript shows the kanji with that reading.
 *
 * Kinds and how they are played (as in the real test):
 *  kadai   課題理解    narrator setup + question → dialogue → question again. 4 printed options.
 *  point   ポイント理解  narrator setup + question → pause to read options → dialogue → question again. 4 printed options.
 *  gaiyo   概要理解    (N3 only) narrator setup → talk → question → 4 options read aloud, not printed.
 *  hatsuwa 発話表現    narrator describes a picture and asks 何と言いますか → 3 spoken options (the person in the picture).
 *  sokuji  即時応答    one short line → 3 spoken responses.
 */
export type Spk = 'F' | 'M' | 'F2' | 'M2';
export type Line = [Spk, string];
export type ListenKind = 'kadai' | 'point' | 'gaiyo' | 'hatsuwa' | 'sokuji';

export interface ListenSrc {
  /** n5-k01: level, k/p/g/h/s (kadai/point/gaiyo/hatsuwa/sokuji), two digits */
  id: string;
  /** narrator's situation sentence(s). Empty for sokuji. */
  setup: string;
  /** narrator's question. For hatsuwa it ends in 何と言いますか. Empty for sokuji. */
  q: string;
  /** the dialogue or talk. For hatsuwa: empty. For sokuji: exactly one line. */
  lines: Line[];
  /** options, correct one FIRST (the build shuffles them). 4 for kadai/point/gaiyo, 3 for hatsuwa/sokuji. */
  o: string[];
  /** English: why the answer is right and what the traps were */
  why: string;
  /** English translation of the script */
  en: string;
  /** hatsuwa: what the picture shows, in English (the app has no illustrations) */
  scene?: string;
  /** hatsuwa / sokuji: who speaks the options (defaults: hatsuwa F, sokuji the other gender to lines[0]) */
  oSpk?: Spk;
}
