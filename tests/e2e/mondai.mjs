// Vocab mondai smoke test: each question type, answering, feedback, flagging, finishing a set, retry.
// Usage: node tests/e2e/mondai.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const pre = mobile ? 'm-' : '';
const shot = async (name, full = false) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}m${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); if (p.includes('/vocab')) await page.waitForSelector('text=/1\\s*\\/\\s*\\d+|No questions/', { timeout: 20000 }); await page.waitForTimeout(300); };
const res = {};

await go('/practice'); await shot('01-hub');
res.hubLink = await page.getByText('Vocab mondai').count();
for (const [i, kind] of ['yomi', 'hyouki', 'bunmyaku'].entries()) {
  await go(`/practice/vocab?kind=${kind}&l=${[5, 4, 3][i]}&n=10`);
  await shot(`0${2 + i * 2}-${kind}`, true);
  res[kind + 'Opts'] = await page.locator('button.jp:has(span.font-sans)').count();
  await page.keyboard.press('2');
  await shot(`0${3 + i * 2}-${kind}-answered`, true);
  res[kind + 'Feedback'] = await page.getByText(/Correct ✓|Not quite/).count();
}
// finish a 10-question mixed set at N3 with whatever key, then retry misses
await go('/practice/vocab?kind=mix&l=3&n=10');
for (let i = 0; i < 10; i++) { await page.keyboard.press(String(1 + (i % 4))); await page.waitForTimeout(80); await page.keyboard.press('Enter'); await page.waitForTimeout(120); }
await shot('08-done', true);
res.done = await page.getByText('おつかれさま').count();
const retry = page.getByRole('button', { name: /Retry the \d+ missed/ });
res.retry = await retry.count();
if (res.retry) { await retry.click(); await page.waitForTimeout(300); await shot('09-retry'); res.retryShows = await page.getByText(/Retrying misses/).count(); }
// flagging and the accuracy table
await go('/practice/vocab?kind=bunmyaku&l=5&n=10');
await page.keyboard.press('1'); await page.waitForTimeout(200);
await page.getByText(/More than one answer fits/).click(); await page.waitForTimeout(400);
res.afterFlag = await page.locator('button.jp:has(span.font-sans)').count();
res.accuracy = await page.getByText('Your accuracy by question type').count();
await shot('10-accuracy', true);
res.mistakes = await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('jlpt-crunch'); r.onsuccess = () => { const tx = r.result.transaction('mistakes').objectStore('mistakes').getAll(); tx.onsuccess = () => ok(tx.result.filter((m) => m.kind.startsWith('mondai')).length); }; }));
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
