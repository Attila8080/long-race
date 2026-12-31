// Cold Hearts end to end: the real /cold/ page in headless Chromium, by pressing the real buttons on a local relay. At the same time, a TV with two
// people and six computers (the TV and a phone are reloaded half way), and six people with no computers on a phone-hosted game, with a TV watching.
// Every message a phone or watching TV receives is checked for hearts, votes and night business it should not have.
// Run: npm run gamee2e -- cold   (screenshots: test/shots/c-*.png)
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
}).listen(8838);
const relay = await startRelay(8837);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8837', URL0 = 'http://localhost:8838/cold/', SPEED = +(process.env.SPEED || 4);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/c-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, at: s.phase.at, day: s.day, n: s.nights.length, shown: s.shown, cards: s.cards.length, winner: s.winner, job: s.job ? s.job.k : '', snow: s.order.filter(r => s.players[r].out).length, final: s.final, chat: s.chat.length, cold: s.order.filter(r => s.players[r].cold) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 700 }).then(() => true, () => false); };
/** press what a player would, reading only their own screen */
async function play(p, st, i, tag) {
  const on = sel => p.$(sel), snap = n => shot(p, tag + 'phone-' + n), one = async sel => { const l = await p.$$(sel); if (l.length) await l[Math.floor(Math.random() * l.length)].click({ timeout: 700 }).catch(() => {}); };
  switch (st.k) {
    case 'heart': if (await on('[data-a=g-see]')) { await snap('look'); await tap(p, '[data-a=g-see]'); await p.waitForTimeout(60); await snap(await p.evaluate(() => /is cold/.test(document.querySelector('#app').innerText)) ? 'heart-cold' : 'heart-warm'); } await tap(p, '[data-a=g-ok]'); break;
    case 'job': if (await on('.cboxes')) { await one('.cboxes button:not([disabled])'); if (await p.$$('.cboxes .mine').then(l => l.length > 2)) await snap('hunt'); } else if (await on('[data-a=g-post]')) { if (!(await on('.cway.on'))) { await snap('clue'); await one('[data-a=g-post]'); } } else if (await on('[data-a=g-nom]')) { await snap('choose'); if ((await p.$$('.cpick .on')).length < 3) await one('[data-a=g-nom]:not(.on)'); } break;
    case 'crack': if (await on('[data-a=g-turn]')) { if (p.key !== st.at) { p.key = st.at; p.wait = Date.now(); await tap(p, '[data-a=g-dial]'); await snap('key'); await one('[data-a=g-dial]:not(.on)'); } else if (Date.now() - p.wait > 1500) { p.wait = Date.now(); if (!(await tap(p, '[data-a=g-turn]:not([disabled])'))) { await tap(p, '[data-a=g-dial]'); await one('[data-a=g-dial]:not(.on)'); } } } else if (!(await on('.cclues .on'))) { await one('[data-a=g-doubt]:not([disabled])'); await snap('doubt'); } break;
    case 'carry': if (await on('[data-a=g-carry]') && !(await on('.cway.on'))) { await snap(await p.evaluate(() => /on the ice with/.test(document.querySelector('#app').innerText)) ? 'carry' : 'bet'); await one('[data-a=g-carry]'); } break;
    case 'share': if (await on('[data-a=g-share]') && !(await on('.cway.on'))) { await snap('share'); await one('[data-a=g-share]'); } break;
    case 'night': if (await on('[data-a=g-listen]')) { await snap('listen'); if (!(await on('.cpick .on'))) await one('[data-a=g-listen]'); } else if (await on('[data-a=g-target]')) { if (await on('[data-a=g-plan]')) { await snap('freeze'); await tap(p, '[data-a=g-plan]'); } else if (!(await on('.cpick .on'))) await one('[data-a=g-target]'); } else if (await on('[data-a=g-pick]')) { await snap('hunch'); if (!(await on('.cpick .on'))) await one('[data-a=g-pick]'); } break;
    case 'whisper': if (!(await on('.cway.on'))) { await snap('whisper'); await one('[data-a=g-reply]'); } break;
    case 'dawn': await snap('dawn'); break;
    case 'say': for (const l of await p.$$('.csay')) if (!(await l.$('.on'))) { await snap('say'); await l.$$('[data-a=g-say]').then(b => b[Math.random() < 0.8 ? 0 : 1].click({ timeout: 700 })).catch(() => {}); } break;
    case 'talk': if (!p.spoke || p.spoke !== st.at) { if (await on('[data-a=g-accuse]')) { await snap('accuse'); await one('[data-a=g-accuse],[data-a=g-ask],[data-a=g-trust]'); p.spoke = st.at; } else { await snap('talk' + (st.n > 1 ? '-later' : '')); await one('[data-a=g-sel]'); } } else if (st.chat % 3 === i % 3 || Date.now() % 7 === 0) await tap(p, '[data-a=g-ready]'); break;
    case 'vote': if (await on('[data-a=g-vote]') && !(await on('.cpick .on'))) { await snap('vote'); await one('[data-a=g-vote]'); } break;
    case 'fire': if (await on('[data-a=g-fire]') && !(await on('.cway.on'))) { await snap('fire'); await tap(p, `[data-a=g-fire][data-e="${Math.random() < 0.6 ? 1 : 0}"]`); } break;
    case 'votes': if (st.shown === st.cards) await snap('votes'); break; case 'told': case 'out': case 'bed': await snap(st.k); break; case 'jobshow': await snap(st.k + '-' + st.job); break;
  }
}
/** nobody hears another's heart, a vote before it is turned over, or what happened in the night */
const clean = (p, rid) => p.heard.every(v => { const k = v.phase.k, n = v.nights[v.nights.length - 1], over = k === 'over', open = JSON.stringify({ ...v, you: 0, game: 0, settings: 0 });
  return (over || (!v.truth.length && !Object.keys(v.hearts).length && !v.winner && !/"(cold|pocket|plan|picks|clues|sent|carry|bets|sly|boxes)":/.test(open) && v.players.every(q => !q.heart || q.out))) && (k !== 'vote' || !v.cards.length) && !('votes' in v) && (!['bed', 'night', 'whisper'].includes(k) || (!n.frozen && !n.heard && !n.says.length)) && (rid ? (k === 'lobby' || k === 'intro' ? !v.you : v.you && v.you.rid === rid && (v.you.cold || (!v.you.mates.length && !v.you.plan))) : !v.you); });
