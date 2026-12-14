// Two-device sync test: a "PC" and an "Android phone" (separate browser profiles) sync through a fake
// GitHub Gist API that lives in this script. Everything is done through the real UI.
// Usage: node tests/e2e/sync.mjs <baseUrl> <screenshotDir>
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const TOKEN = 'ghp_TestToken1234567890abcdefXYZ';

// ---------------------------------------------------------------- fake GitHub
const gists = new Map();
let etagN = 0, calls = { get: 0, notModified: 0, patch: 0, create: 0, list: 0 };
const cors = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', 'access-control-allow-headers': 'Authorization, Content-Type, If-None-Match, Accept, X-GitHub-Api-Version', 'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS' };
const json = (route, status, body, extra = {}) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra }, body: body === undefined ? '' : JSON.stringify(body) });
async function fakeGitHub(route) {
  const req = route.request();
  const url = new URL(req.url());
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  if (req.headers()['authorization'] !== `Bearer ${TOKEN}`) return json(route, 401, { message: 'Bad credentials' });
  const m = url.pathname.match(/^\/gists(?:\/([\w]+))?$/);
  if (!m) return json(route, 404, { message: 'Not Found' });
  const id = m[1];
  const view = (g, withContent) => ({ id: g.id, description: g.description, files: Object.fromEntries(Object.entries(g.files).map(([n, c]) => [n, withContent ? { filename: n, content: c, truncated: false } : { filename: n }])) });
  if (!id && req.method() === 'GET') { calls.list++; return json(route, 200, [...gists.values()].map((g) => view(g, false))); }
  if (!id && req.method() === 'POST') {
    calls.create++;
    const body = JSON.parse(req.postData());
    const g = { id: 'g' + (gists.size + 1), description: body.description, public: body.public, files: Object.fromEntries(Object.entries(body.files).map(([n, f]) => [n, f.content])), etag: `"e${++etagN}"` };
    gists.set(g.id, g);
    return json(route, 201, view(g, true), { etag: g.etag });
  }
  const g = gists.get(id);
  if (!g) return json(route, 404, { message: 'Not Found' });
  if (req.method() === 'GET') {
    calls.get++;
    if (req.headers()['if-none-match'] === g.etag) { calls.notModified++; return route.fulfill({ status: 304, headers: { ...cors, etag: g.etag } }); }
    return json(route, 200, view(g, true), { etag: g.etag });
  }
  if (req.method() === 'PATCH') {
    calls.patch++;
    const body = JSON.parse(req.postData());
    for (const [n, f] of Object.entries(body.files)) { if (f === null) delete g.files[n]; else g.files[n] = f.content; }
    g.etag = `"e${++etagN}"`;
    return json(route, 200, view(g, true), { etag: g.etag });
  }
  return json(route, 405, {});
}

