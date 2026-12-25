// Moving everyone to another game together: the TV picks "Switch game", every phone follows into the next
// game's lobby in the same room with its name, and a TV watching a phone-hosted game follows too.
// Run: npm run switche2e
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
}).listen(8792);
const relay = await startRelay(8791);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8791', BASE = 'http://localhost:8792/';
const hook = p => p.evaluate(() => { const h = window.__lr || window.__k; return h ? { code: h.code, names: Object.values(h.s.players).map(x => x.name).sort(), rids: Object.keys(h.s.players).join(' '), game: h.s.game || (h.s.quiz ? 'quiz' : '') } : null; }).catch(() => null);
async function until(p, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { const v = await fn(); if (v) return v; await p.waitForTimeout(250); } return null; }
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

try {
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`${BASE}?tv&${R}`);
  const code = (await until(tv, async () => (await hook(tv))?.code))
  check(/^[A-Z]{4}$/.test(code || ''), 'Xmas Quiz TV opened room ' + code);
  const phones = [];
  for (const nm of ['Ann', 'Bob']) {
    const p = await (await phoneCtx()).newPage(); p.on('pageerror', e => errors.push(nm + ': ' + e.message));
    await p.goto(`${BASE}?join=${code}&${R}`); await p.fill('#name', nm); await p.click('[data-a=join]'); phones.push(p);
  }
  check(!!(await until(tv, async () => (await hook(tv))?.names.length === 2)), 'two phones in the quiz lobby');

  // the TV moves everyone along: quiz -> snakes -> race -> Mistletoe Manor -> 1000 to 1 -> quiz, same code all the way
  for (const [dir, game] of [['snakes/', 'snakes'], ['race/', 'race'], ['mystery/', 'mystery'], ['champions/', 'champions'], ['mince/', 'mince'], ['1000/', '1000to1'], ['', 'quiz']]) {
    await tv.click('[data-a=switchask]'); await tv.waitForSelector(`[data-a=switch][data-v="${dir}"]`);
    await tv.click(`[data-a=switch][data-v="${dir}"]`);
    await tv.waitForURL(u => new URL(u).pathname === '/' + dir, { timeout: 10000 }).catch(() => {});
    const st = await until(tv, async () => { const h = await hook(tv); return h && h.game === game && h.names.length === 2 ? h : null; }, 20000);
    check(!!st && st.code === code && st.names.join() === 'Ann,Bob', `TV switched to ${game || 'quiz'}: same code, Ann and Bob came along ${JSON.stringify(st || await hook(tv))}`);
    for (const p of phones) { await p.waitForURL(u => new URL(u).pathname === '/' + dir, { timeout: 8000 }).catch(() => {}); check(new URL(p.url()).pathname === '/' + dir, `a phone followed to /${dir} (${p.url()})`); }
  }

  // a phone hosting (snakes): the hosting phone switches to the quiz; the other phone and a watching TV follow
  const hp = await (await phoneCtx()).newPage(); hp.on('pageerror', e => errors.push('host phone: ' + e.message));
  await hp.goto(`${BASE}snakes/?host&${R}`); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode', { timeout: 10000 });
  const c2 = (await hp.textContent('.hcode')).trim();
  const gp = phones[0]; await gp.goto(`${BASE}snakes/?join=${c2}&${R}`);
  await gp.waitForTimeout(500); if (await gp.$('#name')) { await gp.fill('#name', 'Ann'); await gp.click('[data-a=join]'); }
  await tv.goto(`${BASE}snakes/?watch=${c2}&${R}`); await tv.waitForTimeout(1500);
  await hp.waitForTimeout(800);
  await hp.click('[data-a=h-switch]'); await hp.click('[data-a=switch][data-v=""]');
  await hp.waitForURL(u => new URL(u).pathname === '/', { timeout: 10000 }).catch(() => {});
  const hs = await until(hp, async () => { const h = await hook(hp); return h && h.game === 'quiz' && h.names.join() === 'Ann,Dad' ? h : null; }, 20000);
  check(!!hs && hs.code === c2, 'host phone moved to the quiz with Dad and Ann, same code ' + JSON.stringify(hs || await hook(hp)));
  check(!!(await hp.$('.hostcard, [data-a=start]')), 'host phone is in the quiz lobby, no name to type');
  await gp.waitForURL(u => new URL(u).pathname === '/', { timeout: 8000 }).catch(() => {});
  check(new URL(gp.url()).pathname === '/', 'the other phone followed to the quiz ' + gp.url());
  await tv.waitForURL(u => new URL(u).pathname === '/', { timeout: 8000 }).catch(() => {});
  check(new URL(tv.url()).pathname === '/' && tv.url().includes('watch=' + c2), 'the watching TV followed to the quiz ' + tv.url());
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'switch ok');
process.exit(fails ? 1 : 0);
