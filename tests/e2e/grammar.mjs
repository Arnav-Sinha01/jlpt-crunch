// Grammar smoke test: list → detail → practice → learn batch → review card → sweep deck.
// Usage: node tests/e2e/grammar.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name, full = false) => { await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${pre}g${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(500); };

await go('/grammar'); await shot('01-list');
await go('/grammar/n5-ta-koto-ga-aru'); await shot('02-detail', true);
await page.getByRole('button', { name: /Practice \d+ JLPT-style/ }).click(); await page.waitForTimeout(300);
await shot('03-practice-q');
for (let k = 0; k < 3; k++) {
  for (const key of ['1', '2', '3', '4']) { await page.keyboard.press(key); await page.waitForTimeout(60); }
  await page.waitForTimeout(250); await shot(`04-practice-a${k}`);
  await page.keyboard.press('Enter'); await page.waitForTimeout(250);
}
await shot('05-practice-done');
await go('/learn?track=grammar'); await page.getByRole('button', { name: /Start a batch/ }).click(); await page.waitForTimeout(800); await shot('06-lesson', true);
for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); }
await page.waitForTimeout(500); await shot('07-card-front');
for (const key of ['1', '2', '3', '4']) { await page.keyboard.press(key); await page.waitForTimeout(80); }
await page.waitForTimeout(400); await shot('08-card-back', true);
await page.keyboard.press('Enter'); await page.waitForTimeout(500); await shot('09-card-next');
await go('/grammar/practice?l=5'); await shot('10-quiz-page');
await go('/sweep'); await page.getByText('N5 grammar').click(); await page.waitForTimeout(400); await shot('11-sweep');
await go('/'); await shot('12-today', true);
await page.keyboard.press('Control+k'); await page.keyboard.type('koto'); await page.waitForTimeout(300); await shot('13-search');
console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 30) }, null, 1));
await browser.close();
