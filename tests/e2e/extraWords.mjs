// Optional "N3+ extra" words + the grammar points added after the official-sample check.
// Usage: node tests/e2e/extraWords.mjs <baseUrl> <screenshotDir> [mobile]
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
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
const res = {};
const todayLine = async () => (await page.locator('text=/Today: .* minimum/').first().textContent())?.replace(/\s+/g, ' ').trim();

// the list
await go('/vocab?l=extra'); await shot('01-list', true);
res.listNote = await page.getByText('Optional extra words.').count();
res.listCount = (await page.locator('text=/^\\d+ words$/').first().textContent())?.trim();
res.listBadges = await page.getByText('N3+ extra', { exact: true }).count();

// the normal Learn page points at the set; the set's own page says it's outside the minimum
await go('/learn?track=vocab');
res.learnPointer = await page.getByRole('link', { name: 'N3+ extra words' }).count();
const before = await todayLine();
await go('/learn?track=vocab&set=extra'); await shot('02-learn');
res.learnBanner = await page.getByText(/Optional: N3\+ extra words/).count();
await page.getByRole('button', { name: /Start a batch of/ }).click(); await page.waitForTimeout(600);
res.lessonBadge = await page.getByText('N3+ extra', { exact: true }).count();
res.lessonWord = (await page.locator('.jp').first().textContent())?.slice(0, 12);
await shot('03-lesson');
for (let k = 0; k < 30; k++) {
  const q = page.getByRole('button', { name: /Quiz me on these/ });
  if (await q.count()) { await q.click(); break; }
  await page.getByRole('button', { name: /^Next/ }).click(); await page.waitForTimeout(120);
}
await page.waitForTimeout(600); await shot('04-quiz');
// cards now exist for the batch; the daily minimum must not have moved
await go('/learn?track=vocab');
res.todayBefore = before; res.todayAfter = await todayLine();
res.minimumUnchanged = before === res.todayAfter;
res.startedCount = (await page.getByText(/\(\d+ started\)/).first().textContent())?.match(/\((\d+) started\)/)?.[1];

// a word page
await go('/vocab/vx-0854'); await shot('05-word', true);
res.wordBadge = await page.getByText('N3+ extra', { exact: true }).count();
res.wordWhy = await page.getByText('Why? How it’s built').count();

// search finds it
await page.keyboard.press('Control+k'); await page.waitForTimeout(300);
await page.keyboard.type('出張'); await page.waitForTimeout(400);
res.searchHit = await page.locator('[role=dialog], .fixed').getByText('N3+ extra', { exact: true }).count();
await shot('06-search');
await page.keyboard.press('Escape');

// the quiz builder can include them
await go('/quiz?src=vocab&l=3&mode=meaning&n=20');
const n0 = await page.getByText(/words in this selection/).first().textContent();
await page.getByRole('button', { name: /N3\+ extra words/ }).click(); await page.waitForTimeout(300);
const n1 = await page.getByText(/words in this selection/).first().textContent();
res.quizPool = [n0, n1].map((s) => Number(s?.match(/(\d+) words/)?.[1]));
await shot('07-quiz-builder');
await page.getByRole('button', { name: '▶ Start quiz' }).click(); await page.waitForTimeout(800);
res.quizPlaying = await page.locator('div.mt-6.grid button').count();

// the new grammar points are in the course and have lessons
for (const id of ['n5-conjunctions', 'n4-nakanaka-nai', 'n4-kara-de-tsukuru', 'n3-niwa-purpose', 'n3-koto-instruction', 'n3-ageru-finish']) {
  await go('/grammar/' + id);
  res['g:' + id] = (await page.getByText(/brick \d+ of \d+/).count()) > 0 && (await page.getByText(/Examples|examples/).count()) > 0;
}
await shot('08-grammar', true);
await go('/guide'); await page.getByRole('button', { name: 'The numbers' }).click(); await page.waitForTimeout(300);
res.guideNote = await page.getByText(/N3\+ extra set/).count();

console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
