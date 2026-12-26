// Ho Ho Hush! end to end: the real /hush/ page in headless Chromium. A TV, two phones and a computer player do a whole house on the local relay
// with the phones' own controls: sliding, tilting, a thumb on the slider, stepping, answering, holding and slapping bricks. A reloaded TV and phone
// carry on, and a phone hosts a house with no TV at all. Every message is checked for secrets.
// Run: npm run gamee2e -- hush   (screenshots: test/shots/h-*.png)
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
// the same sums the game does, for hands that know what they are doing
const night = (await build({ entryPoints: ['src/hush/night.ts'], bundle: true, write: false, format: 'iife', globalName: 'NIGHT' })).outputFiles[0].text;
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8816);
const relay = await startRelay(8815);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8815', URL0 = 'http://localhost:8816/hush/', SPEED = +(process.env.SPEED || 2);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/h-${n}.png` }).catch(() => {}); } };

/** runs in the phone's page: one pair of hands, looking at what the player can see and using only the page's own controls */
function hands(tilts) {
  const H = window.__hush, N = window.NIGHT, tap = e => e && !e.disabled && e.click(), at = (e, x, y, k = 'pointerdown') => { const b = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent(k, { clientX: b.left + b.width * x, clientY: b.top + b.height * y, pointerId: 1, bubbles: true, cancelable: true })); }, all = s => [...document.querySelectorAll(s)];
  let last = 0, down = false; window.__did = {};
  setInterval(() => {
    const v = H.v, c = H.c; if (!v || !c || !v.you) return; const ph = v.phase, t = 'at' in ph ? (c.now() - ph.at) / v.sec : 0, me = v.you.me, r = v.r, n = Date.now(), did = k => { window.__did[k] = (window.__did[k] || 0) + 1; };
    if (ph.k !== 'play') { if (window.__go !== false && t > (ph.k === 'done' ? 6.5 : ph.k === 'card' ? 3.5 : 1.5) && n - last > 700) { last = n; tap(document.querySelector('[data-a=g-ready]')); } return; }
    if (r.g === 'fly') { const cv = document.getElementById('hcv'); if (!cv || n - last < 60) return; last = n; const f = N.flight(r.seed, v.lvl), y = N.way(f.blocks, t + N.ahead(me, v.players.length) + 0.25), h = cv.getBoundingClientRect().height; if (!down) at(cv, 0.5, 0.5); down = true; at(cv, 0.5, 1 - (26 + y * (h - 52)) / h, 'pointermove'); did('fly'); }
    if (r.g === 'roof') {
      const q = H.roof, w = N.wind(r.seed, v.lvl, t), hand = Math.max(-1, Math.min(1, -q.x * 2.4 - w * 0.42)); if (tilts) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 40, gamma: hand * 26 })); else { const b = document.getElementById('hslide'); if (b) { at(b, 0.5 + hand * 0.4, 0.5); } }
      if (n - last > 180) { last = n; const s = document.getElementById('hstep'); if (s && Math.abs(q.x) < 0.4) { at(s, 0.5, 0.5); at(s, 0.5, 0.5, 'pointerup'); did('step'); } }
    }
    if (r.g === 'elf' && r.stage === 'ask' && v.you.pick < 0 && n - last > 900) { last = n; tap(all('[data-a=g-pick]')[(r.i + me) % 4]); did('pick'); }
    if (r.g === 'sort' && !r.sent[me] && n - last > 500) { last = n; const k = H.draft.findIndex(x => x < 0); if (k < 0) tap(document.querySelector('[data-a=g-sent]')); else { const free = all(`.hsort div:nth-child(${k + 1}) button`).filter(b => !b.className); tap(free[0]); } did('put'); }
    if (r.g === 'creep') { const b = document.getElementById('hhold'); if (!b) return; const s = N.stirring(r.seed, v.lvl, t + 0.15, r.extra); if (!s && !H.held && n - last > 250) { last = n; at(b, 0.5, 0.5); did('hold'); } else if (s && H.held) { last = n; dispatchEvent(new PointerEvent('pointerup')); did('stop'); } }
    if (r.g === 'shush') { const b = document.getElementById('hhold'); if (r.shh && b && !H.held) { at(b, 0.5, 0.5); did('shh'); } if (!r.shh && H.held) dispatchEvent(new PointerEvent('pointerup')); if (r.hint >= 0 && n - last > 500) { const g = document.querySelector('.hitems .hint'); if (g) { last = n; tap(g); did('give'); } } }
    if (r.g === 'climb' && n - last > 130) { last = n; const b = document.querySelector('.hpads .brick'); if (b) { at(b, 0.5, 0.5); at(b, 0.5, 0.5, 'pointerup'); did('grab'); } }
  }, 25);
}
/** a room for a phone to listen to: a low hum, as loud as window.__loud says. Leo and Mo won't have it */
function room(yes) {
  window.__mics = []; navigator.mediaDevices.getUserMedia = async () => {
    if (!yes) throw new DOMException('no', 'NotAllowedError'); const ac = new AudioContext(); await ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), d = ac.createMediaStreamDestination(); o.frequency.value = 600; g.gain.value = 0.002; o.connect(g); g.connect(d); o.start();
    window.__loud = x => { g.gain.value = x; }; window.__mics.push(d.stream); return d.stream;
  };
}
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message)); await p.addInitScript({ content: night + ';window.NIGHT=NIGHT;' }); if (phone) await p.addInitScript(room, name !== 'Leo' && name !== 'Mo');
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, r = s.r; return { k: s.phase.k, at: s.phase.at, n: s.n, g: r ? r.g : '', t: 'at' in s.phase ? window.__k.now() - s.phase.at : 0, stars: s.stars.slice(), end: r ? r.end : '' }; });
/** play until something is so, taking pictures of each new moment on the way */
async function run(host, look, until, tag, limit = 200000) {
  const t0 = Date.now(); let st, was = ''; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const id = st.k + st.at; if (id !== was) { was = id; await host.waitForTimeout(st.k === 'play' ? 1900 : st.k === 'done' ? 1700 : 500); for (const [p, n] of look) { const name = `${tag}${n}-${st.g || 'x'}-${st.k}`; await shot(p, name); if (st.k === 'card' || st.k === 'play' || st.k === 'done') await fits(p, n, name); } } await host.waitForTimeout(100);
  } return st;
}
/** on a phone every button has to be on the screen, without scrolling */
async function fits(p, who, name) { if (who === 'tv') return; const low = await p.evaluate(() => { const l = [...document.querySelectorAll('#app [data-a^="g-"],#hhold,#hstep,.hpads button')].map(b => b.getBoundingClientRect()).filter(b => b.height); return l.length ? Math.round(Math.max(...l.map(b => b.bottom)) - innerHeight) : 0; }).catch(() => 0); if (low > 0) check(false, `${name}: a button is ${low} below the bottom of the phone`); }
/** what a phone was sent about others: no clues but its own, no answers before the end */
const clean = p => p.heard.every(v => { const r = v.r; if (!r) return true; if (r.g === 'sort') return r.ans.length === 0 || r.right.length > 0; if (r.g === 'elf') return r.stage === 'show' || (r.ok === -1 && !r.picks.length); if (r.g === 'shush') return !('items' in r) && !('wish' in r) && !('who' in r); return true; });

