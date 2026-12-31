// Woolly Jumpers end to end: the real /woolly/ page in headless Chromium, on the local relay. A TV with two phones and two computers; a phone and then the TV
// are reloaded in mid run; two phones with no TV; and a full table of eight phones whose messages are counted (ONLY=eight; it says what a minute costs).
// Run: npm run gamee2e -- woolly   (screenshots: test/shots/wj-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8836);
const relay = await startRelay(8835), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = []; const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8835', URL0 = 'http://localhost:8836/woolly/', shot = (p, n) => p.screenshot({ path: `${SHOTS}/wj-${n}.png` }).catch(() => {});
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: +(process.env.DSF || 1) } : { viewport: { width: 1280, height: 720 } })).newPage();
  p.sent = 0; p.got = 0; p.bytes = 0; p.most = 0; p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|WebSocket/.test(m.text())) errors.push(name + ': ' + m.text()); });
  let sec = 0, n = 0; p.on('websocket', ws => { ws.on('framesent', () => { p.sent++; const q = Math.floor(Date.now() / 1000); if (q !== sec) { sec = q; n = 0; } p.most = Math.max(p.most, ++n); }); ws.on('framereceived', f => { p.got++; p.bytes += f.payload.length; }); });
  p.setDefaultTimeout(8000); await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, stop: s.stop, pl: Object.values(s.players).map(p => ({ n: p.name, x: +p.b.x.toFixed(1), home: p.home, bot: p.bot, elf: p.elf, own: p.own, wool: p.got.wool, pts: p.pts, got: p.got.pts })) }; });
const till = async (p, f, ms) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await kst(p); if (f(s)) return s; await p.waitForTimeout(150); } return s; };
const join1 = async (code, n) => { const p = await open(`${URL0}?join=${code}&${R}`, n); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); return p; };
/** two thumbs on the glass, sliding and tapping as a person's do: mostly to the right, now and then back or at a walk, with a jump most seconds */
const thumbs = (p, seed) => p.evaluate(seed => {
  let q = seed, x = 0, want = 1, next = 0, down = false, jump = 0, off = 0; const dice = () => (q = (q * 16807) % 2147483647) / 2147483647; clearInterval(window.__thumbs);
  window.__thumbs = setInterval(() => {
    const pad = document.querySelector('#pad.on'); if (!pad) { down = false; jump = 0; return; } const z = pad.querySelector('.pzone'), b = pad.querySelector('[data-b=jump]').getBoundingClientRect(), t = performance.now(), ev = (el, k, id, cx, cy) => el.dispatchEvent(new PointerEvent(k, { pointerId: id, clientX: cx, clientY: cy, bubbles: true })), y = innerHeight - 130;
    if (!down) { ev(z, 'pointerdown', 11, 95, y); down = true; x = 0; } if (t > next) { const d = dice(); want = d < 0.72 ? 1 : d < 0.82 ? 0.5 : d < 0.9 ? 0 : -1; next = t + (want === 1 ? 900 + dice() * 2600 : 250 + dice() * 500); }
    x += (want - x) * 0.4; ev(z, 'pointermove', 11, 95 + x * 54 + dice() * 5 - 2.5, y + dice() * 14 - 7);
    const box = pad.querySelector('.pbtns'); if (!jump && t > off) { ev(box, 'pointerdown', 12, b.left + 50, b.top + 50); jump = t + 90 + dice() * 330; } else if (jump && t > jump) { ev(box, 'pointerup', 12, b.left + 50, b.top + 50); jump = 0; off = t + 250 + dice() * 1100; }
  }, 33);
}, seed * 7919 + 1);
const still = p => p.evaluate(() => clearInterval(window.__thumbs));

