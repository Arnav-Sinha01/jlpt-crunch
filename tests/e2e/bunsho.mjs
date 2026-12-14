// 文章の文法: list per level, fill the blanks (choice shows in the text), check, explanations, stats + mistakes saved.
// Usage: node tests/e2e/bunsho.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
const pre = mobile ? 'm-' : '';
const res = {};

await page.goto(base + '/practice/bunsho', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'N4', exact: true }).click();
res.n4Count = await page.locator('main a[href^="/practice/bunsho/n4-"]').count();
await page.screenshot({ path: `${out}/${pre}bun-01-home.png`, fullPage: true });
await page.getByRole('button', { name: 'Next new passage' }).click();
await page.waitForURL(/bunsho\/n4-b01/);
res.blanks = await page.locator('main .jp button:has(span.font-mono), main .jp button.inline-flex').count();
// pick option 1 for each blank
const cards = page.locator('main [id^="bq-"]');
res.cards = await cards.count();
for (let i = 0; i < res.cards; i++) await page.locator(`#bq-n4-b01-${i}`).locator('xpath=..').locator('button').first().click();
res.filledInText = await page.locator('main .jp button.inline-flex.border-accent').count();
await page.screenshot({ path: `${out}/${pre}bun-02-filled.png`, fullPage: true });
await page.getByRole('button', { name: 'Check answers' }).click();
await page.waitForTimeout(400);
res.whys = await page.getByText(/^(Correct ✓|Not quite\.)/).count();
res.score = await page.locator('main span.text-lg.font-semibold').first().innerText();
await page.getByRole('button', { name: 'Show translation' }).click();
res.translation = (await page.getByText(/Japanese trains\. — Zhang Wei/).count()) > 0;
await page.screenshot({ path: `${out}/${pre}bun-03-checked.png`, fullPage: true });
res.saved = await page.evaluate(() => new Promise((r) => {
  const q = indexedDB.open('jlpt-crunch');
  q.onsuccess = () => {
    const tx = q.result.transaction(['settings', 'mistakes']);
    const g = tx.objectStore('settings').get('bunshoStats');
    const m = tx.objectStore('mistakes').getAll();
    tx.oncomplete = () => r({ stat: g.result?.value?.['n4-b01'], mistakes: m.result.filter((x) => x.itemId === 'b:n4-b01').length });
  };
}));
await page.goto(base + '/practice/bunsho', { waitUntil: 'networkidle' });
res.homeScore = await page.locator('main a[href="/practice/bunsho/n4-b01"] span.rounded-md').innerText().catch(() => '');
res.weakCard = await page.getByText('What you miss most').count();
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
