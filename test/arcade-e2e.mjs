// The arcade end to end: the real /arcade/ page in headless Chromium. A TV with two phones and two computers; a phone and the TV are reloaded; a phone hosts with no TV,
// the kitchen on every phone; and eight phones at once, counting the messages the relay would bill.
// Run: npm run gamee2e -- arcade   (screenshots: test/shots/a-*.png; ONLY=party, alone or eight for one part)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';
const SHOTS = 'test/shots', PORT = 8850 + Math.floor(Math.random() * 60) * 2; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => { const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); }).listen(PORT);
const relay = await startRelay(PORT + 1), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], check = (ok, m) => { console.log(ok ? 'ok  ' : 'FAIL', m); if (!ok) fails++; }, R = `relay=ws://localhost:${PORT + 1}`, U = `http://localhost:${PORT}/arcade/`;
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/a-${n}.png` }).catch(() => {});
async function open(url, name, view) {
  const p = await (await browser.newContext(view ? { viewport: view, isMobile: true, hasTouch: true, deviceScaleFactor: +(process.env.DSF || 1) } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: +(process.env.DSF || 1) })).newPage(); p.sent = 0; p.live = 0; p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|WebSocket|navigator.vibrate/.test(m.text())) errors.push(name + ': ' + m.text()); });
  p.on('websocket', ws => { ws.on('framesent', () => { p.sent++; }); ws.on('framereceived', f => { if (/"t":"live"/.test(f.payload)) p.live++; }); }); p.setDefaultTimeout(10000); await p.goto(url); return p;
}
const TALL = { width: 390, height: 760 }, FLAT = { width: 780, height: 380 };
const st = p => p.evaluate(() => { const s = window.__k.s, w = s.w; return { k: s.phase.k, round: s.round, stage: w && w.stage, t: w ? w.t : 0, m: w && w.m ? w.m.filter(q => q.i >= 0).map(q => ({ n: s.players[w.who[q.i].rid].name, x: q.x, y: q.y, want: q.want, cat: q.cat })) : [], pts: w && w.pts }; });
const till = async (p, f, ms) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(p); if (f(s)) return s; await p.waitForTimeout(100); } return s; };
const join1 = async (code, n, view = TALL) => { const p = await open(`${U}?join=${code}&${R}`, n, view); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('.acol'); return p; };
const padOn = p => p.waitForFunction(() => document.getElementById('pad')?.className.includes('on'), null, { timeout: 15000 }).then(() => true, () => false);
const stick = (p, x, y) => p.evaluate(([x, y]) => { const z = document.querySelector('#pad.on .pzone'); if (!z) return; const at = (dx, dy) => ({ clientX: 100 + dx * 54, clientY: innerHeight - 130 - dy * 54, pointerId: 7, bubbles: true }); if (x === null) { window.dispatchEvent(new PointerEvent('pointerup', at(0, 0))); window.__down = false; return; } if (!window.__down) { window.__down = true; z.dispatchEvent(new PointerEvent('pointerdown', at(0, 0))); } z.dispatchEvent(new PointerEvent('pointermove', at(x, y))); }, [x, y]);
const dashB = p => p.evaluate(() => { const b = document.querySelector('#pad.on [data-b=dash]'); if (!b) return; const r = b.getBoundingClientRect(), at = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 41, bubbles: true }; b.parentElement.dispatchEvent(new PointerEvent('pointerdown', at)); window.dispatchEvent(new PointerEvent('pointerup', at)); });
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** a thumb that turns about twice a second, and dashes now and then */
async function roam(p, secs) { const t0 = Date.now(); let i = 0; while (Date.now() - t0 < secs * 1000) { await stick(p, ...WAYS[Math.floor(Math.random() * 4)]); if (++i % 8 === 0) await dashB(p); await p.waitForTimeout(300 + Math.random() * 350); } await stick(p, null); }

async function party() {
  const tv = await open(`${U}?tv&${R}`, 'tv'); await tv.waitForFunction(() => window.__k && window.__k.code); await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=play]'); const code = await tv.evaluate(() => window.__k.code), [ann, leo] = await Promise.all([join1(code, 'Ann'), join1(code, 'Leo', FLAT)]);
  await press(tv, 'set:rounds', 0); for (let i = 0; i < 6; i++) await press(tv, 'bot'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(ann, 'phone-lobby'); await tv.click('[data-a=start]'); await till(tv, s => s.k === 'intro', 4000); await tv.waitForTimeout(1500); await shot(tv, 'tv-intro'); await shot(ann, 'phone-intro');
  await till(tv, s => s.k === 'play', 12000); check(await padOn(ann), 'the phone is a joystick'); await tv.waitForTimeout(1200); await shot(tv, 'tv-ready'); await till(tv, s => s.stage === 'go', 6000);
  await stick(ann, 0, 1); const a = await till(tv, s => s.m.find(m => m.n === 'Ann').want === 3, 2000); check(a.m.find(m => m.n === 'Ann').want === 3, 'the stick reaches the kitchen');
  const watch = (async () => { for (let i = 0; i < 3; i++) { await tv.waitForTimeout(3000); await shot(tv, 'tv-play' + i); } })(); await Promise.all([roam(ann, 10), roam(leo, 10), watch]); await ann.waitForTimeout(300); const say = await ann.textContent('.anote'); check(/You are a (mouse|cat)/.test(say), 'the phone says what you are: ' + say.slice(0, 40)); await shot(ann, 'phone-pad'); await shot(leo, 'phone-pad-wide');
  await leo.reload(); check(await padOn(leo), 'a reloaded phone is a joystick again'); const before = await st(tv); await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.s.w && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); const b = await st(tv); check(b.k === 'play' && b.t >= before.t - 2, 'a reloaded TV carries on');
  await tv.evaluate(() => { const w = window.__k.s.w; w.heat = w.heats - 1; w.stage = 'go'; w.clock = 0.2; }); await till(tv, s => s.k === 'result', 9000); await tv.waitForTimeout(2600); await shot(tv, 'tv-result'); await shot(ann, 'phone-result'); await till(tv, s => s.k === 'over', 14000); await tv.waitForTimeout(3000); await shot(tv, 'tv-over'); await shot(ann, 'phone-over'); check(/final count/i.test(await ann.textContent('body')), 'the final count');
}
async function alone() {
  const hp = await open(`${U}?host&${R}`, 'Dad', TALL); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:rounds', 0); for (let i = 0; i < 2; i++) await press(hp, 'h:bot'); const code = (await hp.textContent('.hcode')).trim(), [mo, kit] = await Promise.all([join1(code, 'Mo'), join1(code, 'Kit', FLAT)]); await hp.click('[data-a="h:start"]'); await till(hp, s => s.stage === 'go' && s.k === 'play', 20000);
  const s0 = [hp.sent, mo.live], t0 = Date.now(); await Promise.all([roam(mo, 8), roam(kit, 8), (async () => { await hp.waitForTimeout(4000); await shot(hp, 'alone-host'); await shot(mo, 'alone-phone'); await shot(kit, 'alone-wide'); })()]); const secs = (Date.now() - t0) / 1000; console.log('from the hosting phone', ((hp.sent - s0[0]) / secs).toFixed(1), 'a second'); check((hp.sent - s0[0]) / secs < 16, 'the hosting phone says little'); check((mo.live - s0[1]) / secs > 5, 'the other phones see it move');
  check(await kit.evaluate(() => { const c = document.querySelector('.aview'), d = c.getContext('2d').getImageData(0, c.height >> 1, c.width, 1).data, n = new Set(); for (let i = 0; i < d.length; i += 40) n.add(d[i] + ',' + d[i + 1]); return n.size > 5; }), 'the kitchen is on the phone');
  await hp.evaluate(() => { const w = window.__k.s.w; w.heat = w.heats - 1; w.stage = 'go'; w.clock = 0.2; }); await till(hp, s => s.k === 'over', 30000); await mo.waitForTimeout(800); await shot(mo, 'alone-over'); check(/final count/i.test(await mo.textContent('body')), 'everybody sees the final count');
}
/** what an evening costs: eight people, first with a TV and then without */
async function eight() {
  for (const tv of [true, false]) {
    const h = await open(tv ? `${U}?tv&${R}` : `${U}?host&${R}`, 'host', tv ? undefined : TALL); let code; if (tv) { await h.waitForFunction(() => window.__k && window.__k.code); await h.click('[data-s=play]'); code = await h.evaluate(() => window.__k.code); } else { await h.fill('#name', 'Host'); await h.click('[data-a=join]'); await h.waitForSelector('.hcode'); code = (await h.textContent('.hcode')).trim(); }
    const l = []; for (let i = tv ? 0 : 1; i < 8; i++) l.push(await join1(code, 'P' + i, { width: 300, height: 560 })); await h.click(tv ? '[data-a=start]' : '[data-a="h:start"]'); await till(h, s => s.k === 'play' && s.stage === 'go', 30000); const all = tv ? [h, ...l] : [h, ...l], s0 = all.map(p => p.sent), t0 = Date.now(); await Promise.all((tv ? l : all).map(p => roam(p, 15))); const secs = (Date.now() - t0) / 1000, r = all.map((p, i) => (p.sent - s0[i]) / secs), sum = r.reduce((a, b) => a + b, 0);
    console.log(`eight people, ${tv ? 'a TV' : 'phones only'}: ${Math.round(sum * 60)} messages a minute; the host ${r[0].toFixed(1)} a second, the busiest phone ${Math.max(...r.slice(1)).toFixed(1)}`); check(Math.max(...r) < 22, 'nobody is near the relay\'s limit'); if (tv) await shot(h, 'tv-eight'); for (const p of all) await p.context().close();
  }
}
const only = process.env.ONLY; for (const f of [party, alone, eight]) if (!only || only === f.name) await f().catch(e => { console.log('FAIL', e.stack); fails++; });
for (const e of new Set(errors)) { console.log('page error:', e); fails++; } await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
