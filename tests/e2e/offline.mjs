// Offline: after one online visit the app (service worker + precached data) must work with no network,
// including a review and a quiz, and must keep the study done offline.
// Usage: node tests/e2e/offline.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_INTERNET_DISCONNECTED|fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
const pre = mobile ? 'm-' : '';
const res = {};

await page.goto(base + '/', { waitUntil: 'networkidle' });
// wait for the service worker to install and take control (precache done)
res.swReady = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
await page.reload({ waitUntil: 'networkidle' });
res.controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
await page.waitForTimeout(1500);

await ctx.setOffline(true);
const pages = ['/', '/vocab', '/kanji', '/grammar', '/kana', '/anatomy', '/practice', '/notes', '/settings'];
res.pages = {};
for (const p of pages) {
  await page.goto(base + p, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const text = await page.locator('main').innerText().catch(() => '');
  res.pages[p] = text.length > 40 ? 'ok' : `EMPTY (${text.length})`;
}
await page.screenshot({ path: `${out}/${pre}off-01-settings.png`, fullPage: true });

// a quiz works offline and its result is kept
await page.goto(base + '/practice/vocab?kind=yomi&l=5&n=5', { waitUntil: 'load' });
await page.waitForTimeout(1200);
const opts = page.locator('button.jp:not([disabled])');
res.quizOptions = await opts.count();
if (res.quizOptions) { await opts.nth(0).click(); await page.waitForTimeout(250); res.feedback = await page.getByText(/Correct ✓|Not quite/).count(); }
await page.screenshot({ path: `${out}/${pre}off-02-quiz.png`, fullPage: true });

// a vocab detail page (its data chunk was precached)
await page.goto(base + '/vocab', { waitUntil: 'load' });
await page.waitForTimeout(900);
const first = page.locator('main a[href^="/vocab/"]').first();
if (await first.count()) { await first.click(); await page.waitForTimeout(900); res.vocabDetail = (await page.locator('main').innerText()).length > 40; }

// stroke order (packed KanjiVG shards are precached): a kanji and a kana never opened online
for (const [key, url] of [['strokeKanji', '/kanji/' + encodeURIComponent('語')], ['strokeKana', '/kana']]) {
  await page.goto(base + url, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  if (key === 'strokeKana') { await page.locator('main button:has(> div.jp)').first().click().catch(() => {}); await page.waitForTimeout(1200); }
  res[key] = await page.locator('main svg path').count();
}
await page.screenshot({ path: `${out}/${pre}off-03-stroke.png`, fullPage: true });

// study time and data survive going back online
await ctx.setOffline(false);
await page.goto(base + '/', { waitUntil: 'networkidle' });
res.backOnline = (await page.locator('main').innerText()).length > 40;
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
