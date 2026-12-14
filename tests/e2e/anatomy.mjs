// Sentence anatomy smoke test: lesson list, a lesson's blocks, the check quiz, done marks, mistake labels.
// Usage: node tests/e2e/anatomy.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name, full = false) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}a${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(600); };
const res = {};

await go('/anatomy'); await shot('01-home', true);
res.lessons = await page.locator('a[href^="/anatomy/"]').count();
for (const id of ['wa-ga', 'conjugation-map', 'long-sentences', 'counters']) {
  await go('/anatomy/' + id); await shot(`02-${id}`, true);
  res[id] = { parse: await page.getByText(/Hide the jobs/).count(), tables: await page.locator('table').count(), ruby: await page.locator('ruby').count(), examples: await page.getByText('Show translation').count() + await page.locator('text=/literally:/').count() };
}
// answer every check question (first option each time), then the lesson is marked on the list
await go('/anatomy/particles');
let clicks = 0;
while (clicks < 10) { const b = page.locator('button.text-lg:not([disabled])').first(); if (!(await b.count())) break; await b.click(); clicks++; await page.waitForTimeout(150); }
res.checkClicks = clicks;
await shot('03-check', true);
res.checkDone = await page.getByText(/All right|Re-read the parts/).count();
await go('/anatomy'); res.doneMark = await page.locator('text=/✓ \\d\\/\\d/').count();
await go('/mistakes'); await page.waitForTimeout(500); res.mistakeLabel = await page.getByText(/sentence anatomy\)/).count();
await shot('04-mistakes');
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
