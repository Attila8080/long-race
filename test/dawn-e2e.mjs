// Hide Till Dawn end to end: the real /dawn/ page in headless Chromium. A TV, two phones and two computers play two nights on the local relay with the
// phones' own maps, thumbs, torches and doors. A reloaded TV and phone carry on, and a phone hosts a night with no TV at all.
// Every message is checked for secrets. Run: npm run gamee2e -- dawn   (screenshots: test/shots/d-*.png)
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const town = (await build({ entryPoints: ['src/dawn/town.ts'], bundle: true, write: false, format: 'iife', globalName: 'TOWN' })).outputFiles[0].text;
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8866);
const relay = await startRelay(8865), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set(), check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8865', URL0 = 'http://localhost:8866/dawn/', SPEED = +(process.env.SPEED || 2);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/d-${n}.png` }).catch(() => {}); } };

/** runs in the phone's page: a person who can see their own screen and uses only what is on it */
function hands() {
  const H = window.__dawn, N = window.TOWN, did = k => { window.__did[k] = (window.__did[k] || 0) + 1; }; window.__did = {}; let last = 0, down = false, aim = 0, since = 0, at0 = 0;
  const at = (id, x, y, k) => { const e = document.getElementById(id); if (!e) return; const b = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent(k, { clientX: b.left + x * b.width, clientY: b.top + y * b.height + (id === 'dtorch' ? 34 : 0), pointerId: 1, bubbles: true, cancelable: true })); };
  setInterval(() => {
    const v = H.v, c = H.c; if (!v || !c || !v.you || !v.night) return; const ph = v.phase, t = 'at' in ph ? (c.now() - ph.at) / v.sec : 0, y = v.you, q = v.night, n = Date.now(); if (ph.at !== at0) { at0 = ph.at; down = false; aim = Math.floor(Math.random() * 4); since = t; }
    if (ph.k === 'search') {
      if (y.role === 0) { const near = q.torch.some(x => q.at[x[0]] === y.at && Math.hypot(x[1] - N.AT[y.spot][0], x[2] - N.AT[y.spot][1]) < 0.35) || window.__hold; if (near !== down) { down = near; at('dhide', 0.5, 0.8, near ? 'pointerdown' : 'pointerup'); if (near) did('hold'); } }
      else if (document.getElementById('dtorch') && y.doors) { const p = q.puffs.filter(x => x.p === y.at).pop(); if (p) aim = p.k; else if (t - since > 5) { aim = (aim + 1) % 4; since = t; } at('dtorch', N.AT[aim][0], N.AT[aim][1], down ? 'pointermove' : 'pointerdown'); down = true; if ((p && t > p.t + 0.6) || t > 11) { const b = document.querySelector('#dopen.yes'); if (b) { did('open'); for (const k of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true })); } else aim = (aim + 1) % 4; } } return;
    }
    if (n - last < 450 || t < 1.5) return; const l = s => [...document.querySelectorAll(s)].filter(b => !b.disabled), any = a => a[Math.floor(Math.random() * a.length)]; let b;
    if (ph.k === 'brief' || ph.k === 'dawn') { if (t > (ph.k === 'dawn' ? 11 : 5)) b = l('[data-a=g-ready]')[0]; } else if (ph.k === 'choose') { if (H.mode === 'done' && y.liar && y.lie < 0 && Math.random() < 0.3) b = l('[data-a=g-fib]')[0]; else if (H.mode !== 'done' && !(y.role === 1 && y.pick >= 0)) b = any(l('[data-a=g-spot]')) || any(l('[data-a=g-place]')); }
    if (b) { last = n; did(b.dataset.a); b.click(); }
  }, 40);
}
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message + (e.stack || '').split('\n')[1])); await p.addInitScript({ content: town + ';window.TOWN=TOWN;' }); p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } })); await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, q = s.night; return { k: s.phase.k, at: s.phase.at, n: s.n, hour: q ? q.hour : 0, t: 'at' in s.phase ? window.__k.now() - s.phase.at : 0, found: q ? q.opens.filter(o => o.found.length).length : 0 }; });
async function run(host, look, until, tag = '', limit = 420000) {
  const t0 = Date.now(); let st, was = ''; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const id = st.k + st.at; if (id !== was) { was = id; if (process.env.LOG) console.log(tag || 'tv', Math.round((Date.now() - t0) / 1000), st.n, st.hour, st.k); await host.waitForTimeout(st.k === 'search' ? 3000 : st.k === 'go' ? 4600 / SPEED : st.k === 'dawn' ? 9500 / SPEED : 700); const what = (st.k === 'choose' && st.hour ? 'choose2' : st.k) + (st.k === 'after' && st.found ? '-found' : ''); await Promise.all(look.map(async ([p, n]) => { const role = n === 'tv' ? '' : await p.evaluate(() => { const H = window.__dawn, y = H.v && H.v.you; return y ? (y.role ? '-hunt' : '-hide') + (H.v.phase.k === 'choose' && !y.role ? '-' + H.mode : '') : ''; }).catch(() => ''); await shot(p, `${tag}${n}-${what}${role}`); if (n !== 'tv') await fits(p, `${tag}${n}-${what}${role}`); })); } await host.waitForTimeout(120);
  } return st;
}
/** on a phone every button has to be on the screen, without scrolling */
async function fits(p, name) { const measure = () => p.evaluate(() => { const l = [...document.querySelectorAll('#app [data-a^="g-"],#dopen,#dhide')].map(b => b.getBoundingClientRect()).filter(b => b.height); return l.length ? Math.round(Math.max(...l.map(b => b.bottom)) - innerHeight) : 0; }).catch(() => 0); let low = await measure(); if (low > 0) { await p.waitForTimeout(600); low = await measure(); } /* one screen may be just giving way to the next: only a lasting fault counts */ if (low > 0) check(false, `${name}: a button is ${low} below the bottom`); }
/** what a phone was sent about others: nobody hiding has a place, no lie has a teller, and the way out is only for those who may know */
const clean = p => p.heard.every(v => { const q = v.night; if (!q || v.phase.k === 'dawn' || v.phase.k === 'over') return true; if (/"(belief|lit|air|spot|bodies|carry)":/.test(JSON.stringify({ ...v, you: 0 }))) return false; return q.at.every((a, i) => q.role[i] === 1 || a === -1) && q.gate === -1 && !q.path.length && !q.stories.length && [...q.clues, ...q.old].every(c => c.by === -1) && (!v.you || v.you.gate === -1 || (v.you.role === 1 ? q.told : q.hour >= 3)); });

