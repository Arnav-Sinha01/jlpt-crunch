// Course + free quizzes + sentence "Why?" smoke test.
// Usage: node tests/e2e/course.mjs <baseUrl> <screenshotDir> [mobile]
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
const shot = async (name, full = false) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${pre}c${name}.png`, fullPage: full }); };
const go = async (p) => { await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
const res = {};

// course map and a unit
await go('/course'); await shot('01-course', true);
res.unitLinks = await page.locator('a[href^="/course/"]').count();
await go('/course/n5-1'); await shot('02-unit', true);
res.unitQuizBtn = await page.getByText('Start the unit quiz').count();
res.brickLinks = await page.locator('a[href^="/anatomy/"], a[href^="/learn?"], a[href^="/grammar/"]').count();

// a learn batch straight from the unit
await go('/learn?track=grammar&unit=n5-1&go=1'); await page.waitForTimeout(800); await shot('03-learn-unit');
res.learnLesson = await page.getByText(/Quiz me on these|Next/).count();
res.learnTitle = (await page.locator('.jp').first().textContent())?.slice(0, 20);

// kana quiz: answer every question with the first option, then replay the misses
await go('/quiz/play?src=kana&set=h-1&mode=pick&n=8'); await shot('04-kana-q');
let answered = 0;
for (let k = 0; k < 12; k++) {
  const opt = page.locator('div.mt-6.grid button').first();
  if (!(await opt.count())) break;
  await opt.click(); answered++; await page.waitForTimeout(150);
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
}
res.kanaAnswered = answered;
await shot('05-kana-end');
res.replayMissed = await page.getByText(/Replay the \d+ I missed/).count();
res.replayAll = await page.getByText(/Replay all \d+/).count();
res.newQs = await page.getByText('New questions').count();
if (res.replayMissed) { await page.getByText(/Replay the \d+ I missed/).click(); await page.waitForTimeout(300); res.replayStarted = await page.locator('div.mt-6.grid button').count(); }
await go('/quiz'); res.recent = await page.getByText(/Hiragana|あ/).count(); await shot('06-quiz-home', true);

// build the sentence
await go('/quiz/play?src=grammar&l=5&mode=build&n=3'); await shot('07-build');
const tray = page.locator('div.mt-3.flex.flex-wrap.justify-center button:not([disabled])');
res.tiles = await tray.count();
for (let k = 0; k < 8 && (await tray.count()); k++) { await tray.first().click(); await page.waitForTimeout(80); }
await page.getByRole('button', { name: /Check/ }).click(); await page.waitForTimeout(300);
res.buildChecked = await page.getByText(/My order also works|Correct|Right|✓/).count();
await shot('08-build-checked');

// the "Why?" breakdown on a word's example sentence
const vid = await page.evaluate(async () => { const v = await (await fetch('/data/vocab.json')).json(); return v.find((x) => x.l === 5 && x.s && x.s.length > 1 && x.w === '書く')?.id ?? v.find((x) => x.s && x.s.length)?.id; });
await go('/vocab/' + encodeURIComponent(vid));
res.whyBtns = await page.getByText('Why? How it’s built').count();
await page.getByText('Why? How it’s built').first().click(); await page.waitForTimeout(400);
res.whyPanel = await page.getByText(/How it’s built · read the main verb/).count();
res.whyMain = await page.getByText(/^MAIN /).count();
const gp = page.locator('text=Grammar it uses').locator('..').locator('button').first();
if (await gp.count()) { await gp.click(); await page.waitForTimeout(200); res.whyGrammarOpen = await page.getByText('Full lesson, examples and quiz →').count(); }
await shot('09-vocab-why', true);

// kanji page shows sentences with Why?
await go('/kanji/' + encodeURIComponent('書'));
res.kanjiSentences = await page.getByText(/^In sentences/).count();
res.kanjiWhy = await page.getByText('Why? How it’s built').count();
await shot('10-kanji', true);

// grammar in course order; detail shows where it sits in the course
await go('/grammar'); res.grammarUnits = await page.locator('h2 a[href^="/course/"]').count(); await shot('11-grammar', true);
await go('/grammar/n5-te-kudasai'); res.courseNav = await page.getByText(/brick \d+ of \d+/).count(); await shot('12-grammar-detail');
await go('/anatomy/particles'); res.anatomyNav = await page.getByText(/brick \d+ of \d+/).count();

// kana quiz tab, Today card
await go('/kana?tab=quiz'); res.kanaTab = await page.getByText('Start quiz').count(); await shot('13-kana-tab', true);
await go('/'); res.todayCourse = await page.getByText(/Continue →/).count(); await shot('14-today');
await go('/mistakes'); res.quizMistakeLabel = await page.getByText(/kana quiz|sentence building/).count();

console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
