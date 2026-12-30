// Last One Out on a player's phone: a torch in a dark room. Slide it about, rest it on what you want and keep still, and lift your thumb to put it out.
// What moves under a thumb is worked out here at once, then told to the host, which decides. Whoever is out gets the house's own noises to play with.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { AWARDS, BOXES, FEE, FRIGHTS, LEVELS, TRAPS, type View } from './engine';
import { HISS, PRIZES, SLOTS, bite, die, item, jar, look, prize, squeeze } from './house';
import { COL, FRIGHT, INFO, NOISE, TREASURE, money } from './info';
import { SCENE, doll, edge, fog, fright, jarPic, place, thing, treasure } from './scene';
import { bitten, boo, hiss, prizeWon, taken } from './sound';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* */ } };
/** how near the middle of the light has to be to something to take it, and how far above the thumb the light is, in pixels */
const NEAR = 36, LIFT = 52;
/** seconds of light in the cellar's battery, and seconds to get it all back */
const LASTS = 7, REST = 2.6;

export class LastOutPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null;
  rules = `<p><b>Search in the dark.</b> Drag the torch on your phone, rest it on something and keep still to take it.</p><p><b>Get out in time.</b> The door slams without warning. Anyone still inside loses all they found in that room.</p><p><b>But not too soon.</b> Of those who get out, whoever has the least loses half. And each person who leaves brings the slam nearer.</p><p><b>Out already?</b> Frighten the others. You get £${FEE} for each one who runs.</p><p><b>Then the vault.</b> Bet what you dare on ten boxes, two of them traps. The richest guest wins.</p>`;
  // what this phone is in the middle of; all of it starts again with each room
  private at = -1; private gens: number[] = []; private late = 0; private x = 0.5; private y = 0.45; private on = false; private w = -1; private held = 0; private told = 0; private said = ''; private stop = 0; private pops: { x: number; y: number; s: string; bad: boolean; t: number }[] = [];
  private power = 1; private flat = false; private look = -1; private leaving = 0; private booed = false; private boo = 0; private heard = 0; private noteAt = 0; private note = ''; private hissed = false;
  constructor() { if (typeof addEventListener === 'undefined') return; (window as { __lastout?: LastOutPhone }).__lastout = this; const off = () => this.dark(); addEventListener('blur', off); document.addEventListener('visibilitychange', () => { if (document.hidden) off(); }); }
  private begun() { return this.v && 'at' in this.v.phase ? this.v.phase.at : 0; }
  /** seconds since this part began, by the host's clock */
  private t() { return this.v && this.c ? (this.c.now() - this.begun()) / this.v.sec : 0; }
  private send(a: object) { this.c!.send({ ...a, at: this.begun() }); }
  private pop(s: string, bad = false) { this.pops.push({ x: this.x, y: this.y, s, bad, t: performance.now() }); if (this.pops.length > 5) this.pops.shift(); }
  /** tell the TV where the light is, a few times a second while it moves, and at once when it finds something */
  private tell(now: number) { const k = [this.x.toFixed(2), this.y.toFixed(2), this.on, this.w].join(), w = k.slice(k.indexOf(',', 5)); if (k === this.said) return; if (now - this.told < 120 && this.said.slice(this.said.indexOf(',', 5)) === w) return; this.told = now; this.said = k; this.send({ k: 'at', x: +this.x.toFixed(3), y: +this.y.toFixed(3), on: this.on, w: this.w, t: this.t() }); }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; const at = this.begun(), y = v.you, r = v.r, now = performance.now();
    if (at !== this.at) { // a phone that has just been reloaded picks up where it was
      this.at = at; this.gens = y ? y.gens.slice() : []; this.on = false; this.w = -1; this.held = 0; this.said = ''; this.stop = 0; this.pops = []; this.power = 1; this.flat = false; this.look = -1; this.leaving = 0; this.booed = false; this.boo = 0; this.note = ''; this.x = 0.5; this.y = 0.45; this.heard = r ? r.signs.length : 0;
      if (v.phase.k !== 'lobby') scrollTo(0, 0); if (v.phase.k === 'play') { buzz(120); this.say(INFO[v.room || 'cellar'].tip); } if (v.phase.k === 'slam' && y && v.res[y.me]) { if (v.res[y.me].trapped) { buzz([400, 80, 400]); if (Number(v.settings.scares) === 2) { this.boo = now; boo(true); } } } if (v.phase.k === 'pick' && y && v.vault && v.vault.who === y.me) buzz([60, 60, 60]);
    }
    if (!r || !y || v.phase.k !== 'play') return; const w = was && was.you && was.r && was.r.seed === r.seed ? was : null;
    // what the host has is what counts: if a message went astray, this phone falls back into step
    if (this.gens.length !== SLOTS || this.gens.some((g, i) => g < y.gens[i])) this.gens = this.gens.length === SLOTS ? this.gens.map((g, i) => Math.max(g, y.gens[i])) : y.gens.slice(); if (this.gens.some((g, i) => g !== y.gens[i])) { if (!this.late) this.late = now; else if (now - this.late > 1200) { this.gens = y.gens.slice(); this.late = 0; } } else this.late = 0;
    if (r.out[y.me]) { this.dark(); return; }
    if (r.signs.length > this.heard) { this.heard = r.signs.length; const s = r.signs[r.signs.length - 1]; this.say(NOISE[s.k][1]); buzz([40, [70, 30, 70], [120, 60, 40, 60], [90, 110, 60, 420, 90, 110, 60]][s.k] as number | number[]); }
    if (y.warn && !(w && w.you!.warn)) { this.say('Your phone shivers. Get out!'); buzz([60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60]); }
    if (y.whisper && !(w && w.you!.whisper && w.you!.whisper.t === y.whisper.t)) buzz([20, 40, 20]);
    r.prizes.forEach((by, k) => { if (w && by >= 0 && w.r!.prizes[k] < 0) { if (by === y.me) { prizeWon(); buzz([40, 30, 40, 30, 160]); this.pop(`${money(PRIZES[k].val)}!`); } else if (this.w === 100 + k) { this.pop('Somebody took it!', true); buzz(200); this.w = -1; this.held = 0; } else this.say(`${v.players[by].name} has the ${TREASURE[k]}`); } });
  }
  private say(s: string) { this.note = s; this.noteAt = performance.now(); }
  busy(v: View) { const y = v.you; return !!y && ((v.phase.k === 'play' && !!v.r && !v.r.out[y.me]) || v.phase.k === 'card'); }

  // ---------- the lobby ----------
  lobby(v: View, c: PhoneCtx) {
    const i = v.players.findIndex(p => p.rid === c.rid), me = v.players[i]; if (!me) return '';
    return `<div class="ime"><button class="ibadge" data-a="g-icon" aria-label="Change your animal">${faceImg(me.icon, COL[i], true)}</button><div><b>${esc(me.name)}</b><small>Tap your animal to change it</small></div></div>${v.teams.length ? `<div class="seg">${v.teams.map((x, k) => btn('side', x.name, me.side === k ? 'on' : '', `data-n="${k}"`)).join('')}</div>` : ''}
      <div class="card"><label class="fld">Tonight's guests</label><div class="lguests">${v.players.map((p, k) => `<span style="--c:${COL[k]}">${faceImg(p.icon, COL[k])} ${esc(p.name)}${p.bot ? ` <small>${LEVELS[p.level]}</small>` : ''}</span>`).join('')}</div></div>`;
  }

  // ---------- the screens ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const y = v.you; if (!y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const me = v.players[y.me], ph = v.phase, at = this.begun(), r = v.r, inn = ph.k === 'play' && !!r && !r.out[y.me] && !this.leaving, top = `<div class="ltop" style="--c:${COL[y.me]}">${faceImg(me.icon, COL[y.me])}<b>${esc(me.name)}</b><span id="lpts">${inn ? money(y.haul) : money(me.pts)}</span></div>`;
    if (inn) return { key: ['in', at].join(), body: `${top}<canvas id="lcv" role="application" aria-label="A dark room. Drag to move your torch" tabindex="0"></canvas><button class="big lout" id="lout">Get out!</button>` };
    const q = v.vault, ready = v.ready.indexOf(y.me) >= 0; return { key: [ph.k, at, ready, v.ready.length, v.players.filter(p => p.online).length, r ? r.out.filter(x => x).length : 0, y.frights, y.haul, y.stake, y.pick, r ? r.signs.length : 0, q ? [q.box, q.opened, q.in.join(''), q.chosen.join('')].join() : ''].join(), body: top + (c.alone ? `<div class="ltight">${this.between(v, ready)}</div>` : this.between(v, ready)) };
  }
  private between(v: View, ready: boolean): string {
    const y = v.you!, me = v.players[y.me], ph = v.phase, humans = v.players.filter(p => !p.bot && p.online).length, wait = Math.max(0, humans - v.ready.length), go = (t: string) => (ready ? `<button class="big alt" disabled>${wait ? `Waiting for ${wait} more` : 'Here we go'}</button>` : btn('ready', t)), left = `<i class="timer in" data-until="${v.until}" data-fmt="{s}s"></i>`, q = v.vault, r = v.r, mine = v.res[y.me];
    switch (ph.k) {
      case 'intro': return `<div class="prompt huge">Do come in</div><p class="sub lg mid">Fill your pockets, and get out before the door slams. ${v.total} rooms, then the vault.</p>${go("I'm not scared")}`;
      case 'card': { const f = INFO[v.room || 'cellar']; return `<div class="prompt huge">${f.name}</div><p class="sub lg mid">${f.fear}</p>${f.how.map(([e, s]) => `<div class="lhow"><i>${e}</i><span>${s}</span></div>`).join('')}${y.owed ? '<p class="lowed">You were trapped last time. Your phone will shiver when the door is close.</p>' : ''}${go('Go in')}<p class="sub mid">Starts in ${left}</p>`; }
      case 'play': { const n = r ? r.out.filter(x => !x).length : 0; if (r && !r.out[y.me]) return '<div class="prompt huge">Running…</div>'; return `<div class="prompt huge">You're out!</div><div class="${this.big()}">${money(y.haul)}<small>${n ? `${n} still inside` : 'Everybody is out'}</small></div>${n ? `<p class="sub mid lg">${y.frights ? `Frighten them. £${FEE} for each one who runs.` : 'No frights left'}</p><div class="lgrid${this.c!.alone ? ' slim' : ''}">${FRIGHT.map((s, k) => btn('fright', `<i>${NOISE[k][0]}</i>${s}`, '', `data-n="${k}"${y.frights ? '' : ' disabled'}`)).join('')}</div><p class="sub mid">${'●'.repeat(y.frights)}${'○'.repeat(FRIGHTS - y.frights)}</p>` : ''}`; }
      case 'slam': return mine && mine.trapped ? `<canvas id="lboo"></canvas><div class="prompt huge bad">Trapped!</div><p class="sub mid lg">You lose the ${money(y.haul)} you found in there.</p>` : `<div class="prompt huge good">You're out</div><div class="${this.big()}">${money(y.haul)}</div>`;
      case 'count': if (!mine) return ''; return `<div class="prompt huge${mine.trapped ? ' bad' : ''}">${mine.trapped ? 'Trapped' : mine.least ? 'You had the least' : 'Safe and sound'}</div><div class="${this.big()}">+${money(me.got)}<small>${[mine.trapped ? `You lost ${money(mine.haul)}` : mine.least ? `Half of ${money(mine.haul)}` : '', mine.fee ? `${money(mine.fee)} for frights` : ''].filter(x => x).join(', ') || 'from this room'}</small></div>${go(v.n + 1 >= v.total ? 'To the vault' : 'Next room')}<p class="sub mid">Starts in ${left}</p>`;
      case 'stake': return `<div class="prompt huge">The Vault</div><p class="sub mid lg">Ten boxes, ${TRAPS} traps. Every safe box pays half your bet. A trap takes all of it.</p>${y.stake >= 0 ? `<div class="${this.big()}">${y.stake ? money(y.stake) : 'No bet'}<small>${y.stake ? 'is your bet' : 'You watch from here'}</small></div>` : `<div class="lbets">${btn('stake', `Nothing<small>keep ${money(me.pts)}</small>`, '', 'data-x="0"')}${btn('stake', `Half<small>${money(Math.round(me.pts / 20) * 10)}</small>`, '', 'data-x="0.5"')}${btn('stake', `Everything<small>${money(me.pts)}</small>`, '', 'data-x="1"')}</div><p class="sub mid">${left}</p>`}`;
      case 'pick': return q!.who === y.me ? `<div class="prompt huge">Choose a box</div><div class="lboxes">${Array.from({ length: BOXES }, (_, i) => btn('box', String(i + 1), '', `data-n="${i}"${q!.boxes[i] || q!.box >= 0 ? ' disabled' : ''}`)).join('')}</div><p class="sub mid">${left}</p>` : `<div class="prompt huge">${esc(v.players[q!.who].name)} is choosing</div>${this.bet(v)}`;
      case 'open': { const s = q!.boxes[q!.box], in_ = q!.in[y.me] || q!.lost[y.me]; return `<div class="prompt huge${s === 2 ? ' bad' : s === 1 ? ' good' : ''}">${s === 2 ? 'A trap!' : s === 1 ? 'Safe!' : `Box ${q!.box + 1}…`}</div>${s === 2 && q!.lost[y.me] ? `<canvas id="lboo"></canvas><div class="lbig bad">−${money(q!.stake[y.me])}</div>` : in_ ? this.bet(v) : '<p class="sub mid lg">Nothing of yours in there.</p>'}`; }
      case 'dare': return q!.in[y.me] ? `<div class="prompt huge">Again?</div>${this.bet(v)}${y.pick === null ? `<div class="lbets">${btn('dare', `Stay in<small>${money(Math.round(q!.stake[y.me] / 20) * 10)} more if it's safe</small>`, '', 'data-n="1"')}${btn('dare', `Walk away<small>${q!.win[y.me] ? `keep the ${money(q!.win[y.me])}` : 'keep your bet'}</small>`, '', 'data-n="0"')}</div><p class="sub mid">${TRAPS} traps in ${BOXES - q!.opened} boxes. ${left}</p>` : `<button class="big alt" disabled>${y.pick ? 'Staying in' : 'Walking away'}</button>`}` : `<div class="prompt huge">They're deciding</div>${this.bet(v)}`;
    }
    const a = AWARDS[me.award], l = v.players.map((p, i) => ({ p, i })).sort((x, z) => z.p.pts - x.p.pts), won = l[0].p.pts === me.pts; return `<div class="prompt huge">${won ? (l.length > 1 && l[1].p.pts === me.pts ? 'A dead heat!' : 'You win!') : 'Good night'}</div>${v.teams.length ? `<p class="sub mid lg">${v.teams.map(x => `${x.name} ${money(x.pts)}`).join(', ')}</p>` : ''}${a ? `<div class="lbig award">${a.name}<small>${a.of}</small></div>` : ''}<div class="llist">${l.map(({ p, i }) => `<div class="${i === y.me ? 'me' : ''}">${faceImg(p.icon, COL[i])}<b>${esc(p.name)}</b><span>${money(p.pts)}</span></div>`).join('')}</div>`;
  }
  /** money, large; less so when the TV's picture is on this phone too */
  private big() { return this.c!.alone ? 'lbig slim' : 'lbig'; }
  private bet(v: View) { const q = v.vault!, me = v.you!.me, s = q.stake[me], w = q.win[me]; return s > 0 ? `<div class="${this.big()}">${q.lost[me] ? `−${money(s)}` : `+${money(w)}`}<small>${q.lost[me] ? 'The trap took it' : q.in[me] ? `won so far, on a bet of ${money(s)}` : 'yours to keep'}</small></div>` : '<p class="sub mid lg">You kept your money. Sit back.</p>'; }

  press(a: string, b: HTMLElement, v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const n = Number(b.dataset.n), t = this.t();
    if (a === 'g-icon') this.send({ k: 'icon' }); else if (a === 'g-side') this.send({ k: 'side', s: n }); else if (a === 'g-ready') this.send({ k: 'ready' }); else if (a === 'g-fright') { this.send({ k: 'fright', f: n, t }); buzz(30); } else if (a === 'g-stake') this.send({ k: 'stake', x: Number(b.dataset.x) }); else if (a === 'g-box') this.send({ k: 'box', b: n }); else if (a === 'g-dare') this.send({ k: 'dare', on: n === 1 }); return false;
  }
  drawn(el: HTMLElement) {
    const out = el.querySelector('#lout') as HTMLElement | null, cv = el.querySelector('#lcv') as HTMLCanvasElement | null, b = el.querySelector('#lboo') as HTMLCanvasElement | null; if (b) this.booing(b); if (!cv || !out) return;
    // a second message a moment later costs nothing, and the door waits for nobody
    const go = (e?: Event) => { if (e) e.preventDefault(); if (this.leaving || !this.v || this.v.phase.k !== 'play') return; this.dark(); const t = this.t(), at = this.begun(); this.leaving = performance.now(); const say = () => { if (this.leaving && this.begun() === at) this.c!.send({ k: 'out', t, at }); }; say(); setTimeout(say, 350); buzz(60); this.c!.render(); setTimeout(() => { const v = this.v; if (v && v.you && v.r && this.begun() === at && v.phase.k === 'play' && !v.r.out[v.you.me]) { this.leaving = 0; this.c!.render(); } }, 2500); };
    out.onpointerdown = go; out.onclick = go; this.search(cv, el.querySelector('#lpts') as HTMLElement);
  }
  private loop(el: Element, f: (now: number, dt: number) => void) { let last = performance.now(); const go = () => { if (!el.isConnected) return; requestAnimationFrame(go); const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; f(n, dt); }; go(); }
  private fitted(cv: HTMLCanvasElement, h: number) { const w = cv.parentElement!.clientWidth - 28, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); return { g, w, h }; }
  private booing(cv: HTMLCanvasElement) { const { g, w, h } = this.fitted(cv, clamp(innerHeight * 0.4, 180, 300)), calm = !Number(this.v!.settings.scares); this.loop(cv, now => { g.fillStyle = '#050408'; g.fillRect(0, 0, w, h); if (!calm) { const s = h * (1.15 + Math.sin(now / 160) * 0.04), j = Math.sin(now / 23) * 3; g.drawImage(fright(), w / 2 - s / 2 + j, h / 2 - s / 2, s, s); } g.fillStyle = '#5a5860'; for (let i = 0; i < 6; i++) g.fillRect(((i + 0.5) * w) / 6 - 6, 0, 12, h); }); }

  // ---------- the torch ----------
  /** the light goes out: a thumb lifted, a call coming in. A hand in a jar comes out with what it has */
  private dark() { if (this.on) { this.letGo(); this.on = false; if (this.v && this.v.phase.k === 'play' && this.c) this.tell(performance.now() + 999); } }
  private letGo() { const v = this.v, w = this.w; this.w = -1; if (v && v.r && v.room === 'pantry' && w >= 0 && w < SLOTS && this.held >= 0.5) { const g = this.gens[w], s = jar(Math.min(this.held, bite(v.r.seed, v.you!.me, w, g))); this.gens[w]++; this.send({ k: 'take', w, g, h: Math.round(this.held * 100) / 100, t: this.t() }); this.pop('+' + money(s)); taken(s); buzz(25); } this.held = 0; this.hissed = false; }
  private search(cv: HTMLCanvasElement, pts: HTMLElement) {
    const { g, w, h } = this.fitted(cv, clamp(innerHeight - 178, 240, 620)), v0 = this.v!, me = v0.you!.me, seed = v0.r!.seed, rm = v0.r!.room, lit = place(rm), R = clamp(w * 0.23, 70, 110), n = v0.players.length, scares = Number(v0.settings.scares), glowed = document.createElement('canvas'), gg = glowed.getContext('2d')!, D = Math.min(2, devicePixelRatio || 1); glowed.width = glowed.height = R * 2 * D;
    const halo = gg.createRadialGradient(R, R, R * 0.35, R, R, R); halo.addColorStop(0, 'rgba(0,0,0,1)'); halo.addColorStop(0.7, 'rgba(0,0,0,.8)'); halo.addColorStop(1, 'rgba(0,0,0,0)'); const S = Math.max(w / 1280, h / 720), ox = (w - 1280 * S) / 2, oy = (h - 720 * S) / 2;
    let sq = 0, wide = 0; const X = (x: number) => sq + x * (w - 2 * sq), Y = (y: number) => 12 + y * (h - 40), put = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); this.x = clamp((e.clientX - b.left - sq) / Math.max(1, w - 2 * sq)); this.y = clamp((e.clientY - b.top - LIFT - 12) / (h - 40)); };
    let finger = -1; cv.onpointerdown = e => { e.preventDefault(); if (finger >= 0 && this.on) return; finger = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } put(e); if (!this.flat && performance.now() > this.stop) this.on = true; }; cv.onpointermove = e => { if (e.pointerId === finger) put(e); }; cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === finger) { finger = -1; this.dark(); } }; cv.oncontextmenu = e => e.preventDefault();
    cv.onkeydown = e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { this.x = clamp(this.x + k[0] * 0.03); this.y = clamp(this.y + k[1] * 0.03); } else if (e.key === ' ' && !e.repeat) { if (this.on) this.dark(); else if (!this.flat && performance.now() > this.stop) this.on = true; } else return; e.preventDefault(); };
    this.loop(cv, (now, dt) => {
      const v = this.v!, r = v.r, y = v.you; if (!r || !y || v.phase.k !== 'play' || r.seed !== seed) return; const t = this.t(), eyes = rm === 'nursery' ? look(seed, t) : null, stare = !!eyes && eyes.stare, k = dt * (1000 / v.sec); // k: seconds of play, which run faster in tests
      if (rm === 'lift') { sq += (squeeze(t, r.taken, n) * w * 0.5 - sq) * Math.min(1, dt * 2); }
      if (rm === 'cellar') { this.power = clamp(this.power + (this.on ? -k / LASTS : k / REST)); if (!this.power && this.on) { this.dark(); this.flat = true; this.say('Flat! Let it rest'); buzz(80); } if (this.flat && this.power > 0.45) this.flat = false; }
      if (stare && this.on && this.look !== eyes!.k) { this.look = eyes!.k; this.w = -1; this.held = 0; this.on = false; this.stop = now + 1200 * v.sec / 1000; this.send({ k: 'seen', w: eyes!.k, t }); this.tell(now + 999); this.pop('They saw you!', true); buzz([90, 50, 240]); bitten(); }
      // a light held down that went out comes back by itself
      if (finger >= 0 && !this.on && !this.flat && now > this.stop && !eyes) this.on = true;
      const cx = X(this.x), cy = Y(this.y), spots: { w: number; x: number; y: number; need: number; pic: HTMLCanvasElement; pw: number; ph: number }[] = [];
      for (let i = 0; i < SLOTS; i++) { const q = item(seed, me, i, this.gens[i] || 0); spots.push({ w: i, x: X(q.x), y: Y(q.y), need: q.hold, pic: rm === 'pantry' ? jarPic(i % 3) : thing(q.look), pw: rm === 'pantry' ? 52 : 46, ph: rm === 'pantry' ? 65 : 46 }); }
      PRIZES.forEach((q, i) => { if (r.prizes[i] < 0) { const p = prize(seed, i); spots.push({ w: 100 + i, x: X(p.x), y: Y(p.y), need: q.hold, pic: treasure(i), pw: 80, ph: 80 }); } });
      // what the light is resting on. Whatever it has already, it keeps hold of a little longer than it would take to find it
      let best = -1, near = 1; if (this.on) for (const s of spots) { const d = Math.hypot(s.x - cx, s.y - cy) / (NEAR * (s.w === this.w ? 1.35 : 1)) - (s.w >= 100 ? 0.15 : 0); if (d < near) { near = d; best = s.w; } }
      if (best !== this.w) { this.letGo(); this.w = best; } const cur = spots.filter(s => s.w === this.w)[0];
      if (cur) {
        this.held += k; if (rm === 'pantry' && cur.w < SLOTS) { const gen = this.gens[cur.w], b = bite(seed, me, cur.w, gen); if (!this.hissed && this.held > b - HISS) { this.hissed = true; hiss(); buzz(HISS * 700); } if (this.held > b) { this.gens[cur.w]++; this.send({ k: 'bit', w: cur.w, g: gen, t }); this.w = -1; this.held = 0; this.hissed = false; this.on = false; this.stop = now + 900 * v.sec / 1000; this.pop('Bitten!', true); buzz([60, 30, 260]); bitten(); this.tell(now + 999); } }
        else if (this.held >= cur.need) { if (cur.w >= 100) { this.send({ k: 'prize', w: cur.w - 100, t }); this.held = cur.need * 0.8; if (!wide) wide = now; } else { const gen = this.gens[cur.w], val = item(seed, me, cur.w, gen).val; this.gens[cur.w]++; this.send({ k: 'take', w: cur.w, g: gen, h: 0, t }); this.pop('+' + money(val)); taken(val); buzz(18); this.w = -1; this.held = 0; } } else wide = 0;
      } this.tell(now);
      // ---- drawing ----
      g.globalAlpha = 1; g.fillStyle = '#07060a'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.09; g.drawImage(lit, ox, oy, 1280 * S, 720 * S); g.globalAlpha = 1;
      const turn = (eyes ? (stare ? 2 : 1) : 0) as 0 | 1 | 2, dw = w / 4.4, dh = dw * 1.47, dolls = (q: CanvasRenderingContext2D) => { for (let i = 0; i < 7; i++) q.drawImage(doll(i, turn), i < 4 ? (i + 0.2) * (w / 4) : (i - 4 + 0.55) * (w / 3.4), h * (i < 4 ? 0.1 : 0.52), dw, dh); }; if (rm === 'nursery') { g.globalAlpha = stare ? 0.55 : eyes ? 0.3 : 0.08; dolls(g); g.globalAlpha = 1; }
      if (this.on) { const f = 1 + Math.sin(now / 90) * 0.008 + (this.power < 0.3 && rm === 'cellar' ? Math.sin(now / 31) * 0.08 : 0); gg.setTransform(D, 0, 0, D, 0, 0); gg.globalCompositeOperation = 'source-over'; gg.clearRect(0, 0, R * 2, R * 2); gg.save(); gg.translate(R - cx, R - cy); gg.drawImage(lit, ox, oy, 1280 * S, 720 * S); if (rm === 'nursery') dolls(gg); for (const s of spots) if (Math.abs(s.x - cx) < R + 40 && Math.abs(s.y - cy) < R + 40) gg.drawImage(s.pic, s.x - s.pw / 2, s.y - s.ph / 2, s.pw, s.ph); gg.restore(); gg.globalCompositeOperation = 'destination-in'; gg.fillStyle = halo; gg.fillRect(0, 0, R * 2, R * 2); g.globalAlpha = 0.35 + 0.65 * (rm === 'cellar' ? clamp(this.power * 3) : 1); g.drawImage(glowed, cx - R * f, cy - R * f, R * 2 * f, R * 2 * f); g.globalAlpha = 1; }
      // treasure glints where there is no TV to show it. With one, somebody in the room has to say
      if (this.c!.alone) PRIZES.forEach((_, i) => { if (r.prizes[i] >= 0) return; const p = prize(seed, i), a = Math.pow(Math.max(0, Math.sin(now / 700 + i * 2.1)), 8); g.fillStyle = '#ffe6a0'; g.globalAlpha = a; g.beginPath(); g.arc(X(p.x), Y(p.y), 4, 0, 7); g.fill(); g.globalAlpha = 1; });
      if (sq > 1) for (const d of [0, 1]) { g.fillStyle = '#2a1e14'; g.fillRect(d ? w - sq : 0, 0, sq, h); g.fillStyle = '#7a5834'; g.fillRect(d ? w - sq : sq - 5, 0, 5, h); }
      if (cur) { const pant = rm === 'pantry' && cur.w < SLOTS, u = pant ? 1 : clamp(this.held / cur.need), rr = cur.w >= 100 ? 50 : 34; g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(cur.x, cur.y, rr, 0, 7); g.stroke(); g.strokeStyle = pant && this.hissed ? '#ff5a4a' : '#ffd05e'; g.beginPath(); g.arc(cur.x, cur.y, rr, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2); g.stroke(); if (pant) this.word(g, this.hissed ? 'Hisssss!' : money(jar(this.held)), cur.x, cur.y - 48, 30, this.hissed ? '#ff7a6a' : '#ffd05e', w); else if (cur.w >= 100) this.word(g, `${money(PRIZES[cur.w - 100].val)} Hold on!`, cur.x, cur.y - 62, 26, '#ffd05e', w); }
      this.pops = this.pops.filter(p => now - p.t < 1100); for (const p of this.pops) { const u = (now - p.t) / 1100; g.globalAlpha = 1 - u * u; this.word(g, p.s, X(p.x), Y(p.y) - 40 - u * 46, p.bad ? 34 : 32, p.bad ? '#ff7a6a' : '#ffe6a0', w); g.globalAlpha = 1; }
      const last = r.signs[r.signs.length - 1], since = last ? t - last.t : 99; if (last && since < 2.6) { if (last.k === 3) { g.globalAlpha = Math.max(0, Math.sin(((since % 0.72) / 0.72) * Math.PI)) * 0.8; g.drawImage(edge('#a00818'), 0, 0, w, h); } else if (last.k === 2) { g.globalAlpha = since < 1.2 && Math.sin(since * 47) > 0 ? 0.85 : 0; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } else if (last.k === 1) { g.globalAlpha = Math.sin((since / 2.6) * Math.PI) * 0.9; g.drawImage(fog(), -w * 0.3 - since * 20, h * 0.2, w * 1.7, h * 0.7); } g.globalAlpha = 1; }
      if (stare) { g.drawImage(edge('#a00818'), 0, 0, w, h); }
      if (rm === 'cellar') { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(12, 12, 74, 24); g.fillStyle = this.power < 0.3 || this.flat ? '#ff5a4a' : '#8fdc9c'; g.fillRect(15, 15, 68 * this.power, 18); }
      const line = eyes ? (stare ? "Don't move!" : 'Thumb off, quick!') : y.whisper && t - y.whisper.t < 6 ? `“${y.whisper.text}”` : now - this.noteAt < 3200 ? this.note : !this.on && finger < 0 && t > 0.5 ? 'Touch the dark to light your torch' : ''; if (line) this.lines(g, line, w, h, stare ? '#ff7a6a' : '#f0e8d8');
      // somebody was standing right there. Once a room at most, and only when the settings ask for it
      if (scares === 2 && !this.booed && this.on && t > 14 + die(seed, 95, me) * 22 && die(seed, 96, me) < 0.55) { this.booed = true; this.boo = now; boo(true); buzz(500); } if (this.boo && now - this.boo < 620) { const u = (now - this.boo) / 620, z = Math.max(w, h) * (0.8 + u * 0.7); g.globalAlpha = 1 - u * u; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(fright(), w / 2 - z / 2 + Math.sin(now / 18) * 6, h / 2 - z / 2, z, z); g.globalAlpha = 1; }
      const p = money(y.haul); if (pts && pts.textContent !== p) pts.textContent = p;
    });
  }
  private word(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, c: string, w: number) { g.font = `800 ${size}px Nunito,sans-serif`; g.textAlign = 'center'; const m = g.measureText(s).width / 2 + 6; x = m * 2 > w ? w / 2 : clamp(x, m, w - m); y = Math.max(size, y); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#0b0910'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  /** a line or two at the bottom of the dark, clear of the thumb's light */
  private lines(g: CanvasRenderingContext2D, s: string, w: number, h: number, c: string) { g.font = '800 21px Nunito,sans-serif'; const l: string[] = ['']; for (const x of s.split(' ')) { const u = l[l.length - 1], q = u ? u + ' ' + x : x; if (g.measureText(q).width > w - 30 && u) l.push(x); else l[l.length - 1] = q; } const top = this.on && this.y > 0.55 ? 56 : h - 16 - (l.length - 1) * 26; l.forEach((x, i) => this.word(g, x, w / 2, top + i * 26, 21, c, w)); }
}
