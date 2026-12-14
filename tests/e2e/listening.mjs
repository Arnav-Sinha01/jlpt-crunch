// Listening: level pick, offline audio saving, study mode (play, answer while playing, transcript line replay),
// exam mode (spoken options locked until the recording ends), results + mistakes saved.
// Usage: node tests/e2e/listening.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
const pre = mobile ? 'm-' : '';
const res = {};

await page.goto(base + '/practice/listening', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'N5', exact: true }).click();
await page.getByRole('button', { name: 'Study mode' }).click();
await page.waitForTimeout(500);
res.kindCards = await page.locator('main .jp.text-lg').allInnerTexts();
// offline saving runs by itself
for (let i = 0; i < 60 && !(await page.getByText(/recordings are saved on this device/).count()); i++) await page.waitForTimeout(500);
res.offlineSaved = await page.getByText(/recordings are saved on this device/).count();
await page.screenshot({ path: `${out}/${pre}lis-01-home.png`, fullPage: true });

// study mode: 課題理解
await page.locator('main', { hasText: '課題理解' }).getByRole('button', { name: 'Practise 5' }).first().click();
await page.waitForURL(/play/);
await page.getByRole('button', { name: /▶ Play/ }).click();
await page.waitForTimeout(1500);
res.playing = await page.getByRole('button', { name: /Pause/ }).count();
await page.locator('main button:has(span.rounded-full)').first().click(); // answer while playing (printed options)
await page.waitForTimeout(400);
res.result = await page.getByText(/✓ Correct|✗ The answer is/).count();
res.transcriptRows = await page.locator('button[title="Replay this line"]').count();
await page.locator('button[title="Replay this line"]').nth(2).click();
await page.waitForTimeout(800);
res.lineReplayPlaying = await page.getByRole('button', { name: /Pause/ }).count();
await page.getByRole('button', { name: /Show translation/ }).click();
await page.screenshot({ path: `${out}/${pre}lis-02-answered.png`, fullPage: true });
await page.getByRole('button', { name: /Next question/ }).click();
await page.waitForTimeout(400);
res.secondQuestion = await page.getByText('2 / 5').count();

// exam mode: 即時応答 (spoken options locked until the end)
await page.goto(base + '/practice/listening', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Exam mode' }).click();
await page.locator('main', { hasText: '即時応答' }).getByRole('button', { name: 'Practise 5' }).last().click();
await page.waitForURL(/play/);
await page.getByRole('button', { name: /▶ Play \(once\)/ }).click();
await page.waitForTimeout(1000);
res.examLockedWhilePlaying = await page.locator('main button:has(span.rounded-full):disabled').count();
res.examNoReplay = (await page.getByRole('button', { name: /From the start/ }).count()) === 0;
for (let i = 0; i < 60 && (await page.locator('main button:has(span.rounded-full):disabled').count()); i++) await page.waitForTimeout(500);
await page.locator('main button:has(span.rounded-full)').nth(1).click();
await page.waitForTimeout(400);
res.examResult = await page.getByText(/✓ Correct|✗ The answer is/).count();
await page.screenshot({ path: `${out}/${pre}lis-03-exam.png`, fullPage: true });

// saved results + mistakes
res.saved = await page.evaluate(() => new Promise((ok) => {
  const r = indexedDB.open('jlpt-crunch');
  r.onsuccess = () => {
    const tx = r.result.transaction(['settings', 'mistakes']);
    const g = tx.objectStore('settings').get('listeningStats');
    const m = tx.objectStore('mistakes').getAll();
    tx.oncomplete = () => ok({ stats: Object.keys(g.result?.value ?? {}).length, listeningMistakes: m.result.filter((x) => x.track === 'listening').length });
  };
}));
await page.goto(base + '/mistakes', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
res.notebookHasListening = await page.getByText(/聴解/).count() > 0 || res.saved.listeningMistakes === 0;
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