// ---------------------------------------------------------------- devices
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true });
const errors = [];
async function device(name, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route('https://api.github.com/**', fakeGitHub);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${name} console: ${m.text()}`); });
  page.on('dialog', (d) => d.accept());
  return page;
}
const pc = await device('pc', { viewport: { width: 1360, height: 900 } });
const phone = await device('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' });
const go = async (p, path) => { await p.goto(base + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(600); };
const shot = (p, n) => p.screenshot({ path: `${out}/s${n}.png`, fullPage: true });
const syncNow = async (p) => { await go(p, '/settings#sync'); await p.getByRole('button', { name: 'Sync now' }).click(); await p.waitForFunction(() => !document.body.innerText.includes('Syncing…'), null, { timeout: 15000 }); await p.waitForTimeout(400); };
const addNote = async (p, text) => { await go(p, '/notes'); await p.getByRole('button', { name: '+ New note' }).click(); await p.locator('textarea[placeholder^="Mnemonic"]').fill(text); await p.getByRole('button', { name: /^Save/ }).click(); await p.waitForTimeout(300); };
const res = {};

// 1. a wrong token is refused with a clear message
await go(pc, '/settings#sync');
await pc.locator('input[placeholder^="ghp_"]').fill('ghp_wrongwrongwrongwrongwrong');
await pc.getByRole('button', { name: 'Connect' }).click();
await pc.waitForTimeout(800);
res.badToken = await pc.getByText(/rejected the token/).count();

// 2. PC connects (creates the cloud copy), studies, writes a note
await pc.locator('input[placeholder^="ghp_"]').fill(TOKEN);
await pc.getByRole('button', { name: 'Connect' }).click();
await pc.getByText('Connected. This device is now synced.').waitFor({ timeout: 15000 });
res.gistCreated = gists.size;
await addNote(pc, 'PCで書いたメモ: 晴 = 日 + 青');
await addNote(pc, 'to be deleted on the phone');
await go(pc, '/practice/vocab?kind=youhou&l=3&n=10');
for (let i = 0; i < 3; i++) { await pc.locator('button.jp:not([disabled])').nth(i % 4).click(); await pc.waitForTimeout(150); await pc.keyboard.press('Enter'); await pc.waitForTimeout(200); }
await go(pc, '/mistakes');
res.pcMistakes = await pc.getByText('用法').count();
await go(pc, '/settings');
await pc.getByText('Furigana (readings over kanji)').waitFor();
await pc.getByRole('button', { name: '明朝' }).click(); // a synced preference
await syncNow(pc);
res.pcStatus = await pc.getByText(/Synced just now/).count();
await shot(pc, '01-pc-connected');

// 3. phone opens a setup link (as if it scanned the QR code) and gets everything
await go(phone, `/settings#sync=${TOKEN}`);
await phone.waitForTimeout(2500);
res.phoneHashCleared = !(await phone.evaluate(() => location.hash.includes('sync=')));
await go(phone, '/notes');
await phone.getByText('PCで書いたメモ').waitFor({ timeout: 10000 }).catch(() => {});
res.phoneSeesPcNotes = await phone.getByText('PCで書いたメモ').count();
await go(phone, '/mistakes');
res.phoneSeesMistakes = await phone.getByText('用法').count();
await go(phone, '/settings');
res.phoneGotFont = await phone.evaluate(() => document.documentElement.dataset.jpfont);
await shot(phone, '02-phone-synced');

// 4. phone adds a note and deletes one of the PC's, then syncs
await addNote(phone, 'スマホから: 用法 is about collocations');
await go(phone, '/notes');
const card = phone.locator('div.shadow-md', { hasText: 'to be deleted on the phone' }).getByRole('button', { name: 'delete' });
await card.click();
await phone.waitForTimeout(400);
await syncNow(phone);

// 5. PC comes back to the foreground: it pulls on its own (no button)
await go(pc, '/notes');
await pc.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await pc.waitForTimeout(2500);
await go(pc, '/notes');
await pc.getByText('スマホから').waitFor({ timeout: 10000 }).catch(() => {});
res.pcSeesPhoneNote = await pc.getByText('スマホから').count();
res.pcDeletionArrived = (await pc.getByText('to be deleted on the phone').count()) === 0;
res.pcKeepsOwnNote = await pc.getByText('PCで書いたメモ').count();
await shot(pc, '03-pc-after-phone');

// 6. nothing changed → no upload; polling uses the cheap "not modified" answer
const before = calls.patch;
await syncNow(pc);
await syncNow(phone);
res.idleSyncUploads = calls.patch - before;

// 7. the setup QR code renders; device list shows both
await go(pc, '/settings#sync');
await pc.getByRole('button', { name: 'Show QR code' }).click();
res.qr = await pc.getByRole('img', { name: 'Setup QR code' }).count();
res.devicesListed = await pc.getByText('last saved').count();
await shot(pc, '04-pc-qr');
res.badge = await phone.getByText(/Synced|Syncing/).count();

// 8. offline: phone works offline and catches up when back online
await phone.context().setOffline(true);
const patchesBefore = calls.patch;
await addNote(phone, 'offline note');
res.offlinePatches = calls.patch - patchesBefore;
await phone.context().setOffline(false);
await phone.evaluate(() => window.dispatchEvent(new Event('online')));
// the phone uploads by itself once the network is back (wait for it, up to 20 s)
for (let i = 0; i < 40 && calls.patch === patchesBefore; i++) await phone.waitForTimeout(500);
res.onlinePatches = calls.patch - patchesBefore;
await syncNow(pc);
await go(pc, '/notes');
await pc.getByText('offline note').waitFor({ timeout: 10000 }).catch(() => {});
res.offlineNoteArrived = await pc.getByText('offline note').count();

const g = [...gists.values()][0];
res.gistSecret = g.public === false;
res.gistFiles = Object.keys(g.files);
res.calls = calls;
console.log(JSON.stringify({ ...res, errors }, null, 1));
await browser.close();
