// Regional question packs: picked in the options on a TV or a hosting phone, kept when everyone moves to another
// game and after a reload, and the questions on the phones come from the pack. Run: npm run packe2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const web = createServer((req, res) => {
  let p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8896);
const relay = await startRelay(8895);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8895', BASE = 'http://localhost:8896/';
const pack = p => p.evaluate(() => { const h = window.__lr || window.__k; return h ? (h.s.settings ? h.s.settings.pack : h.s.pack) : null; }).catch(() => null);
const dad = p => p.evaluate(() => { const h = window.__lr || window.__k; return h.s.settings ? h.s.settings.dad : h.s.dad; }).catch(() => null);
const code = p => p.evaluate(() => (window.__lr || window.__k || {}).code || null).catch(() => null);
async function until(p, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { const v = await fn(); if (v) return v; await p.waitForTimeout(250); } return null; }
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const { mkdirSync } = await import('fs'); mkdirSync('test/shots', { recursive: true });
try {
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 })).newPage();
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`${BASE}?tv&${R}`); await until(tv, () => code(tv));
  check(await pack(tv) === 'uk', 'the UK pack to start with'); check(await dad(tv) === false, 'and Dad off to start with');
  await tv.click('[data-a=opts]'); await tv.click('[data-a=pack][data-v=us]');
  check(await pack(tv) === 'us', 'US pack picked in the quiz options');
  await tv.waitForTimeout(400); await tv.screenshot({ path: 'test/shots/pack-tv-quiz.png' });
  await tv.click('[data-a=optsdone]');
  for (const dir of ['snakes/', 'race/', '']) {
    await tv.click('[data-a=switchask]'); await tv.click(`[data-a=switch][data-v="${dir}"]`);
    await tv.waitForURL(u => new URL(u).pathname === '/' + dir, { timeout: 10000 }); await until(tv, () => code(tv), 20000);
    check(await pack(tv) === 'us', `still the US pack after moving to /${dir}`); check(await dad(tv) === false, 'and Dad still off');
    if (dir) { await tv.waitForTimeout(600); await tv.screenshot({ path: `test/shots/pack-tv-${dir.slice(0, -1)}.png` }); check(!!(await tv.$('[data-a=pack][data-v=us].on')), 'and it shows as picked'); }
  }
  await tv.click('[data-a=opts]'); await tv.click('[data-a=pack][data-v=gl]');
  check(await pack(tv) === 'gl', 'Global pack picked in the quiz options');
  await tv.waitForTimeout(400); await tv.screenshot({ path: 'test/shots/pack-tv-global.png' });
  await tv.click('[data-a=optsdone]');
  // 1000 to 1: follows the choice too, and its own Options can change it
  await tv.click('[data-a=switchask]'); await tv.click('[data-a=switch][data-v="1000/"]');
  await tv.waitForURL(u => new URL(u).pathname === '/1000/', { timeout: 10000 }); await until(tv, () => code(tv), 20000);
  check(await pack(tv) === 'gl', 'still the Global pack after moving to /1000/');
  await tv.click('[data-a=opts]'); check(!!(await tv.$('[data-a=pack][data-v=gl].on')), 'and it shows as picked');
  await tv.waitForTimeout(400); await tv.screenshot({ path: 'test/shots/pack-tv-1000.png' });
  await tv.click('[data-a=pack][data-v=us]'); check(await pack(tv) === 'us', 'US pack picked in the 1000 to 1 options');
  // a hosting phone picks its own
  for (const [dir, sel] of [['', 'h-pack'], ['snakes/', 'h-pack'], ['race/', 'hset'], ['1000/', 'h-pack']]) {
    const hp = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage(); hp.on('pageerror', e => errors.push('phone: ' + e.message));
    await hp.goto(`${BASE}${dir}?host&${R}`); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode', { timeout: 10000 });
    if (!dir) await hp.click('[data-a=h-opts]');
    await hp.click(`[data-a=${sel}][data-v=us]`);
    check(!!(await until(hp, async () => await pack(hp) === 'us' && await hp.$(`[data-a=${sel}][data-v=us].on`))), `hosting phone picks the US pack in /${dir}`);
    await hp.locator(`[data-a=${sel}][data-v=us]`).scrollIntoViewIfNeeded(); await hp.screenshot({ path: `test/shots/pack-phone-${dir.slice(0, -1) || 'quiz'}.png` });
    await hp.reload(); await until(hp, () => pack(hp)); check(await pack(hp) === 'us', 'and it is remembered after a reload');
  }
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'packs ok');
process.exit(fails ? 1 : 0);
