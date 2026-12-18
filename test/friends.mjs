// Friends end to end (the Brinkline system): three phones, friend codes, a request accepted, then one
// friend asks to join a race and another is invited into it. Run: npm run friendstest
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': 'text/html' }); res.end(readFileSync(p));
}).listen(8798);
const relay = await startRelay(8797);
const R = 'relay=ws://localhost:8797', BASE = 'http://localhost:8798/';
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
async function phone(name, url) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(name + ': ' + e.message));
  await p.goto(url); return p;
}
const fcOf = async p => (await p.textContent('.fc')).replace(/[^A-Z]/g, '');
try {
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`${BASE}?tv&${R}`);
  await tv.waitForFunction(() => window.__lr && window.__lr.code, null, { timeout: 8000 });
  const room = await tv.evaluate(() => window.__lr.code);

  const A = await phone('Ann', `${BASE}?join=${room}&${R}`);
  await A.fill('#name', 'Ann'); await A.click('[data-a=join]'); await A.waitForSelector('[data-a=pace]');
  const B = await phone('Ben', `${BASE}?play&${R}`);
  await B.fill('#name', 'Ben');
  const C = await phone('Cat', `${BASE}?play&${R}`);
  await C.fill('#name', 'Cat');
  await B.waitForTimeout(1500); // the typed names reach the friends hub

  // Ann shares her friend code; Ben and Cat add it, Ann accepts both
  await A.click('[data-a=friends]'); await A.waitForFunction(() => /[A-Z]{3}-[A-Z]{3}/.test(document.querySelector('.fc')?.textContent || ''));
  const annCode = await fcOf(A);
  check(annCode.length === 6, 'Ann has a friend code ' + annCode);
  for (const P of [B, C]) {
    await P.click('[data-a=friends]'); await P.waitForFunction(() => /[A-Z]{3}-[A-Z]{3}/.test(document.querySelector('.fc')?.textContent || ''));
    await P.click('[data-a=fr-add]');
    for (const ch of annCode) await P.click(`[data-a=fr-letter][data-l="${ch}"]`);
    await P.click('[data-a=fr-send]');
  }
  await A.waitForFunction(() => document.querySelectorAll('[data-a=fr-accept]').length === 2, null, { timeout: 5000 });
  await A.screenshot({ path: SHOTS + '/6-friends-requests.png' });
  await A.click('[data-a=fr-accept] >> nth=0'); await A.waitForTimeout(300);
  await A.click('[data-a=fr-accept] >> nth=0');
  await B.waitForFunction(() => /in a race lobby/.test(document.querySelector('.flist')?.textContent || ''), null, { timeout: 5000 });
  check(true, 'friends see Ann is in a race lobby');

  // Ben asks to join; Ann lets him in; Ben lands in the room
  await B.click('[data-a=fr-ask]');
  await A.waitForSelector('[data-a=fr-yes]', { timeout: 5000 });
  await A.screenshot({ path: SHOTS + '/6-friends-ask.png' });
  await A.click('[data-a=fr-yes]');
  await B.waitForSelector('[data-a=pace]', { timeout: 8000 });
  check(true, 'Ben asked to join and was let in');

  // Ann invites Cat from her friends list; Cat accepts the invite
  await A.waitForSelector('.frow:has-text("Cat") [data-a=fr-invite]', { timeout: 5000 });
  await A.screenshot({ path: SHOTS + '/6-friends-list.png' });
  await A.click('.frow:has-text("Cat") [data-a=fr-invite]');
  await C.waitForSelector('[data-a=fr-yes]', { timeout: 5000 });
  await C.screenshot({ path: SHOTS + '/6-friends-invite.png' });
  await C.click('[data-a=fr-yes]');
  await C.waitForSelector('[data-a=pace]', { timeout: 8000 });
  check(true, 'Cat was invited and joined');
  const n = await tv.evaluate(() => Object.keys(window.__lr.s.players).length);
  check(n === 3, 'the TV sees all three phones (' + n + ')');
} catch (e) { fails++; console.log('FAIL', e); }
check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
await browser.close(); relay.close(); web.close();
console.log(fails ? fails + ' failures' : 'friends ok');
process.exit(fails ? 1 : 0);
