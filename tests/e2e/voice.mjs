// Built-in recordings: sound works in a browser with no Japanese voice (like Aloha on a PC without the Japanese
// speech pack), recordings can be saved for offline, and the app says so when something can't be spoken.
// Usage: node tests/e2e/voice.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
await ctx.addInitScript(() => {
  // a speech engine with English voices only
  const spoken = [];
  const eng = {
    speaking: false, pending: false, paused: false,
    getVoices: () => [{ lang: 'en-US', name: 'Microsoft Zira', localService: true, voiceURI: 'zira', default: true }],
    addEventListener() {}, removeEventListener() {}, resume() {}, cancel() {},
    speak(u) { spoken.push(u.text); setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 50); }, 10); },
  };
  Object.defineProperty(window, 'speechSynthesis', { value: eng, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  window.__spoken = spoken;
  // every clip the app plays, and whether the browser could decode and play it
  const played = [];
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const rec = { src: this.src.slice(0, 5), ok: null, muted: this.muted };
    played.push(rec);
    return orig.call(this).then(() => { rec.ok = true; }, (e) => { rec.ok = String(e?.name ?? e); throw e; });
  };
  window.__played = played;
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
let offline = false;
page.on('console', (m) => { if (m.type() === 'error' && !offline) errors.push('console: ' + m.text()); });
const pre = mobile ? 'm-' : '';
const shot = async (name, full = false) => { await page.waitForTimeout(250); await page.screenshot({ path: `${out}/${pre}v${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
const clipsOk = () => page.evaluate(() => window.__played.filter((p) => p.src === 'blob:' && p.ok === true && !p.muted).length);
const spoken = () => page.evaluate(() => window.__spoken.length);
const notice = () => page.getByText('This browser has no Japanese voice.').count();
const res = {};

// a word page: "listen" plays the recording, not the (English) browser voice
await go('/vocab/v5-0001');
let c0 = await clipsOk(), s0 = await spoken();
await page.getByRole('button', { name: 'Play audio' }).first().click(); await page.waitForTimeout(1500);
res.wordClip = (await clipsOk()) - c0; res.wordTts = (await spoken()) - s0;
// its example sentence too
c0 = await clipsOk(); s0 = await spoken();
const sentBtn = page.getByRole('button', { name: 'Play audio' }).nth(1);
if (await sentBtn.count()) { await sentBtn.click(); await page.waitForTimeout(1500); res.sentenceClip = (await clipsOk()) - c0; res.sentenceTts = (await spoken()) - s0; }
res.noticeAfterRecorded = await notice();

// kana listening drill: plays on its own, R and Play again replay
await go('/kana?tab=listen');
c0 = await clipsOk();
await page.keyboard.press('r'); await page.waitForTimeout(900);
await page.getByRole('button', { name: /Play again/ }).click(); await page.waitForTimeout(900);
res.kanaClips = (await clipsOk()) - c0;

// a quiz listening question
await go('/quiz/play?src=vocab&l=5&mode=listen&n=3');
await page.waitForTimeout(800);
res.quizListenClip = (await clipsOk()) > 0;

// Settings: the sample sentence and the built-in voice row
await go('/settings');
c0 = await clipsOk();
await page.getByRole('button', { name: /Play sample sentence/ }).click(); await page.waitForTimeout(2500);
res.sampleClip = (await clipsOk()) - c0;
res.voiceRow = (await page.getByText(/Words and kana:/).textContent())?.trim();
await page.getByRole('button', { name: 'Save for offline' }).first().click();
for (let k = 0; k < 120 && !(await page.getByText(/Words and kana: saved for offline/).count()); k++) await page.waitForTimeout(500);
res.wordsSaved = (await page.getByText(/Words and kana: saved for offline/).count()) > 0;
await shot('01-settings', true);

// offline: a word plays from the saved recordings
await ctx.setOffline(true); offline = true;
await page.goto(base + '/vocab/v4-0100', { waitUntil: 'domcontentloaded' }).catch(() => {});
await page.waitForTimeout(1500);
c0 = await clipsOk(); s0 = await spoken();
await page.getByRole('button', { name: 'Play audio' }).first().click().catch(() => {}); await page.waitForTimeout(1500);
res.offlineWordClip = (await clipsOk()) - c0; res.offlineWordTts = (await spoken()) - s0;
await ctx.setOffline(false); await page.waitForTimeout(300); offline = false;

// something that isn't recorded (a conjugated form) falls back to the browser voice, and the notice explains the silence
await go('/practice/conjugation');
const idk = page.getByRole('button', { name: "I don't know" });
if (await idk.count()) await idk.click();
else await page.locator('div.grid button.jp').first().click();
await page.waitForTimeout(600);
s0 = await spoken();
const ab = page.getByRole('button', { name: 'Play audio' }).first();
if (await ab.count()) { await ab.click(); await page.waitForTimeout(1200); }
res.conjTts = (await spoken()) - s0;
res.noticeShown = await notice();
await shot('02-notice');

res.decodeFailures = await page.evaluate(() => window.__played.filter((p) => p.src === 'blob:' && p.ok !== true && p.ok !== null && p.ok !== 'AbortError').map((p) => p.ok));
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
