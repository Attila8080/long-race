// Wrap Stars end to end: the real /wrap/ page in headless Chromium, on the local relay. A TV and three phones play all six rounds in teams, tapping
// and swiping for real; a second TV plays two rounds at full speed, to see that the song keeps time with the game; a third finishes Hard, which opens Insane; and a phone hosts with no TV.
// Run: npm run gamee2e -- wrap   (screenshots: test/shots/w-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { build } from 'esbuild';
import { startRelay } from './.relay.mjs';
import { open as panel, press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
await build({ entryPoints: ['src/wrap/rounds.ts'], bundle: true, format: 'esm', outfile: 'test/.wraprounds.mjs', logLevel: 'warning' });
await build({ entryPoints: ['src/wrap/rounds.ts'], bundle: true, format: 'iife', globalName: 'WR', outfile: 'test/.wraprounds.js', logLevel: 'warning' });
const { ROUNDS, lineAt, shown, span, tempoOf } = await import('./.wraprounds.mjs'), KNOW = readFileSync('test/.wraprounds.js', 'utf8').replace(/^\s*("use strict";)?\s*var WR =/, 'window.WR =');
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8766);
const relay = await startRelay(8765);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8765', URL0 = 'http://localhost:8766/wrap/', SPEED = +(process.env.SPEED || 2.5);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/w-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message)); await p.goto(url); return p;
}
/** someone who can really play: taps the pads, or swipes the record, LATE ms after they should, as their own ears tell them. Lives in the page, so nothing waits for the test */
const player = async (p, o) => { await p.evaluate(KNOW); await p.evaluate(o => {
  let key = '', plan = []; const fire = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y }));
  const tap = pad => {
    const box = document.getElementById('wpads'); if (!box) return; if (box.classList.contains('wdisc')) { const b = box.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, [dx, dy] = [[0, -1], [-1, 0], [1, 0], [0, 1]][pad]; fire(box, 'pointerdown', x, y); fire(box, 'pointermove', x + dx * 20, y + dy * 20); fire(box, 'pointerup', x + dx * 60, y + dy * 60); return; }
    const el = box.dataset.p ? box : box.querySelector(`[data-p="${pad}"]`), b = el.getBoundingClientRect(); fire(el, 'pointerdown', b.left + 40, b.top + 40); fire(el, 'pointerup', b.left + 40, b.top + 40);
  };
  window.__taps = 0; setInterval(() => {
    const v = window.__w && window.__w.v; if (!v || !v.you) return; const ph = v.phase, now = window.__w.now(); if (ph.k !== 'song' && ph.k !== 'check') return; const id = ph.at + ph.k;
    if (id !== key) {
      key = id; if (ph.k === 'check') { const ms = 60000 / 96 / v.rate; plan = Array.from({ length: 16 }, (_, k) => [ph.at + (4 + k) * ms + o.late, 0]); }
      else { const R = WR.ROUNDS[v.set[v.round] || 0], at = { level: Number(v.settings.hard), round: v.round, rounds: v.set.length }, ms = 60000 / R.bpm / v.tempo; plan = R.lines.flatMap((l, i) => (l.free ? [0, 1, 1.5, 2, 3, 4, 5, 6].map((t, k) => ({ t, p: k % 4 })) : WR.taps(R, i, WR.depth(at, R, i))).map(n => [ph.at + (WR.lineAt(R, i) + WR.wait(R) + n.t) * ms + o.late, o.sloppy && Math.random() < 0.3 ? (n.p + 1) % 4 : n.p, i])); }
    }
    while (plan.length && plan[0][0] <= now) { const x = plan.shift(); if (now - x[0] < 200 && (x[2] === undefined || (v.you.own[x[2]] ?? 15) & (1 << x[1]))) { tap(x[1]); window.__taps++; } }
  }, 4);
}, o); };
const kst = p => p.evaluate(() => { const s = window.__k.s, ph = s.phase, l = Object.values(s.players); return { k: ph.k, at: ph.at, t: ph.at ? window.__k.now() - ph.at : 0, line: s.line, round: s.round, rounds: s.set.length, r: s.set[s.round] || 0, hard: s.settings.hard, open: s.open, mood: s.mood, ps: l.map(p => ({ name: p.name, bot: p.bot, score: p.score, got: p.got, birds: p.birds, lag: p.lag, frac: p.frac })) }; });
/** watch a game go by, taking pictures of each thing once */
async function watch(host, speed, tag, tv, phones, until, limit = 420000) {
  const t0 = Date.now(); let st; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const b = st.k === 'song' ? st.t / (60000 / ROUNDS[st.r].bpm / speed / tempoOf({ level: Number(st.hard), round: st.round, rounds: st.rounds })) : 0, W = ROUNDS[st.r], x = b - lineAt(W, Math.min(st.line, W.lines.length - 1)), T = st.t * speed, N = tag + (st.r + 1);
    const n = st.k === 'intro' ? (T > 500 && T < 1000 ? 'fold' : T > 1900 && T < 2500 ? 'unfold' : T > 3500 && T < 3900 ? 'popup' : T > 6000 ? 'intro' : '') : st.k === 'song' ? (b < 0 || b > 120 ? '' : b < 8 ? (b > 5 ? 'count' : '') : !shown(W) ? (b < 7.5 ? 'count' : b > 56 && b < 60 ? 'dance' : b > 66 && b < 71 ? 'soon' : x > 2.5 && x < 7 ? 'live' + (st.line === 2 ? 'b' : st.line > 6 ? 'c' : st.line > 2 ? '' : '') : '') :  x > 4.5 && x < 7 ? 'call' + (st.line > 2 ? 'b' : '') : x > 9.3 && x < 11.8 ? 'three' : x > 20 && x < 24 ? 'verdict' : x > 14 && x < 19 ? 'answer' + (st.line > 1 ? 'b' : '') : x < -9 ? 'dance' : '') : st.k === 'check' ? (T > 5000 ? 'check' : '') : st.k === 'marks' ? (T > 5000 ? 'marks' : '') : '';
    if (n) await Promise.all([tv ? shot(tv, `${N}-${n}-tv`) : 0, ...phones.map((p, i) => shot(p, `${N}-${n}-phone${i || ''}`))]); await host.waitForTimeout(60);
  } return st;
}
const seat = async (code, n) => { const p = await open(`${URL0}?join=${code}&${R}`, n); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); return p; };
async function tele(speed) { const tv = await open(`${URL0}?tv&speed=${speed}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 }); return tv; }
const got = (st, n) => st.ps.find(p => p.name === n);

/** all six rounds, in teams, sped up */
async function team() {
  const tv = await tele(SPEED); await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), ps = []; for (const n of ['Grandma', 'Leo', 'Zsofia']) ps.push(await seat(code, n)); await press(tv, 'set:teams', 3);
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side'); for (let i = 0; i < 3; i++) await ps[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`); await ps[2].click('[data-a=g-any][data-on]'); await press(tv, 'bot'); await tv.waitForTimeout(700); await shot(tv, 'tv-lobby'); await ps[0].screenshot({ path: SHOTS + '/w-phone-lobby.png', fullPage: true });
  await player(ps[0], { late: 90 }); await player(ps[1], { late: 20 }); await player(ps[2], { late: 90, sloppy: true }); await tv.click('[data-a=start]');
  let st = await watch(tv, SPEED, '', tv, ps.slice(0, 1), s => s.k === 'intro'); check(Math.abs(got(st, 'Grandma').lag - 90) < 45 && Math.abs(got(st, 'Leo').lag - 20) < 45, 'the sound check finds out how late each player hears it: ' + st.ps.map(p => p.lag));
  st = await watch(tv, SPEED, '', tv, ps.slice(0, 1), s => s.round === 2 && s.k === 'song' && s.line === 1); await ps[1].reload(); await ps[1].waitForSelector('#wpads', { timeout: 8000 }); check(true, 'a phone reloaded in the middle of a song is straight back in it'); await player(ps[1], { late: 20 });
  st = await watch(tv, SPEED, '', tv, ps.slice(0, 1), s => s.k === 'over'); check(st.k === 'over', 'all six rounds are played'); console.log(st.ps.map(p => [p.name, p.score, p.got, p.birds, p.lag].join(' ')).join('\n'));
  const g = got(st, 'Grandma'); check(g.got.length === 6 && g.got.every(x => x > 100), 'good playing scores well in every round, the record and backwards too: ' + g.got); check(g.birds > 5, `and folds birds (${g.birds})`); check(got(st, 'Zsofia').score > g.score * 0.3, 'with any pad, the wrong pad in time still counts');
  const gr = await tv.evaluate(() => Object.values(window.__k.s.players).map(p => p.marks.length + ' ' + p.hits.map(h => h.join('/')))); check(gr.every(x => /^6 /.test(x)), 'everyone has six marks: ' + gr.join('; ')); await tv.waitForTimeout(2200); await shot(tv, 'tv-over'); await shot(ps[0], 'phone-over'); check(/^[SABCDE][+-]?$/.test(await ps[0].getAttribute('#wgr', 'aria-label')), 'and a grade for the night on the phone'); await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 4); check(true, 'play again: same people');
}
/** two rounds as they really are: does the sound stay with the game? */
async function real() {
  const tv = await tele(1); await tv.click('[data-s=play]'); const code = await tv.evaluate(() => window.__k.code), p = await seat(code, 'Attie'); await press(tv, 'set:rounds', 0); await player(p, { late: 120 }); await tv.click('[data-a=start]');
  await tv.evaluate(() => { window.__off = []; setInterval(() => { const d = window.__deck; if (d && d.playing) window.__off.push(Math.round(d.off)); }, 200); });
  await watch(tv, 1, '', null, [], s => s.round === 0 && s.k === 'song' && s.line === 3); await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.s && window.__k.s.phase.k !== 'lobby', null, { timeout: 15000 }); await tv.mouse.click(900, 900); await tv.evaluate(() => { window.__off = []; setInterval(() => { const d = window.__deck; if (d && d.playing) window.__off.push(Math.round(d.off)); }, 200); });
  let st = await watch(tv, 1, 'real', null, [], s => s.k === 'marks'); check(st.round === 0 && got(st, 'Attie').got[0] > 150, 'a reloaded TV starts the round again, and it counts once: ' + got(st, 'Attie').got);
  const o = await tv.evaluate(() => ({ off: window.__off.slice(5), again: window.__deck.again, cued: window.__deck.cued })), big = o.off.filter(x => Math.abs(x) > 45).length; check(o.off.length > 200 && big < o.off.length * 0.05, `the song is where the game says it is (${o.off.length} looks, ${big} out by more than 45 ms, picked up again ${o.again} times)`); check(o.cued > 15, `and the TV plays the pads as the phones do (${o.cued} so far)`);
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:rounds', 1); await press(hp, 'h:bot'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/w-phone-host.png', fullPage: true });
  const mo = await seat((await hp.textContent('.hcode')).trim(), 'Mo'); await player(hp, { late: 60 }); await player(mo, { late: 80 }); await hp.click('[data-a="h:start"]'); await mo.waitForFunction(() => { const b = document.getElementById('pboard'); return b && !b.hidden; }, null, { timeout: 15000 }); check(true, 'with no TV the stage is on the phones');
  await mo.waitForSelector('.wpads', { timeout: 40000 }); await mo.waitForTimeout(600); const fit = await mo.evaluate(() => { const b = document.getElementById('wpads').getBoundingClientRect(); return { bottom: Math.round(b.bottom), top: Math.round(b.top), h: innerHeight }; }); check(fit.bottom <= fit.h && fit.bottom - fit.top >= 190, 'and the pads are all on the screen under it ' + JSON.stringify(fit));
  const st = await watch(hp, SPEED, 'alone', null, [mo], s => s.k === 'over'); check(st.k === 'over' && got(st, 'Mo').birds > 1 && got(st, 'Dad').birds > 1, `a phone hosts a whole game (birds: Mo ${got(st, 'Mo').birds}, Dad ${got(st, 'Dad').birds})`);
}
/** Hard to the end, Insane opens, stays open, and a song at that speed keeps time. The rounds before the last are skipped */
async function hard() {
  const tv = await tele(1); await tv.click('[data-s=play]'); const code = await tv.evaluate(() => window.__k.code), p = await seat(code, 'Ace'); await player(p, { late: 100 }); const locked = () => tv.textContent('[data-a="set:hard"][data-v="3"]');
  await panel(tv, 'setup'); check(/🔒/.test(await locked()), 'Insane is locked'); await shot(tv, 'tv-locked'); await tv.click('[data-a="set:hard"][data-v="3"]'); check(await tv.evaluate(() => window.__k.s.settings.hard) === 1, 'and pressing it does nothing'); await tv.click('[data-a=panelno]'); await press(tv, 'set:hard', 2); await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'intro', null, { timeout: 30000 }); await tv.evaluate(() => { window.__k.s.round = 5; window.__off = []; setInterval(() => { const d = window.__deck; if (d.playing) window.__off.push(Math.round(d.off)); }, 200); });
  let st = await watch(tv, 1, 'hard', tv, [p], s => s.k === 'over'); check(got(st, 'Ace').birds >= 5, `Hard can be played (${got(st, 'Ace').birds} birds)`); check(st.open, 'finishing Hard opens Insane'); await tv.waitForTimeout(1500); await shot(tv, 'tv-unlocked'); await shot(p, 'phone-unlocked');
  const off = await tv.evaluate(() => window.__off.slice(5)); check(off.length > 100 && off.filter(x => Math.abs(x) > 45).length < off.length * 0.05, `the faster song keeps time (${off.length} looks, at most ${Math.max(...off.map(Math.abs))} ms out)`);
  await tv.click('.lobbyctl [data-a=again]'); await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.s && window.__k.s.phase.k === 'lobby', null, { timeout: 15000 }); await tv.waitForTimeout(800); if (await tv.$('[data-s=play]')) await tv.click('[data-s=play]').catch(() => {}); await press(tv, 'set:hard', 3); check(await tv.evaluate(() => window.__k.s.settings.hard) === 3, 'and it is still open after a reload'); await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'intro', null, { timeout: 30000 }); await tv.evaluate(() => { window.__k.s.round = 4; }); st = await watch(tv, 1, 'insane', tv, [p], s => s.k === 'song' && s.line === 4); check(got(st, 'Ace').score > 150, `and Insane can be played, with the pads moved (${got(st, 'Ace').score} points)`);
}
const jobs = { team, real, alone, hard }, only = process.env.ONLY; await Promise.all(Object.keys(jobs).filter(k => !only || only === k).map(k => jobs[k]().catch(e => { console.log('FAIL', k, e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
