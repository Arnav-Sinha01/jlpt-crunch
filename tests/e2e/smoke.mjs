// Smoke test: drives the installed Edge through the main flows, collects console errors, saves screenshots.
// Usage: node tests/e2e/smoke.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push('console: ' + m.text()); });
// failed requests are reported with their URL; built-in voice packs are optional (not in the repo), so their 404s are fine
page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/data/audio/p/')) errors.push(`http ${r.status()}: ${r.url()}`); });
const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${mobile ? 'm-' : ''}${name}.png`, fullPage: false }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(500); };

await go('/'); await shot('01-today');
// sweep N5 vocab
await go('/sweep'); await page.getByText('N5 vocab').click(); await page.waitForTimeout(300);
for (let i = 0; i < 9; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80); }
await shot('02-sweep-check');
const opt = page.locator('button.inline-flex').filter({ hasText: /./ });
if (await page.getByText('Spot-check!').count()) { await page.locator('.grid button').first().click(); }
for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(80); }
await shot('03-sweep');
// learn a batch of vocab
await go('/learn?track=vocab'); await shot('04-learn-pick');
await page.getByRole('button', { name: /Start a batch/ }).click(); await page.waitForTimeout(800); await shot('05-lesson');
for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250); }
await page.waitForTimeout(500); await shot('06-quiz-front');
const input = page.locator('input[placeholder^="type the reading"]');
if (await input.count()) { await input.pressSequentially('watashi', { delay: 30 }); await page.waitForTimeout(200); await shot('06b-typed'); await input.press('Enter'); } else { await page.keyboard.press('Space'); }
await page.waitForTimeout(600); await shot('07-quiz-back');
await page.keyboard.press('3'); await page.waitForTimeout(400);
// note
await page.keyboard.press('n'); await page.waitForTimeout(200); await page.keyboard.type('test note 覚え方'); await page.keyboard.press('Control+Enter');
for (const [p, n] of [['/vocab', '08-vocab'], ['/vocab/v5-0002', '09-vocab-detail'], ['/kanji', '10-kanji'], ['/kanji/%E6%99%B4', '11-kanji-detail'], ['/kana', '12-kana'], ['/notes', '13-notes'], ['/stats', '14-stats'], ['/guide', '15-guide'], ['/settings', '16-settings'], ['/', '17-today-after']]) { await go(p); await shot(n); }
await page.keyboard.press('Control+k'); await page.keyboard.type('tenki'); await page.waitForTimeout(300); await shot('18-search');
console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 30) }, null, 1));
await browser.close();
if (errors.length) process.exitCode = 1;
