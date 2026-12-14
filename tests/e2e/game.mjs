// Game layer: the daily goal ring, quests, XP pop-ups, combos with sound, chests, level-up and goal
// celebrations, the knowledge-check chest, trophies, and the off switch. Fresh profile.
// Usage: node tests/e2e/game.mjs <baseUrl> <screenshotDir> [mobile]
import * as wanakana from 'wanakana';
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
// count synthesized notes and confetti canvases
await ctx.addInitScript(() => {
  window.__tones = 0; window.__confetti = 0;
  const A = window.AudioContext;
  if (A) window.AudioContext = class extends A { createOscillator() { window.__tones++; return super.createOscillator(); } };
  const add = Element.prototype.appendChild;
  Element.prototype.appendChild = function (n) { if (n instanceof HTMLCanvasElement && n.style.pointerEvents === 'none') window.__confetti++; return add.call(this, n); };
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
page.on('dialog', (d) => void d.accept());
const pre = mobile ? 'm-' : '';
const shot = (n, full = false) => page.screenshot({ path: `${out}/${pre}game-${n}.png`, fullPage: full });
const res = {};
const idb = (store, key) => page.evaluate(([s, k]) => new Promise((r) => { const q = indexedDB.open('jlpt-crunch'); q.onsuccess = () => { const g = q.result.transaction(s).objectStore(s).get(k); g.onsuccess = () => r(g.result?.value ?? g.result); }; }), [store, key]);
const toasts = () => page.locator('[aria-live=polite] button').allInnerTexts();
const seenToasts = new Set(), everSeen = new Set();
const grab = async () => { for (const t of await toasts()) { const x = t.replace(/\s+/g, ' ').trim(); seenToasts.add(x); everSeen.add(x); } };

// ---- 1. Today on a fresh profile
await page.goto(base + '/', { waitUntil: 'networkidle' });
const goal = page.locator('section', { hasText: 'Daily quests' });
await goal.waitFor({ timeout: 20000 });
res.freshGoal = (await goal.innerText()).replace(/\s+/g, ' ').slice(0, 140);
res.quests = await goal.locator('li').allInnerTexts();
res.bar = mobile ? await page.locator('main .sticky').first().innerText() : await page.locator('nav a[href$="/trophies"]').first().innerText();
await shot('01-today', true);
await grab();
res.freshToasts = [...seenToasts];

// a 1-minute daily budget, so one lesson batch fills today's goal
await page.evaluate(() => new Promise((r) => { const q = indexedDB.open('jlpt-crunch'); q.onsuccess = () => { const tx = q.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'dailyMinutes', value: 1 }); tx.oncomplete = () => r(); }; }));

// ---- 2. learn kana: typed answers are checked by the app, so they build a combo
async function kanaBatch(tag) {
  await page.goto(base + '/learn?track=kana', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Start a batch/ }).click();
  for (let i = 0; i < 6; i++) {
    const quiz = page.getByRole('button', { name: /^Quiz me/ });
    if (await quiz.count()) { await quiz.click(); break; }
    await page.getByRole('button', { name: /^Next/ }).click();
  }
  const combos = [];
  for (let i = 0; i < 30; i++) {
    if (await page.getByText('おつかれさま').count()) break;
    const ch = (await page.locator('main span.jp.text-8xl').first().innerText()).trim();
    const input = page.getByPlaceholder('type romaji');
    await input.fill(wanakana.toRomaji(ch));
    await input.press('Enter');
    await page.waitForTimeout(120);
    const pill = page.getByText(/🔥 \d+ combo/);
    if (await pill.count()) combos.push(await pill.innerText());
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    await grab();
  }
  res[`${tag}Combos`] = combos;
  await page.getByText('おつかれさま').waitFor({ timeout: 10000 });
  res[`${tag}Summary`] = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 200);
  await page.waitForTimeout(1800);
  await grab();
}
await kanaBatch('batch1');
await shot('02-summary');
res.tones = await page.evaluate(() => window.__tones);
// the chest
await page.getByRole('button', { name: /Reward chest/ }).click();
await page.locator('[role=status]').waitFor({ timeout: 5000 });
res.chest = await page.locator('[role=status]').innerText();
await shot('03-chest');
await page.waitForTimeout(2200);
await grab();
res.confetti = await page.evaluate(() => window.__confetti);

// second batch: the combo carries on to 10 → milestone toast
await kanaBatch('batch2');
await page.waitForTimeout(1500);
await grab();

// ---- 3. practice XP is logged per device and day
await page.goto(base + '/practice/vocab?kind=yomi&l=5&n=10', { waitUntil: 'networkidle' });
await page.waitForSelector('text=/1\\s*\\/\\s*\\d+/', { timeout: 20000 });
for (let i = 0; i < 3; i++) { await page.keyboard.press('1'); await page.waitForTimeout(150); await page.keyboard.press('Enter'); await page.waitForTimeout(150); }
await page.waitForTimeout(500);
res.gameLog = await idb('settings', 'gameLog');

// ---- 4. knowledge check: a chest opens by itself every 50 items
await page.goto(base + '/sweep?deck=v5', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Know it/ }).waitFor({ timeout: 20000 });
for (let i = 0; i < 90; i++) {
  if ([...seenToasts].some((t) => t.includes('50 items checked'))) break;
  const check = page.locator('main').getByText(/Spot-check|What does/);
  if (await page.getByRole('button', { name: /Know it/ }).count()) await page.getByRole('button', { name: /Know it/ }).click();
  else if (await check.count()) await page.locator('main .grid button').first().click();
  await page.waitForTimeout(60);
  await grab();
}
await page.waitForTimeout(1600);
await grab();

// ---- 5. Today again: ring done, quests moving, level above 1
await page.goto(base + '/', { waitUntil: 'networkidle' });
await goal.waitFor();
await page.waitForTimeout(1500);
await grab();
res.todayGoal = (await goal.innerText()).replace(/\s+/g, ' ').slice(0, 900);
await shot('04-today-after', true);

// ---- 6. trophies page
await page.goto(base + '/trophies', { waitUntil: 'networkidle' });
await page.getByText(/Trophies · \d+\/\d+/).waitFor({ timeout: 15000 });
res.trophyHead = await page.getByText(/Trophies · \d+\/\d+/).innerText();
res.unlocked = await page.getByText('✓ unlocked').count();
res.ranks = await page.locator('section', { hasText: 'Each rank title' }).locator('li').count();
await shot('05-trophies', true);

// ---- 7. reload: the hello toast doesn't come back; the off switch hides everything
seenToasts.clear();
await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
await grab();
res.reloadToasts = [...seenToasts];
await page.goto(base + '/settings', { waitUntil: 'networkidle' });
const mot = page.locator('section', { hasText: 'Motivation: XP, quests, sounds' });
await mot.locator('input[type=checkbox]').first().uncheck();
await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
res.offGoalCard = await page.locator('section', { hasText: 'Daily quests' }).count();
res.offBar = mobile ? await page.locator('main .sticky').count() : await page.locator('nav a[href$="/trophies"]').filter({ hasText: /Lv \d/ }).count();
await page.goto(base + '/settings', { waitUntil: 'networkidle' });
await mot.locator('input[type=checkbox]').first().check();

res.allToasts = [...everSeen];
res.errors = errors;
console.log(JSON.stringify(res, null, 1));
await browser.close();
