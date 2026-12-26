// The party layer when things go wrong at the worst moment, played in Mistletoe Manor: a phone's screen redrawn under a finger,
// and a TV whose link is dead but still says it is open.
// Run after a build, with the relay bundled as in npm run e2e: node --no-warnings test/party-link-e2e.mjs
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { open as openPanel } from './panels.mjs';

const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8872);
const relay = await startRelay(8871);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8871', URL0 = 'http://localhost:8872/mystery/';
async function open(url, name, phone) {
  const p = await (await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 720 } })).newPage();
  p.on('pageerror', e => errors.push(name + ': ' + e.message));
  await p.addInitScript(() => { const W = window.WebSocket; window.__socks = []; window.WebSocket = class extends W { constructor(...a) { super(...a); window.__socks.push(this); } }; });
  await p.goto(url); return p;
}
const look = tv => tv.evaluate(() => { const k = window.__k; return { now: k.now(), wall: Date.now(), k: k.s.phase.k, code: k.code, socks: window.__socks.length, who: Object.fromEntries(Object.values(k.s.players).map(p => [p.name, p.suspect])) }; });
try {
  const tv = await open(`${URL0}?tv&${R}&seed=5`, 'tv'); await tv.waitForFunction(() => window.__k && window.__k.code);
  const code = (await look(tv)).code, [ann, bob] = await Promise.all(['Ann', 'Bob'].map(async n => { const p = await open(`${URL0}?join=${code}&${R}`, n, true); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-suspect]'); return p; }));
  await tv.waitForFunction(() => Object.keys(window.__k.s.players).length === 2); await ann.waitForTimeout(500);

  // 1) Ann's finger is on a button when Bob changes the screen
  const was = await look(tv), b = await (await ann.$('[data-a=g-suspect]')).boundingBox();
  await ann.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await ann.mouse.down();
  await bob.click('[data-a=g-suspect]'); await ann.waitForTimeout(900); await ann.mouse.up(); await ann.waitForTimeout(700);
  const now = await look(tv);
  check(now.who.Bob !== was.who.Bob && now.who.Ann !== was.who.Ann, `a tap counts though the screen changed under the finger ${JSON.stringify([was.who, now.who])}`);
  check(await ann.evaluate(c => (document.querySelector('.mbadge') || {}).className.includes('p' + c), now.who.Ann), 'and the phone then shows the newest screen');

  // 2) the TV's link dies without closing, in the middle of a game
  await tv.evaluate(() => { const b = [...document.querySelectorAll('[data-a=start]')].find(x => !x.disabled); b.click(); });
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby'); await tv.waitForTimeout(500);
  const before = await look(tv);
  await tv.evaluate(() => { const w = window.__socks[window.__socks.length - 1]; w.onmessage = null; w.onclose = null; w.send = () => {}; window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} }; window.__Real = Object.getPrototypeOf(w.constructor); });
  await tv.waitForTimeout(8000); const mid = await look(tv); await tv.waitForTimeout(6000); const late = await look(tv);
  check(late.now - mid.now < 100 && late.k === mid.k, `the game's clock stands still while the TV can't hear anyone (${late.now - mid.now} ms in 6 s)`);
  check(mid.now - before.now < 7000, `it noticed within seconds (${mid.now - before.now} ms)`);
  await tv.evaluate(() => { window.WebSocket = window.__Real; });
  const ok = await tv.waitForFunction(() => { const k = window.__k; return Object.values(k.s.players).every(p => p.online) && (window.__t = window.__t || k.now()) < k.now() - 1000; }, null, { timeout: 15000 }).then(() => true, () => false);
  const back = await look(tv); check(ok && back.code === code, 'then it is back in the same room and the clock runs on');
  const [t, a, c] = await Promise.all([tv.evaluate(() => window.__k.now() - Date.now()), ...[ann, bob].map(p => p.evaluate(() => window.__now() - Date.now()))]);
  check(Math.abs(t - a) < 400 && Math.abs(t - c) < 400, `the phones' countdowns match the TV's again (${t}, ${a}, ${c})`);

  // 3) the TV's picture stays sharp however busy it gets, and high or low is kept
  const wide = () => tv.evaluate(() => document.getElementById('cv').width / innerWidth);
  await tv.evaluate(() => { const end = performance.now() + 5000; const spin = () => { const t = performance.now(); while (performance.now() - t < 150); if (t < end) setTimeout(spin, 0); }; spin(); }); await tv.waitForTimeout(6500);
  check(await wide() === 1, 'a TV that was too busy for a while still draws every dot of its screen');
  await tv.click('[data-s=play]').catch(() => {}); // the start screen, still up because the game was started behind it
  await openPanel(tv, 'settings'); await tv.waitForFunction(() => /a second, .* Sound /.test(document.getElementById('tvstat').textContent)); check(/ms ahead/.test(await tv.textContent('#tvstat')) && +(await tv.textContent('#tvstat')).match(/(\d+) ms ahead/)[1] > 100, 'the TV says how it is coping: ' + await tv.textContent('#tvstat'));
  await tv.click('[data-a=pic][data-v=off]'); check(!!(await tv.$('[data-a=pic][data-v=off].on')) && await wide() === 1, 'the picture can be set to high');
  await tv.goto(`http://localhost:8872/?menu&${R}`); await openPanel(tv, 'settings'); check(!!(await tv.$('[data-a=pic][data-v=off].on')), 'the main menu shows the same choice'); await tv.click('[data-a=pic][data-v=on]'); check(!!(await tv.$('[data-a=pic][data-v=on].on')), 'and can change it');
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'party link ok');
process.exit(fails ? 1 : 0);
