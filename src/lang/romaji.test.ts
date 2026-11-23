import { describe, expect, it } from 'vitest';
import { kanaToRomaji, romajiMatches } from './romaji';

describe('kanaToRomaji', () => {
  it('reads loanword sounds and long vowels the Hepburn way', () => {
    const want: Record<string, string> = {
      'コーヒー': 'kōhī', 'パーティー': 'pātī', 'ディズニー': 'dizunī', 'フォーク': 'fōku', 'ヴァイオリン': 'vaiorin',
      'ウィンドウ': 'windou', 'シャワー': 'shawā', 'チェック': 'chekku', 'ベッド': 'beddo', 'マッチ': 'matchi',
      'ボールペン': 'bōrupen', 'ホテル': 'hoteru', 'ポスト': 'posuto', 'エレベーター': 'erebētā', 'デュエット': 'dyuetto',
      'ほん': 'hon', 'ほんや': "hon'ya", 'きっぷ': 'kippu', 'がっこう': 'gakkou', 'ジュース': 'jūsu',
    };
    for (const [k, r] of Object.entries(want)) expect(kanaToRomaji(k), k).toBe(r);
  });
  it('keeps は-row sounds apart: ho, bo, po', () => {
    expect(['ホ', 'ボ', 'ポ', 'ほ', 'ぼ', 'ぽ'].map(kanaToRomaji)).toEqual(['ho', 'bo', 'po', 'ho', 'bo', 'po']);
  });
});

describe('romajiMatches', () => {
  it('accepts the ways people type ー and loanword sounds', () => {
    for (const [w, ok] of [
      ['コーヒー', ['koohii', 'ko-hi-', 'kōhī', 'KOOHII']], ['パーティー', ['paatii', 'pa-ti-', 'pa-thi-', 'pātī']],
      ['ディズニー', ['dizunii', 'dhizuni-']], ['ベッド', ['beddo']], ['マッチ', ['matchi', 'macchi']], ['ほんや', ["hon'ya", 'honnya']],
      ['ジュース', ['juusu', 'zyu-su'.replace('zyu', 'ju')]],
    ] as [string, string[]][]) for (const t of ok) expect(romajiMatches(w, t), `${w} ← ${t}`).toBe(true);
  });
  it('rejects real misreadings', () => {
    for (const [w, bad] of [
      ['コーヒー', ['kohi', 'koohi']], ['パーティー', ['paachii', 'paatei']], ['ベッド', ['bedo']], ['ボールペン', ['hoorupen', 'poorupen']],
      ['ホテル', ['boteru']], ['ポスト', ['bosuto']],
    ] as [string, string[]][]) for (const t of bad) expect(romajiMatches(w, t), `${w} ← ${t}`).toBe(false);
  });
});
