// Snap Crackers end to end: the real /snap/ page in headless Chromium. A TV, four phones and two computer players go through a whole team
// game on the local relay by typing and pressing the real buttons; every message a phone or watching TV gets is checked for answers.
// Then a phone hosts a solo game with the pictures on phones, a TV watches, and a code typed on the main page finds it.
// Run: npm run gamee2e -- snap   (screenshots: test/shots/s-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const missing = []; const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { missing.push(p); res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8780);
const relay = await startRelay(8779);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8779', URL0 = 'http://localhost:8780/snap/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/s-${n}.png` }).catch(() => {}); } };
const NAMES = {}; for (const m of readFileSync('src/snap/pics.ts', 'utf8').matchAll(/"(\d{3})\|([^"|]+)/g)) NAMES['p' + m[1]] = m[2];
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, t = s.steps[s.at]; return { k: s.phase.k, at: s.phase.at, n: s.at, kind: t && t.kind, pics: t ? t.pics : [], picker: t && t.picker ? s.players[t.picker].name : '', full: s.full, scores: s.scores, found: Object.fromEntries(Object.keys(s.players).map(r => [s.players[r].name, Object.keys(s.found[r] || {}).map(Number)])) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
const typing = p => p.evaluate(() => !!document.activeElement && document.activeElement.id === 'sanswer');
/** do what this phone is being asked to do. Each player knows every `skip`th picture or so */
async function play(p, st) {
  if (st.k === 'pick' && st.picker === p.nick) { await shot(p, 'phone-pick'); await tap(p, '[data-a=g-pick]'); return; }
  if (st.k !== 'play') { if (['round', 'ready', 'show', 'over'].includes(st.k)) await shot(p, 'phone-' + st.k + (p.both ? '-both' : '') + (st.pics.length === 1 ? '1' : '')); return; }
  const mine = st.found[p.nick] || [], todo = st.pics.map((_, i) => i).filter(i => !mine.includes(i) && (i + p.skip) % 4 !== 3), tag = st.kind + (p.both ? '-both' : '');
  if (p.help) { await shot(p, 'phone-choices-' + tag); await tap(p, '[data-a=g-choose]'); return; }
  if (st.kind === 'final' && !p.clued) { p.clued = true; await tap(p, '[data-a=g-clue]'); await p.waitForTimeout(150); await shot(p, 'phone-clue' + (p.both ? '-both' : '')); }
  if (!todo.length) { await shot(p, 'phone-mostly-' + tag); if (await p.$('[data-a=g-done]')) { await tap(p, '[data-a=g-done]'); if (st.pics.length > 1) await tap(p, '[data-a=g-done]'); } return; }
  if (!await p.$('#sanswer')) return;
  if (st.kind === 'streak' && p.last === 'streak' && !p.kept) p.kept = await typing(p);
  p.last = st.kind; await p.fill('#sanswer', NAMES[st.pics[todo[0]]].toLowerCase(), { timeout: 400 }).catch(() => {}); await shot(p, 'phone-type-' + tag); await p.press('#sanswer', 'Enter', { timeout: 400 }).catch(() => {});
}
const secrets = (p, rid) => p.heard.every(v => { const flat = JSON.stringify({ ...v, you: 0 }); return (['show', 'over'].includes(v.phase.k) || !/"ans"|"by"/.test(flat)) && !/"found"|"steps"|"gone"/.test(flat) && (rid === null ? !v.you : !v.you || v.you.rid === rid); });
try {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); p.skip = phones.length; phones.push(p); }
  await tv.click('[data-a="set:teams"][data-v="1"]'); await phones[3].waitForSelector('[data-a=g-side]'); check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 3 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); phones[1].help = true; await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.click('[data-a="set:length"][data-v="0"]'); await tv.waitForTimeout(500);
  await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  const rids = await tv.evaluate(ns => ns.map(n => Object.values(window.__k.s.players).find(p => p.name === n).rid), names);
  const run = async (host, ps, until, watch = host, pre = 'tv', limit = 300000) => {
    const t0 = Date.now(); let st, was = '', seen = 0;
    while (Date.now() - t0 < limit) {
      st = await kst(host); if (until(st)) return st; const tag = `${pre}-${st.k}-${st.kind}`, since = await host.evaluate(at => Date.now() - at, st.at);
      if (was !== st.k + st.at) { was = st.k + st.at; seen = 0; }
      if (st.k === 'show' ? since > (st.pics.length * 650 + 500) / SPEED : since > (st.k === 'intro' ? 2200 : 900) / SPEED) await shot(watch, tag);
      if (st.k === 'show' && st.full.length && since > (st.pics.length * 650 + 3000) / SPEED && since < (st.pics.length * 650 + 4600) / SPEED) await shot(watch, pre + '-bang');
      if (seen++ % 2) await Promise.all(ps.map(p => play(p, st))); await host.waitForTimeout(40);
    }
    return st;
  };
  let st = await run(tv, phones, s => s.kind === 'streak' && s.n === 3); check(st.n === 3 && st.scores.A + st.scores.B > 0, 'the first pictures are named from the phones ' + JSON.stringify(st.scores));
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.n >= before.n && after.scores.A >= before.scores.A, 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.cbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over', 'the game ends ' + JSON.stringify(st.scores)); await tv.waitForTimeout(4000); await shot(tv, 'tv-end'); await play(phones[2], st); await shot(phones[2], 'phone-end');
  check(phones.some(p => p.kept), 'the keyboard stays open from one quick picture to the next');
  phones.forEach((p, i) => check(p.heard.length > 30 && secrets(p, rids[i]), `${names[i]}'s phone was never sent an answer early (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.cside.on'); check(true, 'play again: same people, same sides');

  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); hp.both = true; hp.skip = 1; await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.waitForFunction(() => window.__k.s.settings.pics === 'both', null, { timeout: 4000 }); check(true, 'a hosting phone puts the pictures on phones');
  await hp.click('[data-a="h:set:length"][data-v="0"]'); for (let i = 0; i < 4; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/s-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8780/?join=${hc}&${R}`, 'Mo'); lost.both = true; lost.skip = 2; await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/snap/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(400); await shot(wt, 'solo-lobby'); await hp.click('[data-a="h:start"]');
  let drawn = false; st = await run(hp, [hp, lost], s => s.k === 'over', wt, 'solo'); await hp.waitForTimeout(3000); await shot(wt, 'solo-end'); await shot(hp, 'phone-end-both'); drawn = existsSync(SHOTS + '/s-phone-type-final-both.png');
  check(st.k === 'over' && drawn && await wt.evaluate(() => window.__k.v.phase.k) === 'over', 'a phone hosts and plays solo to the end, and the watching TV follows'); check(wt.heard.length > 30 && secrets(wt, null) && secrets(lost, await lost.evaluate(() => localStorage.getItem('snap.rid'))), 'the watching TV and the guest are sent no answers early');
  const cr = await open('http://localhost:8780/snap/credits.html', 'credits'); check(await cr.$$eval('li', l => l.length) > 350, 'the picture credits are there'); check(!missing.some(m => /snap/.test(m)), 'no picture is missing ' + missing.filter(m => /snap/.test(m)));
} catch (e) { console.log('FAIL', e.stack); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
