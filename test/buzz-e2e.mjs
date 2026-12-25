// Buzz the Table end to end: the real /buzz/ page in headless Chromium. A TV, two phones and two computers fly a short race on the local relay: one pilot
// lets the autopilot do it, the other steers with a thumb. A phone is reloaded in mid air, a TV between races, and a phone hosts with no TV.
// Every message is checked for other people's presents. Run: npm run gamee2e -- buzz   (screenshots: test/shots/z-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8816);
const PORT = 8815, relay = await startRelay(PORT);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8815', URL0 = 'http://localhost:8816/buzz/';
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/z-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: +(process.env.DSF || 1) } : { viewport: { width: 1280, height: 720 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|WebSocket/.test(m.text())) errors.push(name + ': ' + m.text()); });
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  p.setDefaultTimeout(8000); await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, at: s.phase.at, race: s.race, now: Date.now(), pl: Object.values(s.players).map(p => ({ n: p.name, g: p.g, d: +p.d.toFixed(1), fin: p.fin, elf: p.elf, bot: p.bot, pts: p.pts })) }; });
const till = async (p, f, ms, each) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await kst(p); if (f(s)) return s; if (each) await each(s, Date.now() - t0); await p.waitForTimeout(120); } return s; };
const clean = p => p.heard.every(v => v.players.every(q => !('item' in q) && !('took' in q)));
const join1 = async (code, n) => { const p = await open(`${URL0}?join=${code}&${R}`, n); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); return p; };

async function party() {
  const tv = await open(`${URL0}?tv&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 }); await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), ann = await join1(code, 'Ann'), leo = await join1(code, 'Leo');
  await tv.click('[data-a="set:course"][data-v="1"]').catch(() => check(false, 'the course can be chosen')); await tv.click('[data-a="set:far"][data-v="0"]'); await ann.click('[data-a=g-help][data-h="2"]'); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(ann, 'phone-lobby');
  await tv.click('[data-a=start]'); await till(tv, s => s.k === 'intro', 5000); await tv.waitForTimeout(2500); await shot(tv, 'tv-intro'); await shot(ann, 'phone-intro'); check(await ann.evaluate(() => document.getElementById('pilot').className === 'on'), "the pilot's window opens on the phone");
  await till(tv, s => s.k === 'grid', 15000); await tv.waitForTimeout(1700); await shot(tv, 'tv-grid'); await shot(ann, 'phone-grid'); await till(tv, s => s.k === 'race', 8000);
  await leo.mouse.move(195, 500); await leo.mouse.down(); let n = 0, gone = false; const t0 = Date.now();
  let st = await till(tv, s => s.pl.every(p => p.fin) || s.k !== 'race', 90000, async (s, ms) => {
    await leo.mouse.move(195 + Math.sin(ms / 700) * 35, 500 - Math.cos(ms / 900) * 12).catch(() => {}); if (ms > n * 3500 && n < 8) { await tv.screenshot({ path: `${SHOTS}/z-tv-race${n}.png` }); await ann.screenshot({ path: `${SHOTS}/z-phone-race${n}.png` }); n++; }
    if (await ann.isVisible('.pitem')) { await shot(ann, 'phone-present'); await ann.click('.pitem', { timeout: 500 }).catch(() => {}); }
    if (!gone && ms > 9000) { gone = true; const was = s.pl.find(p => p.n === 'Leo'); await leo.reload(); await leo.waitForFunction(() => document.getElementById('pilot')?.className === 'on', null, { timeout: 15000 }).then(() => check(true, 'a reloaded phone flies on'), () => check(false, 'a reloaded phone flies on')); const is = (await kst(tv)).pl.find(p => p.n === 'Leo'); check(is.d >= was.d - 0.5, `from where it was (${was.d} to ${is.d})`); await leo.mouse.move(195, 500); await leo.mouse.down(); }
  }); console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s of racing', JSON.stringify(st.pl)); await leo.mouse.up().catch(() => {});
  const a = st.pl.find(p => p.n === 'Ann'); check(a.fin > 0, `the autopilot gets Ann home (${(a.fin / 1000).toFixed(1)} s)`); check(st.pl.find(p => p.n === 'Leo').g > 3, 'Leo flies through rings too'); check(st.pl.filter(p => p.bot).every(p => p.fin), 'the computers get home');
  await till(tv, s => s.k === 'result', 40000); await tv.waitForTimeout(1500); await shot(tv, 'tv-result'); await ann.waitForTimeout(1500); await shot(ann, 'phone-result'); check(/place|won/.test(await ann.textContent('body')), 'the phone says where you came');
  await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }).then(() => check(true, 'a reloaded TV picks the race up'), () => check(false, 'a reloaded TV picks the race up'));
  st = await till(tv, s => s.k === 'over', 20000); check(st.k === 'over', 'the evening ends'); await tv.waitForTimeout(1200); await shot(tv, 'tv-over'); await shot(leo, 'phone-over'); check(clean(ann) && clean(leo), `nobody is told what the others are holding (${ann.heard.length} messages)`);
}
async function alone() {
  const hp = await open(`${URL0}?host&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await hp.click('[data-a="h:set:far"][data-v="0"]'); await hp.click('[data-a="h:set:course"][data-v="2"]'); await hp.click('[data-a=g-help][data-h="2"]'); await hp.click('[data-a="h:bot"]');
  const mo = await join1((await hp.textContent('.hcode')).trim(), 'Mo'); await mo.click('[data-a=g-help][data-h="2"]'); await hp.click('[data-a="h:start"]'); await till(hp, s => s.k === 'race', 25000); await hp.waitForTimeout(3000); await shot(hp, 'alone-host'); await shot(mo, 'alone-other');
  const st = await till(hp, s => s.pl.every(p => p.fin) || s.k !== 'race', 110000); check(st.pl.every(p => p.fin), 'with no TV, everyone gets home ' + JSON.stringify(st.pl.map(p => p.n + ' ' + p.fin))); await mo.waitForTimeout(3500); await shot(mo, 'alone-done'); check(clean(mo), 'and no secrets are given away');
}
const only = process.env.ONLY; for (const f of [party, alone]) if (!only || only === f.name) await f().catch(e => { console.log('FAIL', e.stack); fails++; });
for (const e of new Set(errors)) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
