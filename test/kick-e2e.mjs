// Removing a player: the host (TV or hosting phone) throws someone out, their phone says so, and the same phone
// can't come back into that game. Also: a player's phone can't pretend to be the host to the other phones.
// Run: npm run kicke2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import WebSocket from 'ws';
import { startRelay } from './.relay.mjs';
import { open } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8788);
const relay = await startRelay(8787);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8787', BASE = 'http://localhost:8788/';
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
try {
  // ---- Xmas Quiz with a TV host ----
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`${BASE}?tv&${R}`);
  await tv.waitForFunction(() => window.__lr && window.__lr.code, null, { timeout: 15000 });
  const code = await tv.evaluate(() => window.__lr.code);
  const ann = await (await phoneCtx()).newPage(); ann.on('pageerror', e => errors.push('ann: ' + e.message));
  await ann.goto(`${BASE}?join=${code}&${R}`); await ann.fill('#name', 'Ann'); await ann.click('[data-a=join]'); await ann.waitForSelector('[data-a=pace]');
  const bobCtx = await phoneCtx(); const bob = await bobCtx.newPage(); bob.on('pageerror', e => errors.push('bob: ' + e.message));
  await bob.goto(`${BASE}?join=${code}&${R}`); await bob.fill('#name', 'Bob'); await bob.click('[data-a=join]'); await bob.waitForSelector('[data-a=pace]');

  // a stranger in the room sends a fake "go to another game" and a fake screen: phones ignore it
  const fake = new WebSocket(`ws://localhost:8787/ws?code=${code}&name=Eve&rid=eve1`, { headers: { Origin: 'http://localhost:8788' } });
  await new Promise(r => fake.once('message', r));
  fake.send(JSON.stringify({ t: 'goto', dir: 'snakes/', code }));
  fake.send(JSON.stringify({ t: 'state', s: { phase: { k: 'over' }, players: {}, v: 999999 }, now: Date.now() }));
  await ann.waitForTimeout(1500);
  check(!ann.url().includes('snakes') && await ann.$('[data-a=pace]') !== null, "a phone ignores fake messages that don't come from the host");
  fake.close();

  await open(tv, 'people');
  await tv.click('[data-a=kick] >> text=Bob');
  await tv.waitForSelector('[data-a=kickyes]');
  check(/Remove Bob/.test(await tv.textContent('.kickask')), 'TV asks before removing');
  await tv.screenshot({ path: SHOTS + '/kick-tv-ask.png' });
  await tv.click('[data-a=kickyes]');
  await bob.waitForFunction(() => /Removed/.test(document.body.textContent), null, { timeout: 5000 });
  check(true, "Bob's phone says he was removed");
  await bob.screenshot({ path: SHOTS + '/kick-phone-removed.png' });
  await tv.waitForTimeout(300);
  const names = await tv.evaluate(() => Object.values(window.__lr.s.players).map(p => p.name));
  check(names.length === 1 && names[0] === 'Ann', 'only Ann is left in the lobby: ' + names.join(','));
  // Bob tries again from the same phone
  await bob.goto(`${BASE}?join=${code}&${R}`);
  if (await bob.$('#name')) { await bob.fill('#name', 'Bob'); await bob.click('[data-a=join]'); }
  await bob.waitForFunction(() => /Removed/.test(document.body.textContent), null, { timeout: 5000 });
  await tv.waitForTimeout(300);
  check(await tv.evaluate(() => Object.keys(window.__lr.s.players).length) === 1, 'the removed phone is turned away if it comes back');

  // ---- 1000 to 1 with a phone hosting ----
  const host = await (await phoneCtx()).newPage(); host.on('pageerror', e => errors.push('host: ' + e.message));
  await host.goto(`${BASE}1000/?${R}`);
  await host.click('#c-host');
  await host.fill('#name', 'Attila'); await host.click('[data-a=join]');
  await host.waitForSelector('.hostcard', { timeout: 10000 });
  const code2 = await host.evaluate(() => window.__k.code);
  const cat = await (await phoneCtx()).newPage(); cat.on('pageerror', e => errors.push('cat: ' + e.message));
  await cat.goto(`${BASE}1000/?join=${code2}&${R}`); await cat.fill('#name', 'Cat'); await cat.click('[data-a=join]');
  await cat.waitForSelector('.hint.center');
  await open(host, 'people'); await host.waitForSelector('[data-a=kick]');
  check(!(await host.$$eval('[data-a=kick]', bs => bs.map(b => b.textContent))).some(t => t.includes('Attila')), "the host phone can't remove itself");
  await host.click('[data-a=kick] >> text=Cat');
  await host.click('[data-a=kickyes]');
  await cat.waitForFunction(() => /Removed/.test(document.body.textContent), null, { timeout: 5000 });
  await host.waitForTimeout(300);
  check(await host.evaluate(() => Object.values(window.__k.s.players).every(p => p.name !== 'Cat')), 'a hosting phone can remove a player');
  await host.screenshot({ path: SHOTS + '/kick-hostphone.png' });
} catch (e) { fails++; console.log('FAIL', e); }
check(!errors.length, 'no page errors ' + errors.join(' | '));
await browser.close(); relay.close(); web.close();
console.log(fails ? `${fails} failures` : 'kick ok');
process.exit(fails ? 1 : 0);
