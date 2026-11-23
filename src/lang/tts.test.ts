import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A speech engine with the quirks real ones have: cancel() takes a moment, and anything queued
// during that moment is dropped without a sound (Chrome / Edge / Android).
type U = { text: string; voice?: { voiceURI: string }; onstart?: () => void; onend?: () => void; onerror?: (e: { error: string }) => void };
class FakeEngine {
  speaking = false; pending = false; paused = false;
  heard: string[] = [];
  voicesUsed: string[] = [];
  dropUntil = 0;
  failVoice = '';
  cur: U | null = null;
  timers: ReturnType<typeof setTimeout>[] = [];
  getVoices() { return [{ lang: 'ja-JP', name: 'Nanami Online (Natural)', localService: false, voiceURI: 'net' }, { lang: 'ja-JP', name: 'Haruka', localService: true, voiceURI: 'dev' }]; }
  addEventListener() {}
  resume() { this.paused = false; }
  cancel() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    const c = this.cur; this.cur = null;
    this.speaking = false; this.pending = false;
    this.dropUntil = Date.now() + 60;
    if (c) setTimeout(() => c.onerror?.({ error: 'interrupted' }), 0);
  }
  speak(u: U) {
    if (Date.now() < this.dropUntil) return; // swallowed
    this.pending = true;
    this.timers.push(setTimeout(() => {
      this.pending = false;
      if (u.voice?.voiceURI === this.failVoice) { u.onerror?.({ error: 'synthesis-failed' }); return; }
      this.speaking = true; this.cur = u; u.onstart?.();
      this.timers.push(setTimeout(() => { this.speaking = false; this.cur = null; this.heard.push(u.text); this.voicesUsed.push(u.voice?.voiceURI ?? ''); u.onend?.(); }, 400));
    }, 20));
  }
}

const media = new Map<string, { blob: Blob }>();
vi.mock('../db/db', () => ({ db: { media: { get: async (k: string) => media.get(k) } } }));
vi.mock('../lib/settings', () => ({ getSettings: () => ({ ttsVoice: '', ttsRate: 1 }) }));
// built-in recordings: keyed by the text / word they were recorded for
const recorded = new Map<string, Blob>();
vi.mock('./audioPacks', async () => {
  const { textKey, wordKey } = await import('./audioKey');
  return { builtInClip: async (k: string) => [...recorded].find(([t]) => (t.includes('|') ? wordKey(...(t.split('|') as [string, string])) : textKey(t)) === k)?.[1] };
});