async function party() {
  const tv = await open(`${URL0}?tv&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code); await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), ann = await join1(code, 'Ann'), leo = await join1(code, 'Leo'); await press(tv, 'set:tour', 0); await press(tv, 'bot'); await press(tv, 'bot'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(ann, 'phone-lobby');
  await tv.click('[data-a=start]'); await till(tv, s => s.k === 'intro', 5000); await tv.waitForTimeout(1500); await shot(tv, 'tv-intro'); await shot(ann, 'phone-pad'); check(await ann.isVisible('#pad.on'), 'the phone turns into a gamepad'); await till(tv, s => s.k === 'play', 9000);
  await ann.keyboard.down('ArrowRight'); const x0 = (await kst(tv)).pl[0].x; await tv.waitForTimeout(600); check((await kst(tv)).pl[0].x > x0 + 1, 'the TV runs when the phone says so'); await ann.keyboard.up('ArrowRight'); await thumbs(ann, 3); await thumbs(leo, 5); await tv.waitForTimeout(3500); await shot(tv, 'tv-play');
  await leo.reload(); await leo.waitForSelector('#pad.on', { timeout: 12000 }).then(() => check(true, 'a reloaded phone is a gamepad again'), () => check(false, 'a reloaded phone is a gamepad again')); await thumbs(leo, 6); const a = await kst(tv); check(!a.pl.find(p => p.n === 'Leo').elf || a.k !== 'play', 'and it is Leo who is running');
  const was = await kst(tv); await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.s && window.__k.s.phase.k !== 'lobby' && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }).then(() => check(true, 'a reloaded TV carries on'), () => check(false, 'a reloaded TV carries on')); const is = await kst(tv); check(is.stop === was.stop && is.pl.some((p, i) => p.x >= was.pl[i].x - 3), 'from where it was'); await tv.waitForTimeout(1500); await shot(tv, 'tv-again');
  let st = await till(tv, s => s.k === 'result', 100000); check(st.k === 'result' && st.pl.filter(p => p.home).length >= 2, 'the first world ends ' + JSON.stringify(st.pl.map(p => [p.n, p.home, p.got]))); await tv.waitForTimeout(1500); await shot(tv, 'tv-result'); await shot(ann, 'phone-result'); check(/points/.test(await ann.textContent('body')), 'the phone says what you got');
  st = await till(tv, s => s.k === 'play' && s.stop === 1, 30000); await tv.waitForTimeout(8000); await shot(tv, 'tv-wardrobe'); st = await till(tv, s => s.k === 'over', 200000); check(st.k === 'over', 'the evening ends'); await tv.waitForTimeout(1500); await shot(tv, 'tv-over'); await shot(leo, 'phone-over');
}
async function alone() {
  const hp = await open(`${URL0}?host&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:tour', 0); await press(hp, 'h:bot');
  const mo = await join1((await hp.textContent('.hcode')).trim(), 'Mo'); await hp.click('[data-a="h:start"]'); await till(hp, s => s.k === 'play', 12000); await thumbs(hp, 8); await thumbs(mo, 9); await hp.waitForTimeout(6000); await shot(hp, 'alone-host'); await shot(mo, 'alone-other'); let st = await kst(hp); check(st.pl.filter(p => !p.bot).every(p => p.own), 'each phone runs its own jumper');
  // where this phone thinks it is, and where the host thinks it is
  await still(mo); await mo.waitForTimeout(2600); st = await kst(hp); const x = await mo.evaluate(() => (window.__g && window.__g.me ? window.__g.me.x : null)); if (x !== null) check(Math.abs(st.pl.find(p => p.n === 'Mo').x - x) < 0.6, `both agree where Mo is (${x})`); await thumbs(mo, 10);
  await mo.reload(); await mo.waitForSelector('#pad.on', { timeout: 12000 }).then(() => check(true, 'a reloaded phone runs on'), () => check(false, 'a reloaded phone runs on')); await thumbs(mo, 11);
  st = await till(hp, s => s.k === 'result', 130000); check(st.k === 'result' && st.pl.some(p => !p.bot && p.wool > 0), 'the first world ends, and people picked up wool ' + JSON.stringify(st.pl.map(p => [p.n, p.home, p.wool, p.got]))); await mo.waitForTimeout(1200); await shot(mo, 'alone-result');
  await hp.setViewportSize({ width: 760, height: 390 }); await till(hp, s => s.k === 'play' && s.stop === 1, 30000); await hp.waitForTimeout(5000); await shot(hp, 'alone-sideways');
}
/** eight phones for a minute, with a TV and then without one */
async function eight(tvToo = true) {
  let tv, code; const ph = []; if (tvToo) { tv = await open(`${URL0}?tv&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code); await tv.waitForTimeout(500); await tv.click('[data-s=play]'); code = await tv.evaluate(() => window.__k.code); } else { tv = await open(`${URL0}?host&${R}`, 'H'); await tv.fill('#name', 'Host'); await tv.click('[data-a=join]'); await tv.waitForSelector('.hcode'); code = (await tv.textContent('.hcode')).trim(); ph.push(tv); }
  while (ph.length < 8) ph.push(await join1(code, 'P' + ph.length)); await tv.click(tvToo ? '[data-a=start]' : '[data-a="h:start"]'); await till(tv, s => s.k === 'play', 12000); for (let i = 0; i < 8; i++) await thumbs(ph[i], i + 20); await tv.waitForTimeout(1500);
  const all = tvToo ? [tv, ...ph] : ph, a = all.map(p => [p.sent, p.got, p.bytes]), t0 = Date.now(); all.forEach(p => { p.most = 0; }); await tv.waitForTimeout(18000); const st = await kst(tv); if (tvToo) await shot(tv, 'tv-eight'); const min = 60000 / (Date.now() - t0), d = all.map((p, i) => [(p.sent - a[i][0]) * min, (p.got - a[i][1]) * min, (p.bytes - a[i][2]) * min]), sum = i => Math.round(d.reduce((x, y) => x + y[i], 0));
  console.log(`     ${tvToo ? 'with a TV' : 'no TV'}: ${sum(0)} messages a minute to the relay (${tvToo ? 'the TV' : 'the hosting phone'} ${Math.round(d[0][0])}, a phone ${d.slice(1).map(x => Math.round(x[0])).join(' ')}), ${sum(1)} from it, a phone gets ${Math.round(d[1][2] / 1024)} KB a minute; busiest second ${all.map(p => p.most).join(' ')}; ${st.k} ${JSON.stringify(st.pl.map(p => p.x))}`);
  check(all.every(p => p.most < 26), 'nobody comes near 30 messages a second'); check(st.k === 'play' && st.pl.every(p => !p.elf), 'all eight are still in'); for (const p of all) await p.context().close();
}
const eight2 = () => eight(false); const only = process.env.ONLY, jobs = { party, alone, eight, eight2 };
for (const k of Object.keys(jobs)) if (!only || only.split(',').includes(k)) await jobs[k]().catch(e => { console.log('FAIL', k, e.stack); fails++; });
for (const e of new Set(errors)) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
