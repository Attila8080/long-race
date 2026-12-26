// Xmas Quiz, Snakes & Ladders and The Long Race: nothing a player does is lost to a bad connection.
// 1) the TV's link is dead but still looks open; 2) it is closed and takes 7 seconds to come back. In both, the phone answers or rolls
// meanwhile with less time left than that, and it must count. 3) the phone redraws in the middle of a tap, and the tap must count.
// 4) the TV's page reloads, and the clock goes on from where it was. Run: npm run steadye2e [quiz|snakes|race]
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
}).listen(8941);
const relay = await startRelay(8942);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0;
const R = 'relay=ws://localhost:8942', LEFT = 6000;

// what each game asks of the player, and whether it was heard
const GAMES = {
  quiz: { path: '', k: '__lr', ready: "s.phase.k === 'ask' && s.cur.kind === 'quiz' && !(rid in s.cur.answers)", mark: 's.cur.n',
    left: 's.cur.ends[rid] = now + left; s.phase.until = now + left', button: '[data-a=ans]', heard: 's.cur && s.cur.n === mark ? s.cur.answers[rid] !== undefined : window.__saw === mark' },
  snakes: { path: 'snakes/', k: '__k', ready: "s.phase.k === 'turn' && s.turn.pid === rid", mark: 's.phase.k',
    left: 's.phase.until = now + left', button: '[data-a=roll]', heard: 'window.__saw === mark' },
  race: { path: 'race/', k: '__k', ready: "s.phase.k === 'roll' && s.teams[s.phase.team].id === s.players[rid].team", mark: 's.round',
    left: 's.phase.until = now + left', button: '[data-a=roll]', heard: 'window.__saw === mark' },
};

