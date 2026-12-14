// Cheat sheets: one page per level (N5, N4, N3), tables + grammar from data, readings toggle, print layout.
// Usage: node tests/e2e/cheatsheets.mjs <baseUrl> <screenshotDir> [mobile]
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

await page.goto(base + '/study', { waitUntil: 'networkidle' });
await page.getByRole('link', { name: 'Open cheat sheets' }).click();
await page.waitForURL(/cheatsheets/);
for (const l of [5, 4, 3]) {
  await page.getByRole('button', { name: `N${l}`, exact: true }).click();
  await page.waitForURL(new RegExp(`cheatsheets/${l}`));
  await page.locator('main a[href^="/grammar/"]').first().waitFor();
  res[`n${l}`] = {
    cards: await page.locator('main section').count(),
    tables: await page.locator('main table').count(),
    grammar: await page.locator('main a[href^="/grammar/"]').count(),
    ruby: await page.locator('main ruby').count(),
    pass: await page.getByText(/^Pass:/).innerText(),
  };
  await page.screenshot({ path: `${out}/${pre}cs-${l}.png`, fullPage: true });
}
await page.getByRole('button', { name: 'None', exact: true }).click();
res.rubyHidden = await page.locator('main .furi-never').count();
await page.emulateMedia({ media: 'print' });
res.printNavHidden = await page.locator('nav').first().isHidden();
await page.screenshot({ path: `${out}/${pre}cs-print.png`, fullPage: true });
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