const wait = { told: 2000, dawn: 800, jobshow: 1450, crack: 1500, carry: 1100, out: 1800, job: 900, night: 1200, talk: 1600, bed: 500, votes: 350, fireshow: 700, over: 2300 };
const run = async (host, ps, until, look, tag, limit = 300000) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const now = st.k + st.at + st.shown;
    if (look && now !== was) { was = now; const n = st.k === 'job' || st.k === 'jobshow' || st.k === 'jobintro' ? st.k + '-' + st.job : st.k + (['talk', 'vote', 'night', 'votes'].includes(st.k) ? (st.final ? '-final' : st.n > 1 ? '-later' : '') : ''); if (!shots.has(tag + 'tv-' + n) && (st.k !== 'votes' || st.shown === st.cards)) { const go = async () => { await look.waitForTimeout(wait[st.k] || 300); if (st.k !== 'out') await shot(look, tag + 'tv-' + n); else { await shot(look, tag + 'tv-out-late'); } }; if (st.k === 'out') look.waitForTimeout(500).then(() => shot(look, tag + 'tv-out')); go(); } }
    await Promise.all(ps.map((p, i) => play(p, st, i, tag))); await host.waitForTimeout(50);
  } return st;
};
const rids = p => p.evaluate(() => localStorage.getItem('cold.rid'));
async function enter(code, n) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Grandma') { await p.waitForTimeout(500); await shot(p, 'phone-join'); } await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('.cme', { timeout: 8000 }); return p; }
async function finish(host, phones, tag) {
  const st = await kst(host); check(st.k === 'over' && !!st.winner, `${tag}: reaches the end (${st.k}, won by the ${st.winner})`); for (const p of phones) check(p.heard.length > 10 && clean(p, await rids(p)), `${tag}: ${p.nick} heard only their own secrets`);
}
async function first() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(1200); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), phones = [await enter(code, 'Grandma'), await enter(code, 'Leo')]; await phones[0].click('[data-a=g-icon]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby');
  await tv.click('[data-a=start]'); await run(tv, phones, s => s.n === 1 && s.k === 'talk', tv, ''); check(await tv.evaluate(() => window.__k.s.order.length === 8), 'eight guests, six of them computers');
  await tv.reload(); await phones[1].reload(); await phones[1].waitForSelector('.cbar', { timeout: 15000 }).then(() => check(true, 'a reloaded TV and phone carry on'), () => check(false, 'a reloaded TV and phone carry on'));
  await run(tv, phones, s => s.k === 'over', tv, ''); await finish(tv, phones, 'two people'); await tv.waitForTimeout(9500); await shot(tv, 'tv-over'); await shot(phones[0], 'phone-over');
  check(await phones[0].evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out sideways on the phone'); await tv.click('[data-a=again]'); await phones[0].waitForSelector('.cme', { timeout: 5000 }).then(() => check(true, 'play again'), () => check(false, 'play again'));
}
async function second() {
  const h = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Anna'); await h.fill('#name', 'Anna'); await h.waitForTimeout(700); await h.click('[data-a=join]'); await h.waitForSelector('.hostcard', { timeout: 8000 }); const code = await h.evaluate(() => window.__k.code);
  const ps = [h]; for (const n of ['Ben', 'Carys', 'Dev', 'Eleri', 'Finn']) ps.push(await enter(code, n)); await press(h, 'h:set:guests', 3); const w = await open(`${URL0}?watch=${code}&${R}`, 'watcher', false); await w.waitForTimeout(600); await shot(h, 'six-phone-host'); await h.click('[data-a="h:start"]');
  await run(h, ps, s => s.k === 'over', w, 'six-'); check(await h.evaluate(() => window.__k.s.order.length === 6 && !Object.values(window.__k.s.players).some(p => p.bot)), 'six people and no computers'); await finish(h, ps, 'six people'); await w.waitForTimeout(9500); await shot(w, 'six-tv-over'); check(w.heard.length > 10 && clean(w, ''), 'the watching TV hears no secrets');
}
const only = process.env.ONLY; await Promise.all([only === 'six' ? 0 : first(), only === 'two' ? 0 : second()].map(p => p && p.catch(e => { check(false, String(e).slice(0, 400)); })));
check(!errors.length, 'no page errors ' + errors.slice(0, 4).join(' | ')); console.log(fails ? `${fails} FAILED` : 'cold e2e: all good'); await browser.close(); web.close(); relay.close?.(); process.exit(fails ? 1 : 0);
