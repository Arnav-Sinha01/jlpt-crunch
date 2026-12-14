// Keyboard everywhere in quizzes (mouse still works), and "Play again" sound that survives quick taps.
// The page gets a fake speech engine with the real engines' flaw: an utterance queued right after cancel() is dropped.
// Usage: node tests/e2e/keyboard.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
await ctx.addInitScript(() => {
  const heard = [];
  let cur = null, timers = [], dropUntil = 0;
  const eng = {
    speaking: false, pending: false, paused: false,
    getVoices: () => [{ lang: 'ja-JP', name: 'Fake Natural', localService: true, voiceURI: 'fake', default: true }],
    addEventListener() {}, removeEventListener() {},
    resume() { this.paused = false; },
    cancel() {
      timers.forEach(clearTimeout); timers = [];
      const c = cur; cur = null; this.speaking = false; this.pending = false; dropUntil = Date.now() + 60;
      if (c) setTimeout(() => c.onerror?.({ error: 'interrupted' }), 0);
    },
    speak(u) {
      if (Date.now() < dropUntil) return; // the engine is still stopping: dropped without a sound
      this.pending = true;
      timers.push(setTimeout(() => {
        this.pending = false; this.speaking = true; cur = u; u.onstart?.();
        timers.push(setTimeout(() => { this.speaking = false; cur = null; heard.push(u.text); u.onend?.(); }, 300));
      }, 20));
    },
  };
  Object.defineProperty(window, 'speechSynthesis', { value: eng, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = ''; this.rate = 1; } };
  window.__heard = heard;
  // recorded clips count as heard once they play to the end
  window.__ended = 0;
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!this.__counted) { this.__counted = true; this.addEventListener('ended', () => { if (!this.muted && this.src.startsWith('blob:')) window.__ended++; }); }
    return orig.call(this);
  };
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const pre = mobile ? 'm-' : '';
const shot = async (name, full = false) => { await page.waitForTimeout(250); await page.screenshot({ path: `${out}/${pre}k${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
const heard = () => page.evaluate(() => window.__heard.length + window.__ended);
const key = async (k, wait = 250) => { await page.keyboard.press(k); await page.waitForTimeout(wait); };
const counter = async () => (await page.locator('text=/^\\d+\\/\\d+$/').first().textContent())?.trim();
const res = {};

// ---- kana listening drill: R twice in quick succession still plays (once, in full); mouse taps too
await go('/kana?tab=listen');
await page.waitForTimeout(600);
let h0 = await heard();
await key('r', 100); await key('r', 1200);
res.kanaRtwice = (await heard()) - h0; // 1 = heard in full once (the first one was cut off by the second)
h0 = await heard();
const again = page.getByRole('button', { name: /Play again/ });
await again.click(); await page.waitForTimeout(80); await again.click(); await page.waitForTimeout(1200);
res.kanaClickTwice = (await heard()) - h0;
await key('2');
res.kanaPicked = await page.getByRole('button', { name: /^Next/ }).count();
await key('Enter');
res.kanaEnterAfterClickMovesOn = (await page.getByRole('button', { name: /^Next/ }).count()) === 0;
res.kanaScore = (await page.getByText(/Listen and pick the kana · \d+\/\d+/).textContent())?.match(/(\d+\/\d+)/)?.[1];
await shot('01-kana-listen');

// ---- Tab to an option, Enter picks it (native button press); Enter again moves on
await go('/kana?tab=listen');
for (let k = 0; k < 80; k++) { await key('Tab', 30); if (await page.evaluate(() => /^\d/.test(document.activeElement?.textContent ?? '') && document.activeElement?.closest('.grid'))) break; }
res.tabFocused = await page.evaluate(() => document.activeElement?.textContent?.slice(0, 8));
await key('Enter', 300);
res.tabEnterPicked = await page.getByRole('button', { name: /^Next/ }).count();
await key('Enter', 300);
res.tabEnterThenNext = (await page.getByRole('button', { name: /^Next/ }).count()) === 0;

// ---- look-alikes: number keys pick, Enter moves on
await go('/kana?tab=confuse');
await key('1');
res.confusePicked = await page.getByRole('button', { name: /^Next/ }).count();
await key('Enter');
res.confuseScore = (await page.getByText(/· \d+\/\d+$/).first().textContent())?.match(/(\d+\/\d+)$/)?.[1];

// ---- free quiz, listening questions: R, number, Enter, all by keyboard; then the result screen keys
await go('/quiz/play?src=kana&script=hiragana&rows=%E3%81%82,%E3%81%8B&mode=listen&n=4');
res.quizPlayAgainHint = await page.getByRole('button', { name: mobile ? /Play again/ : /Play again\s*R/ }).count();
res.kbdVisible = await page.locator('button kbd').first().isVisible();
h0 = await heard();
await key('r', 100); await key('r', 1200);
res.quizRtwice = (await heard()) - h0;
const seen = [];
for (let k = 0; k < 4; k++) { seen.push(await counter()); await key(String((k % 4) + 1)); await key('Enter', 400); }
res.quizCounters = seen;
res.resultScreen = await page.getByText(/% correct/).count();
await key('Enter', 400);
res.enterKeepsResults = (await page.getByText(/% correct/).count()) === 1;
await shot('02-results');
await key('2', 600);
res.replayAllByKey = (await counter()) === '1/4' && (await page.getByText(/% correct/).count()) === 0;

// ---- typed answers: Esc = I don't know, then Enter = next (the field is read-only by then)
await go('/quiz/play?src=kana&script=hiragana&rows=%E3%81%82&mode=read&n=3');
await page.waitForTimeout(300);
await key('Escape');
res.typedGaveUp = await page.getByText(/^Answer:/).count();
await key('Enter', 400);
res.typedNext = await counter();
await page.keyboard.type('a'); await key('Enter');
res.typedSecond = await page.locator('input[readonly]').count();

// ---- sentence building: number keys place the pieces, Enter checks
await go('/quiz/play?src=grammar&l=5&mode=build&n=2');
const pieces = await page.locator('button > span.absolute.font-mono').count();
for (let k = 1; k <= Math.min(pieces, 10); k++) await key(String(k % 10), 120);
res.buildPlaced = pieces;
res.buildCheckEnabled = await page.getByRole('button', { name: /^Check/ }).isEnabled();
await shot('03-build');
await key('Enter', 400);
if (await page.getByRole('button', { name: /My order also works/ }).count()) { res.buildWrongPath = true; await key('Enter', 400); }
res.buildAnswered = await page.getByRole('button', { name: /^(Next|Finish)/ }).count();
await key('Enter', 400);
res.buildNext = await counter();
// Backspace / Esc take pieces back
await key('1', 120); await key('2', 120); await key('Backspace', 150);
res.buildAfterBackspace = await page.locator('div.border-dashed > button').count();
await key('Escape', 150);
res.buildAfterEsc = await page.locator('div.border-dashed > button').count();

// ---- reading passage with two questions: 1–4 answers the next unanswered one, Enter checks
await go('/practice/reading/n5-m01');
await key('1'); await key('2');
res.readingAnswered = (await page.getByText(/\d+ \/ \d+ answered/).textContent())?.match(/(\d+ \/ \d+)/)?.[1];
await key('Enter', 600);
res.readingChecked = await page.getByRole('button', { name: 'Try again' }).count();

// ---- Tab shows a focus ring
await go('/quiz');
for (let k = 0; k < 4; k++) await key('Tab', 80);
res.focusRing = await page.evaluate(() => { const el = document.activeElement; const cs = el && getComputedStyle(el); return cs ? `${cs.outlineStyle} ${cs.outlineWidth}` : ''; });
await shot('04-focus');

// ---- mouse still works in a quiz
await go('/quiz/play?src=kana&script=hiragana&rows=%E3%81%82&mode=pick&n=2');
await page.locator('div.mt-6.grid button').first().click(); await page.waitForTimeout(300);
await page.getByRole('button', { name: /^(Next|Finish)/ }).click(); await page.waitForTimeout(300);
res.mouseNext = await counter();

// ---- learn lesson: R replays
await go('/learn?track=kana');
const startBtn = page.getByRole('button', { name: /Start a batch of/ });
if (await startBtn.count()) {
  await startBtn.click(); await page.waitForTimeout(1500);
  h0 = await heard();
  await key('r', 900);
  res.learnR = (await heard()) - h0;
}

// ---- reviews: R doesn't give the reading away before the answer is shown, and works after
await go('/learn?track=vocab');
const vStart = page.getByRole('button', { name: /Start a batch of/ });
if (await vStart.count()) {
  await vStart.click(); await page.waitForTimeout(1200);
  for (let k = 0; k < 30 && !(await page.getByText(/First review/).count()); k++) await key('Enter', 200);
  await page.waitForTimeout(800);
  const typing = await page.locator('input:not([readonly])').count();
  if (!typing) {
    h0 = await heard(); await key('r', 900);
    res.reviewRBeforeReveal = (await heard()) - h0;
    await key(' ', 1500);
    h0 = await heard(); await key('r', 1500);
    res.reviewRAfterReveal = (await heard()) - h0;
  } else res.reviewTyping = true;
}

console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
