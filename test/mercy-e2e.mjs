// Snow Mercy end to end: the real /mercy/ page in headless Chromium. A TV, two phones and two computers shoot through a world on the local relay: one slides and
// presses Fire, the other points the phone. A phone is reloaded in the middle, and a phone hosts with no TV, where a tap on a target hits it.
// Run: npm run gamee2e -- mercy   (screenshots: test/shots/m26-*.png). ONLY=party or ONLY=alone for one of them
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8846);
const relay = await startRelay(8845), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; }, R = 'relay=ws://localhost:8845', URL0 = 'http://localhost:8846/mercy/', shot = (p, n) => p.screenshot({ path: `${SHOTS}/m26-${n}.png` }).catch(() => {});
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); p.sent = 0; p.heard = [];
  p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|WebSocket/.test(m.text())) errors.push(name + ': ' + m.text()); }); p.on('websocket', ws => { ws.on('framesent', () => p.sent++); ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(f.payload.length); } catch { /* */ } }); });
  p.setDefaultTimeout(9000); await p.goto(url); return p;
}
const st = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, stop: s.stop, n: s.targets.length, pl: Object.values(s.players).map(p => ({ n: p.name, pts: p.pts, shots: p.round.shots, hits: p.round.hits, bot: p.bot, on: p.online, see: p.see, gun: p.gun })) }; });
const till = async (p, f, ms) => { const t0 = Date.now(); let s; do { s = await st(p); if (f(s)) return s; await p.waitForTimeout(100); } while (Date.now() - t0 < ms); return s; };
const join1 = async (code, n) => { const p = await open(`${URL0}?join=${code}&${R}`, n); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); return p; };
/** a target to shoot at: where it is on the stage now */
const mark = p => p.evaluate(() => { const s = window.__k.s, now = window.__k.now(), t = s.targets.filter(t => !['robin', 'sheriff'].includes(t.k) && now - t.at > 600 && t.m !== 'arc' && t.at + t.life - now > 900)[0]; if (!t) return null; const u = Math.min(1, (now + 60 - t.at) / t.life); const q = t.p; return t.m === 'slide' ? [q[0] + (q[2] - q[0]) * u, q[1] - 55] : t.m === 'pop' ? [q[0], q[1] - 70 * q[2]] : t.m === 'fall' ? [q[0], q[1] + (q[2] - q[1]) * u - 60] : [q[0], q[1] - 60]; });

