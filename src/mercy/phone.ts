// A player's phone: the blaster. Beside a TV it is a pad to aim with and a button to fire, or it is pointed at the TV like a real one. With no TV anywhere, the
// range itself fills the phone and a tap shoots at that spot. Firing sounds and feels at once; the host says what it hit a moment later.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg, badge } from '../party/cast';
import { GUNS, GUN_IDS, POWERS, SIDES, T, here, sides, teams, times, together, type GunId, type PubPlayer, type View } from './engine';
import { C, DISP, Range, SCENE, TEXT, hue, ready, text, thing, thingUrl } from './scene';
import { own } from './sound';
import { prizes, rate } from './tv';

const btn = (a: string, t: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${t}</button>`;
const HELPS: [string, string][] = [['None', 'Dead straight'], ['A little', 'Near is enough'], ['Lots', 'Pulls to targets']], WAYS: [string, string][] = [['Thumb', 'Slide and tap'], ['Point', 'Aim the phone at the TV']];
/** a phone just reloaded may not buzz until its player touches it */
const buzz = (n: number | number[]) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(n); } catch { /* */ } };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), nth = (n: number) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'), WAY = 'mercy.way';
type Asks = { requestPermission?: () => Promise<string> };
/** where the RELOAD button is when the range fills the phone, on the stage */
const LOAD = [24, 930, 300, 130];

export class MercyPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null; menu = false; el: HTMLElement | null = null; cv!: HTMLCanvasElement; g!: CanvasRenderingContext2D; range = new Range();
  x = 960; y = 540; sent = 0; dirty = false; next = 0; owed = false; held = false; clip = 0; left = 0; load = 0; shotAt = 0; kick = 0; last = 0; asked = 0; flash = { t: '', c: '', at: 0 };
  pad = { id: -1, x: 0, y: 0, x0: 0, y0: 0, at: 0, far: 0 }; way = localStorage.getItem(WAY) === '1' ? 1 : 0; mid: { yaw: number; pitch: number } | null = null; feel = 0; permitted = false; running = false; turn = false; z = 1; ex = 0; ey = 0;
  rules = `<p><b>Aim.</b> Slide your thumb anywhere on the phone and your ring moves on the TV. Or choose Point, and aim the phone itself at the TV.</p><p><b>Fire.</b> Tap, or press Fire with your other thumb. With no TV, just tap what you want to hit.</p>
    <p><b>Runs.</b> Four hits in a row doubles your points, and it goes up to five times. A miss halves your run.</p><p><b>Red presents</b> hold rapid fire, giant snowballs, double points or a freeze. <b>Robins and the sheriff</b> are friends: leave them be.</p>`;

  // ---------- the pages ----------
  chip(v: View, p: PubPlayer) { return `<span style="--c:${hue(v, p)}">${faceImg(p.icon, hue(v, p))} ${esc(p.name)}</span>`; }
  guns(me: PubPlayer) { return `<div class="card"><label class="fld">Your blaster</label><div class="guns">${GUN_IDS.map(k => btn('gun', `<img alt="" src="${thingUrl(k)}">${GUNS[k].name}<small>${GUNS[k].line}</small>`, me.gun === k ? 'on' : '', `data-g="${k}"`)).join('')}</div></div>`; }
  aid(me: PubPlayer, alone: boolean) { return `<div class="card"><label class="fld">Aiming help, for you only</label><div class="seg">${HELPS.map((h, i) => btn('help', `${h[0]}<small>${h[1]}</small>`, me.help === i ? 'on' : '', `data-h="${i}"`)).join('')}</div>${alone ? '' : `<label class="fld" style="margin-top:12px">How you aim</label><div class="seg">${WAYS.map((h, i) => btn('way', `${h[0]}<small>${h[1]}</small>`, this.way === i ? 'on' : '', `data-w="${i}"`)).join('')}</div>`}</div>`; }
  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; this.v = v; this.c = c; const col = hue(v, me);
    return `<div class="ime"><button class="ibadge" data-a="g-icon" aria-label="Change your character">${faceImg(me.icon, col, true)}</button><div><b>${esc(me.name)}</b><small>Tap your face to change it</small></div>${teams(v) ? btn('side', `${SIDES[me.side]}<small>Change team</small>`, 'iside', `style="--c:${col}"`) : ''}</div>
      ${this.guns(me)}${this.aid(me, c.alone)}<div class="card"><label class="fld">Snowballers</label><div class="iwho">${v.players.map(p => this.chip(v, p)).join('')}</div></div>`;
  }
  me(v = this.v) { return v && this.c ? v.players.find(p => p.rid === this.c!.rid) : undefined; }
  shown() { const v = this.v; if (!v || this.menu || !v.you) return false; return v.phase.k === 'play' || (v.phase.k === 'intro' && v.until - this.c!.now() < T.ready); }
  busy() { return this.shown(); }
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.me(v), ph = v.phase; if (!m || !v.you || ph.k === 'lobby') return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const col = hue(v, m), bar = `<div class="ibar" style="--c:${col}"><i>${faceImg(m.icon, col)}</i><div><b>${esc(m.name)}</b><small>${here(v).name}</small></div><span><b>${v.you.pts}</b><small>points</small></span></div>`, r = ph.k === 'over' ? m.sum : m.round;
    const stats = `<div class="stats"><div><b>${ph.k === 'over' ? m.pts : r.pts}</b><small>points</small></div><div><b>${rate(r)}%</b><small>on target</small></div><div><b>${r.best}</b><small>best run</small></div></div>`;
    if (ph.k === 'play') return { key: 'play' + this.menu + m.help + this.way + c.alone, body: bar + this.aid(m, c.alone) + btn('back', 'Back to shooting') };
    if (ph.k === 'intro') return { key: 'intro' + v.stop + m.gun + m.help + this.way + c.alone, body: bar + `<div class="prompt huge">${here(v).name}</div><p class="sub lg">${here(v).tips[1]}. <span data-until="${v.until}" data-fmt="Starts in {s}"></span></p>${this.guns(m)}${this.aid(m, c.alone)}` };
    const l = v.players.slice().sort((a, b) => b.pts - a.pts), place = l.filter(p => p.pts > m.pts).length + 1, s = sides(v), tab = `<div class="btab">${l.map(p => `<div style="--c:${hue(v, p)}"><i>${l.filter(q => q.pts > p.pts).length + 1}</i>${faceImg(p.icon, hue(v, p))}<b>${esc(p.name)}</b><span>${p.pts}</span></div>`).join('')}</div>`, stars = v.stars.reduce((a, b) => a + b, 0);
    if (ph.k === 'tally') return { key: 'tally' + v.stop + m.gun + m.help + this.way, body: bar + `<div class="prompt huge">${together(v) ? (v.stars[v.stop] ? '⭐'.repeat(v.stars[v.stop]) : 'They got past you!') : v.players.length > 1 ? `You are ${nth(place)}` : 'Well shot'}</div>${stats}${v.stop + 1 < v.tour.length ? this.guns(m) : ''}${tab}` };
    return { key: 'over', body: bar + `<div class="prompt huge">${together(v) ? `${stars} of ${v.tour.length * 3} stars` : teams(v) ? (s[0] === s[1] ? 'A draw!' : `${SIDES[s[0] > s[1] ? 0 : 1]} win!`) : place === 1 ? 'You win!' : `You came ${nth(place)}`}</div><p class="sub lg">Your prize: ${prizes(v)[m.rid] || 'Brave shot'}</p>${stats}${tab}` };
  }
  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx) {
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false; case 'g-side': c.send({ k: 'side' }); return false; case 'g-help': c.send({ k: 'help', h: +b.dataset.h! }); return false; case 'g-back': this.menu = false; this.cover(); return true;
      case 'g-gun': { const g = b.dataset.g as GunId; c.send({ k: 'gun', g }); own.fire(g, false); return false; }
      case 'g-way': this.turnTo(+b.dataset.w!); return true;
    } return false;
  }
  turnTo(w: number) { this.way = w; try { localStorage.setItem(WAY, String(w)); } catch { /* */ } this.mid = null; if (w) this.permit(); }
  /** an iPhone only lets a page feel it turn after being asked, and only from a tap */
  permit() { if (this.permitted) return; const D = (window as { DeviceOrientationEvent?: Asks }).DeviceOrientationEvent; if (D && D.requestPermission) D.requestPermission().then(x => { if (x === 'granted') this.permitted = true; else { this.turnTo(0); this.c?.render(); } }, () => { this.permitted = false; }); else this.permitted = true; }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; const y = v.you, m = this.me(); if (!y || !m) return; const now = Date.now();
    if (y.see !== c.alone && now - this.asked > 700) { this.asked = now; c.send({ k: 'see', on: c.alone }); }
    if (v.phase.k !== 'play') this.menu = false; if (!was || was.phase.k !== v.phase.k) { this.clip = y.clip; this.left = y.left; this.load = 0; this.held = false; this.owed = false; if (v.phase.k === 'play') buzz(80); }
    if (now - this.shotAt > 450 || y.clip > this.clip + 2) { this.clip = y.clip; this.left = y.left; } if (y.load > c.now()) { if (this.load < c.now()) own.load(y.gun); this.load = y.load; this.clip = y.clip; } else if (now - this.shotAt > 450) this.load = 0;
    if (was && was.you && y.last.n > was.you.last.n && y.last.k) { const k = y.last; own.hit(k.k, y.streak); if (k.k === 'friend') buzz([90, 50, 90]); else if (k.k === 'bull' || k.k === 'gift') buzz([20, 30, 50]); else if (k.k === 'kill') buzz(35); if (k.k === 'dry') own.dry(); this.flash = { t: k.t || (k.k === 'friend' ? 'Not your friend!' : k.k === 'bull' ? `Bullseye! +${k.pts}` : k.k === 'dry' ? 'No snowballs left' : k.pts > 0 ? `+${k.pts}` : ''), c: k.k === 'friend' || k.k === 'dry' ? C.red : k.k === 'bull' || k.k === 'gift' ? C.gold : C.snow, at: now }; }
    this.build(); this.loop();
  }

  // ---------- the blaster ----------
  build() {
    if (this.el) return; const e = document.createElement('div'); e.id = 'gun'; e.innerHTML = `<canvas></canvas><button class="gmenu" aria-label="Aiming choices">☰</button><button class="gload">Reload</button><button class="gaim">Point at TV</button><button class="gfire">Fire</button>`; document.body.appendChild(e); this.el = e; this.cv = e.querySelector('canvas')!; this.g = this.cv.getContext('2d')!; const p = this.pad;
    this.cv.addEventListener('pointerdown', q => {
      q.preventDefault(); if (this.way) this.permit();
      if (this.c!.alone) { const [x, y] = this.at(q); if (this.ammo() === 'clip' && x < LOAD[0] + LOAD[2] && y > LOAD[1]) { this.reload(); return; } this.point(x, y); p.id = q.pointerId; this.pull(); return; }
      if (this.way) { this.pull(); p.id = q.pointerId; return; }
      if (p.id >= 0) { this.pull(); return; } // a second finger fires
      p.id = q.pointerId; p.x = p.x0 = q.clientX; p.y = p.y0 = q.clientY; p.at = performance.now(); p.far = 0;
    });
    this.cv.addEventListener('pointermove', q => {
      if (q.pointerId !== p.id) return; if (this.c!.alone) { const [x, y] = this.at(q); this.point(x, y); return; } if (this.way) return;
      // like a mouse: a quick slide goes further than a slow one, so both reaching across and lining up are easy
      const dx = q.clientX - p.x, dy = q.clientY - p.y; p.x = q.clientX; p.y = q.clientY; p.far = Math.max(p.far, Math.hypot(q.clientX - p.x0, q.clientY - p.y0)); const k = (1400 / Math.min(innerWidth, 440)) * (0.72 + Math.min(1.1, Math.hypot(dx, dy) / 16)); this.point(this.x + dx * k, this.y + dy * k);
    });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, ev => { const q = ev as PointerEvent; if (q.pointerId !== p.id) return; p.id = -1; if (this.c!.alone || this.way) { this.held = false; return; } if (k === 'pointerup' && performance.now() - p.at < 260 && p.far < 10) { this.pull(); this.held = false; } });
    const on = (c: string, f: () => void) => e.querySelector(c)!.addEventListener('pointerdown', q => { q.preventDefault(); f(); }); let fire = -1; e.querySelector('.gfire')!.addEventListener('pointerdown', q => { q.preventDefault(); if (this.way) this.permit(); fire = (q as PointerEvent).pointerId; this.pull(); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, q => { if ((q as PointerEvent).pointerId === fire) { fire = -1; this.held = false; } }); addEventListener('blur', () => { this.held = false; });
    on('.gload', () => this.reload()); e.querySelector('.gaim')!.addEventListener('click', () => { if (this.way) { this.mid = null; this.permit(); buzz(20); } else this.turnTo(1); }); e.querySelector('.gmenu')!.addEventListener('click', () => { this.menu = true; this.cover(); this.c!.render(); });
    for (const k of ['touchmove', 'touchstart', 'contextmenu']) e.addEventListener(k, q => { if (k !== 'touchstart' || q.target === this.cv) q.preventDefault(); }, { passive: false });
    addEventListener('keydown', q => { if (!this.shown()) return; if (q.key === ' ' && !q.repeat) { q.preventDefault(); this.pull(); } else if (q.key === 'r') this.reload(); }); addEventListener('keyup', q => { if (q.key === ' ') this.held = false; }); addEventListener('mousemove', q => { if (this.shown() && this.c!.alone) { const [x, y] = this.at(q); this.point(x, y); } });
    addEventListener('deviceorientation', q => this.felt(q));
  }
  /** where a finger is on the stage, when the range fills the phone */
  at(q: { clientX: number; clientY: number }): [number, number] { const d = this.cv.width / innerWidth, x = q.clientX * d, y = q.clientY * d; return this.turn ? [(y - this.ey) / this.z, (this.ex - x) / this.z] : [(x - this.ex) / this.z, (y - this.ey) / this.z]; }
  /** the way the phone is pointing. Held flat it is its top edge that points, held up it is its back */
  felt(q: DeviceOrientationEvent) {
    if (!this.way || q.alpha === null || q.beta === null || q.gamma === null || !this.shown() || this.c!.alone) return; this.feel = performance.now(); this.permitted = true; const r = Math.PI / 180, a = q.alpha * r, b = q.beta * r, c = q.gamma * r, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c), up = this.up;
    const x = up ? -(ca * sc + sa * sb * cc) : -sa * cb, y = up ? -(sa * sc - ca * sb * cc) : ca * cb, z = up ? -(cb * cc) : sb, yaw = Math.atan2(x, y), pitch = Math.asin(clamp(z, -1, 1));
    if (!this.mid) { const flat = Math.abs(q.beta) < 50; if (up === flat) { this.up = !flat; return; } this.mid = { yaw, pitch }; } const m = this.mid, dy = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)), dp = pitch - m.pitch, K = 960 / (19 * r); let nx = 960 + dy * K, ny = 540 - dp * K;
    // past the edge the middle comes along, so turning back always moves the ring at once
    if (nx < 0 || nx > 1920) { const e = clamp(nx, 0, 1920); m.yaw += (nx - e) / K; nx = e; } if (ny < 0 || ny > 1080) { const e = clamp(ny, 0, 1080); m.pitch -= (ny - e) / K; ny = e; } this.point(this.x + (nx - this.x) * 0.55, this.y + (ny - this.y) * 0.55);
  }
  up = false;
  ammo() { return String(this.v ? this.v.settings.ammo : ''); }
  point(x: number, y: number) { this.x = clamp(x, 0, 1920); this.y = clamp(y, 0, 1080); this.dirty = true; }
  pull() { this.held = true; this.fire(); }
  power(k: string) { const y = this.v && this.v.you; return !!y && y.power === k && y.until > this.c!.now(); }
  fire() {
    const v = this.v, y = v && v.you; if (!v || !y || v.phase.k !== 'play' || v.beaten) return; const g = GUNS[y.gun], t = performance.now(), now = this.c!.now(), rapid = this.power('rapid'), mode = this.ammo(); if (t < this.next) { this.owed = true; return; } this.owed = false; if (this.load > now) return;
    if (mode === 'clip' && !rapid) { if (this.clip <= 0) { this.reload(); return; } this.clip--; } if (mode === 'count' && !rapid) { if (this.left <= 0) { own.dry(); this.flash = { t: 'No snowballs left', c: C.red, at: Date.now() }; this.held = false; return; } this.left--; }
    this.next = t + g.gap * (rapid ? 0.5 : 0.92); this.shotAt = Date.now(); this.kick = 1; const big = this.power('big'); own.fire(y.gun, big); buzz(y.gun === 'blizzard' || big ? 45 : 14); this.c!.send({ k: 'fire', x: Math.round(this.x), y: Math.round(this.y), t: Math.round(now) }); this.dirty = false; this.sent = t;
    if (this.c!.alone) this.range.shoot(this.x, this.y, 960, now, big || y.gun === 'blizzard', false); if (mode === 'clip' && !rapid && !this.clip) { this.load = now + g.load; own.load(y.gun); }
  }
  reload() { const y = this.v && this.v.you; if (!y || this.ammo() !== 'clip' || this.clip >= GUNS[y.gun].clip || this.load > this.c!.now()) return; this.c!.send({ k: 'load' }); this.load = this.c!.now() + GUNS[y.gun].load; own.load(y.gun); }

  cover() { const on = this.shown(); if (this.el) this.el.className = on ? (this.c!.alone ? 'on alone' : 'on') : ''; return on; }
  loop() {
    if (this.running) return; this.running = true; this.last = performance.now(); const go = (t: number) => {
      const v = this.v; if (!v || v.phase.k === 'lobby' || v.phase.k === 'over') { this.running = false; this.cover(); return; } requestAnimationFrame(go); const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; if (!this.cover()) return;
      if ((this.held && v.you && v.you.gun === 'flurry') || (this.owed && t >= this.next)) this.fire(); if (this.dirty && t - this.sent > 75) { this.dirty = false; this.sent = t; this.c!.send({ k: 'aim', x: Math.round(this.x), y: Math.round(this.y) }); }
      this.kick = Math.max(0, this.kick - dt * 6); try { if (this.c!.alone) this.all(v, dt); else this.side(v); } catch (e) { console.error(e); }
    }; requestAnimationFrame(go);
  }
  size(most: number) { const d = Math.min(most, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } return d; }
  /** with no TV: the range on the whole phone, sideways if it is held upright */
  all(v: View, dt: number) {
    this.size(2); const g = this.g, w = this.cv.width, h = this.cv.height, m = this.me()!, now = this.c!.now(); this.turn = h > w; const z = (this.z = this.turn ? Math.min(h / 1920, w / 1080) : Math.min(w / 1920, h / 1080)); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0e28'; g.fillRect(0, 0, w, h); g.textBaseline = 'alphabetic';
    if (this.turn) { this.ex = (w + 1080 * z) / 2; this.ey = (h - 1920 * z) / 2; g.setTransform(0, z, -z, 0, this.ex, this.ey); } else { this.ex = (w - 1920 * z) / 2; this.ey = (h - 1080 * z) / 2; g.setTransform(z, 0, 0, z, this.ex, this.ey); }
    g.save(); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); this.range.hear(v, now, r => { const i = v.players.findIndex(p => p.rid === r); return 300 + (1320 * (i + 0.5)) / v.players.length; }, m.rid); this.range.draw(g, v, now); const y = v.you!, left = Math.max(0, Math.ceil((v.until - now) / 1000)), n = times(y.streak);
    this.range.ring(g, hue(v, m), this.x, this.y, this.power('big') ? 200 : y.gun === 'blizzard' ? 180 : 120); badge(g, m.icon, hue(v, m), 70, 74, 42); text(g, String(y.pts), 130, 92, 78, C.gold, 'left'); if (n > 1) text(g, `×${n}`, 330 + String(y.pts).length * 14, 92, 66, C.good, 'left');
    text(g, String(left), 960, 96, 88, left <= 10 ? C.red : C.snow); if (teams(v)) { const s = sides(v); text(g, `${SIDES[0]} ${s[0]}   ${SIDES[1]} ${s[1]}`, 1880, 84, 58, C.snow, 'right'); } else if (together(v)) text(g, `${'❤'.repeat(v.hearts)}  ${v.got}/${v.goal}`, 1880, 84, 56, v.got >= v.goal ? C.good : '#ff8a96', 'right', TEXT); else { const top = v.players.slice().sort((a, b) => b.pts - a.pts)[0]; if (top && v.players.length > 1) text(g, top === m ? 'You lead!' : `${top.name} ${top.pts}`, 1880, 84, 58, hue(v, top), 'right', DISP, 520); }
    if (this.ammo() === 'clip') { g.fillStyle = 'rgba(20,28,70,.82)'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.rect(LOAD[0], LOAD[1], LOAD[2], LOAD[3]); g.fill(); g.stroke(); text(g, 'Reload', LOAD[0] + 150, LOAD[1] + 86, 66, C.snow); } this.balls(g, y.gun, this.ammo() === 'clip' ? 1000 : 960, 1024, 40, 1000, now);
    this.power1(g, v, 960, 950, 44, now); if (v.phase.k === 'intro') text(g, String(Math.ceil((v.until - now) / 1000)), 960, 640, 300, C.gold); if (v.phase.k === 'intro') text(g, 'Hold your phone sideways and tap what you want to hit', 960, 780, 56, C.snow, 'center', TEXT); g.restore(); void dt;
  }
  power1(g: CanvasRenderingContext2D, v: View, x: number, y: number, px: number, now: number) { const k = v.you!; if (k.power && k.until > now) text(g, `${POWERS[k.power].icon} ${POWERS[k.power].name} ${Math.ceil((k.until - now) / 1000)}`, x, y, px, C.gold, 'center', TEXT); }
  /** what is left to fire, as snowballs in a row */
  balls(g: CanvasRenderingContext2D, k: GunId, x: number, y: number, r: number, wide: number, now: number) {
    const mode = this.ammo(), G = GUNS[k], snow = thing('snowball'); if (mode === 'endless' || this.power('rapid')) { text(g, 'Endless snowballs', x, y + r * 0.35, r * 1.05, C.dim, 'center', TEXT); return; } if (this.load > now) { const a = 1 - (this.load - now) / G.load; g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - wide / 4, y - r * 0.35, wide / 2, r * 0.7); g.fillStyle = C.gold; g.fillRect(x - wide / 4, y - r * 0.35, (wide / 2) * clamp(a, 0, 1), r * 0.7); return; }
    if (mode === 'count') { text(g, String(this.left), x, y + r * 0.6, r * 1.9, this.left < G.all / 5 ? C.red : C.snow, 'left'); if (snow) g.drawImage(snow, x - r * 1.7, y - r * 0.75, r * 1.5, r * 1.5); return; }
    const n = G.clip, gap = Math.min(r * 1.35, wide / n); for (let i = 0; i < n; i++) { const q = x + (i - (n - 1) / 2) * gap, s = Math.min(r * 1.25, gap * 1.15); g.globalAlpha = i < this.clip ? 1 : 0.18; if (snow) g.drawImage(snow, q - s / 2, y - s / 2, s, s); else { g.fillStyle = '#fff'; g.beginPath(); g.arc(q, y, s / 2, 0, 7); g.fill(); } } g.globalAlpha = 1;
  }
  /** beside a TV: a pad, and what the blaster has to say */
  side(v: View) {
    const d = this.size(2), g = this.g, w = innerWidth, h = innerHeight, m = this.me()!, y = v.you!, now = this.c!.now(), land = w > h, col = hue(v, m), n = times(y.streak), safe = Math.max(0, (this.el!.querySelector('.gmenu') as HTMLElement).offsetTop - 10); ready(here(v).id);
    const gl = this.el!.querySelector('.gload') as HTMLElement, ga = this.el!.querySelector('.gaim') as HTMLElement, clip = this.ammo() === 'clip'; if (gl.hidden === clip) gl.hidden = !clip; const at = this.way ? 'Centre my aim' : 'Point at TV'; if (ga.textContent !== at) ga.textContent = at;
    g.setTransform(d, 0, 0, d, 0, 0); const back = g.createLinearGradient(0, 0, 0, h); back.addColorStop(0, '#1c2a66'); back.addColorStop(1, '#0c1130'); g.fillStyle = back; g.fillRect(0, 0, w, h); const X = land ? w * 0.5 : w / 2;
    badge(g, m.icon, col, 38, safe + 40, 24); text(g, String(y.pts), 74, safe + 48, 38, C.gold, 'left'); text(g, `${Math.max(0, Math.ceil((v.until - now) / 1000))}`, w / 2, safe + 48, 38, C.snow); if (n > 1) text(g, `×${n} points`, w - 70, safe + 46, 28, C.good, 'right');
    // a little window with your ring in it, the shape of the TV
    const fw = Math.min(w - 36, land ? w * 0.42 : 460, (h * (land ? 0.6 : 0.3) * 16) / 9), fh = (fw * 9) / 16, fx = X - fw / 2, fy = safe + 70; g.fillStyle = 'rgba(8,12,40,.6)'; g.strokeStyle = this.pad.id >= 0 || this.held ? col : 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.rect(fx, fy, fw, fh); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(fx + (fw * i) / 4, fy); g.lineTo(fx + (fw * i) / 4, fy + fh); g.moveTo(fx, fy + (fh * i) / 4); g.lineTo(fx + fw, fy + (fh * i) / 4); g.stroke(); }
    this.range.ring(g, col, fx + (this.x / 1920) * fw, fy + (this.y / 1080) * fh, 54); const low = h - (land ? 30 : 146), gy = land ? h * 0.7 : fy + fh + 26, gh = Math.max(60, Math.min(230, low - gy - 60)), i = land ? null : thing(y.gun); if (i) { const gw = (gh * i.naturalWidth) / i.naturalHeight; g.save(); g.translate(w / 2 - this.kick * 10, gy + gh / 2 + this.kick * 16); g.rotate(-this.kick * 0.07); g.drawImage(i, -gw / 2, -gh / 2, gw, gh); g.restore(); }
    this.balls(g, y.gun, X, land ? fy + fh + 26 : low - 26, 20, Math.min(w - 40, land ? w * 0.42 : 420), now); this.power1(g, v, X, gy + 12, 21, now); const a = (Date.now() - this.flash.at) / 900; if (this.flash.t && a < 1) { g.globalAlpha = Math.min(1, (1 - a) * 3); text(g, this.flash.t, X, fy + fh / 2 + 12 - a * 24, 36, this.flash.c, 'center', DISP, w - 30); g.globalAlpha = 1; }
    if (v.phase.k === 'intro') text(g, String(Math.ceil((v.until - now) / 1000)), X, fy + fh / 2 + 34, 96, C.gold); else if (a >= 1 && now - (v.until - T.play) < 7000) text(g, this.way ? (performance.now() - this.feel > 1500 ? 'Tap once so your phone can feel you aim' : 'Point at the TV and tap') : 'Slide here to aim, tap to fire', X, fy + fh + (land ? 52 : 18), 16, C.dim, 'center', TEXT, w - 24);
  }
}
