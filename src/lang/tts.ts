import { getSettings } from '../lib/settings';
import { db } from '../db/db';
import { builtInClip } from './audioPacks';
import { textKey, wordKey, wordSpeech } from './audioKey';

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

// One audio element plays every clip. iPhones only let a page play sound from an element that first played
// during a tap, so it's unlocked with a moment of silence on the first tap or key press.
let player: HTMLAudioElement | null = null;
function getPlayer(): HTMLAudioElement { return (player ??= new Audio()); }
if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    const a = getPlayer();
    if (clip) return; // already playing something
    try {
      a.muted = true;
      a.src = SILENCE;
      void a.play().then(() => { if (!clip) a.pause(); }, () => {}).finally(() => { a.muted = false; });
    } catch { /* no audio */ }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}
/** 0.05 s of silence as a WAV data URL. */
const SILENCE = (() => {
  const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const str = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = ''; b.forEach((x) => { bin += String.fromCharCode(x); });
  return `data:audio/wav;base64,${typeof btoa === 'function' ? btoa(bin) : ''}`;
})();

// Told once per session when something has to be spoken by the browser and it has no Japanese voice.
type NoVoiceListener = () => void;
const noVoiceListeners = new Set<NoVoiceListener>();
let noVoiceTold = false;
export function onNoVoice(f: NoVoiceListener): () => void { noVoiceListeners.add(f); return () => noVoiceListeners.delete(f); }
function checkVoice() {
  if (noVoiceTold) return;
  const all = tts?.getVoices() ?? [];
  // no engine at all, or the voice list has loaded and none of it is Japanese
  if (!tts || (all.length > 0 && !all.some((v) => v.lang.toLowerCase().startsWith('ja')))) {
    noVoiceTold = true;
    noVoiceListeners.forEach((f) => f());
  }
}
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
  // detach before freeing it, or a clip still loading reports a missing file
  clip.a.removeAttribute('src');
  clip.a.load();
  URL.revokeObjectURL(clip.url);
  clip = null;
}

export function stopAudio() { gen++; haltSpeech(); haltClip(); }

/** Plays a recorded clip. True when it played, or when something newer took over meanwhile (nothing more to do). */
async function playClip(blob: Blob, my: number, rate?: number): Promise<boolean> {
  if (my !== gen) return true;
  const a = getPlayer();
  haltClip();
  const url = URL.createObjectURL(blob);
  clip = { a, url };
  a.muted = false;
  a.src = url;
  a.defaultPlaybackRate = a.playbackRate = rate ?? getSettings().ttsRate;
  a.onended = () => { if (clip?.url === url) haltClip(); };
  const r = await a.play().then(() => 'ok', (e: unknown) => ((e as { name?: string })?.name === 'NotAllowedError' ? 'blocked' : 'failed'));
  if (r === 'ok' || my !== gen) return true;
  if (clip?.url === url) haltClip();
  // blocked until the first tap or key press: the browser voice would be blocked too, so don't try it (or claim it's missing)
  return r === 'blocked';
}

/** Speaks Japanese text: the built-in recording when there is one, otherwise the browser's voice. */
export function speak(text: string, rate?: number): Promise<void> {
  stopAudio();
  const my = gen;
  return (async () => {
    const blob = await builtInClip(textKey(text));
    if (my !== gen) return;
    if (blob && await playClip(blob, my, rate)) return;
    return say(text, rate, my);
  })();
}

/** Speaks `text` unless something newer has started (gen changed). Retries a swallowed or failed
 *  utterance up to twice, the last time with a voice on the device. Always resolves. */
function say(text: string, rate: number | undefined, my: number): Promise<void> {
  const engine = tts;
  checkVoice();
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

async function ankiClip(written: string, reading: string): Promise<Blob | undefined> {
  try {
    return (await db.media.get(`word:${written}|${reading}`))?.blob ?? (await db.media.get(`word:${reading}|${reading}`))?.blob;
  } catch { return undefined; }
}

/** Plays a word: your imported (Anki) audio first, then the built-in recording, then the browser's voice. */
export async function playWord(written: string, reading: string): Promise<void> {
  stopAudio();
  const my = gen;
  const anki = await ankiClip(written, reading);
  if (my !== gen) return; // a newer play (or a stop) came in while looking it up
  if (anki && await playClip(anki, my)) return;
  const rec = await builtInClip(wordKey(written, reading));
  if (my !== gen) return;
  if (rec && await playClip(rec, my)) return;
  return say(wordSpeech(written, reading), undefined, my);
}