async function party() {
  const tv = await open(`${URL0}?tv&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code); await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), [ann, leo] = await Promise.all([join1(code, 'Ann'), join1(code, 'Leo')]); await press(tv, 'set:tour', 2); await press(tv, 'bot'); await press(tv, 'bot'); await ann.click('[data-a=g-gun][data-g=flurry]'); await leo.click('[data-a=g-way][data-w="1"]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await ann.screenshot({ path: `${SHOTS}/m26-phone-lobby.png`, fullPage: true });
  await tv.click('[data-a=start]'); await till(tv, s => s.k === 'intro', 5000); await tv.waitForTimeout(1800); await shot(tv, 'tv-intro'); await shot(ann, 'phone-intro'); await till(tv, s => s.k === 'play', 12000); await tv.waitForTimeout(400);
  check(await ann.evaluate(() => document.getElementById('gun').className === 'on'), 'the blaster fills the phone'); const s0 = await st(tv); check(s0.pl.find(p => p.n === 'Ann').gun === 'flurry', 'with the blaster that was picked');
  // Ann slides to aim and holds Fire; Leo turns the phone and taps
  const t0 = Date.now(); let n = 0; const tilt = (a, b) => leo.evaluate(([a, b]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a, beta: b, gamma: 0 })), [a, b]); await tilt(40, 20); let reloaded = false;
  while (Date.now() - t0 < 22000) {
    await ann.mouse.move(195, 420); await ann.mouse.down(); await ann.mouse.move(195 + Math.sin(n) * 90, 420 + Math.cos(n * 1.7) * 40, { steps: 5 }); await ann.mouse.up(); const f = await ann.locator('.gfire').boundingBox(); if (f) { await ann.mouse.move(f.x + 60, f.y + 50); await ann.mouse.down(); await ann.waitForTimeout(350); await ann.mouse.up(); }
    for (let i = 0; i < 6; i++) await tilt(40 + Math.sin(n * 0.8 + i / 9) * 14, 20 + Math.cos(n + i / 9) * 7).catch(() => {}); await leo.mouse.click(195, 300).catch(() => {}); n++; if (n === 5) { await shot(tv, 'tv-play'); await shot(ann, 'phone-thumb'); await shot(leo, 'phone-point'); }
    if (!reloaded && Date.now() - t0 > 12000) { reloaded = true; await leo.reload(); await leo.waitForFunction(() => document.getElementById('gun')?.className === 'on', null, { timeout: 9000 }).then(() => check(true, 'a reloaded phone is back in the fight'), () => check(false, 'a reloaded phone is back in the fight')); }
  }
  const s = await st(tv), a = s.pl.find(p => p.n === 'Ann'), l = s.pl.find(p => p.n === 'Leo'); check(a.shots > 25 && a.pts > 0, `sliding and firing hits things (${JSON.stringify(a)})`); check(l.shots > 8, `and so does pointing (${JSON.stringify(l)})`); check(s.pl.filter(p => p.bot).every(p => p.pts > 0), 'the computers score'); const secs = (Date.now() - t0) / 1000, size = ann.heard.slice(-40).reduce((x, y) => x + y, 0) / 40; check(ann.sent / secs < 30, `Ann's phone sends ${(ann.sent / secs).toFixed(0)} messages a second`); check(size < 3000, `and is told little at a time (${size.toFixed(0)} letters)`);
  await shot(tv, 'tv-play2'); await till(tv, x => x.k === 'tally', 45000); await tv.waitForTimeout(1700); await shot(tv, 'tv-tally'); await shot(ann, 'phone-tally'); const o = await till(tv, x => x.k === 'over', 14000); check(o.k === 'over', 'it ends'); await tv.waitForTimeout(1500); await shot(tv, 'tv-over'); await shot(ann, 'phone-over'); check(/prize/.test(await ann.textContent('body')), 'with a prize for everybody');
}
async function alone() {
  const hp = await open(`${URL0}?host&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:tour', 5); await press(hp, 'h:set:pace', 0); await press(hp, 'h:bot'); const mo = await join1((await hp.textContent('.hcode')).trim(), 'Mo'); await hp.click('[data-a="h:start"]'); await till(hp, s => s.k === 'play', 14000); await hp.waitForTimeout(900);
  check((await st(hp)).pl.filter(p => !p.bot).every(p => p.see), 'both phones are told everything'); let taps = 0; const t0 = Date.now(); while (Date.now() - t0 < 15000 && taps < 22) { const q = await mark(hp); if (!q) { await hp.waitForTimeout(150); continue; } const z = Math.min(760 / 1920, 390 / 1080), ex = (390 + 1080 * z) / 2, ey = (760 - 1920 * z) / 2, who = taps % 2 ? mo : hp; await who.touchscreen.tap(ex - q[1] * z, ey + q[0] * z); taps++; if (taps === 9) { await hp.waitForTimeout(60); await shot(hp, 'alone-host'); await shot(mo, 'alone-other'); } await hp.waitForTimeout(260); }
  const s = await st(hp), d = s.pl.find(p => p.n === 'Dad'), m = s.pl.find(p => p.n === 'Mo'); check(d.hits > taps / 5 && m.hits > taps / 5, `with no TV, a tap hits what it lands on (${taps} taps: ${d.hits} and ${m.hits} hits)`); await hp.setViewportSize({ width: 760, height: 390 }); await hp.waitForTimeout(400); await shot(hp, 'alone-sideways');
}
const only = process.env.ONLY; await Promise.all([party, alone].filter(f => !only || only === f.name).map(f => f().catch(e => { console.log('FAIL', f.name, e.stack); fails++; })));
for (const e of new Set(errors)) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
