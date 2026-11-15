/**
 * Hand-written JLPT 文字・語彙 items that can't be generated from data. Files in this folder (except
 * _schema.ts) are named by level and type, `iikae-n3.ts`, `youhou-n4.ts`, …, and each exports `items`.
 *
 * 言い換え類義 (iikae): pick the option closest in meaning to the underlined part.
 *   N5/N4 papers underline a whole sentence and offer 4 sentences; N3 underlines a word or phrase and
 *   offers 4 words/phrases that all fit the sentence grammatically.
 *   [sentence, [correct, wrong, wrong, wrong], [English for each option, same order], word, note?]
 *   - Put the underlined part in [square brackets]. No brackets = the whole sentence is underlined.
 *   - `word` is the list word being tested (kanji form or kana form as in the vocab list).
 *
 * 用法 (youhou): pick the sentence that uses the word correctly.
 *   [word, [correct, wrong, wrong, wrong], [fix for each wrong sentence (3)], what the word means and how it's used]
 *   - Mark the word in each sentence with [square brackets], e.g. 部屋を[片付けて]ください。
 *   - Each fix says what should go there instead, e.g. "→ 掃除して: you clean a room; 片付ける is tidying".
 *
 * Options are listed correct-first; the app shuffles them. Furigana is added automatically; write
 * {漢字|よみ} only where the automatic reading could be wrong.
 */
export type Four = [string, string, string, string];
export type IkSrc = [s: string, o: Four, g: Four, w: string, x?: string];
export type YhSrc = [w: string, o: Four, f: [string, string, string], x: string];
