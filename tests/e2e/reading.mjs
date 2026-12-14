// 読解: list per level, a passage with questions, checking, explanations, translation, look-up, tables,
// results saved and misses in the notebook.
// Usage: node tests/e2e/reading.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}r${name}.png`, fullPage: true }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
const res = {};

await go('/practice/reading');
res.levels = {};
for (const l of ['N5', 'N4', 'N3']) {
  await page.getByRole('button', { name: l, exact: true }).click();
  await page.waitForTimeout(200);
  res.levels[l] = await page.locator('main a[href^="/practice/reading/"]').count();
}
await page.getByRole('button', { name: 'N5', exact: true }).click();
await shot('01-list');

// a short passage: tap a word, answer, check
await go('/practice/reading/n5-s01');
res.instr = await page.getByText('つぎの ぶんしょうを 読んで').count();
res.timer = await page.getByText(/^\d:\d\d \/ 2:00$/).count();
await page.locator('main .jp ruby').first().click();
res.lookup = await page.getByText('close ✕').count();
await page.getByText('close ✕').click();
const opts = page.locator('main button.jp');
res.options = await opts.count();
await opts.nth(0).click();
await shot('02-short-picked');
await page.getByRole('button', { name: 'Check answers' }).click();
await page.waitForTimeout(400);
res.feedback = await page.getByText(/Correct ✓|Not quite/).count();
res.why = await page.getByText('一人で 先に 食べて ください').count();
await page.getByRole('button', { name: 'Show translation' }).click();
res.translation = await page.getByText('To Maria.').count();
await shot('03-short-checked');

// a mid passage: two questions, deliberately answer the first option (some will be wrong)
await go('/practice/reading/n5-m02');
const qs = await page.locator('main span:text-matches("^問\\\\d$")').count();
res.midQuestions = qs;
for (let q = 0; q < qs; q++) await page.locator('main .grid.gap-2').nth(q).locator('button').nth(3).click();
await page.getByRole('button', { name: 'Check answers' }).click();
await page.waitForTimeout(400);
res.midScore = await page.locator('main span.text-lg.font-semibold').first().innerText();
await shot('04-mid-checked');

// an info passage with a table
await go('/practice/reading/n5-i01');
res.tableRows = await page.locator('main table tr').count();
res.tableHeader = await page.locator('main table tr.font-semibold').count();
await shot('05-info');

// exam style hides furigana
await page.getByRole('button', { name: 'None (exam)' }).click();
res.examHidesRuby = await page.evaluate(() => getComputedStyle(document.querySelector('main ruby rt') ?? document.body).display);

// the list shows results; misses are in the notebook
await go('/practice/reading');
await page.getByRole('button', { name: 'N5', exact: true }).click();
res.listResults = await page.locator('main a[href^="/practice/reading/"] span:text-matches("^\\\\d/\\\\d")').count();
await go('/mistakes');
res.notebookReading = await page.getByText(/読解 (短文|中文)/).count();
res.notebookTitle = await page.getByText(/読解 N5:/).count();
await shot('06-mistakes');
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