async function family() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), phones = []; for (const n of ['Grandma', 'Leo']) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await phones[0].click('[data-a=g-icon]'); await press(tv, 'bot'); await press(tv, 'set:houses', 0); await press(tv, 'set:hard', 0); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby'); await tv.click('[data-a=start]');
  await phones[0].evaluate(hands, true); await phones[1].evaluate(hands, false); const look = [[tv, 'tv'], [phones[0], 'phone'], [phones[1], 'phone2']];
  let st = await run(tv, look, s => s.n === 1 && s.k === 'play' && s.t > 6000 / SPEED, ''); check(st.stars.length === 1 && st.stars[0] >= 2, `the sleigh was flown (${st.stars})`);
  // everybody drops out for a moment
  await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.code && Object.values(window.__k.s.players).every(p => p.bot || p.online), null, { timeout: 15000 }); check((await kst(tv)).n === 1, 'a reloaded TV picks the round up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.htop'); await phones[0].waitForFunction(() => window.__hush && window.__hush.v && window.__hush.v.you); await phones[0].evaluate(hands, true); check(true, 'a reloaded phone is back in its place');
  // a noise in the room while they tiptoe
  st = await run(tv, look, s => s.g === 'creep' && s.k === 'play' && s.t > 5000 / SPEED, ''); const ears = () => tv.evaluate(() => { const r = window.__k.s.r; return { mics: r.mics, room: r.room, extra: r.extra.length }; }); let e = await ears(); check(e.mics === 1 && e.room === 0 && e.extra === 0, 'the phone that was allowed to is listening, and the room is quiet ' + JSON.stringify(e));
  await phones[0].evaluate(() => window.__loud(0.7)); await tv.waitForFunction(() => window.__k.s.r.room > 0.3, null, { timeout: 4000 }).catch(() => {}); await tv.waitForTimeout(150); await shot(tv, 'tv-creep-loud'); await shot(phones[0], 'phone-creep-loud'); await tv.waitForFunction(() => window.__k.s.r.extra && window.__k.s.r.extra.length > 0, null, { timeout: 5000 }).catch(() => {}); e = await ears(); check(e.extra === 1, 'a loud noise disturbs the sleeper ' + JSON.stringify(e)); await tv.waitForTimeout(400); await shot(tv, 'tv-creep-woken'); await phones[0].evaluate(() => window.__loud(0.002));
  st = await run(tv, look, s => s.g === 'climb', ''); check(await phones[0].evaluate(() => window.__mics.length > 0 && window.__mics.every(m => m.getTracks().every(t => t.readyState === 'ended'))), 'the microphone is off again after the quiet rounds');
  st = await run(tv, look, s => s.k === 'over', ''); check(st.k === 'over' && st.stars.length === 7, `a whole house is done: stars ${st.stars}`); check(st.stars.reduce((a, x) => a + x, 0) >= 9 && st.stars[4] > 0, 'and done well enough'); await tv.waitForTimeout(3200 / SPEED + 1200); await shot(tv, 'tv-over'); await shot(phones[1], 'phone-over');
  check(await phones[1].evaluate(() => window.__hush.v.players.every(p => /^[SABCDE][+-]?$/.test(p.overall))), 'and a grade each');
  const did = await phones[1].evaluate(() => window.__did); check(['fly', 'step', 'pick', 'put', 'hold', 'shh', 'grab'].every(k => did[k]), 'with every kind of control ' + JSON.stringify(did)); const pts = await tv.evaluate(() => window.__k.s.order.map(r => [window.__k.s.players[r].name, window.__k.s.players[r].pts])); console.log(JSON.stringify(pts)); check(pts.every(p => p[1] > 150), 'everyone has points of their own');
  phones.forEach(p => check(p.heard.length > 40 && clean(p), `${p.nick}'s phone was never sent a secret (${p.heard.length} messages, longest ${Math.max(...p.heard.map(v => JSON.stringify(v).length))})`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 3); check(true, 'play again: same people');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:hard', 0);
  const code = (await hp.textContent('.hcode')).trim(), mo = await open(`${URL0}?join=${code}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForSelector('[data-a=g-icon]'); await hp.click('[data-a="h:start"]'); await hp.evaluate(hands, false); await mo.evaluate(hands, true);
  const board = new Set(), eye = setInterval(() => mo.evaluate(() => { const b = document.getElementById('pboard'), v = window.__hush.v; return v && v.phase.k === 'play' ? v.now + (b && !b.hidden ? '+' : '-') : ''; }).then(x => x && board.add(x), () => {}), 400);
  const st = await run(hp, [[mo, 'phone']], s => s.k === 'over', 'alone-'); clearInterval(eye); check(st.k === 'over', `a phone hosts a whole house with no TV: stars ${st.stars}`); check(['fly+', 'creep+', 'shush+', 'climb+'].every(x => board.has(x)) && ['roof-', 'elf-', 'sort-'].every(x => board.has(x)), 'the picture is there when it is needed, and out of the way when not: ' + [...board].join(' ')); await mo.waitForTimeout(1200); await shot(mo, 'alone-over'); check(st.stars[4] > 0, 'presents got to the tree'); check(clean(mo), 'and gives no secrets away');
}
await Promise.all([family, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