async function family() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 }); await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), phones = []; for (const n of ['Grandma', 'Leo']) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await phones[0].click('[data-a=g-icon]'); await press(tv, 'bot'); await tv.evaluate(() => { window.__k.s.settings.nights = 2; }); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby'); await tv.click('[data-a=start]'); for (const p of phones) await p.evaluate(hands); const look = [[tv, 'tv'], [phones[0], 'phone'], [phones[1], 'phone2']];
  check((await tv.evaluate(() => window.__k.s.order.length)) === 4, 'computers fill the chairs'); await run(tv, look, s => s.hour === 2 && s.k === 'search' && s.t > 2000 / SPEED);
  await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.code && Object.values(window.__k.s.players).every(p => p.bot || p.online), null, { timeout: 15000 }); check((await kst(tv)).hour === 2, 'a reloaded TV picks the hour up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForFunction(() => window.__dawn && window.__dawn.v && window.__dawn.v.you); await phones[0].evaluate(hands); check(true, 'a reloaded phone is back in its place');
  const st = await run(tv, look, s => s.k === 'over'); check(st.k === 'over' && st.n === 1, 'two nights are done'); await tv.waitForTimeout(1800); await shot(tv, 'tv-over'); await shot(phones[1], 'phone-over'); const did = await Promise.all(phones.map(p => p.evaluate(() => window.__did))), all = Object.assign({}, ...did); console.log(JSON.stringify(did)); check(['g-place', 'g-spot', 'g-ready', 'open'].every(k => all[k]), 'with every kind of control');
  phones.forEach(p => check(p.heard.length > 40 && clean(p), `${p.nick}'s phone was never sent a secret (${p.heard.length} messages, longest ${Math.max(...p.heard.map(v => JSON.stringify(v).length))})`)); await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 3); check(true, 'play again: same people, without the fillers');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); const code = (await hp.textContent('.hcode')).trim(), mo = await open(`${URL0}?join=${code}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForSelector('[data-a=g-icon]');
  await hp.evaluate(() => { window.__k.s.settings.nights = 1; }); await hp.click('[data-a="h:start"]'); await hp.evaluate(hands); await mo.evaluate(hands); const board = new Set(), eye = setInterval(() => mo.evaluate(() => { const b = document.getElementById('pboard'), v = window.__dawn.v; return v ? v.phase.k + (b && !b.hidden ? '+' : '-') : ''; }).then(x => x && board.add(x), () => {}), 300);
  const st = await run(hp, [[mo, 'phone'], [hp, 'host']], s => s.k === 'over', 'alone-'); clearInterval(eye); check(st.k === 'over', 'a phone hosts a whole night with no TV, for two people'); check(board.has('choose-') && board.has('go+') && board.has('after+'), 'the picture makes way for the map and the dark, and comes back ' + [...board]); await mo.waitForTimeout(900); await shot(mo, 'alone-phone-over'); check(clean(mo), "nothing secret on the guest's phone");
}
const which = process.env.ONLY; await Promise.all([which === 'alone' ? 0 : family().catch(e => check(false, 'family: ' + e.message)), which === 'tv' ? 0 : alone().catch(e => check(false, 'alone: ' + e.message))]);
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
