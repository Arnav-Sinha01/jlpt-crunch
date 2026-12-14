// Mock tests: home, a full N3 mini mock (intro → 3 timed sections with breaks → report), results saved
// into history / stats / mistakes, then resume after a reload and quit.
// Usage: node tests/e2e/mock.mjs <baseUrl> <screenshotDir> [mobile]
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
page.on('dialog', (d) => void d.accept());
const pre = mobile ? 'm-' : '';
const res = {};
const unitCard = () => page.locator('main section').first();

await page.goto(base + '/practice/mock', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'N3', exact: true }).click();
await page.getByRole('button', { name: 'Start N3 mini mock' }).waitFor({ timeout: 30000 });
res.homeCards = await page.getByText(/Full mock test|Mini mock/).count();
res.fullTotals = await page.locator('main li', { hasText: 'Total' }).allInnerTexts();
await page.screenshot({ path: `${out}/${pre}mock-01-home.png`, fullPage: true });

await page.getByRole('button', { name: 'Start N3 mini mock' }).click();
await page.waitForURL(/mock\/run/);
await page.getByRole('button', { name: /^Start/ }).waitFor({ timeout: 30000 });
res.intro = await page.locator('main h2').innerText();
await page.screenshot({ path: `${out}/${pre}mock-02-intro.png`, fullPage: true });

// answer every page of a paper section by clicking the k-th option of each question
async function answerSection(k, shot) {
  let pages = 0;
  for (; pages < 40; pages++) {
    const groups = unitCard().locator('div.rounded-xl.border.p-3');
    const multi = await groups.count();
    if (multi) for (let i = 0; i < multi; i++) await groups.nth(i).locator('button').nth(k).click();
    else await unitCard().locator('button.rounded-xl').nth(k).click();
    if (pages === 1 && shot) await page.screenshot({ path: `${out}/${pre}${shot}`, fullPage: true });
    const next = page.getByRole('button', { name: 'Next →' });
    if (await next.count()) await next.click(); else break;
  }
  return pages + 1;
}

await page.getByRole('button', { name: /^Start/ }).click();
res.timer = await page.getByText(/⏱ \d+:\d\d/).count();
res.mojiPages = await answerSection(0, 'mock-03-moji.png');
res.answeredMoji = await page.locator('summary', { hasText: 'answered' }).innerText();
await page.getByRole('button', { name: 'End section' }).click();
res.break1 = await page.getByText(/is done/).count();
await page.getByRole('button', { name: /^Start/ }).click();

// bunpo: mark one, check the palette dot, answer everything
await page.getByRole('button', { name: /Mark to come back/ }).click();
res.markDot = await page.locator('span.bg-amber-500').count();
res.bunpoPages = await answerSection(1, 'mock-04-bunpo.png');
await page.screenshot({ path: `${out}/${pre}mock-05-reading.png`, fullPage: true });
await page.getByRole('button', { name: 'End section' }).click();
await page.getByRole('button', { name: /^Start listening/ }).click();

// listening: first item plays by itself (after the reading time), answer, auto-advance, then end early
const startNow = page.getByRole('button', { name: 'Start now' });
if (await startNow.count()) await startNow.click();
await page.waitForTimeout(1500);
res.listening = await page.getByText(/Listening… \(once only\)/).count();
await page.screenshot({ path: `${out}/${pre}mock-06-listening.png`, fullPage: true });
const opt = unitCard().locator('button.rounded-xl:has(span.rounded-full)');
for (let i = 0; i < 120 && (await opt.first().isDisabled()); i++) await page.waitForTimeout(500);
await opt.nth(0).click();
for (let i = 0; i < 120 && !(await page.getByText(/Next question in/).count()); i++) await page.waitForTimeout(500);
res.countdown = await page.getByText(/Next question in/).count();
for (let i = 0; i < 40 && !(await page.getByText('Question 2 /').count()); i++) await page.waitForTimeout(500);
res.autoAdvanced = await page.getByText('Question 2 /').count();
await page.getByRole('button', { name: 'End section early' }).click();

await page.waitForURL(/mock\/report/, { timeout: 30000 });
await page.getByText('/ 180').first().waitFor();
res.total = await page.locator('main .text-5xl').innerText();
res.groups = await page.locator('main .jp.font-medium').allInnerTexts();
res.next = await page.locator('main li', { hasText: 'mistake notebook' }).count();
res.reviewItems = await page.locator('main .rounded-xl.border.p-3').count();
await page.screenshot({ path: `${out}/${pre}mock-07-report.png`, fullPage: true });

res.saved = await page.evaluate(() => new Promise((r) => {
  const q = indexedDB.open('jlpt-crunch');
  q.onsuccess = () => {
    const tx = q.result.transaction(['settings', 'mistakes']);
    const get = (k) => tx.objectStore('settings').get(k);
    const m = get('mockResults'), rs = get('readingStats'), ls = get('listeningStats'), ms = get('mondaiStats');
    const mk = tx.objectStore('mistakes').getAll();
    tx.oncomplete = () => r({
      mocks: Object.values(m.result?.value ?? {}).map((x) => ({ total: x.total, type: x.type, groups: x.groups.map((g) => `${g.ok}/${g.n}`) })),
      reading: Object.keys(rs.result?.value ?? {}).length, listening: Object.keys(ls.result?.value ?? {}).length,
      mondai: Object.keys(ms.result?.value ?? {}), mistakes: mk.result.length, kinds: [...new Set(mk.result.map((x) => x.kind))],
    });
  };
}));

await page.goto(base + '/practice/mock', { waitUntil: 'networkidle' });
res.history = await page.locator('main', { hasText: 'Your N3 results' }).getByText('/ 180').count();
res.reviewLink = await page.getByRole('link', { name: 'Review answers' }).count();

// resume after a reload
await page.getByRole('button', { name: 'Start N3 full mock' }).click();
await page.getByRole('button', { name: /^Start/ }).click();
await unitCard().locator('button.rounded-xl').first().click();
await page.getByRole('button', { name: 'Next →' }).click();
await page.reload({ waitUntil: 'networkidle' });
await page.goto(base + '/practice/mock', { waitUntil: 'networkidle' });
res.unfinished = await page.getByText(/Unfinished:/).count();
await page.getByRole('button', { name: 'Resume' }).click();
await page.getByRole('button', { name: /^Continue/ }).click();
res.resumedAnswered = await page.locator('summary', { hasText: 'answered' }).innerText();
res.fullTimer = await page.getByText(/⏱ (29|30):\d\d/).count();
await page.getByRole('button', { name: 'Quit' }).click();
await page.waitForURL(/practice\/mock$/);
res.afterQuit = await page.getByText(/Unfinished:/).count();

console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
