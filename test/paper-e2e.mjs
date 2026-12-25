// Paper Chain end to end: the real /paper/ page in headless Chromium, by pressing the real buttons on a local relay. At the same time, a TV,
// four phones and three computers play solo (with the TV and a phone reloaded half way), and a phone hosts a team game with a TV watching.
// Every message a phone or watching TV receives is checked for answers and votes it should not have.
// Run: npm run gamee2e -- paper   (screenshots: test/shots/p-*.png)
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
}).listen(8798);
const relay = await startRelay(8797);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8797', URL0 = 'http://localhost:8798/paper/', SPEED = +(process.env.SPEED || 5);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/p-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, who = x => s.players[x] && s.players[x].name; return { k: s.phase.k, at: s.phase.at, round: s.round, rounds: s.rounds, chain: s.run ? s.run.chain : 0, who: who(s.phase.k === 'ready' ? s.run.who : s.q ? s.q.who : ''), ok: s.q ? s.q.ok : -1, shown: s.shown, cards: s.cards.length, out: Object.values(s.players).filter(q => q.out).map(q => q.name), winner: s.winner, glue: Object.values(s.players).map(q => q.glue), voted: Object.keys(s.votes).length }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 700 }).then(() => true, () => false); };
async function play(p, st, i, tag) {
  const mine = st.who === p.nick, on = sel => p.$(sel), snap = n => shot(p, tag + n);
  if (st.k === 'ready' && mine && await on('[data-a=g-bank]')) { await snap('phone-ready'); await tap(p, st.chain >= 2 + (i % 2) ? '[data-a=g-bank]' : '[data-a=g-go]'); }
  else if (st.k === 'ask' && await on('[data-a=g-answer]:not([disabled])')) { await snap(mine ? 'phone-ask' : 'phone-along'); const right = Math.random() < 0.72; await tap(p, `[data-a=g-answer][data-n="${right ? st.ok : (st.ok + 1) % 3}"]:not([disabled])`); }
  else if (st.k === 'mark' && mine) await snap('phone-mark'); else if (st.k === 'vote' && !(await on('.ppick .on')) && await on('[data-a=g-vote]')) { await snap('phone-vote'); await tap(p, `[data-a=g-vote]:nth-child(${1 + (i % 2)})`); }
  else if (st.k === 'tie' && await on('[data-a=g-judge]')) { await snap('phone-tie'); await tap(p, '[data-a=g-judge]'); } else if (st.k === 'tape' && await on('[data-a=g-tape]:not([disabled])')) { await snap('phone-tape'); await tap(p, `[data-a=g-tape][data-n="${i % 3}"]:not([disabled])`); }
  else if (st.k === 'back' && !(await on('.ppick .on')) && await on('[data-a=g-back]')) { await snap('phone-back'); await tap(p, '[data-a=g-back]'); } else if (['votes', 'time', 'snip', 'tapeshow', 'over', 'roundintro'].includes(st.k) && (st.k !== 'votes' || st.shown === st.cards)) await snap('phone-' + st.k);
}
/** nobody hears the right answer before it is marked, a vote before it is turned over, or anybody else's private part */
const clean = (p, rid) => p.heard.every(v => (v.phase.k !== 'ask' || (v.q.ok === -1 && v.q.pick === -1 && !v.q.along)) && (v.phase.k !== 'vote' || !v.vote.cards.length) && (v.phase.k !== 'ready' || !v.q) && !('votes' in v) && !('backs' in v) && (rid ? (v.phase.k === 'lobby' ? !v.you : v.you && v.you.rid === rid) : !v.you));
const wait = { snip: +(process.env.SNIP || 1600), time: 500, tapeshow: 900, over: 2500, votes: 350, ready: 200, tape: 2500 };
const run = async (host, ps, until, look, tag, limit = 330000) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const now = st.k + st.at + st.shown;
    if (look && now !== was) { was = now; const n = st.k === 'ask' || st.k === 'mark' ? st.k + (st.round >= st.rounds && !st.chain ? '-late' : st.out.length ? '-scraps' : st.chain > 1 ? '-chain' : '') : st.k; if (!shots.has(tag + 'tv-' + n) && (st.k !== 'votes' || st.shown === st.cards)) { const go = async () => { await look.waitForTimeout((wait[st.k] || 250) * (st.k === 'over' ? 1 : 1)); await shot(look, tag + 'tv-' + n); }; if (st.k === 'ask' || st.k === 'ready' || st.k === 'tape') go(); else await go(); } }
    await Promise.all(ps.map((p, i) => play(p, st, i, tag))); await host.waitForTimeout(50);
  } return st;
};
const rids = p => p.evaluate(() => localStorage.getItem('paper.rid'));
async function solo() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(1200); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  await tv.click('[data-a="set:size"][data-v="0"]'); for (let i = 0; i < 3; i++) await tv.click('[data-a=bot]');
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Grandma') { await p.waitForTimeout(500); await shot(p, 'phone-join'); } await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('.pme', { timeout: 6000 }); phones.push(p); }
  await phones[1].click('[data-a=g-help][data-h="1"]'); await phones[0].click('[data-a=g-doll]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby'); check(await tv.evaluate(() => Object.keys(window.__k.s.players).length === 7), 'seven in the chain');
  await tv.click('[data-a=start]'); await run(tv, phones, s => s.round === 2 && s.k === 'ask', tv, ''); check((await kst(tv)).out.length === 2, 'a short game snips two at a time');
  // the TV and a phone both reload in the middle of it
  await tv.reload(); await phones[2].reload(); await tv.waitForSelector('[data-a=resume]', { timeout: 6000 }); await tv.click('[data-a=resume]'); await phones[2].waitForSelector('.pbar', { timeout: 15000 }).then(() => check(true, 'a reloaded TV and phone carry on'), () => check(false, 'a reloaded TV and phone carry on'));
  const end = await run(tv, phones, s => s.k === 'over', tv, ''); void end; return { tv, phones };
}
async function finish(tv, phones, tag, hostRid) {
  const st = await kst(tv); check(st.k === 'over' && !!st.winner, tag + ' game reaches the end'); check(st.glue.some(n => n > 0), tag + ' scraps or rivals answered along'); await tv.waitForTimeout(300);
  for (const p of phones) { check(p.heard.length > 10 && clean(p, await rids(p)), `${tag} ${p.nick} heard only their own secrets`); } void hostRid;
}
async function first() {
  const g = await solo(); await finish(g.tv, g.phones, 'solo'); await g.tv.waitForTimeout(4200); await shot(g.tv, 'tv-over'); await shot(g.phones[0], 'phone-over');
  check(await g.phones[0].evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out sideways on the phone'); await g.tv.click('[data-a=again]'); await g.phones[0].waitForSelector('.pme', { timeout: 5000 }).then(() => check(true, 'play again'), () => check(false, 'play again'));
}
async function second() {
  const h = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Anna'); await h.fill('#name', 'Anna'); await h.waitForTimeout(700); await h.click('[data-a=join]'); await h.waitForSelector('.hostcard', { timeout: 8000 }); const code = await h.evaluate(() => window.__k.code);
  const ps = [h]; for (const n of ['Ben', 'Carys']) { const p = await open(`${URL0}?join=${code}&${R}`, n); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('.pme', { timeout: 6000 }); ps.push(p); }
  const w = await open(`${URL0}?watch=${code}&${R}`, 'watcher', false); await h.click('[data-a="h:set:teams"][data-v="1"]'); await h.click('[data-a="h:set:size"][data-v="0"]'); for (let i = 0; i < 3; i++) await h.click('[data-a="h:bot"]');
  for (const [i, p] of ps.entries()) { await p.waitForSelector('.pside'); await p.click(`.pside.s${i % 2}`); } await w.waitForTimeout(600); await shot(w, 'team-tv-lobby'); await shot(h, 'team-phone-host'); await h.click('[data-a="h:start"]');
  await run(h, ps, s => s.k === 'over', w, 'team-'); await w.waitForTimeout(3600); await shot(w, 'team-tv-over'); await finish(h, ps, 'team'); check(w.heard.length > 10 && clean(w, ''), 'the watching TV hears no secrets');
}
const only = process.env.ONLY; await Promise.all([only === 'team' ? 0 : first(), only === 'solo' ? 0 : second()].map(p => p && p.catch(e => { check(false, String(e).slice(0, 400)); })));
check(!errors.length, 'no page errors ' + errors.slice(0, 4).join(' | ')); console.log(fails ? `${fails} FAILED` : 'paper e2e: all good'); await browser.close(); web.close(); relay.close?.(); process.exit(fails ? 1 : 0);
