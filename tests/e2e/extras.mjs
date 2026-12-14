// Extras: Anki deck audio import, the calendar reminder file, a full mock where the timer runs out (fake clock),
// and the readiness estimate on Stats.
// Usage: node tests/e2e/extras.mjs <baseUrl> <screenshotDir> [mobile]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { zipSync } from 'fflate';
import initSqlJs from 'sql.js';
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const mobile = process.argv[4] === 'mobile';
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ acceptDownloads: true, ...(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } }) });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
page.on('dialog', (d) => void d.accept());
const pre = mobile ? 'm-' : '';
const res = {};

// ---- a small current-format deck (anki21b + zstd), like Anki 23+ exports, with a real mp3
const SQL = await initSqlJs();
const mp3dir = 'public/data/audio/listening';
const mp3 = fs.readFileSync(path.join(mp3dir, fs.readdirSync(mp3dir).find((f) => f.endsWith('.mp3'))));
const db = new SQL.Database();
db.run('CREATE TABLE notes (id integer primary key, mid integer, flds text)');
db.run('CREATE TABLE fields (ntid integer, ord integer, name text)');
db.run('CREATE TABLE col (models text)'); db.run("INSERT INTO col VALUES ('{}')");
['Word', 'Word Reading', 'Word Audio', 'Sentence', 'Sentence Audio'].forEach((n, i) => db.run('INSERT INTO fields VALUES (1,?,?)', [i, n]));
[['食べる', 'たべる', '[sound:taberu.mp3]', '', '[sound:s.mp3]'], ['学校', 'がっこう', '[sound:gakkou.mp3]', '', ''], ['はし', 'はし', '[sound:hashi.mp3]', '', ''], ['宇宙船', 'うちゅうせん', '[sound:x.mp3]', '', '']]
  .forEach((n, i) => db.run('INSERT INTO notes VALUES (?,1,?)', [i + 1, n.join('\x1f')]));
const names = ['taberu.mp3', 'gakkou.mp3', 'hashi.mp3', 'x.mp3', 's.mp3'];
const enc = new TextEncoder();
const varint = (n) => { const o = []; while (n >= 128) { o.push((n % 128) | 128); n = Math.floor(n / 128); } o.push(n); return o; };
const proto = names.flatMap((nm) => { const b = [...enc.encode(nm)]; const e = [0x0a, ...varint(b.length), ...b]; return [0x0a, ...varint(e.length), ...e]; });
const zstd = (b) => new Uint8Array(zlib.zstdCompressSync(b));
const files = { 'collection.anki2': new SQL.Database().export(), 'collection.anki21b': zstd(db.export()), media: zstd(Uint8Array.from(proto)) };
names.forEach((_, i) => { files[String(i)] = zstd(new Uint8Array(mp3)); });
const apkg = path.join(os.tmpdir(), `test-deck-${process.pid}.apkg`);
fs.writeFileSync(apkg, zipSync(files));

await page.goto(base + '/settings', { waitUntil: 'networkidle' });
const anki = page.locator('section', { hasText: 'Word audio from Anki decks' });
res.ankiEmpty = await anki.getByText('No imported recordings yet.').count();
await anki.locator('input[type=file]').setInputFiles(apkg);
await anki.getByText(/recordings matched words in the app/).waitFor({ timeout: 30000 });
res.ankiResult = await anki.locator('p', { hasText: 'recordings matched' }).innerText();
res.ankiStored = await anki.getByText(/words use imported recordings/).innerText();
res.media = await page.evaluate(() => new Promise((r) => { const q = indexedDB.open('jlpt-crunch'); q.onsuccess = () => { const g = q.result.transaction('media').objectStore('media').getAll(); g.onsuccess = () => r(g.result.map((x) => `${x.key} ${x.blob.type} ${x.blob.size}`)); }; }));
res.mp3Size = mp3.length;
await anki.screenshot({ path: `${out}/${pre}extras-01-anki.png` });
// the imported recording plays instead of the computer voice
await page.evaluate(() => { window.__played = []; const orig = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__played.push(this.src.slice(0, 5)); return orig.call(this); }; });
await anki.getByRole('button', { name: /Play a random imported word/ }).click();
await page.waitForTimeout(800);
res.played = await page.evaluate(() => window.__played);
fs.rmSync(apkg);

