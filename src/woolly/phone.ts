// The phone: a gamepad under a TV, or with no TV the whole game, with the gamepad under or over it. With no TV this phone works out its own jumper, so that it
// answers at once, and tells the host where it is each time its player presses something else (engine.ts).
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg, faceUrl } from '../party/cast';
import { Pad, pressed, type PadMsg } from '../party/pad';
import { clockAt, type PubPlayer, type View } from './engine';
import { WORLDS, ROWS, present, type Power } from './world';
import { RUN, body, step, type Body, type Input, type Other, type Out } from './sim';
import { Bits, hueOf, paint, unpack, type Scene, type Told } from './show';
import { POWER_WORDS, U, setRes } from './art';
import { hear } from './sound';
import { sound } from '../party/audio';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } };
const nth = (n: number) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
const ACT: Record<string, string> = { '': 'Twirl', deer: 'Twirl', robin: 'Twirl', snow: 'Throw', pud: 'Thump' };
const NOW = ['hurt', 'pop', 'fin', 'boss', 'throw', 'stomp'];

export class WoollyPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null; pad: Pad | null = null; el: HTMLElement | null = null; cv!: HTMLCanvasElement; top!: HTMLElement; menu = false;
  me: Body | null = null; stop = -1; t = 0; bits = new Bits(); out: any[] = []; n: number[] = [0, 0]; jn = 0; an = 0; sent = 0; sentAt = 0; late: any = null; eye = { x: 0, y: 0 }; running = false; last = 0; wrong = 0; wasTop = '';
  rules = `<p><b>Run.</b> Slide your left thumb. A little to walk, further to run.</p><p><b>Jump.</b> Tap for a hop, hold for a big jump. Land on socks, moths and sprouts. Not on pincushions!</p>
    <p><b>Presents.</b> Bump them with your head. Some have a jumper inside: jump twice, glide, throw snowballs or thump. It also saves you from one knock.</p><p><b>Bubbles.</b> Fall, or get left behind, and you float. Press Jump to pop out, or let a friend touch you.</p>`;
  constructor(public told: Told) {}

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.filter(p => p.rid === c.rid)[0]; if (!me) return ''; this.v = v; this.c = c; this.cover();
    return `<div class="ime"><button class="ibadge" data-a="g-icon" aria-label="Change your character">${faceImg(me.icon, hueOf(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap your face to change</small></div></div>
      ${v.teams ? `<div class="card"><label class="fld">Your side</label><div class="seg">${v.teams.map((n, i) => btn('team', n, me.team === i ? 'on' : '', `data-t="${i}"`)).join('')}</div></div>` : ''}
      <div class="card"><label class="fld">Who is running</label><div class="iwho">${v.players.map(p => `<span style="--c:${hueOf(v, p)}">${faceImg(p.icon, hueOf(v, p))} ${esc(p.name)}</span>`).join('')}</div></div>`;
  }
  mine(v = this.v) { return v && this.c ? v.players.filter(p => p.rid === this.c!.rid)[0] : undefined; }
  playing(v = this.v) { return !!v && !!v.you && (v.phase.k === 'intro' || v.phase.k === 'play'); }
  busy(v: View) { return this.playing(v); }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; this.told.hear(v); const L = WORLDS[v.world], play = this.playing(v);
    if (!play) { this.me = null; this.stop = -1; if (v.phase.k !== 'result') this.menu = false; this.cover(); if (was && was.phase.k === 'play' && v.phase.k === 'result') buzz([60, 60, 160]); return; }
    if (v.stop !== this.stop || !this.me || (v.phase.k === 'intro' && was && was.phase.k !== 'intro')) { this.stop = v.stop; const a = v.b && v.b[c.rid], b = (this.me = body(L.start.x, L.start.y)); if (a) this.adopt(b, a); this.t = v.phase.k === 'play' ? clockAt(v.begin, c.now()) : 0; this.bits = new Bits(); this.out = []; this.eye = { x: Math.max(0, b.x - 4), y: 0 }; b.jn = this.jn; b.an = this.an; if (c.alone) { this.build(); this.tell(true); } }
    if (was && was.you && v.you && !c.alone) { if (v.you.bub && !was.you.bub) buzz([40, 40, 120]); else if (v.you.pw !== was.you.pw) buzz(v.you.pw ? 40 : 90); }
    this.build(); this.cover(); this.loop();
  }
  /** carry on from where the host has this jumper */
  adopt(b: Body, a: number[]) { const p = unpack(a); b.x = b.sx = p.x; b.y = b.sy = p.y; b.vx = p.vx; b.vy = p.vy; b.pw = p.pw; b.bub = p.bub ? this.t : -1; b.fin = p.fin ? Math.max(0.01, this.t) : 0; b.inv = p.inv; b.g = p.g; }

  // ---------- the pages under the gamepad ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.mine(v), ph = v.phase; if (!m || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' }; const hue = hueOf(v, m), val = (p: PubPlayer) => (ph.k === 'result' ? p.got.pts : p.pts), l = v.players.slice().sort((a, b) => val(b) - val(a));
    const bar = `<div class="ibar" style="--c:${hue}"><i>${faceImg(m.icon, hue)}</i><div><b>${esc(m.name)}</b><small>${esc(WORLDS[v.world].name)}</small></div><span><b>${m.pts}</b><small>points</small></span></div>`;
    if (this.playing(v)) return { key: 'play' + this.menu, body: bar + btn('back', 'Back to the game') };
    const tab = `<div class="btab">${l.map((p, i) => `<div style="--c:${hueOf(v, p)}"><i>${i + 1}</i>${faceImg(p.icon, hueOf(v, p))}<b>${esc(p.name)}</b><span>${ph.k === 'result' ? '+' : ''}${val(p)}</span></div>`).join('')}</div>`, stars = (n: number) => `<div class="wstars">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</div>`, all = v.settings.mode === 'all';
    if (ph.k === 'result') return { key: 'res' + ph.at, body: bar + `<div class="prompt huge">${m.home ? `Home in ${(m.home / 1000).toFixed(1)}s` : "Time's up"}</div>${all ? stars(v.stars[v.stop] || 0) : ''}<p class="sub lg">${m.got.wool} wool, ${m.got.gold} button${m.got.gold === 1 ? '' : 's'}, ${m.got.bops} beast${m.got.bops === 1 ? '' : 's'}: ${m.got.pts} points</p>${tab}${v.stop + 1 < v.stops.length ? `<p class="sub"><span data-until="${v.until}" data-fmt="Next world in {s}"></span></p>` : ''}` };
    if (ph.k === 'over') { const top = l.filter(p => p.pts === l[0].pts), s = v.teams ? [0, 1].map(q => v.players.filter(p => p.team === q).reduce((a, p) => a + p.pts, 0)) : null, head = all ? `${v.stars.reduce((a, b) => a + b, 0)} stars out of ${v.stops.length * 3}` : s ? (s[0] === s[1] ? 'A draw!' : `${v.teams![s[0] > s[1] ? 0 : 1]} win ${Math.max(...s)} to ${Math.min(...s)}!`) : top.indexOf(m) >= 0 ? (top.length > 1 ? 'A shared win!' : 'You win!') : `${esc(top.map(p => p.name).join(' and '))} ${top.length > 1 ? 'win' : 'wins'}`; return { key: 'over', body: bar + `<div class="prompt huge">${head}</div><p class="sub lg">You came ${nth(l.filter(p => p.pts > m.pts).length + 1)} with ${m.pts} points</p>${tab}` }; }
    return { key: 'x', body: bar };
  }
  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx) { switch (a) { case 'g-icon': c.send({ k: 'icon' }); return false; case 'g-team': { const m = this.mine(); if (m && +b.dataset.t! !== m.team) c.send({ k: 'team' }); return false; } case 'g-back': this.menu = false; this.cover(); return true; } return false; }

  // ---------- the gamepad ----------
  build() {
    if (this.el) return; const e = document.createElement('div'); e.id = 'wool'; e.innerHTML = '<div class="wtop"></div>'; document.body.appendChild(e); this.el = e; this.top = e.querySelector('.wtop')!;
    this.pad = new Pad({ buttons: [{ id: 'jump', label: 'Jump', colour: '#e0443a', main: true }, { id: 'act', label: 'Twirl', colour: '#3f7fd0' }], notches: 2, menu: () => { this.menu = true; this.cover(); this.c!.render(); } }, m => this.moved(m), e);
    this.cv = document.createElement('canvas'); this.cv.className = 'kview'; this.pad.view.appendChild(this.cv);
  }
  cover() { const on = this.playing() && !this.menu; if (!this.el) return; this.el.className = on ? 'on' + (this.c && this.c.alone ? ' alone' : '') : ''; this.pad!.show(on); this.pad!.el.classList.toggle('alone', on && !!this.c && this.c.alone); }
  /** the gamepad has changed: tell the host, and with no TV, say where the jumper is too */
  moved(m: PadMsg) { if (!this.c || !this.playing()) return; if (this.c.alone) this.tell(true); else { this.count(m); this.c.send(m); } }
  count(m: PadMsg) { this.jn += pressed(m.n[0], this.n[0]); this.an += pressed(m.n[1], this.n[1]); this.n = m.n.slice(); }
  tell(now = false) {
    const go = () => { this.late = null; const b = this.me, c = this.c, v = this.v; if (!b || !c || !v || !c.alone || !this.playing()) return; this.sentAt = performance.now(); const r = (x: number) => Math.round(x * 100) / 100, m = this.pad ? this.pad.now() : { k: 'pad', x: 0, y: 0, b: 0, n: [0, 0] }; c.send({ k: 'me', at: v.stop, i: m, b: [r(b.x), r(Math.max(-13, b.y)), r(b.vx), r(b.vy), b.f], ...(this.out.length ? { e: this.out.splice(0, 8) } : {}) }); };
    if (this.late) { if (!now) return; clearTimeout(this.late); } const wait = Math.max(0, (now ? 40 : 200) - (performance.now() - this.sentAt)); if (wait) this.late = setTimeout(go, wait); else go();
  }

  // ---------- with no TV: this phone's own jumper ----------
  private world: Out = {
    take: (i, x) => { const V = this.told.V; if (V.taken[i]) return; V.taken[i] = 1; this.did('t' + i); this.say('take', i); if (x === 'P') buzz(40); this.out.push(['take', i]); }, bump: (i, x) => { const V = this.told.V; V.open[i] = this.t; if (present(x) && x !== 'B') V.item[i] = 1; this.did('o' + i); this.say('open', i); this.out.push(['bump', i]); this.tell(); },
    item: (i, p: Power) => { delete this.told.V.item[i]; this.did('i' + i); this.me!.pw = p; this.say('got', i); this.out.push(['item', i]); buzz(40); this.tell(true); }, stomp: i => { const V = this.told.V; if (V.dead[i] !== undefined) return; V.dead[i] = this.t; this.did('d' + i); this.say('bop', i); this.push('stomp', i); buzz(25); }, boss: () => { this.push('boss', 0); buzz(80); const b = this.told.V.boss; if (b) b.hit = this.t; },
    hurt: how => { const b = this.me!, g = this.v!.settings.ease === 'gentle'; if (how === 'foe' && (b.pw || g)) { b.pw = ''; b.inv = this.t + 2.2; this.say('lost', 0); } else { b.pw = ''; b.bub = this.t; b.vx = b.vy = 0; b.slam = false; b.lift = -1; b.y = Math.min(14, b.y); this.say('bubble', 0); } this.push('hurt', how); buzz([40, 40, 120]); },
    throwIt: () => this.push('throw', 0), fin: () => { this.push('fin', 0); this.say('home', 0); buzz([60, 40, 60, 40, 160]); }, lamp: () => { /* only for looks */ }, noise: k => { this.say(k, 0); if (k === 'pop') this.push('pop', 0); },
  };
  did(k: string) { this.told.mine[k] = performance.now(); }
  push(k: string, i: any) { this.out.push([k, i]); this.tell(NOW.indexOf(k) >= 0); }
  private own = 0; private evs: any[] = [];
  say(k: any, i: number) { const b = this.me!, e = { n: ++this.own, k, r: this.c!.rid, i, x: b.x, y: b.y }; this.evs.push(e); if (this.evs.length > 30) this.evs.shift(); hear(e, WORLDS[this.v!.world]); }

  loop() { if (this.running) return; this.running = true; this.last = performance.now(); const go = (q: number) => { const dt = Math.min(0.25, (q - this.last) / 1000); this.last = q; if (!this.playing()) { this.running = false; this.cover(); return; } requestAnimationFrame(go); try { this.tick(dt); } catch (e) { console.error(e); } }; requestAnimationFrame(go); }
  tick(dt: number) {
    const v = this.v!, c = this.c!, m = this.mine(), b = this.me; if (!m || !b || !this.el) return; this.cover(); if (!c.alone) { this.plain(v, m); return; }
    const L = WORLDS[v.world], p = this.pad!.now(); this.count(p); const i: Input = { x: this.menu ? 0 : p.x, j: !!(p.b & 1), a: !!(p.b & 2), jn: this.jn, an: this.an }, began = c.now() >= v.begin; this.told.world = L;
    if (began && v.phase.k !== 'over') {
      const goal = clockAt(v.begin, c.now()); if (goal - this.t > 0.5 || goal < this.t - 0.5) this.t = goal; const t = this.t, others: Other[] = v.players.filter(q => q.rid !== c.rid).map(q => this.told.at(q.rid, t)).filter(a => !!a).map(a => ({ x: a!.x, y: a!.y, vy: a!.vy, ok: !a!.bub && !a!.fin }));
      if (v.phase.k === 'play') { let n = 0; while (this.t + 1 / 60 <= goal && n++ < 30) { step(L, this.told.V, b, i, this.t, 1 / 60, this.world, others, v.settings.ease === 'gentle'); this.t += 1 / 60; } }
      if (performance.now() - this.sentAt > (Math.abs(b.vx) > 0.5 || this.out.length ? 1000 : 4000)) this.tell();
      // the host has the last word on what is being worn
      if (v.you && v.b && v.b[c.rid]) { const a = unpack(v.b[c.rid]); if (a.pw !== b.pw && b.bub < 0) { this.wrong += dt; if (this.wrong > 4) { b.pw = a.pw; this.wrong = 0; } } else this.wrong = 0; }
    }
    this.picture(v, m, b, dt, L.w);
  }
  /** a gamepad for the TV: your face, your points and what your blue button does */
  plain(v: View, m: PubPlayer) {
    const y = v.you!, k = [m.icon, y.pw, y.bub, m.pts + m.got.pts, m.home, v.phase.k].join(); if (k === this.wasTop) return; this.wasTop = k; const h = hueOf(v, m), w = y.pw ? POWER_WORDS[y.pw as Power] : null; this.pad!.label(1, ACT[y.pw]);
    this.top.innerHTML = `<img alt="" src="${faceUrl(m.icon, h, 216)}"><b style="color:${h}">${esc(m.name)}</b><span class="wpts">${m.pts + m.got.pts} points</span><p>${m.home ? 'You are home! Watch the rest on the TV' : y.bub ? 'In a bubble: press Jump to pop out' : w ? `${w[0]}. ${w[1]}` : 'Watch the TV. Left thumb runs, right thumb jumps'}</p>`;
  }
  picture(v: View, m: PubPlayer, b: Body, dt: number, wide: number) {
    const w = innerWidth, h = innerHeight, land = w > h, H = land ? h : h - Math.min(260, h * 0.38), d = Math.min(2, devicePixelRatio || 1), px = land ? Math.max(H / 13.5, w / 30) : Math.max(w / 12.5, H / 16.5), s = (px / U) * d, cv = this.cv, cw = Math.round(w * d), ch = Math.round(H * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + 'px'; cv.style.height = H + 'px'; }
    setRes(s); const g = cv.getContext('2d')!, vw = cw / s, vh = ch / s, cols = vw / U, rows = vh / U, sc: Scene = this.told.scene(v, this.c!.now()); sc.poses[m.rid] = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, f: b.f, g: b.g, bub: b.bub >= 0, fin: !!b.fin, slam: b.slam, pw: b.pw, inv: b.inv, tw: b.tw }; if (v.phase.k === 'play' && this.t) sc.t = this.t;
    // home already: follow whoever is still running
    let a = sc.poses[m.rid]; if (b.fin) { const l = v.players.map(p => sc.poses[p.rid]).filter(q => !!q && !q.fin && !q.bub).sort((p, q) => q.x - p.x); if (l.length) a = l[0]; }
    const E = this.eye, tx = Math.max(0, Math.min(wide - cols, a.x - cols * 0.42 + Math.max(-1, Math.min(1, a.vx / RUN)) * cols * 0.08)), ty = Math.min(ROWS - rows, Math.max(-3, Math.min(ROWS - rows, a.y - rows * 0.62))); if (Math.abs(tx - E.x) > 14) E.x = tx; E.x += (tx - E.x) * Math.min(1, dt * 6); E.y += (ty - E.y) * Math.min(1, dt * 4); if (rows >= ROWS) E.y = ROWS - rows;
    const L = WORLDS[v.world], name = (r: string) => (v.players.filter(p => p.rid === r)[0] || { name: '' }).name, hue = (r: string) => { const p = v.players.filter(q => q.rid === r)[0]; return p ? hueOf(v, p) : '#fff'; }; this.bits.hear(this.evs, L, name, hue);
    for (const e of this.others.hear(sc.evs.filter(e => e.r !== m.rid), L, name, hue)) if (sound.on && ['home', 'boss', 'begin'].indexOf(e.k) >= 0) hear(e, L, true); this.bits.move(dt); this.others.move(dt); this.bits.shake = Math.max(this.bits.shake, this.others.shake); this.bits.l.push(...this.others.l.splice(0)); this.bits.words.push(...this.others.words.splice(0));
    g.setTransform(s, 0, 0, s, 0, 0); g.textBaseline = 'alphabetic'; paint(g, sc, v, { x: E.x, y: E.y, w: vw, h: vh }, this.bits, m.rid);
    this.pad!.label(1, ACT[b.pw]); const T = (t: string, x: number, y: number, q: number, col: string, al: CanvasTextAlign = 'left', face = "'Titan One', sans-serif") => { g.font = `${q}px ${face}`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = q * 0.2; g.strokeStyle = 'rgba(36,20,56,.85)'; g.strokeText(t, x, y, w - 20); g.fillStyle = col; g.fillText(t, x, y, w - 20); };
    g.setTransform(d, 0, 0, d, 0, 0); const now = this.c!.now(), left = (v.begin - now) / 1000, l = v.players.slice().sort((p, q) => q.pts + q.got.pts - p.pts - p.got.pts), top = 34; T(String(m.pts + m.got.pts), 14, top, 28, '#ffd24f'); if (l.length > 1 && v.settings.mode !== 'all') T(nth(l.filter(p => p.pts + p.got.pts > m.pts + m.got.pts).length + 1), 14, top + 24, 17, '#fff');
    if (v.phase.k === 'intro' || left > 0) { if (left > 3) { T(L.name, w / 2, H * 0.36, Math.min(40, w * 0.085), '#ffd24f', 'center'); T(L.what, w / 2, H * 0.36 + 30, 17, '#fff', 'center', 'Nunito, sans-serif'); } else if (left > 0) T(String(Math.ceil(left)), w / 2, H * 0.5, 100, ['#8df07f', '#ffd24f', '#ff6f61'][Math.ceil(left) - 1], 'center'); }
    else { if (-left < 0.8) T('GO!', w / 2, H * 0.5, 90, '#8df07f', 'center'); if (v.until) T(`${Math.max(0, Math.ceil((v.until - now) / 1000))} seconds left`, w / 2, top, 20, '#ffd24f', 'center'); if (b.bub >= 0) T('Press Jump to pop out', w / 2, H * 0.8, 20, '#fff', 'center'); if (b.fin) T('You are home!', w / 2, H * 0.24, 34, '#8df07f', 'center'); }
    // how far along everybody is
    const X = 78, Wd = w - X - 74; g.fillStyle = 'rgba(36,20,56,.6)'; g.fillRect(X, 54, Wd, 6); for (const p of v.players.slice().sort((p, q) => +(p === m) - +(q === m))) { const q = sc.poses[p.rid]; if (!q) continue; g.fillStyle = hueOf(v, p); g.beginPath(); g.arc(X + Wd * Math.max(0, Math.min(1, q.x / L.finish)), 57, p === m ? 7 : 5, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = p === m ? '#fff' : 'rgba(36,20,56,.8)'; g.stroke(); }
  }
  private others = new Bits();
}
