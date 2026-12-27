// Over the Moon end to end: the real /moon/ page in headless Chromium. A TV, four phones and two computer players play on two sides by pressing
// the real buttons, a reloaded TV and phone carry on, and then a phone hosts a solo game with a TV watching. Every message a phone or a
// watching TV receives is checked for answers and other people's secrets.
// Run: npm run gamee2e -- moon   (screenshots: test/shots/moon-*.png)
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
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8992);
const relay = await startRelay(8991), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set(), check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8991', URL0 = 'http://localhost:8992/moon/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/moon-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, q = s.ask; return { k: s.phase.k, at: s.phase.at, climb: s.climb, n: q ? q.n : -1, i: q && q.i, lad: Object.values(s.lad).map(l => l.st + l.pos), pts: Object.fromEntries(Object.values(s.players).map(p => [p.name, p.pts])) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 700 }).then(() => true, () => false); };
/** the button that finishes a go has to be on the screen without scrolling */
const seen = new Set(); async function fits(p, what) { if (seen.has(what)) return; const r = await p.evaluate(() => { const b = document.querySelector('[data-a=g-lock]'); return b ? Math.round(b.getBoundingClientRect().bottom) : 0; }); if (!r) return; seen.add(what); check(r <= 664, `the lock button is on a small phone's screen, ${what} (${r} of 664)`); }
async function play(p, st, i) {
  const tag = st.k + st.at;
  if (st.k === 'dash') { await shot(p, 'phone-dash'); await tap(p, `[data-a=g-dash][data-w="${(Date.now() >> 7) % 2}"]`); return; }
  if (p.did === tag) return; const did = () => { p.did = tag; };
  if (st.k === 'ask') {
    const v = await p.evaluate(() => { const l = document.querySelector('.mline'); return l && document.querySelector('[data-a=g-lock]') ? { role: /decides/.test(l.textContent) ? 'mate' : /Off the/.test(l.textContent) ? 'watch' : 'climb', choices: !!document.querySelector('.mchoices') } : null; }); if (!v) return;
    if (v.choices) { await fits(p, 'choices'); await tap(p, '.mchoices button'); await p.waitForTimeout(80); await shot(p, 'phone-choices'); }
    else { for (const d of [['4'], ['1', '2'], ['7'], ['9']][(i + st.n) % 4]) await tap(p, `[data-a=g-key][data-n="${d}"]`); await p.waitForTimeout(80); await shot(p, 'phone-ask-' + v.role); await fits(p, v.role); if (await p.$('.mhelp')) { await fits(p, 'with a bonus'); await shot(p, 'phone-bonus'); await tap(p, '.mhelp:not([disabled])'); await p.waitForTimeout(150); await shot(p, 'phone-helped'); } }
    if (st.n > 2 && i === 0 && await tap(p, '[data-a=g-off]')) { await p.waitForTimeout(80); await shot(p, 'phone-sure'); await tap(p, '[data-a=g-off]'); did(); return; }
    if (await tap(p, '[data-a=g-lock]')) { did(); await p.waitForTimeout(100); await shot(p, 'phone-locked'); }
  } else if (st.k === 'tally') { if (await tap(p, `[data-a=g-count][data-n="${8 + i * 2}"]`)) { did(); await p.waitForTimeout(100); await shot(p, 'phone-tally'); } }
  else if (st.k === 'paws' && await p.$('.mnum.ans')) { did(); await shot(p, 'phone-paws'); }
  else if (['suit', 'throw', 'down', 'over', 'dashed', 'intro'].includes(st.k)) { did(); await p.waitForTimeout(120); await shot(p, 'phone-' + st.k); }
  else if (st.k === 'show' && await p.$('.mnum.ans')) { did(); await shot(p, 'phone-show' + (i + st.n) % 3); }
}
/** nobody is told the answer, or anybody else's number, before the reveal; and a dash question never says which is right */
const clean = p => p.heard.every(v => !v.ask || v.phase.k === 'show' || !['answer', 'guess', 'rows', 'why'].some(k => k in v.ask)) && p.heard.every(v => !v.pandas || v.phase.k === 'paws' || !('n' in v.pandas || 'guess' in v.pandas)) && p.heard.every(v => !v.you || !v.you.help || !('n' in v.you.help));
const MOMENTS = { intro: [900], dash: [2500], ask: [700, 9000], show: [700, 1500, 2400, 3400], suit: [900], throw: [900, 2200], tally: [700], paws: [500, 1700], down: [1600], over: [1500, 3600] };
const run = async (host, ps, until, pre = '', limit = 300000, look = host) => {
  const t0 = Date.now(); let st; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const age = Date.now() - st.at; for (const [i, m] of (MOMENTS[st.k] || [700]).entries()) if (age >= m && age < m + 900) await shot(look, `${pre}tv-${st.k}${st.k === 'show' || st.k === 'ask' ? '-q' + Math.min(st.n, 4) + '-' : ''}${i || ''}`);
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(50);
  } return st;
};
async function sides() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Bertie', 'Mo'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await press(tv, 'set:teams', 1); await phones[0].waitForSelector('[data-a=g-side]'); check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); await press(tv, 'bot'); await press(tv, 'bot'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.k === 'ask' && s.n === 1); check(st.n === 1, 'the dash and the first question are played from the phones ' + st.lad);
  await tv.reload(); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); const back = await kst(tv); check(back.n === 1 && back.i === st.i && String(back.lad) === String(st.lad), 'a reloaded TV picks the climb up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.mbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over' && st.climb === 1, 'the game ends after two climbs ' + JSON.stringify(st.pts)); await tv.waitForTimeout(3600); await shot(tv, 'tv-end'); await play(phones[2], st, 2);
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p), `${names[i]}'s phone was never sent an answer early (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); check(true, 'play again: same people');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:climbs', 0); for (let i = 0; i < 6; i++) await press(hp, 'h:bot');
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const mo = await open(`http://localhost:8992/?join=${hc}&${R}`, 'Kit'); await mo.fill('#name', 'Kit'); await mo.click('[data-a=join]'); await mo.waitForURL(u => String(u).includes('/moon/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await mo.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(300); await shot(wt, 'solo-tv-lobby'); await hp.click('[data-a="h:start"]');
  const st = await run(hp, [hp, mo], s => s.k === 'over', 'solo-', 300000, wt); check(st.k === 'over', 'a phone hosts and plays a whole solo game, and the watching TV follows ' + JSON.stringify(st.pts));
  check(wt.heard.length > 10 && clean(wt) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(mo), "nor is the other player's phone"); await wt.waitForTimeout(3600); await shot(wt, 'solo-tv-end');
}
await Promise.all([sides, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of [...new Set(errors)]) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
