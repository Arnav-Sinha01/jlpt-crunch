// Smart furigana check: mark some N5 words known via the sweep, then verify their readings are
// hidden (tap to peek) in sentences while unknown words keep furigana.
// Usage: node tests/e2e/furigana.mjs <baseUrl> <screenshotDir>
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(600); };

await go('/sweep'); await page.getByText('N5 vocab').click(); await page.waitForTimeout(300);
for (let i = 0; i < 40; i++) {
  if (await page.getByText('Spot-check!').count()) { await page.locator('.grid button').first().click(); await page.waitForTimeout(150); continue; }
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(70);
}
const known = await page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('jlpt-crunch');
  r.onsuccess = () => {
    const q = r.result.transaction('cards').objectStore('cards').getAll();
    q.onsuccess = () => res(q.result.filter((c) => c.track === 'vocab' && c.state === 2).map((c) => c.itemId ?? String(c.id).split('#')[0]));
  };
}));
const ids = [...new Set(known)];
console.log('known vocab:', ids.length, ids.slice(0, 5));

let checked = 0;
for (const id of ids) {
  await go('/vocab/' + encodeURIComponent(id));
  const stats = await page.evaluate(() => ({
    off: document.querySelectorAll('.rt-off ruby, ruby.rt-off').length,
    on: [...document.querySelectorAll('ruby rt')].filter((rt) => getComputedStyle(rt).visibility === 'visible').length,
  }));
  if (stats.off && stats.on) {
    console.log(id, stats);
    await page.screenshot({ path: `${out}/furi-smart.png`, fullPage: true });
    const tok = page.locator('.rt-off').first();
    await tok.hover(); await page.waitForTimeout(150);
    const vis = await tok.locator('rt').first().evaluate((rt) => getComputedStyle(rt).visibility);
    console.log('hover reveals:', vis);
    checked++;
    break;
  }
}
if (!checked) errors.push('no page with both hidden and visible readings found');

// the other modes must be unaffected
await go('/settings'); await page.getByRole('button', { name: 'Always', exact: true }).first().click(); await page.waitForTimeout(300);
await go('/vocab/' + encodeURIComponent(ids[0]));
console.log('always-mode hidden count:', await page.locator('.rt-off').count());
await go('/settings'); await page.getByRole('button', { name: 'Smart', exact: true }).first().click();
await page.screenshot({ path: `${out}/furi-settings.png`, fullPage: true });
console.log('errors', errors);
await browser.close();
