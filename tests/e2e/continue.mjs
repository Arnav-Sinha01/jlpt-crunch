// "Continue the course →" after a learn batch starts the next batch, even when it is the same page
// (a kana set has 25 kana, learned 5 at a time). Usage: node tests/e2e/continue.mjs <baseUrl> <screenshotDir> [mobile]
import { chromium } from 'playwright-core';
import * as wanakana from 'wanakana';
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
const res = {};
const cont = page.getByRole('link', { name: /Continue the course/ });
const lessonKana = () => page.locator('main .jp').filter({ hasText: /^[ぁ-んァ-ヶー]+$/ }).first().textContent();

// works through the lesson and its first review until the summary shows
async function finishBatch() {
  for (let k = 0; k < 120 && !(await cont.count()); k++) {
    const quizMe = page.getByRole('button', { name: /Quiz me on these/ });
    if (await quizMe.count()) { await quizMe.click(); await page.waitForTimeout(300); continue; }
    const next = page.getByRole('button', { name: /^Next/ });
    if (await next.count()) { await next.click(); await page.waitForTimeout(120); continue; }
    const inp = page.locator('main input:not([disabled]):not([readonly])').first();
    if (await inp.count()) { await inp.fill(wanakana.toRomaji((await lessonKana())?.trim() ?? '')); await inp.press('Enter'); await page.waitForTimeout(200); }
    else { await page.keyboard.press(' '); await page.waitForTimeout(150); }
    await page.keyboard.press('3'); await page.waitForTimeout(200);
  }
  return (await cont.count()) > 0;
}

await page.goto(base + '/learn?track=kana&set=h-1&go=1', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const lessonRomaji = async () => (await page.locator('main span.font-mono.text-3xl').first().textContent())?.trim();
res.firstBatch = await lessonRomaji();
res.summary1 = await finishBatch();
res.contHref = await cont.first().getAttribute('href');
await cont.first().click(); await page.waitForTimeout(1200);
res.lessonAfterContinue = await page.getByText(/^Lesson$/).count();
res.secondBatch = await lessonRomaji();
res.newKana = !!res.secondBatch && res.secondBatch !== res.firstBatch;
await page.screenshot({ path: `${out}/${pre}cont-01-next-batch.png` });
res.summary2 = await finishBatch();
// the sidebar / menu "Learn new" leaves the finished batch for the normal picker
if (!mobile) {
  await page.getByRole('link', { name: 'Learn new' }).first().click(); await page.waitForTimeout(800);
  res.pickerAfterNav = await page.getByText(/Priority order|Start a batch|Learn \d+/).count() > 0;
  res.summaryGone = (await cont.count()) === 0;
}
// a unit's grammar from the course: Continue goes on with the unit
await page.goto(base + '/learn?track=grammar&unit=n5-1&go=1', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
res.grammarLesson = await page.getByText(/^Lesson$/).count();
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
