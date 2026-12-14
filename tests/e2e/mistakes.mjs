// Mistake notebook smoke test: seeded mistakes show grouped, traps profile, fixing, confusion pairs, pair drill,
// and the grammar "missed" filter.
// Usage: node tests/e2e/mistakes.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name, full = false) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}x${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(500); };
const res = {};

await go('/mistakes'); await shot('01-empty');
res.emptyMsg = await page.getByText('No mistakes yet').count();
const now = Date.now();
const seed = [
  { itemId: 'v5-0154', track: 'vocab', kind: 'mondai-bunmyaku', prompt: '手紙を【書いた】', chosen: '読んだ', correct: '書いた', chosenId: 'v5-0686', why: '読む（よむ） = to read', ts: now - 1000 },
  { itemId: 'v5-0686', track: 'vocab', kind: 'mondai-bunmyaku', prompt: '本を【読んだ】', chosen: '書いた', correct: '読んだ', chosenId: 'v5-0154', why: '書く（かく） = to write', ts: now - 2000 },
  { itemId: 'v4-0465', track: 'vocab', kind: 'mondai-hyouki', prompt: '試合に【まけた】', chosen: '員けた', correct: '負けた', why: '員 looks like 負 (員 = employee)', kanjiPair: ['負', '員'], ts: now - 3000 },
  { itemId: 'v5-0002', track: 'vocab', kind: 'mondai-yomi', prompt: '友達に【会う】', chosen: 'あうう', correct: 'あう', why: 'long vowel added (extra う)', ts: now - 4000 },
  { itemId: 'g:n5-desu', track: 'grammar', kind: 'grammar-choice', prompt: '学生＿＿。', chosen: 'だです', correct: 'です', ts: now - 86400000 * 3 },
];
await page.evaluate((rows) => new Promise((ok, bad) => { const r = indexedDB.open('jlpt-crunch'); r.onsuccess = () => { const tx = r.result.transaction('mistakes', 'readwrite'); for (const x of rows) tx.objectStore('mistakes').add(x); tx.oncomplete = ok; tx.onerror = bad; }; }), seed);
await go('/mistakes'); await shot('02-notebook', true);
res.groups = await page.getByRole('button', { name: 'Fixed ✓' }).count();
res.traps = await page.getByText('Traps you fall for').count();
await page.getByRole('button', { name: 'Fixed ✓' }).first().click(); await page.waitForTimeout(400);
res.afterFix = await page.getByRole('button', { name: 'Fixed ✓' }).count();
await go('/mistakes?tab=pairs'); await shot('03-pairs', true);
res.pairs = await page.getByText(/Drill this pair/).count();
await go('/mistakes/drill'); await page.waitForTimeout(800); await shot('04-drill');
for (let i = 0; i < 20; i++) { await page.keyboard.press(String(1 + (i % 2))); await page.waitForTimeout(100); if (i === 0) await shot('05-drill-answered'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); }
await shot('06-drill-done');
res.drillDone = await page.getByText('おつかれさま').count();
await go('/mistakes?tab=pairs'); res.pairStats = await page.getByText(/drill: \d+\/\d+ right/).count();
await go('/grammar/practice?l=0&set=missed'); await shot('07-grammar-missed');
res.grammarMissed = await page.getByText(/1 points/).count();
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
