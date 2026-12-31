// Hide Till Dawn on a player's phone. Hiding: the map, the four places to hide, and then the dark, looking out through the slats with a thumb held down.
// Hunting: the map, and then a torch and a door handle. A phone never buzzes or makes a sound for somebody hiding: it would give them away.
import type { PhoneCtx, PhoneGame } from '../party/types';
import type { G2 } from '../party/stage';
import { esc } from '../party/host';
import { act as body, badge, faceImg } from '../party/cast';
import { AIR, AWARDS, GASP, LEVELS, REST, type View } from './engine';
import { AT, FAR, NEXT, PLACES, ROADS, SPOTS, SQUARE, clock, lights, reach } from './town';
import { clueText } from './info';
import { handle } from './sound';
import { BH, BW, COL, SCENE, bag, building, early, edge, room, size, thing, torch, van } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), INK = '#060b18';
const pics = new Map<string, string>(); const picture = (l: Parameters<typeof thing>[0]) => { let u = pics.get(l); if (!u) { u = thing(l).toDataURL(); pics.set(l, u); } return u; };
type Mode = 'map' | 'room' | 'done' | 'lie';

export class DawnPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null;
  rules = `<p><b>Hiding.</b> Each hour, choose a place in town and somewhere to hide in it. You can go one road each time. Stay where you are and somebody sees you.</p><p><b>Hold your breath.</b> When a hunter's torch stops on you, keep your thumb down. You have about ${AIR} seconds. Breathe in the light and they hear you.</p><p><b>Hunting.</b> Drive up to two roads, sweep your torch round the room, and open one door (two if you hunt alone). Whoever you find drops their money and joins the hunt.</p><p><b>The way out.</b> From 2 AM those hiding know which way out is open. Be there in the last hour, or just last until dawn.</p>`;
  // what this phone is in the middle of; it starts again with each part of the hour
  private at = -1; private mode: Mode = 'map'; private pick = -1; private hide = -1; private x = 0.5; private y = 0.55; private down = false; private air = 1; private gasp = 0; private told = 0; private said = ''; private opening = -1; private openAt = 0; private flash = 0; private missed = false; private ops = 0;
  constructor() { if (typeof addEventListener === 'undefined') return; (window as { __dawn?: DawnPhone }).__dawn = this; const off = () => this.press0(false); addEventListener('blur', off); document.addEventListener('visibilitychange', () => { if (document.hidden) off(); }); }
  private begun() { return this.v && 'at' in this.v.phase ? this.v.phase.at : 0; }
  /** seconds since this part began, by the host's clock */
  private t() { return this.v && this.c ? (this.c.now() - this.begun()) / this.v.sec : 0; }
  private send(a: object) { this.c!.send({ ...a, at: this.begun() }); }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; const y = v.you, at = this.begun(); if (!y) return;
    if (at !== this.at) { // a phone that has just been reloaded picks up where it was
      this.at = at; this.pick = y.pick; this.hide = y.hide; this.mode = y.role === 1 || y.pick < 0 ? 'map' : y.hide < 0 ? 'room' : 'done'; this.down = false; this.x = 0.5; this.y = 0.55; this.air = y.air; this.gasp = 0; this.said = ''; this.opening = -1; this.ops = 0; scrollTo(0, 0);
      if (v.phase.k === 'search') this.missed = false; else if (was && was.phase.k === 'search') c.render();
    }
    if (y.role === 1) early(v.phase.k === 'go' ? y.at : y.pick);
    if (v.phase.k === 'choose' && y.pick >= 0 && this.pick < 0) { this.pick = y.pick; this.hide = y.hide; } if (v.phase.k !== 'search' || !v.night) return;
    if (y.role === 0) { this.air += clamp(y.air - this.air, -0.06, 0.06); if (y.gasp && !this.gasp) this.gasp = this.t() + GASP * 0.8; if (v.night.torch.some(x => v.night!.at[x[0]] === y.at)) this.missed = true; } else { const n = v.night.opens.filter(o => o.by === y.me); if (n.length > this.ops) { this.ops = n.length; this.opening = -1; const o = n[n.length - 1]; try { navigator.vibrate?.(o.found.length ? [80, 40, 200] : 40); } catch { /* */ } } }
    // being found can't wait for a finger to lift
    if (was && was.you && was.you.role !== y.role) c.render();
  }
  busy(v: View) { const y = v.you, q = v.night, k = v.phase.k; if (!y || !q) return false; if (k === 'choose') return y.role === 1 || this.mode !== 'done'; return k === 'search' && (y.role === 0 || q.out[y.me] !== q.hour); }

  lobby(v: View, c: PhoneCtx) {
    const i = v.players.findIndex(p => p.rid === c.rid), me = v.players[i]; if (!me) return ''; const n = 4 - v.players.length;
    return `<div class="ime"><button class="ibadge" data-a="g-icon" aria-label="Change your animal">${faceImg(me.icon, COL[i], true)}</button><div><b>${esc(me.name)}</b><small>Tap your animal to change it</small></div></div><div class="card"><label class="fld">In town tonight</label><div class="dtown">${v.players.map((p, k) => `<span style="--c:${COL[k]}">${faceImg(p.icon, COL[k])} ${esc(p.name)}${p.bot ? ` <small>${LEVELS[p.level]}</small>` : ''}</span>`).join('')}</div>${n > 0 ? `<p class="sub mid">Computers will fill ${n} more ${n === 1 ? 'chair' : 'chairs'}</p>` : ''}</div>`;
  }

  // ---------- the screens ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const y = v.you, q = v.night; if (!y || !q) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const me = v.players[y.me], k = v.phase.k, at = this.begun(), hunt = y.role === 1, caught = q.out[y.me] === q.hour, ready = v.ready.indexOf(y.me) >= 0, spot = (p: number, s: number) => PLACES[p].spots[s].name, left = `<i class="timer in" data-until="${v.until}" data-fmt="{s}s"></i>`;
    const top = `<div class="dtop${hunt ? ' hunt' : ''}">${faceImg(me.icon, COL[y.me])}<b>${k === 'over' || k === 'dawn' ? esc(me.name) : hunt ? 'Hunting' : 'Hiding'}</b><span>${k === 'over' || k === 'dawn' ? me.pts : clock(q.hour, q.hours)}</span></div>`, humans = v.players.filter(p => !p.bot && p.online).length, wait = Math.max(0, humans - v.ready.length), go = (t: string) => (ready ? `<button class="big alt" disabled>${wait ? `Waiting for ${wait} more` : 'Here we go'}</button>` : btn('ready', t)), wrap = (s: string) => (c.alone ? `<div class="dtight">${s}</div>` : s), key = [k, at, y.role, ready, v.ready.length, humans].join();
    switch (k) {
      case 'brief': return { key, body: top + wrap(`<div class="prompt huge${hunt ? ' bad' : ''}">${hunt ? 'You are hunting' : 'You are hiding'}</div>${(hunt ? [['🚐', 'Drive to a place, up to two roads away'], ['🔦', 'Rest your torch on a hiding place and listen for breathing'], ['🚪', q.first.length > 1 ? 'You may open one door an hour' : 'You may open two doors an hour, until you have help']] : [['🏠', 'Choose a place, then somewhere to hide in it'], ['👍', 'Thumb down holds your breath while the torch is on you'], ['💰', 'A money bag marks the place they will look first']]).map(([e, s]) => `<div class="dhow"><i>${e}</i><span>${s}</span></div>`).join('')}${go('Ready')}`) };
      case 'choose': {
        const near = q.role.map((r, i) => (r === 1 ? q.at[i] : -1)).filter(p => p >= 0 && y.at >= 0).map(p => FAR[p][y.at]), close = near.length ? Math.min(...near) : 9, bags = (p: number) => q.bags.filter(b => b.p === p)[0], kk = [key, this.mode, this.pick, this.hide, y.mates.join(), y.lie, q.in.filter(x => x).length === v.players.length].join();
        if (hunt) return { key: kk, body: `${top}<div class="dhead"><b>${this.pick >= 0 ? `Drive to: ${PLACES[this.pick].name}` : 'Where are they?'}</b>${left}</div>${this.mapHtml(v)}<p class="sub mid">${this.pick >= 0 ? 'Tap another place to change your mind' : `Tap a place, up to two roads away${y.gate >= 0 ? `. Way out: ${PLACES[y.gate].name}` : ''}`}</p>` };
        if (this.mode === 'lie') return { key: kk, body: `${top}<div class="dhead"><b>Where should they look?</b>${left}</div>${this.mapHtml(v)}${btn('nolie', 'Never mind', 'big alt')}` };
        if (this.mode === 'map') return { key: kk, body: `${top}<div class="dhead"><b>${y.at < 0 ? 'Hide anywhere' : 'Stay, or go one road'}</b>${left}</div>${this.mapHtml(v)}<p class="sub mid${close <= 1 ? ' bad' : ''}">${y.gate >= 0 ? `Way out: ${PLACES[y.gate].name}. ` : ''}${close === 0 ? 'They are here with you' : close === 1 ? 'They are next door' : y.at < 0 ? 'The hunters start in the Square' : 'If you stay, somebody will see you'}</p>` };
        const g = bags(this.pick); if (this.mode === 'room') return { key: kk, body: `${top}<div class="dhead"><b>${PLACES[this.pick].name}: hide where?</b>${left}</div><div class="dspots">${PLACES[this.pick].spots.map((s, i) => btn('spot', `<img alt="" src="${picture(s.look)}">${s.name}${g && g.k === i ? `<em>+${g.val}</em>` : ''}`, this.hide === i ? 'on' : '', `data-n="${i}"`)).join('')}</div>${btn('map', 'Back to the map', 'big alt')}` };
        return { key: kk, body: top + wrap(`<div class="prompt huge">${PLACES[this.pick].name}</div><div class="dhid"><img alt="" src="${picture(PLACES[this.pick].spots[this.hide].look)}"><b>${spot(this.pick, this.hide)}</b>${left}</div>${y.liar ? (y.lie >= 0 ? `<button class="big alt" disabled>They will hear: ${PLACES[y.lie].name}</button>` : btn('fib', '📞 Ring in a lie<small>Once a night: send them somewhere else</small>', 'big alt')) : ''}${btn('map', 'Change', 'big alt')}<p class="sub mid">Waiting for the others. Straight faces, please.</p>`) };
      }
      case 'go': return { key, body: top + wrap(hunt ? `<div class="prompt huge">Driving</div><div class="dhid"><b>${PLACES[y.at].name}</b></div><p class="sub mid lg">Have your torch ready.</p>` : `<div class="prompt huge">${PLACES[y.at].name}</div><div class="dhid"><img alt="" src="${picture(PLACES[y.at].spots[y.spot].look)}"><b>${spot(y.at, y.spot)}</b></div><p class="sub mid lg">Thumb ready. Not a sound.</p>`) };
      case 'search': if (hunt && caught) return { key: key + 'c', body: top + this.caughtHtml() }; if (hunt) return { key, body: `${top}<canvas id="dtorch" role="application" aria-label="A dark room. Drag to move your torch, press Enter to open" tabindex="0"></canvas><button class="big dopen" id="dopen">Point at a hiding place</button>` }; return { key, body: `${top}<canvas id="dhide" role="application" aria-label="Hold down to hold your breath" tabindex="0"></canvas>` };
      case 'after': { const got = q.opens.filter(o => o.by === y.me && o.found.length); return { key, body: top + wrap(hunt && caught ? this.caughtHtml() : hunt ? `<div class="prompt huge${got.length ? ' good' : ''}">${got.length ? 'Got them!' : 'Nobody'}</div><p class="sub mid lg">${got.length ? `${got.map(o => o.found.map(i => esc(v.players[i].name)).join(' and ')).join(' and ')} will help you now.` : 'Or did you miss somebody?'}</p>` : `<div class="prompt huge good">${this.missed ? 'They missed you' : 'Still hidden'}</div><p class="sub mid lg">${this.missed ? 'Breathe. And keep it to yourself.' : 'Another hour gone.'}</p>${y.carry ? `<div class="dbig">${y.carry}<small>in your pockets, if you make it</small></div>` : ''}`) }; }
      case 'dawn': { const out = q.away[y.me], free = !hunt, led = q.first.includes(y.me); return { key, body: top + wrap(`<div class="prompt huge${free ? ' good' : ''}">${out ? 'You got out!' : free ? 'You made it!' : led ? 'The night is over' : `Found at ${clock(q.out[y.me], q.hours)}`}</div><div class="dbig">+${me.got}<small>${me.pts} in all</small></div>${go(v.n + 1 >= v.total ? 'See who won' : 'Next night')}<p class="sub mid">${left}</p>`) }; }
    }
    const a = AWARDS[me.award], l = v.players.map((p, i) => ({ p, i })).sort((x, z) => z.p.pts - x.p.pts), won = l[0].p.pts === me.pts; return { key: key + 'over', body: `${top}<div class="prompt huge">${won ? (l.length > 1 && l[1].p.pts === me.pts ? 'A dead heat!' : 'You win!') : 'Good morning'}</div>${a ? `<div class="dbig award">${a.name}<small>${a.of}</small></div>` : ''}<div class="llist">${l.map(({ p, i }) => `<div class="${i === y.me ? 'me' : ''}">${faceImg(p.icon, COL[i])}<b>${esc(p.name)}</b><span>${p.pts}</span></div>`).join('')}</div>` };
  }
  private caughtHtml() { return '<canvas id="dfound"></canvas><div class="prompt huge bad">Found!</div><p class="sub mid lg">Next hour you are hunting too.</p>'; }

  // ---------- the map ----------
  private can(p: number) { const y = this.v!.you!; if (this.mode === 'lie') return p !== this.pick; return y.role === 1 ? reach(y.at).includes(p) : y.at < 0 ? p !== SQUARE : p === y.at || NEXT[y.at].includes(p); }
  private mapHtml(v: View) { void v; return `<div class="dmap"><canvas id="dmap"></canvas>${PLACES.map((p, i) => `<button data-a="g-place" data-n="${i}" aria-label="${p.name}" class="${i === this.pick && this.mode !== 'lie' ? 'on' : ''}" style="left:${(X0 + p.x * XW) * 100}%;top:${(Y0 + p.y * YH) * 100}%"${this.can(i) ? '' : ' disabled'}></button>`).join('')}</div>`; }
  private drawMap(cv: HTMLCanvasElement) {
    const v = this.v!, y = v.you!, q = v.night!, w = cv.parentElement!.clientWidth, h = clamp(innerHeight - 224 - (this.mode === 'lie' ? 50 : 0), 300, 560), g = this.fit(cv, w, h), X = (x: number) => (X0 + x * XW) * w, Y = (n: number) => (Y0 + n * YH) * h, lie = this.mode === 'lie'; cv.parentElement!.style.height = h + 'px';
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a4474'); bg.addColorStop(1, '#1f3763'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    ROADS.forEach(([a, b], i) => { const p = PLACES[a], r = PLACES[b], on = y.role === 0 && y.at >= 0 && !lie && (a === y.at || b === y.at); g.strokeStyle = on ? '#ffd76a' : '#7f9bcb'; g.lineWidth = on ? 6 : 4; g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(r.x), Y(r.y)); g.stroke(); if (q.cams.includes(i)) { const cx = (X(p.x) + X(r.x)) / 2, cy = (Y(p.y) + Y(r.y)) / 2; g.fillStyle = '#eaf3ff'; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill(); g.strokeStyle = '#ff6a5a'; g.lineWidth = 2.5; g.stroke(); g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText('📷', cx, cy + 4.5); } });
    const s = Math.min(w / 5.1, h / 5) * 1.05, word = (t: string, x: number, yy: number, c: string, z = 13) => { g.font = `800 ${z}px Nunito,sans-serif`; g.textAlign = 'center'; const m = g.measureText(t).width / 2 + 4; x = clamp(x, m, w - m); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(t, x, yy); g.fillStyle = c; g.fillText(t, x, yy); };
    PLACES.forEach((p, i) => {
      const x = X(p.x), yy = Y(p.y), can = this.can(i), out = i === y.gate; if (can || i === this.pick) { g.fillStyle = i === this.pick && !lie ? '#ffd76a' : 'rgba(234,243,255,.24)'; g.beginPath(); g.arc(x, yy, s * 0.5, 0, 7); g.fill(); } if (out) { g.strokeStyle = '#8fe6a4'; g.lineWidth = 4; g.beginPath(); g.arc(x, yy, s * 0.55, 0, 7); g.stroke(); }
      g.globalAlpha = can ? 1 : 0.45; g.drawImage(building(i), x - s * 0.44, yy - s * 0.5, s * 0.88, (s * 0.88 * BH) / BW); g.globalAlpha = 1; word(out ? 'Way out' : p.name, x, yy + s * 0.54, out ? '#8fe6a4' : can ? '#eaf3ff' : '#9db2da');
      const b = q.bags.filter(z => z.p === i)[0]; if (b) { g.drawImage(bag(), x - s * 0.62, yy - s * 0.12, s * 0.34, s * 0.38); word(String(b.val), x - s * 0.45, yy + s * 0.17, '#ffd76a', 12); }
    });
    q.old.forEach(c => { const [px, py] = c.k === 'cam' ? [(X(PLACES[ROADS[c.a][0]].x) + X(PLACES[ROADS[c.a][1]].x)) / 2, (Y(PLACES[ROADS[c.a][0]].y) + Y(PLACES[ROADS[c.a][1]].y)) / 2] : [X(PLACES[c.a].x) + s * 0.4, Y(PLACES[c.a].y) - s * 0.4]; g.fillStyle = '#c3272b'; g.beginPath(); g.arc(px, py, 12, 0, 7); g.fill(); g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText(clueText(c)[0], px, py + 5); if (c.k === 'prints') { const a = PLACES[c.a], b = PLACES[c.b]; g.strokeStyle = '#ff7a5a'; g.lineWidth = 5; g.setLineDash([2, 10]); g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); g.stroke(); g.setLineDash([]); } });
    const at = new Map<number, number>(); q.role.forEach((r, i) => { if (r !== 1) return; const n = at.get(q.at[i]) || 0, p = PLACES[q.at[i]]; at.set(q.at[i], n + 1); g.drawImage(van(COL[i]), X(p.x) + s * (0.1 + n * 0.16), Y(p.y) - s * 0.02 - n * 5, s * 0.5, s * 0.375); }); y.mates.forEach((p, i) => { if (p >= 0) badge(g, v.players[i].icon, COL[i], X(PLACES[p].x) - s * 0.3 + (i % 3) * 14, Y(PLACES[p].y) - s * 0.36, 11); });
    if (y.role === 0 && y.at >= 0) badge(g, v.players[y.me].icon, COL[y.me], X(PLACES[y.at].x), Y(PLACES[y.at].y) - s * 0.18, 17);
  }

  press(a: string, b: HTMLElement, v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const n = Number(b.dataset.n), y = v.you;
    if (a === 'g-icon') this.send({ k: 'icon' }); else if (a === 'g-ready') this.send({ k: 'ready' });
    else if (a === 'g-place') { if (this.mode === 'lie') { this.send({ k: 'lie', p: n }); this.mode = 'done'; } else { if (this.pick !== n) this.hide = -1; this.pick = n; this.send({ k: 'pick', p: n }); if (y && y.role === 0) this.mode = 'room'; } return true; }
    else if (a === 'g-spot') { this.hide = n; this.mode = 'done'; this.send({ k: 'hide', p: this.pick, s: n }); return true; }
    else if (a === 'g-map') { this.mode = 'map'; return true; } else if (a === 'g-fib') { this.mode = 'lie'; return true; } else if (a === 'g-nolie') { this.mode = 'done'; return true; }
    return false;
  }
  drawn(el: HTMLElement) {
    const m = el.querySelector('#dmap') as HTMLCanvasElement | null, h = el.querySelector('#dhide') as HTMLCanvasElement | null, t = el.querySelector('#dtorch') as HTMLCanvasElement | null, f = el.querySelector('#dfound') as HTMLCanvasElement | null; if (m) this.drawMap(m); if (h) this.dark(h); if (t) this.torch(t, el.querySelector('#dopen') as HTMLButtonElement); if (f) this.found(f);
  }
  private fit(cv: HTMLCanvasElement, w: number, h: number): G2 { const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); return g; }
  private loop(el: Element, f: (now: number, dt: number) => void) { let last = performance.now(); const go = () => { if (!el.isConnected) return; requestAnimationFrame(go); const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; f(n, dt); }; go(); }
  private word(g: G2, s: string, x: number, y: number, z: number, c: string, w: number) { g.font = `800 ${z}px Nunito,sans-serif`; g.textAlign = 'center'; const l: string[] = ['']; for (const x1 of s.split(' ')) { const u = l[l.length - 1], q = u ? u + ' ' + x1 : x1; if (g.measureText(q).width > w - 24 && u) l.push(x1); else l[l.length - 1] = q; } g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; l.forEach((t, i) => { const yy = y + i * z * 1.2; g.strokeText(t, x, yy); g.fillStyle = c; g.fillText(t, x, yy); }); }

  // ---------- hiding: a thumb held down ----------
  private press0(on: boolean) { if (this.down === on) return; this.down = on; if (this.v && this.v.phase.k === 'search' && this.v.you && this.v.you.role === 0 && this.c) { this.told = performance.now(); this.send({ k: 'hold', on }); } }
  private dark(cv: HTMLCanvasElement) {
    const w = cv.parentElement!.clientWidth - 28, h = clamp(innerHeight - 132, 300, 700), g = this.fit(cv, w, h), out = PLACES[this.v!.you!.at].out, name = PLACES[this.v!.you!.at].name; let glow = 0, side = 0.5, was = 99;
    cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* */ } this.press0(true); }; cv.onpointerup = cv.onpointercancel = () => this.press0(false); cv.oncontextmenu = e => e.preventDefault(); cv.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) this.press0(true); } }; cv.onkeyup = () => this.press0(false);
    this.loop(cv, (now, dt) => {
      const v = this.v!, y = v.you!, q = v.night!; if (v.phase.k !== 'search' || y.role !== 0) return; const t = this.t(), k = dt * (1000 / v.sec), torches = q.torch.filter(x => q.at[x[0]] === y.at), here = torches.length > 0; let near = 9, tx = 0.5;
      for (const [, x, yy] of torches) { const d = Math.hypot(x - AT[y.spot][0], (yy - AT[y.spot][1]) * 0.75); if (d < near) { near = d; tx = 0.5 + (x - AT[y.spot][0]) * 1.4; } } const lit = torches.some(x => lights(x[1], x[2], y.spot));
      const holds = this.down && t >= this.gasp; if (holds) { this.air -= k / AIR; if (this.air <= 0) { this.air = 0; this.gasp = t + GASP; } } else this.air = Math.min(1, this.air + k / REST); if (now - this.told > 700) { this.told = now; this.send({ k: 'hold', on: this.down }); }
      glow += (clamp(1.15 - near * 2.1, here ? 0.06 : 0, 1) - glow) * Math.min(1, dt * 9); side += (clamp(tx, -0.2, 1.2) - side) * Math.min(1, dt * 9); const step = here && Math.abs(near - was) > 0.004 ? Math.sin(now / 90) * 2.5 : 0; was = near;
      // the dark, the light that gets in, and whoever is carrying it
      g.fillStyle = '#04060d'; g.fillRect(0, 0, w, h); const lx = side * w, ly = h * 0.36, gr = g.createRadialGradient(lx, ly, 8, lx, ly, w * 0.95); gr.addColorStop(0, `rgba(255,246,206,${glow})`); gr.addColorStop(0.35, `rgba(255,222,140,${glow * 0.6})`); gr.addColorStop(1, 'rgba(120,130,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (here) { const z = 0.6 + glow * 0.7, mx = lx + w * 0.17 * z; g.fillStyle = `rgba(3,5,12,${0.35 + glow * 0.6})`; g.beginPath(); g.arc(mx, ly - 74 * z + step, 34 * z, 0, 7); g.fill(); g.fillRect(mx - 46 * z, ly - 98 * z + step, 92 * z, 10 * z); g.beginPath(); g.moveTo(mx - 38 * z, h); g.lineTo(mx - 58 * z, ly - 16 * z + step); g.quadraticCurveTo(mx, ly - 72 * z + step, mx + 58 * z, ly - 16 * z + step); g.lineTo(mx + 42 * z, h); g.fill(); g.fillStyle = `rgba(255,252,230,${clamp(glow * 1.3)})`; g.beginPath(); g.arc(lx, ly, 15 + glow * 22, 0, 7); g.fill(); }
      // slats, or snow and branches out of doors
      if (out) { g.fillStyle = '#060b18'; for (let i = 0; i < 11; i++) { g.beginPath(); const x = ((i * 0.37) % 1) * w; g.moveTo(x - 30, h); g.quadraticCurveTo(x + 60 * (i % 2 ? 1 : -1), h * 0.5, x + 18 * (i % 3), -10); g.lineTo(x + 34 + 18 * (i % 3), -10); g.quadraticCurveTo(x + 86 * (i % 2 ? 1 : -1), h * 0.5, x + 34, h); g.fill(); } } else { const n = 9, s = (h * 0.72) / n; for (let i = 0; i < n; i++) { g.fillStyle = '#0c0a10'; g.fillRect(0, i * s, w, s * 0.52); g.fillStyle = `rgba(255,220,150,${glow * 0.35})`; g.fillRect(0, i * s + s * 0.5, w, 2.5); } g.fillStyle = '#0c0a10'; g.fillRect(0, h * 0.72, w, h); g.fillRect(0, 0, 16, h); g.fillRect(w - 16, 0, 16, h); }
      // the thumb, with the breath in a ring round it
      const cx = w / 2, cy = h * 0.8, R = Math.min(62, h * 0.12), bad = t < this.gasp; g.lineWidth = 15; g.strokeStyle = '#1b2a55'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.strokeStyle = bad ? '#ff5a4a' : this.air < 0.3 ? '#ff9a4a' : '#7fd4ff'; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.005, this.air)); g.stroke(); g.fillStyle = holds ? '#2f5cb8' : '#13214a'; g.beginPath(); g.arc(cx, cy, R - 12, 0, 7); g.fill(); this.word(g, bad ? 'Gasp!' : holds ? 'Holding' : 'Hold', cx, cy + 8, 22, '#eaf3ff', 200);
      if (lit) { g.globalAlpha = 0.5 + 0.5 * Math.sin(now / (120 + this.air * 200)); g.drawImage(edge('#a00818'), 0, 0, w, h); g.globalAlpha = 1; }
      const o = q.opens.filter(z => z.p === y.at), l = o[o.length - 1]; if (l && t - l.t < 0.5) { this.flash = now; } if (now - this.flash < 160) { g.fillStyle = 'rgba(255,248,220,.5)'; g.fillRect(0, 0, w, h); }
      this.word(g, !here ? 'Nobody came here' : lit ? (holds ? "Don't breathe" : bad ? 'They heard that' : 'Thumb down!') : 'They are in here', w / 2, 42, 30, lit ? '#ff8a7a' : here ? '#ffd76a' : '#a9bfe6', w); this.word(g, !here ? 'Keep your thumb down anyway, so nobody can tell' : `${name}, ${PLACES[y.at].spots[y.spot].name.toLowerCase()}`, w / 2, 74, 18, '#a9bfe6', w);
    });
  }
  private found(cv: HTMLCanvasElement) { const w = cv.parentElement!.clientWidth - 28, h = clamp(innerHeight * 0.42, 170, 320), g = this.fit(cv, w, h), v = this.v!, i = v.you!.me, t0 = performance.now(); this.loop(cv, now => { const u = clamp((now - t0) / 260); g.fillStyle = '#04060d'; g.fillRect(0, 0, w, h); const q = g.createRadialGradient(w / 2, h * 0.5, 10, w / 2, h * 0.5, w * (0.2 + u * 0.5)); q.addColorStop(0, '#fffbe6'); q.addColorStop(0.5, 'rgba(255,226,140,.75)'); q.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); body(g, v.players[i].icon, COL[i], 'sad', w / 2 + Math.sin(now / 38) * 3, h + 14, h * 0.98, now, i); }); }

  // ---------- hunting: a torch and a door ----------
  private torch(cv: HTMLCanvasElement, open: HTMLButtonElement) {
    const w = cv.parentElement!.clientWidth - 28, h = clamp(innerHeight - 214, 280, 620), g = this.fit(cv, w, h), D = Math.min(2, devicePixelRatio || 1), y0 = this.v!.you!, p = y0.at, me = y0.me, R = Math.min(w * 0.31, h * 0.25);
    const put = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); this.x = clamp((e.clientX - b.left) / w); this.y = clamp((e.clientY - b.top - 34) / h); }; let finger = -1; cv.onpointerdown = e => { e.preventDefault(); if (finger >= 0) return; finger = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } put(e); }; cv.onpointermove = e => { if (e.pointerId === finger) put(e); }; cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === finger) finger = -1; }; cv.oncontextmenu = e => e.preventDefault();
    const over = () => { for (let k = 0; k < SPOTS; k++) if (lights(this.x, this.y, k) && !this.v!.night!.opens.some(o => o.p === p && o.k === k)) return k; return -1; }, pull = (e?: Event) => { if (e) e.preventDefault(); const k = over(); if (k < 0 || this.opening >= 0 || this.v!.you!.doors < 1) return; this.opening = k; this.openAt = performance.now(); this.x = AT[k][0]; this.y = AT[k][1]; handle(); this.send({ k: 'open', s: k, x: this.x, y: this.y }); }; open.onpointerdown = pull; open.onclick = pull;
    cv.onkeydown = e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { this.x = clamp(this.x + k[0] * 0.05); this.y = clamp(this.y + k[1] * 0.05); e.preventDefault(); } else if (e.key === 'Enter') pull(e); };
    let text = ''; this.loop(cv, now => {
      const v = this.v!, q = v.night!, y = v.you!; if (v.phase.k !== 'search' || y.role !== 1) return; const t = this.t(), k = over(); if (this.opening >= 0 && now - this.openAt > 3500) this.opening = -1; // a message that went astray: try again
      const s = this.x.toFixed(2) + this.y.toFixed(2); if (s !== this.said && now - this.told > 110 && this.opening < 0) { this.said = s; this.told = now; this.send({ k: 'torch', x: +this.x.toFixed(3), y: +this.y.toFixed(3) }); }
      const lit = room(p, w * D, h * D); g.fillStyle = '#04070f'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.13; g.drawImage(lit, 0, 0, w, h); g.globalAlpha = 1; q.torch.forEach(([i, x, yy]) => { if (i !== me && q.at[i] === p) { torch(g, lit, w, h, x * w, yy * h, R, 0.8); badge(g, v.players[i].icon, COL[i], clamp(x * w + R * 0.8, 20, w - 20), clamp(yy * h + R * 0.8, 24, h - 20), 15); } }); if (y.doors > 0) torch(g, lit, w, h, this.x * w, this.y * h, R);
      q.bags.filter(b => b.p === p).forEach(b => { const z = size(w, h, b.k), x = AT[b.k][0] * w + z * 0.32, yy = AT[b.k][1] * h + z * 0.24; g.drawImage(bag(), x - 17, yy - 20, 34, 38); g.font = '800 14px Nunito,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#4a2606'; g.fillText(String(b.val), x, yy + 11); });
      if (k >= 0 || this.opening >= 0) { const n = this.opening >= 0 ? this.opening : k, z = size(w, h, n) * 0.56 + (this.opening >= 0 ? Math.sin(now / 30) * 3 : 0); g.strokeStyle = this.opening >= 0 ? '#ff6a5a' : '#ffd76a'; g.lineWidth = 4; g.beginPath(); g.arc(AT[n][0] * w, AT[n][1] * h, z, 0, 7); g.stroke(); }
      q.opens.filter(o => o.p === p).forEach(o => { const x = AT[o.k][0] * w, yy = AT[o.k][1] * h, z = size(w, h, o.k); if (o.found.length) o.found.forEach((j, n) => body(g, v.players[j].icon, COL[j], 'sad', x + n * 30, yy + z * 0.6, z * 1.2, now, j)); else { g.fillStyle = 'rgba(2,4,12,.72)'; g.beginPath(); g.arc(x, yy, z * 0.44, 0, 7); g.fill(); } this.word(g, o.found.length ? 'Found!' : 'Empty', x, o.found.length ? Math.max(48, yy - z * 0.68) : yy + 6, 22, o.found.length ? '#ffd76a' : '#a9bfe6', 200); });
      q.puffs.filter(x => x.p === p && t - x.t < 2.4).forEach(x => { const u = (t - x.t) / 2.4; g.globalAlpha = 1 - u; g.fillStyle = '#e8f4ff'; for (let n = 0; n < 5; n++) { g.beginPath(); g.arc(AT[x.k][0] * w + (n - 2) * 14 * (1 + u), AT[x.k][1] * h - 26 - u * 50 - (n % 2) * 8, 8 + u * 14, 0, 7); g.fill(); } this.word(g, 'A breath!', AT[x.k][0] * w, AT[x.k][1] * h - 92, 24, '#fff', 300); g.globalAlpha = 1; });
      if (t < 3.5) this.word(g, 'Rest your torch on a place. Do they breathe?', w / 2, h * 0.5, 22, '#eaf3ff', w); const left = clamp(1 - t / 15); g.fillStyle = '#1b2a55'; g.fillRect(12, 10, w - 24, 8); g.fillStyle = left < 0.3 ? '#ff6a5a' : '#ffd76a'; g.fillRect(12, 10, (w - 24) * left, 8);
      const say = this.opening >= 0 ? 'Opening…' : y.doors < 1 ? 'No more doors' : k >= 0 ? `Open: ${PLACES[p].spots[k].name}` : y.doors > 1 ? 'Point at a hiding place (2 doors)' : 'Point at a hiding place'; if (say !== text) { text = say; open.textContent = say; open.className = 'big dopen' + (k >= 0 && this.opening < 0 && y.doors > 0 ? ' yes' : ''); }
    });
  }
}
/** the phone's map leaves room round the edge for a thumb */
const X0 = 0.03, XW = 0.94, Y0 = 0.03, YH = 0.92;
