// 1000 to 1: the TV's link to the relay breaks mid-show and must come back by itself.
// 1) the socket closes and the browser's next attempt hangs in "connecting" (seen on an LG webOS TV);
// 2) the socket goes dead but still looks open. In both, the clock must wait, an answer sent
// meanwhile must still count, and the TV and phone must end up showing the same rung.
// Run: npm run thousandnete2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.png': 'image/png' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8794);
const relay = await startRelay(8793);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8793';
const tvState = tv => tv.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, step: s.step, n: s.cur && s.cur.n, ends: s.cur ? s.cur.ends : 0, answers: s.cur ? Object.keys(s.cur.answers) : [], net: window.__k.netError, code: window.__k.code }; });
async function answerOn(p) { // whatever input this puzzle wants
  await p.waitForSelector('[data-a=pick],[data-a=tile],#typed,[data-a=key]', { timeout: 5000 });
  if (await p.$('[data-a=pick]')) return p.click('[data-a=pick]');
  if (await p.$('[data-a=tile]')) { await p.click('[data-a=tile]'); return p.click('[data-a=send]'); }
  if (await p.$('#typed')) { await p.fill('#typed', '7'); return p.click('[data-a=send]'); }
  if (await p.$('[data-a=key]')) { await p.click('[data-a=key]'); return p.click('[data-a=send]'); }
}
try {
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`http://localhost:8794/1000/?tv&${R}`);
  await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  const code = await tv.evaluate(() => window.__k.code);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const ph = await ctx.newPage(); ph.on('pageerror', e => errors.push('phone: ' + e.message));
  await ph.goto(`http://localhost:8794/1000/?join=${code}&${R}`);
  await ph.fill('#name', 'Ray'); await ph.click('[data-a=join]'); await tv.waitForFunction(() => Object.keys(window.__k.s.players).length === 1, null, { timeout: 8000 });
  await press(tv, 'bot'); await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'ask', null, { timeout: 15000 });

  // 1) closed socket, next attempt hangs
  await ph.waitForSelector('[data-a=pick],[data-a=send]', { timeout: 5000 }); // the phone has the question: the TV is a moment ahead of it
  const before = await tvState(tv);
  await tv.evaluate(() => {
    const Real = window.WebSocket; window.__RealWS = Real;
    window.WebSocket = function Hang() { this.readyState = 0; this.send = () => {}; this.close = () => {}; }; // never opens, never fails
    window.__k.link.ws.close();
  });
  await tv.waitForTimeout(1500);
  const down = await tvState(tv);
  check(down.net === 'Reconnecting…', 'TV shows Reconnecting… after the drop');
  await answerOn(ph); // the phone answers while the TV can't hear it
  await tv.waitForTimeout(1500);
  await tv.evaluate(() => { window.WebSocket = window.__RealWS; }); // the network is back, but the stuck attempt never finishes
  await tv.waitForFunction(() => !window.__k.netError && window.__k.link.connected, null, { timeout: 12000 }).catch(() => {});
  const back = await tvState(tv);
  check(!back.net, 'TV reconnected by itself (' + (back.net || 'clear') + ')');
  check(back.code === code, 'same room code ' + back.code);
  check(back.n !== before.n || back.ends > before.ends + 3000, 'the clock waited while the TV was cut off');
  await tv.waitForTimeout(2500);
  const rid = await ph.evaluate(() => localStorage.getItem('thousand.rid') || Object.keys(localStorage).filter(k => /rid/.test(k)).map(k => localStorage.getItem(k))[0]);
  const after1 = await tv.evaluate(() => { const s = window.__k.s; return s.history.concat(s.cur ? [s.cur] : []).filter(r => r.n === 0).map(r => Object.keys(r.answers))[0] || []; });
  check(after1.includes(rid), 'the answer sent during the drop counted');
  const same = async () => { const a = await tvState(tv); const b = await ph.evaluate(() => document.body.innerText); return { a, b }; };
  let st = await same();
  check(st.a.k !== 'lobby', 'show still running: ' + st.a.k + ' rung ' + st.a.step);

  // 2) dead socket that still looks open: the TV hears nothing and its sends go nowhere. The question has 10 seconds, less than it takes to notice
  await tv.evaluate(() => { window.__k.s.settings.timing = 1; });
  await tv.waitForFunction(() => window.__k.s.phase.k === 'ask' && window.__k.s.cur.n === 1, null, { timeout: 60000 });
  await ph.waitForFunction(() => window.__ps() === 1 && document.querySelector('[data-a=pick],[data-a=send]'), null, { timeout: 5000 });
  await tv.evaluate(() => { const ws = window.__k.link.ws; ws.onmessage = null; ws.send = () => {}; });
  const t0 = Date.now();
  await tv.waitForTimeout(1000); await answerOn(ph);
  await tv.waitForFunction(() => window.__k.link.ws && window.__k.link.ws.onmessage && window.__k.link.connected, null, { timeout: 45000 }).catch(() => {});
  const took = Date.now() - t0;
  check(took < 15000, `TV noticed the dead link and rejoined (${(took / 1000).toFixed(0)} s)`);
  const got = await tv.waitForFunction(id => { const s = window.__k.s; return s.history.concat(s.cur ? [s.cur] : []).some(r => r.n === 1 && r.answers[id]); }, rid, { timeout: 6000 }).then(() => true, () => false);
  check(got, 'the answer sent to the dead link counted');
  await tv.waitForTimeout(6000);
  const tvStep = (await tvState(tv)).step;
  const phStep = await ph.evaluate(() => window.__ps ? window.__ps() : -2);
  check(phStep === -2 || phStep === tvStep, `phone and TV on the same rung (${phStep} / ${tvStep})`);
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { console.error(e); fails++; }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? `${fails} FAILED` : 'reconnect e2e: all good');
process.exit(fails ? 1 : 0);
