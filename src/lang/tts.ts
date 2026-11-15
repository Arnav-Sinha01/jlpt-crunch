import { getSettings } from '../lib/settings';
import { db } from '../db/db';

let voices: SpeechSynthesisVoice[] = [];
function refresh() { voices = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ja')) : []; }
if (typeof speechSynthesis !== 'undefined') { refresh(); speechSynthesis.addEventListener?.('voiceschanged', refresh); }

export function japaneseVoices(): SpeechSynthesisVoice[] { refresh(); return voices; }

function pickVoice(): SpeechSynthesisVoice | undefined {
  const want = getSettings().ttsVoice;
  if (want) { const v = voices.find((x) => x.voiceURI === want); if (v) return v; }
  // prefer natural/neural voices
  return voices.find((v) => /natural|neural|nanami|keita/i.test(v.name)) ?? voices.find((v) => /google/i.test(v.name)) ?? voices[0];
}

let current: HTMLAudioElement | null = null;

export function stopAudio() {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  current?.pause();
  current = null;
}

export function speak(text: string, rate?: number): Promise<void> {
  stopAudio();
  if (typeof speechSynthesis === 'undefined') return Promise.resolve();
  refresh();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = rate ?? getSettings().ttsRate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

/** Plays a word: imported (Anki) audio first, then pre-generated audio, then TTS. */
export async function playWord(written: string, reading: string): Promise<void> {
  stopAudio();
  const rec = await db.media.get(`word:${written}|${reading}`) ?? await db.media.get(`word:${reading}|${reading}`);
  if (rec) {
    const url = URL.createObjectURL(rec.blob);
    const a = new Audio(url);
    current = a;
    a.playbackRate = getSettings().ttsRate;
    await a.play().catch(() => speak(reading));
    a.onended = () => URL.revokeObjectURL(url);
    return;
  }
  // multi-character written forms give TTS better pitch; single kanji are ambiguous so use the reading
  const w = written.replace(/[～〜]|\(.*?\)/g, '');
  return speak(w.length >= 2 && !/[;；]/.test(w) ? w : reading || w);
}