let engine: FakeEngine;
let blockAutoplay = false;
const clips: { src: string; paused: boolean; played: boolean }[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  media.clear(); clips.length = 0; recorded.clear(); blockAutoplay = false;
  engine = new FakeEngine();
  vi.stubGlobal('speechSynthesis', engine);
  vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; lang = ''; rate = 1; voice?: unknown; constructor(t: string) { this.text = t; } });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:clip');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  // one audio element; a clip takes 100 ms to start, and pausing or changing the source before then rejects play(), like browsers do
  let n = 0;
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${++n}`);
  vi.stubGlobal('Audio', class {
    rec: { src: string; paused: boolean; played: boolean } | null = null;
    playbackRate = 1; defaultPlaybackRate = 1; muted = false; onended: (() => void) | null = null;
    set src(v: string) { if (this.rec) this.rec.paused = true; this.rec = { src: v, paused: false, played: false }; clips.push(this.rec); }
    get src() { return this.rec?.src ?? ''; }
    play() {
      const r = this.rec!;
      if (blockAutoplay) return Promise.reject(Object.assign(new Error('no tap yet'), { name: 'NotAllowedError' }));
      return new Promise<void>((res, rej) => setTimeout(() => (r.paused ? rej(new Error('AbortError')) : (r.played = true, res())), 100));
    }
    pause() { if (this.rec) this.rec.paused = true; }
    removeAttribute() { if (this.rec) this.rec.paused = true; this.rec = null; }
    load() {}
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('speech', () => {
  it('“Play again” while it is still speaking plays it again instead of going silent', async () => {
    const { speak } = await import('./tts');
    void speak('はし');
    await vi.advanceTimersByTimeAsync(100); // mid-word
    void speak('はし');
    await vi.advanceTimersByTimeAsync(2000);
    expect(engine.heard).toEqual(['はし']);
  });

  it('tapping play again and again always ends with one full play', async () => {
    const { speak } = await import('./tts');
    for (let i = 0; i < 5; i++) { void speak('き'); await vi.advanceTimersByTimeAsync(30); }
    await vi.advanceTimersByTimeAsync(3000);
    expect(engine.heard).toEqual(['き']);
  });

  it('retries an utterance the engine swallowed', async () => {
    const { speak } = await import('./tts');
    engine.dropUntil = Date.now() + 500; // e.g. still settling from another tab
    const p = speak('みず');
    await vi.advanceTimersByTimeAsync(4000);
    await p;
    expect(engine.heard).toEqual(['みず']);
  });

  it('falls back to a voice on the device when the network voice fails', async () => {
    const { speak } = await import('./tts');
    engine.failVoice = 'net';
    const p = speak('ねこ');
    await vi.advanceTimersByTimeAsync(4000);
    await p;
    expect(engine.heard).toEqual(['ねこ']);
    expect(engine.voicesUsed).toEqual(['dev']);
  });

  it('stopAudio silences anything still waiting to start', async () => {
    const { speak, stopAudio } = await import('./tts');
    void speak('あ');
    await vi.advanceTimersByTimeAsync(100);
    void speak('い'); // waits for the engine to settle…
    stopAudio(); // …and is stopped before it starts
    await vi.advanceTimersByTimeAsync(3000);
    expect(engine.heard).toEqual([]);
  });
});

describe('built-in recordings', () => {
  it('a recording blocked until the first tap stays quiet instead of reporting a missing voice', async () => {
    const { speak, onNoVoice } = await import('./tts');
    recorded.set('ほ', new Blob(['x']));
    blockAutoplay = true;
    engine.getVoices = () => [{ lang: 'en-US', name: 'Zira', localService: true, voiceURI: 'zira' }];
    let notices = 0; onNoVoice(() => notices++);
    const p = speak('ほ');
    await vi.advanceTimersByTimeAsync(3000);
    await p;
    expect(engine.heard).toEqual([]);
    expect(notices).toBe(0);
  });

  it('play a recorded word or sentence without the browser voice', async () => {
    recorded.set('学校|がっこう', new Blob(['w'])); recorded.set('はし', new Blob(['k']));
    const { playWord, speak } = await import('./tts');
    void playWord('学校', 'がっこう');
    await vi.advanceTimersByTimeAsync(500);
    void speak('はし');
    await vi.advanceTimersByTimeAsync(500);
    expect(clips.map((c) => c.played)).toEqual([true, true]);
    expect(engine.heard).toEqual([]);
  });

  it('Play again on a recording, tapped twice quickly, plays it once in full', async () => {
    recorded.set('き', new Blob(['k']));
    const { speak } = await import('./tts');
    void speak('き'); await vi.advanceTimersByTimeAsync(50);
    void speak('き'); await vi.advanceTimersByTimeAsync(500);
    expect(clips.map((c) => c.played)).toEqual([false, true]);
  });

  it('fall back to the browser voice for text that was not recorded, and say when there is no Japanese voice', async () => {
    const { speak, onNoVoice } = await import('./tts');
    let told = 0; onNoVoice(() => told++);
    void speak('食べさせられる'); await vi.advanceTimersByTimeAsync(2000);
    expect(engine.heard).toEqual(['食べさせられる']);
    expect(told).toBe(0);
    engine.getVoices = () => [{ lang: 'en-US', name: 'Zira', localService: true, voiceURI: 'zira' }];
    void speak('食べさせる'); await vi.advanceTimersByTimeAsync(4000);
    void speak('食べる'); await vi.advanceTimersByTimeAsync(4000);
    expect(told).toBe(1);
  });
});

describe('word audio from Anki imports', () => {
  it('a second tap while the clip is loading plays the clip, not TTS on top of it', async () => {
    media.set('word:橋|はし', { blob: new Blob(['x']) });
    const { playWord } = await import('./tts');
    void playWord('橋', 'はし');
    await vi.advanceTimersByTimeAsync(50); // first clip still starting
    void playWord('橋', 'はし');
    await vi.advanceTimersByTimeAsync(2000);
    expect(clips.map((c) => c.played)).toEqual([false, true]);
    expect(engine.heard).toEqual([]);
  });

  it('without a clip it speaks the word', async () => {
    const { playWord } = await import('./tts');
    void playWord('学校', 'がっこう');
    await vi.advanceTimersByTimeAsync(2000);
    expect(engine.heard).toEqual(['学校']);
  });
});