// ---- calendar reminders
const rem = page.locator('section', { hasText: 'Daily reminders' });
await rem.locator('input[type=time]').first().fill('07:45');
const [dl] = await Promise.all([page.waitForEvent('download'), rem.getByRole('button', { name: /Download calendar file/ }).click()]);
const ics = fs.readFileSync(await dl.path(), 'utf8');
res.icsName = dl.suggestedFilename();
res.icsEvents = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
res.icsFirst = (ics.match(/DTSTART:\d{8}T\d{6}/) ?? [])[0];
res.icsExam = ics.includes('SUMMARY:JLPT N3 exam');
res.icsMocks = (ics.match(/full N3 mock/g) ?? []).length;
res.icsAlarms = (ics.match(/BEGIN:VALARM/g) ?? []).length;
res.icsEvening = (ics.match(/-evening@study-plan/g) ?? []).length;
res.icsUrl = (ics.match(/^URL:(.*)$/m) ?? [])[1];
await rem.screenshot({ path: `${out}/${pre}extras-02-reminders.png` });

// ---- a full N3 mock where the time runs out (fake clock, fast-forwarded)
const p2 = await ctx.newPage();
p2.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
p2.on('dialog', (d) => void d.accept());
await p2.clock.install();
await p2.goto(base + '/practice/mock', { waitUntil: 'networkidle' });
await p2.getByRole('button', { name: 'N3', exact: true }).click();
await p2.getByRole('button', { name: 'Start N3 full mock' }).click();
await p2.waitForURL(/mock\/run/);
await p2.getByRole('button', { name: /^Start/ }).click();
res.fullStart = await p2.getByText(/⏱ 30:00|⏱ 29:5\d/).count();
await p2.locator('main section').first().locator('button.rounded-xl').first().click();
await p2.clock.fastForward('10:00');
await p2.waitForTimeout(300);
res.after10 = (await p2.getByText(/⏱ \d+:\d\d/).innerText()).trim();
await p2.clock.fastForward('20:05');
await p2.getByText(/Time’s up/).waitFor({ timeout: 10000 });
res.timeUp1 = await p2.locator('main').getByText(/Time’s up/).innerText();
res.section2 = await p2.locator('main h2').innerText();
await p2.screenshot({ path: `${out}/${pre}extras-03-timeup.png`, fullPage: true });
await p2.getByRole('button', { name: /^Start/ }).click();
res.section2Timer = (await p2.getByText(/⏱ \d+:\d\d/).innerText()).trim();
await p2.clock.fastForward(70 * 60_000 + 5000);
await p2.getByText(/Time’s up/).waitFor({ timeout: 10000 });
res.section3 = await p2.locator('main h2').innerText();
await p2.getByRole('button', { name: /^Start listening/ }).click();
await p2.getByRole('button', { name: 'End section early' }).click();
await p2.waitForURL(/mock\/report/, { timeout: 30000 });
await p2.getByText('/ 180').first().waitFor();
res.reportBlank = await p2.locator('main li', { hasText: 'left blank' }).allInnerTexts();
await p2.screenshot({ path: `${out}/${pre}extras-04-report.png`, fullPage: true });
await p2.close();

// ---- readiness on Stats
await page.goto(base + '/stats', { waitUntil: 'networkidle' });
const ready = page.locator('section', { hasText: 'Exam readiness (N3)' });
await ready.getByText('estimated score').waitFor({ timeout: 15000 });
res.readyScore = await ready.locator('.text-4xl').innerText();
res.readyVerdict = await ready.getByText(/On track|Not yet|Total is enough/).innerText();
res.readyBars = await ready.locator('.bg-ink').count();
res.readyWeak = await ready.getByText('Weakest question types').count();
await page.screenshot({ path: `${out}/${pre}extras-05-stats.png`, fullPage: true });

// ---- priorities: Today's "N3 …" links open N3 directly; Priority order warns while N5/N4 are unchecked
await page.goto(base + '/', { waitUntil: 'networkidle' });
const pri = page.locator('section', { hasText: 'What matters most right now' });
res.priorityLinks = await pri.locator('a[href*="/learn"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
await page.goto(base + '/learn?track=vocab', { waitUntil: 'networkidle' });
const warn = page.getByText(/N5\/N4 words haven’t been checked yet/);
await warn.waitFor({ timeout: 15000 });
res.learnWarning = await warn.innerText();
await page.screenshot({ path: `${out}/${pre}extras-06-learn-warning.png`, fullPage: true });
await page.getByRole('button', { name: 'Learn N3 now' }).click();
res.learnUrl = new URL(page.url()).search;
res.warningGone = (await warn.count()) === 0;
await page.getByRole('button', { name: /^Start a batch/ }).click();
await page.waitForTimeout(800);
res.firstLesson = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160);
await page.screenshot({ path: `${out}/${pre}extras-07-learn-n3.png`, fullPage: true });
await page.goto(base + '/learn?track=grammar&l=3', { waitUntil: 'networkidle' });
res.grammarN3Selected = await page.getByRole('button', { name: 'N3', exact: true }).getAttribute('aria-pressed');
await page.getByRole('button', { name: /^Start a batch/ }).click();
await page.waitForTimeout(800);
res.firstGrammar = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 120);

res.errors = errors;
console.log(JSON.stringify(res, null, 1));
await browser.close();
