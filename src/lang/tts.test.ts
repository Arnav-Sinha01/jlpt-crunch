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

let engine: FakeEngine;
const clips: { src: string; paused: boolean; played: boolean }[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  media.clear(); clips.length = 0;
  engine = new FakeEngine();
  vi.stubGlobal('speechSynthesis', engine);
  vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; lang = ''; rate = 1; voice?: unknown; constructor(t: string) { this.text = t; } });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:clip');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  // an audio clip that takes 100 ms to start; pausing before then rejects play(), like browsers do
  vi.stubGlobal('Audio', class {
    rec: { src: string; paused: boolean; played: boolean };
    playbackRate = 1; onended: (() => void) | null = null;
    constructor(src: string) { this.rec = { src, paused: false, played: false }; clips.push(this.rec); }
    play() { return new Promise<void>((res, rej) => setTimeout(() => (this.rec.paused ? rej(new Error('AbortError')) : (this.rec.played = true, res())), 100)); }
    pause() { this.rec.paused = true; }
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
