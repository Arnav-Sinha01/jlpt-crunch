// 言い換え / 用法 smoke test: each level, answers, per-option notes, the mix, the mistake label.
// Usage: node tests/e2e/vocabq.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name, full = false) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}q${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
const opts = () => page.locator('button.jp:not([disabled])');
const res = {};

for (const [kind, l] of [['iikae', 3], ['iikae', 4], ['iikae', 5], ['youhou', 3], ['youhou', 4], ['youhou', 5]]) {
  await go(`/practice/vocab?kind=${kind}&l=${l}&n=10`);
  const name = `${kind}-n${l}`;
  const r = { instr: await page.getByText(kind === 'youhou' ? /使い方として/ : /意味が最も近い|同じ意味の文/).count(), options: await opts().count() };
  await shot(`01-${name}`, true);
  // answer: wrong on purpose if we can tell, else the first option
  await opts().nth(1).click();
  await page.waitForTimeout(250);
  r.notes = await page.locator('button.jp span.block').count();
  r.feedback = await page.getByText(/Correct ✓|Not quite/).count();
  await shot(`02-${name}-answered`, true);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  r.next = await opts().count();
  res[name] = r;
}

// the mixed set at N3 eventually serves the hand-written types too
await go('/practice/vocab?kind=mix&l=3&n=100000');
const seen = new Set();
for (let i = 0; i < 40 && seen.size < 5; i++) {
  const label = await page.locator('div.text-xs.font-semibold.text-accent').first().innerText();
  seen.add(label.split('·')[0].trim());
  const b = opts().first();
  if (!(await b.count())) break;
  await b.click(); await page.waitForTimeout(120);
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
}
res.mixKinds = [...seen];

await go('/mistakes'); await page.waitForTimeout(500);
res.mistakeLabels = { iikae: await page.getByText('言い換え').count(), youhou: await page.getByText('用法').count() };
await shot('03-mistakes', true);
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