async function play(name) {
  const G = GAMES[name], errors = [];
  const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', name + ':', msg); if (!ok) fails++; };
  const tvc = await browser.newContext({ viewport: { width: 1280, height: 720 } }), tv = await tvc.newPage();
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`http://localhost:8941/${G.path}?tv&${R}`);
  await tv.waitForFunction(k => window[k] && window[k].code, G.k, { timeout: 10000 });
  const code = await tv.evaluate(k => window[k].code, G.k);
  const ph = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  ph.on('pageerror', e => errors.push('phone: ' + e.message));
  await ph.goto(`http://localhost:8941/${G.path}?join=${code}&${R}`);
  await ph.fill('#name', 'Ray'); await ph.click('[data-a=join]');
  await tv.waitForFunction(k => Object.keys(window[k].s.players).length === 1, G.k, { timeout: 8000 });
  const rid = await tv.evaluate(k => Object.keys(window[k].s.players)[0], G.k);
  if (name === 'race') { const b = await ph.$('[data-a=team]'); if (b) await b.click(); }
  if (name !== 'quiz') { await press(tv, 'bot'); await tv.waitForTimeout(300); }
  await tv.click('[data-a=start]');
  if (name === 'quiz') await tv.evaluate(() => { window.__lr.s.schedule.fill('quiz'); });

  // the player's own go, whatever else is going on; the time runs short on purpose
  const myGo = async () => {
    await tv.evaluate(([k, rid, c]) => { // don't sit through the rest
      const w = window[k], ready = new Function('s', 'rid', 'return ' + c); clearInterval(window.__skip);
      window.__skip = setInterval(() => { const s = w.s, p = s.phase; if (ready(s, rid)) { clearInterval(window.__skip); return; } if (p.k !== 'ask' && p.until) { p.until = Math.min(p.until, w.clock.now()); if (p.decideUntil) p.decideUntil = p.until; } }, 300);
    }, [G.k, rid, G.ready]);
    await tv.waitForFunction(([k, rid, c]) => { const s = window[k].s; return !!s && new Function('s', 'rid', 'return ' + c)(s, rid); }, [G.k, rid, G.ready], { timeout: 120000 });
    await ph.waitForSelector(G.button, { timeout: 5000 });
    return tv.evaluate(([k, rid, c, m, left]) => {
      const w = window[k], s = w.s; new Function('s', 'rid', 'now', 'left', c)(s, rid, w.clock ? w.clock.now() : Date.now(), left);
      // a throw made by the phone, not by the clock: it came in while there was time on the clock
      const mark = new Function('s', 'return ' + m)(s), until = s.phase.until, k0 = s.phase.k; window.__saw = undefined; window.__late = undefined; clearInterval(window.__t);
      window.__t = setInterval(() => { const now = w.clock ? w.clock.now() : Date.now(); if (w.s.phase.k !== k0) { clearInterval(window.__t); window.__late = now >= until; window.__saw = window.__late ? 'late' : mark; } else if (w.s.cur && w.s.cur.answers[rid] !== undefined) window.__saw = mark; }, 5);
      return mark;
    }, [G.k, rid, G.left, G.mark, LEFT]);
  };
  const heard = mark => tv.waitForFunction(([k, rid, c, mark]) => new Function('s', 'rid', 'mark', 'return ' + c)(window[k].s, rid, mark), [G.k, rid, G.heard, mark], { timeout: 9000 }).then(() => true, () => false);
  const linked = () => tv.waitForFunction(k => { const l = window[k].link; return l && l.ws && l.ws.readyState === 1 && l.ws.onmessage; }, G.k, { timeout: 45000 }).then(() => true, () => false);

  // 1) dead, but it looks open
  let mark = await myGo();
  await tv.evaluate(k => { const ws = window[k].link.ws; ws.onmessage = null; ws.send = () => {}; }, G.k);
  let t0 = Date.now(); await tv.waitForTimeout(700); await ph.click(G.button);
  await linked(); const took = Date.now() - t0;
  check(took < 12000, `the TV replaced a dead link (${(took / 1000).toFixed(0)} s)`);
  check(await heard(mark), 'what the player did meanwhile counted');

  // 2) closed, and 7 seconds before it can come back
  mark = await myGo();
  await tv.evaluate(k => {
    const Real = window.WebSocket; window.WebSocket = function () { throw new Error('no network'); };
    window[k].link.ws.close(); setTimeout(() => { window.WebSocket = Real; }, 7000);
  }, G.k);
  await tv.waitForTimeout(700); await ph.click(G.button); await tv.waitForTimeout(7000);
  check(await linked(), 'the TV came back after 7 seconds without a network');
  check(await heard(mark), 'what the player did meanwhile counted');

  // 3) a redraw in the middle of a tap
  mark = await myGo();
  const b = ph.locator(G.button).first(); await b.scrollIntoViewIfNeeded(); const box = await b.boundingBox();
  await ph.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await ph.mouse.down();
  await tv.evaluate(k => { window[k].s.phase.until += 777; const s = window[k].s; s.v++; for (const p of Object.values(s.players)) if (!p.bot && p.name === 'Ray') p.name = 'Raymond'; if (s.cur) for (const r in s.cur.ends) s.cur.ends[r] += 777; }, G.k);
  await tv.evaluate(k => window[k].link.wake && window[k].push && window[k].push(), G.k); await tv.waitForTimeout(700); await ph.mouse.up();
  check(await heard(mark), 'a tap counted though the screen changed under it');

  // 4) the TV's page reloads
  await myGo();
  const s0 = await tv.evaluate(k => { const w = window[k]; w.s.v++; if (w.push) w.push(); return w.s.phase.until - (w.clock ? w.clock.now() : Date.now()); }, G.k);
  await tv.waitForTimeout(1300); await tv.reload(); await tv.waitForTimeout(3000);
  const s1 = await tv.evaluate(k => { const w = window[k]; return { k: w.s.phase.k, left: w.s.phase.until - (w.clock ? w.clock.now() : Date.now()), code: w.code }; }, G.k);
  check(s1.code === code && s1.left > 1000 && s1.left < s0 + 1500, `the TV reloaded and the clock went on (${s1.k}, ${(s1.left / 1000).toFixed(1)} s left)`);
  check(!errors.length, 'no page errors ' + errors.join(' | '));
  await tvc.close();
}
const which = process.argv.slice(2).filter(a => GAMES[a]);
await Promise.all((which.length ? which : Object.keys(GAMES)).map(g => play(g).catch(e => { console.log('FAIL', g + ':', e.message.split('\n')[0]); fails++; })));
await browser.close(); web.close(); relay.close?.();
console.log(fails ? `${fails} FAILED` : 'steady e2e: all good');
process.exit(fails ? 1 : 0);
