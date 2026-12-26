// The light version of the older games, in headless Chromium: a TV gets it and a phone hosting without one doesn't, a tune really sounds, at most
// two tunes are kept, a sound system whose clock has stopped is replaced, a dropped phone puts the room code on the TV, and a reloaded TV carries on.
// Run: npm run lighte2e           all four     (add game names to run just those)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const ALL = { quiz: '', snakes: 'snakes/', race: 'race/', thousand: '1000/' }, only = process.argv.slice(2), WEB = 8930, RELAY = 8931, R = `relay=ws://localhost:${RELAY}`;
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(WEB);
const relay = await startRelay(RELAY);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0;
/** listen in on everything that reaches the speakers, and remember each sound system, unpacked file and banner */
const spy = () => {
  const L = window.L = { all: [], rates: [], text: '' }, AC = window.AudioContext;
  window.AudioContext = class extends AC { constructor(o) { super(o); this.opts = o; this.ear = this.createAnalyser(); this.ear.fftSize = 32768; L.all.push(this); } };
  const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...a) { if (to instanceof AudioDestinationNode && to.context.ear) con.call(this, to.context.ear); return con.call(this, to, ...a); };
  const buf = Object.getOwnPropertyDescriptor(AudioBufferSourceNode.prototype, 'buffer'); Object.defineProperty(AudioBufferSourceNode.prototype, 'buffer', { ...buf, set(b) { if (b && b.duration > 20) L.rates.push(b.sampleRate + 'x' + b.numberOfChannels); buf.set.call(this, b); } });
  const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (/dropped out/.test(t)) L.text = t; return ft.call(this, t, ...a); };
  L.level = () => { const c = L.all[L.all.length - 1]; if (!c) return 0; const d = new Float32Array(c.ear.fftSize); c.ear.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length); };
};
async function game(g) {
  const errors = [], ctxs = [], check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', g + ':', msg); if (!ok) fails++; }, U = `http://localhost:${WEB}/${ALL[g]}`;
  const PHONE = { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
  const open = async (url, name, opts) => { const c = await browser.newContext(opts); ctxs.push(c); await c.addInitScript(spy); const p = await c.newPage(); p.on('pageerror', e => errors.push(name + ': ' + e.message)); await p.goto(url); return p; };
  const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => false)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
  const st = p => p.evaluate(() => { const k = window.__k || window.__lr; return { code: k.code, phase: k.s.phase.k, on: Object.values(k.s.players).filter(p => !p.bot && p.online).length }; });
  try {
    const tv = await open(`${U}?tv&bots=2&${R}`, 'tv', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
    check(await until(async () => !!(await st(tv)).code, 8000), 'the TV opens a room'); const { code } = await st(tv);
    check(await tv.evaluate(() => document.querySelector('#cv').width) <= 1920, 'its picture is at most 1920 wide, even on a 4K screen');
    await tv.mouse.click(700, 20); check(await until(async () => await tv.evaluate(() => window.L.level()) > 0.004, 12000), 'a tune reaches the speakers');
    check(await tv.evaluate(() => window.L.all[0].opts && window.L.all[0].opts.latencyHint >= 0.15 && window.L.rates.length > 0 && window.L.rates.every(r => r === '32000x1')), 'unpacked small, with long sound buffers');
    check(await until(async () => !(await tv.$('#soundhint')), 3000), 'nothing asks for a press once there is sound');
    // the sound system says it is running, but its clock has stopped
    await tv.evaluate(() => { Object.defineProperty(window.L.all[0], 'currentTime', { get: () => 5 }); });
    check(await until(async () => await tv.evaluate(() => window.L.all.length === 2 && window.L.all[0].state === 'closed' && window.L.level() > 0.004), 20000), 'a stuck sound system is replaced, and the tune comes back');
    const ph = await open(`${U}?join=${code}&${R}`, 'phone', PHONE); await ph.fill('#name', 'Ann'); await ph.click('[data-a=join]');
    check(await until(async () => (await st(tv)).on === 1, 8000), 'a phone joins'); await tv.click('[data-a=start]'); check(await until(async () => (await st(tv)).phase !== 'lobby', 8000), 'the game starts');
    await ph.goto('about:blank'); check(await until(async () => (await tv.evaluate(() => window.L.text)) === `Ann dropped out. Get back in with code ${code}`, 30000), 'the TV gives the code when a phone drops out'); await tv.screenshot({ path: `${SHOTS}/light-${g}-dropped.png` });
    await ph.goto(`${U}?join=${code}&${R}`); await ph.evaluate(() => { const b = document.querySelector('[data-a=join]'); if (b) b.click(); }); check(await until(async () => (await st(tv)).on === 1, 15000), 'and the phone gets back in');
    await tv.goto(`${U}?tv&${R}`); check(await until(async () => { const s = await st(tv); return s.code === code && s.phase !== 'lobby' && s.on === 1; }, 20000), 'a reloaded TV goes straight back into the same game');
    check(await until(async () => !!await tv.$('#soundhint') || await tv.evaluate(() => window.L.all[0].state === 'running'), 4000), 'it has sound, or asks for a press'); await tv.keyboard.press('ArrowDown'); check(await until(async () => !await tv.$('#soundhint'), 4000), 'which a press settles');
    // no TV: the full version
    const host = await open(`${U}?host&bots=2&${R}`, 'host', PHONE); await host.fill('#name', 'Bob'); await host.click('[data-a=join]'); const go = '[data-a=start]:not([disabled])'; await host.waitForSelector(go, { timeout: 10000 }); await host.click(go);
    check(await until(() => host.evaluate(() => window.L.rates.length > 0), 25000), 'with phones alone, the hosting phone plays the tunes');
    check(await host.evaluate(() => window.L.all.every(c => !c.opts) && window.L.rates.every(r => /x2$/.test(r)) && !document.querySelector('#soundhint')), 'and they are the full ones');
  } catch (e) { fails++; console.log('FAIL', g, e); }
  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : '')); for (const c of ctxs) await c.close().catch(() => {});
}
const queue = Object.keys(ALL).filter(g => !only.length || only.includes(g)); await Promise.all([0, 1].map(async () => { while (queue.length) await game(queue.shift()); }));
await browser.close(); relay.close(); web.close(); console.log(fails ? fails + ' failures' : 'light version ok'); process.exit(fails ? 1 : 0);
