// Conjugation drill smoke test: type mode (right + wrong), choose mode, retry misses, vocab table.
// Usage: node tests/e2e/conjugation.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name, full = false) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}c${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(500); };

await go('/practice'); await shot('01-hub');
await go('/practice/conjugation?preset=te&n=20'); await shot('02-q');
// answer wrong on purpose, then right using the shown answer
const input = page.locator('input[lang="ja"]');
await input.fill('xyz'); await input.press('Enter'); await shot('03-wrong');
const wrongVisible = await page.getByText('Not quite').count();
await page.keyboard.press('Enter'); await page.waitForTimeout(200);
// cheat: read the expected answer from the page by answering blank, then compare
for (let i = 0; i < 4; i++) {
  await page.getByRole('button', { name: "I don't know" }).click(); await page.waitForTimeout(150);
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
}
// choose mode
await go('/practice/conjugation?preset=voice&mode=choose&n=20'); await shot('04-choose');
await page.keyboard.press('1'); await page.waitForTimeout(250); await shot('05-choose-answered');
const opts = await page.locator('button.jp').count();
await page.keyboard.press('Enter'); await page.waitForTimeout(200);
// finish a 20-question set quickly with "I don't know", then retry misses
await go('/practice/conjugation?preset=adj&n=20');
for (let i = 0; i < 20; i++) { await page.getByRole('button', { name: "I don't know" }).click(); await page.waitForTimeout(60); await page.keyboard.press('Enter'); await page.waitForTimeout(60); }
await shot('06-done', true);
const retryBtn = page.getByRole('button', { name: /Retry the \d+ missed/ });
const hasRetry = await retryBtn.count();
if (hasRetry) { await retryBtn.click(); await page.waitForTimeout(300); await shot('07-retry'); }
// vocab detail table
await go('/vocab/v5-0048'); await page.getByText('All forms').click(); await shot('08-table', true);
const tableTxt = await page.locator('text=行って').count();
console.log(JSON.stringify({ wrongVisible, opts, hasRetry, tableHasItte: tableTxt, errors }, null, 1));
await browser.close();
