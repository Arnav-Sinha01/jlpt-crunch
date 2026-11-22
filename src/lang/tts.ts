import { getSettings } from '../lib/settings';
import { db } from '../db/db';

const tts: SpeechSynthesis | undefined = typeof speechSynthesis !== 'undefined' ? speechSynthesis : undefined;
let voices: SpeechSynthesisVoice[] = [];
function refresh() { voices = tts ? tts.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ja')) : []; }
if (tts) { refresh(); tts.addEventListener?.('voiceschanged', refresh); }

export function japaneseVoices(): SpeechSynthesisVoice[] { refresh(); return voices; }

function pickVoice(): SpeechSynthesisVoice | undefined {
  const want = getSettings().ttsVoice;
  if (want) { const v = voices.find((x) => x.voiceURI === want); if (v) return v; }
  // prefer natural/neural voices
  return voices.find((v) => /natural|neural|nanami|keita/i.test(v.name)) ?? voices.find((v) => /google/i.test(v.name)) ?? voices[0];
}
/** A Japanese voice that runs on the device: network voices fail now and then (and always offline). */
const deviceVoice = () => voices.find((v) => v.localService);

// Every play or stop bumps `gen`. Anything still loading or waiting checks it before it makes a sound,
// so a quick second tap is never cut off, or doubled, by the first one finishing late.
let gen = 0;
let clip: { a: HTMLAudioElement; url: string } | null = null;
let lastCancel = 0;
// Chrome can garbage-collect an utterance while it speaks, which silently drops it; keep a reference.
const holding = new Set<SpeechSynthesisUtterance>();
/** Chrome, Edge and Android drop (or instantly "finish") an utterance queued right after cancel(): give the engine a beat. */
const SETTLE = 150;

function haltSpeech() {
  if (!tts) return;
  if (tts.speaking || tts.pending || tts.paused) { tts.cancel(); lastCancel = Date.now(); }
}
function haltClip() {
  if (!clip) return;
  clip.a.onended = null;
  clip.a.pause();
  URL.revokeObjectURL(clip.url);
  clip = null;
}

export function stopAudio() { gen++; haltSpeech(); haltClip(); }

export function speak(text: string, rate?: number): Promise<void> {
  stopAudio();
  return say(text, rate, gen);
}

/** Speaks `text` unless something newer has started (gen changed). Retries a swallowed or failed
 *  utterance up to twice, the last time with a voice on the device. Always resolves. */
function say(text: string, rate: number | undefined, my: number): Promise<void> {
  const engine = tts;
  if (!engine || !text.trim()) return Promise.resolve();
  refresh();
  return new Promise((resolve) => {
    let tries = 0, done = false;
    let watch: ReturnType<typeof setTimeout> | undefined;
    let active: SpeechSynthesisUtterance | null = null;
    const finish = () => {
      if (done) return;
      done = true; active = null;
      clearTimeout(watch); clearTimeout(cap);
      resolve();
    };
    // never leave a caller waiting, whatever the engine does
    const cap = setTimeout(finish, 5000 + text.length * 500);
    const retry = () => {
      if (done) return;
      active = null; clearTimeout(watch);
      if (my !== gen || ++tries > 2) return finish();
      haltSpeech();
      setTimeout(attempt, SETTLE);
    };
    const attempt = () => {
      if (done) return;
      if (my !== gen) return finish();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      const v = tries >= 2 ? deviceVoice() ?? pickVoice() : pickVoice();
      if (v) u.voice = v;
      u.rate = rate ?? getSettings().ttsRate;
      let started = false;
      const t0 = Date.now();
      u.onstart = () => { started = true; };
      u.onend = () => {
        holding.delete(u);
        if (u !== active) return;
        // "finished" before it ever started = dropped by the engine
        if (!started && Date.now() - t0 < 250) retry(); else finish();
      };
      u.onerror = () => { holding.delete(u); if (u === active) retry(); };
      active = u;
      holding.add(u);
      if (engine.paused) engine.resume();
      engine.speak(u);
      // swallowed without a sound: it never started and the engine sits idle
      watch = setTimeout(() => { if (u === active && !started && !engine.speaking && !engine.pending) { holding.delete(u); retry(); } }, 1500);
    };
    const wait = lastCancel + SETTLE - Date.now();
    if (wait > 0) setTimeout(attempt, wait); else attempt();
  });
}

async function wordClip(written: string, reading: string): Promise<Blob | undefined> {
  try {
    return (await db.media.get(`word:${written}|${reading}`))?.blob ?? (await db.media.get(`word:${reading}|${reading}`))?.blob;
  } catch { return undefined; }
}

/** Plays a word: imported (Anki) audio first, then TTS. */
export async function playWord(written: string, reading: string): Promise<void> {
  stopAudio();
  const my = gen;
  const blob = await wordClip(written, reading);
  if (my !== gen) return; // a newer play (or a stop) came in while the clip was being looked up
  // multi-character written forms give TTS better pitch; single kanji are ambiguous so use the reading
  const w = written.replace(/[～〜]|\(.*?\)/g, '');
  const text = w.length >= 2 && !/[;；]/.test(w) ? w : reading || w;
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.playbackRate = getSettings().ttsRate;
    clip = { a, url };
    a.onended = () => { if (clip?.a === a) haltClip(); };
    const ok = await a.play().then(() => true, () => false);
    // a rejected play() because a newer sound stopped this one is not a failure: stay quiet
    if (ok || my !== gen) return;
    haltClip();
    return say(reading || text, undefined, my);
  }
  return say(text, undefined, my);
}
