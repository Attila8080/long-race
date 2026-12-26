// A pilot's phone: the view from just behind your own drone, flown with one thumb. The drone is worked out here, so it answers at once; the host is told
// where it is several times a second. The picture lies over the page while you fly and goes away when you land.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import type { V3 } from './model';
import { course } from './course';
import { ready, rescue, step, type Fly, type Stick } from './fly';
import { ITEMS, T, clock, type PubPlayer, type Spot, type View } from './engine';
import { Bits, Tracks, behind, clockOf, flyer, hue, lookAt, nth, sceneOf, theWorld } from './show';
import { own } from './sound';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const HELPS: [string, string][] = [['Off', 'All you'], ['A nudge', 'Drifts towards the ring'], ['Lots', 'Flies itself, you join in']];
const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } };

export class BuzzPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null; f: Fly | null = null; race = 0; menu = false; notes = 0; took = 0; tracks = new Tracks(480); bits = new Bits();
  el: HTMLElement | null = null; hud!: CanvasRenderingContext2D; stick = { x: 0, y: 0, id: -1, x0: 0, y0: 0 }; brake = false; keys: Record<string, boolean> = {}; turbo = 0; sent = 0; last = 0; shake = 0; yaw = 0; pitch = 0; fin = 0; flash = { t: '', at: 0, c: '' }; item = '?'; slow = 0; crisp = 1;
  rules = `<p><b>Fly.</b> Your drone goes forward by itself. Put a thumb anywhere on the picture and slide: left and right to turn, up to climb, down to dive.</p><p><b>Rings.</b> Go through them in order. The gold one is next. An arrow points to it when you can't see it.</p>
    <p><b>Presents.</b> Fly through one for a turbo, a snowball for the drone in front, or a bubble to keep snowballs off.</p><p><b>Help.</b> Choose how much the autopilot helps you. With "Lots", it gets round by itself and you only join in.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; this.v = v; this.c = c; theWorld(); // the room starts loading now, so it is there when the race is
    return `<div class="ime"><button class="ibadge" data-a="g-icon" aria-label="Change your pilot">${faceImg(me.icon, hue(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap your pilot to change</small></div></div>
      <div class="card"><label class="fld">Autopilot help, for you only</label><div class="seg">${HELPS.map((h, i) => btn('help', `${h[0]}<small>${h[1]}</small>`, me.help === i ? 'on' : '', `data-h="${i}"`)).join('')}</div></div>
      <div class="card"><label class="fld">Pilots</label><div class="iwho">${v.players.map(p => this.chip(v, p)).join('')}</div></div>`;
  }
  chip(v: View, p: PubPlayer) { return `<span style="--c:${hue(v, p)}">${faceImg(p.icon, hue(v, p))} ${esc(p.name)}</span>`; }
  me(v = this.v) { return v && this.c ? v.players.filter(p => p.rid === this.c!.rid)[0] : undefined; }
  flying(v = this.v) { const k = v && v.phase.k, m = this.me(v); return !!m && !!v && !!v.you && (k === 'intro' || k === 'grid' || (k === 'race' && !m.fin)); }
  busy(v: View) { return this.flying(v) || !!(this.fin && Date.now() - this.fin < 2500); }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; const ph = v.phase, k = 'at' in ph ? ph.k : ''; this.tracks.hear(v); const m = this.me(); if (!m || !v.you) return;
    const id = v.race + 1; if (k === 'intro' && (!was || was.phase.k !== 'intro' || was.race !== v.race)) this.f = null;
    if (!k) { this.f = null; this.race = 0; this.menu = false; }
    if ((k === 'intro' || k === 'grid' || k === 'race') && (!this.f || this.race !== id)) { this.race = id; this.fin = 0; this.turbo = 0; this.menu = false; this.f = ready(course(v.course), v.players.indexOf(m)); if (k === 'race' && (m.g || m.d > 0)) this.join(m); this.yaw = this.f.yaw; this.bits = new Bits(); }
    if (this.f && k === 'race' && (m.g > this.f.g || (m.elf && m.d > this.f.d + 0.5))) this.join(m); // an elf flew on while this phone was away
    if (k === 'race' && m.fin && !this.fin) { this.fin = Date.now(); own.lap(); buzz([60, 60, 200]); this.say(m.place === 1 ? 'You win!' : `${nth(m.place)} place`, '#ffd05e'); }
    const top = v.notes.length ? v.notes[v.notes.length - 1].n : 0; if (!was) this.notes = top; if (top < this.notes) this.notes = 0;
    for (const n of v.notes) { if (n.n <= this.notes) continue; this.notes = n.n; const by = v.players.filter(p => p.rid === n.by)[0], on = v.players.filter(p => p.rid === n.on)[0];
      if (n.on === c.rid && n.k === 'snow') { own.snowed(); buzz(250); this.shake = 1; this.turbo = 0; this.say(`Snowball from ${by ? by.name : 'someone'}!`, '#dff0ff'); if (this.f) this.bits.burst(this.f.p, 26, [[0.9, 0.95, 1]], 0.5, 0.02, 1); }
      else if (n.on === c.rid && n.k === 'miss') { own.saved(); this.say('Your bubble saved you', '#8fe3ff'); } else if (n.by === c.rid && n.k === 'snow') this.say(`Got ${on ? on.name : 'one'}!`, '#dff0ff'); else if (n.by === c.rid && n.k === 'miss') this.say(`${on ? on.name : 'They'} had a bubble`, '#8fe3ff'); }
    if (was && was.you && !was.you.item && v.you.item && k === 'race') { own.gift(); buzz(40); }
    this.build(); this.loop();
  }
  /** carry on from where the host last had this drone */
  join(p: PubPlayer) { const f = this.f!; f.p = [p.at[0], p.at[1], p.at[2]]; f.yaw = this.yaw = p.at[3]; f.g = p.g; f.d = p.d; f.v = 0.5; f.lost = 0; f.kick = [0, 0, 0]; }
  say(t: string, c = '#fff') { this.flash = { t, at: Date.now(), c }; }

  // ---------- the page underneath ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.me(v), ph = v.phase; if (!m || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const bar = `<div class="ibar" style="--c:${hue(v, m)}"><i>${faceImg(m.icon, hue(v, m))}</i><div><b>${esc(m.name)}</b><small>${course(v.course).name}</small></div><span><b>${m.pts}</b><small>points</small></span></div>`;
    if (this.flying(v)) return { key: 'fly' + v.race + this.menu + m.help, body: bar + `<div class="card"><label class="fld">Autopilot help</label><div class="seg">${HELPS.map((h, i) => btn('help', h[0], m.help === i ? 'on' : '', `data-h="${i}"`)).join('')}</div></div>${btn('back', 'Back to flying')}` };
    if (ph.k === 'race') return { key: 'in' + v.players.filter(p => p.fin).length + v.until, body: bar + `<div class="prompt huge">${m.place === 1 ? 'First home!' : `${nth(m.place)} place`}</div><p class="sub lg">${clock(m.fin)} seconds${v.until ? '. <span data-until="' + v.until + '" data-fmt="{s} seconds left for the rest"></span>' : ''}</p>${this.table(v)}` };
    if (ph.k === 'result') return { key: 'res' + ph.at, body: bar + `<div class="prompt huge">${m.fin ? (m.place === 1 ? 'You won that one!' : `${nth(m.place)} place`) : "Time's up"}</div><p class="sub lg">${m.got ? `${m.got} point${m.got > 1 ? 's' : ''}` : 'No points this time'}</p>${this.table(v)}${v.race + 1 < v.races ? '<p class="sub">The next race starts in a moment.</p>' : ''}` };
    if (ph.k === 'over') { const l = v.players.slice().sort((a, b) => b.pts - a.pts || a.place - b.place), w = l.filter(p => p.pts === l[0].pts), i = l.filter(p => p.pts > m.pts).length + 1; return { key: 'over', body: bar + `<div class="prompt huge">${w.includes(m) ? (w.length > 1 ? 'A shared win!' : 'You are the champion!') : `${esc(w.map(p => p.name).join(' and '))} ${w.length > 1 ? 'win' : 'wins'}`}</div><p class="sub lg">You came ${nth(i)} with ${m.pts} points</p>${this.table(v, true)}` }; }
    return { key: 'x' + v.phase.k, body: bar + '<div class="prompt huge">Get ready to fly</div><p class="sub lg">Your view opens here in a moment.</p>' };
  }
  table(v: View, sum = false) { const l = v.players.slice().sort((a, b) => (sum ? b.pts - a.pts || a.place - b.place : a.place - b.place)); return `<div class="btab">${l.map((p, i) => `<div style="--c:${hue(v, p)}"><i>${sum ? l.filter(q => q.pts > p.pts).length + 1 : i + 1}</i>${faceImg(p.icon, hue(v, p))}<b>${esc(p.name)}</b><span>${sum ? p.pts : p.fin ? clock(p.fin) : v.phase.k === 'race' ? 'flying' : 'out'}</span></div>`).join('')}</div>`; }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx) { switch (a) { case 'g-icon': c.send({ k: 'icon' }); return false; case 'g-help': c.send({ k: 'help', h: +b.dataset.h! }); return false; case 'g-back': this.menu = false; this.cover(); return true; } return false; }

  // ---------- the cockpit ----------
  build() {
    if (this.el) return; const e = document.createElement('div'); e.id = 'pilot'; e.innerHTML = `<div class="pgl"></div><canvas class="phud"></canvas><button class="pmenu" aria-label="Menu">☰</button><button class="pfix">Back to the ring</button><button class="pbrake">Slow</button><button class="pitem" hidden></button>`; document.body.appendChild(e); this.el = e; this.hud = (e.querySelector('.phud') as HTMLCanvasElement).getContext('2d')!;
    const pad = e.querySelector('.phud') as HTMLElement, s = this.stick; pad.addEventListener('pointerdown', q => { if (s.id >= 0) return; s.id = q.pointerId; s.x0 = q.clientX; s.y0 = q.clientY; s.x = s.y = 0; try { pad.setPointerCapture(q.pointerId); } catch { /* */ } });
    pad.addEventListener('pointermove', q => { if (q.pointerId !== s.id) return; const R = 62; let x = (q.clientX - s.x0) / R, y = (s.y0 - q.clientY) / R; const l = Math.hypot(x, y); if (l > 1.25) { s.x0 += (x - (x / l) * 1.25) * R; s.y0 -= (y - (y / l) * 1.25) * R; x = (x / l) * 1.25; y = (y / l) * 1.25; } s.x = x; s.y = y; });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, q => { if ((q as PointerEvent).pointerId === s.id) { s.id = -1; s.x = s.y = 0; } }); e.addEventListener('touchmove', q => q.preventDefault(), { passive: false });
    const on = (c: string, f: () => void) => e.querySelector(c)!.addEventListener('pointerdown', q => { q.preventDefault(); f(); }); on('.pbrake', () => { this.brake = true; }); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { this.brake = false; });
    e.querySelector('.pmenu')!.addEventListener('click', () => { this.menu = true; this.cover(); this.c!.render(); }); on('.pitem', () => this.use()); on('.pfix', () => { if (this.f && this.v && this.v.phase.k === 'race') { rescue(this.f, course(this.v.course)); this.yaw = this.f.yaw; } });
    const key = (d: boolean) => (q: KeyboardEvent) => { if (!this.shown()) return; this.keys[q.key] = d; if (d && !q.repeat && (q.key === ' ' || q.key === 'Enter')) this.use(); if (/Arrow| |Enter/.test(q.key)) q.preventDefault(); }; addEventListener('keydown', key(true)); addEventListener('keyup', key(false));
  }
  use() { const v = this.v; if (!v || !v.you || !v.you.item || v.phase.k !== 'race') return; if (v.you.item === 'turbo') { this.turbo = this.c!.now() + 2300; own.turbo(); } else if (v.you.item === 'shield') own.bubble(); else own.throwIt(); buzz(30); v.you.item = ''; this.c!.send({ k: 'use' }); }
  shown() { return !this.menu && !!this.v && this.v.phase.k !== 'lobby' && this.busy(this.v); }
  cover() { const on = this.shown() && !!this.f; if (this.el) this.el.className = on ? 'on' : ''; return on; }
  running = false;
  loop() { if (this.running) return; this.running = true; this.last = performance.now(); const go = (t: number) => { const dt = Math.min(0.4, (t - this.last) / 1000); this.last = t; const k = this.v && this.v.phase.k; if (!this.v || k === 'lobby') { this.running = false; this.f = null; this.cover(); return; } requestAnimationFrame(go); if (k !== 'over' && k !== 'result') { try { this.tick(dt); } catch (e) { console.error(e); } } else this.cover(); }; requestAnimationFrame(go); }

  tick(dt: number) {
    const v = this.v!, f = this.f, c = course(v.course), now = this.c!.now(), ph = v.phase, m = this.me(); if (!f || !m || !('at' in ph)) { this.cover(); return; } const t = clockOf(v, now), racing = ph.k === 'race' || (ph.k === 'grid' && t >= 0);
    if (racing && !m.fin) {
      const K = this.keys, s: Stick = { x: this.stick.x + (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), y: this.stick.y + (K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0), brake: this.brake || !!K.Shift, turbo: this.turbo > now, snow: m.snow > now, help: m.help }, bend = (x: number) => Math.sign(x) * Math.min(1, Math.pow(Math.max(0, Math.abs(x) - 0.06) / 0.94, 1.35)); s.x = bend(s.x); s.y = bend(s.y); if (this.menu || !theWorld().ready) { s.x = s.y = 0; s.help = 2; }
      const n = Math.max(1, Math.ceil(dt / 0.017)), lap = Math.floor(Math.max(0, f.g - 1) / c.rings.length);
      for (let i = 0; i < n; i++) { const o = step(f, s, dt / n, t - dt + (dt * (i + 1)) / n, c, v.total); if (o.ring) { this.bits.burst(c.rings[(f.g - 1) % c.rings.length].p, 14, [[1, 0.7, 0.2], [1, 0.95, 0.7]], 0.5, 0.009, 0.6); if (f.g >= v.total) { this.report(true); } else if (f.g > 1 && Math.floor((f.g - 1) / c.rings.length) > lap) { own.lap(); const left = v.laps - Math.floor((f.g - 1) / c.rings.length); this.say(left === 1 ? 'Last lap!' : `Lap ${v.laps - left + 1}`, '#ffd05e'); } else own.ring(f.g); buzz(15); } if (o.hit) { own.bump(o.hit); buzz(Math.round(30 + o.hit * 60)); this.shake = Math.max(this.shake, o.hit * 0.7); this.bits.burst(f.p, 5, [[1, 0.8, 0.4]], 0.4, 0.006, 0.4); } if (o.back) this.say('Back to the last ring'); }
      if (v.settings.gifts && !v.you!.item && now - this.took > 1600) for (const g of c.gifts) if (Math.hypot(g[0] - f.p[0], g[1] - f.p[1], g[2] - f.p[2]) < 0.095) { this.took = now; this.c!.send({ k: 'gift' }); this.bits.burst(g, 16, [[1, 0.2, 0.2], [1, 0.8, 0.2]], 0.5, 0.009, 0.7); break; }
      if (ph.k === 'race') this.report(false);
    } else if (m.fin) step(f, { x: 0, y: 0, brake: false, turbo: false, snow: false, help: 2 }, dt, t, c, v.total);
    if (this.cover()) this.paint(dt, now, t);
  }
  report(end: boolean) { const n = performance.now(), v = this.v!, ph = v.phase; if (ph.k !== 'race' || (!end && n - this.sent < 125)) return; this.sent = n; const f = this.f!, r = (x: number) => Math.round(x * 1000) / 1000; this.c!.send({ k: 'fly', at: ph.at, f: [r(f.p[0]), r(f.p[1]), r(f.p[2]), r(f.yaw), r(f.pitch), r(f.roll)], g: f.g, d: r(f.d), t: Math.round(this.c!.now() - ph.at) }); }

  paint(dt: number, now: number, t: number) {
    const v = this.v!, f = this.f!, c = course(v.course), m = this.me()!, ph = v.phase as { k: string; at: number }, W = theWorld(), w = innerWidth, h = innerHeight, box = this.el!.querySelector('.pgl') as HTMLElement; if (W.cv.parentNode !== box) box.appendChild(W.cv);
    // a phone that can't keep up gets a slightly softer picture rather than a jerky one
    if (dt > 0.028) this.slow += dt; else this.slow = Math.max(0, this.slow - dt * 0.7); if (this.slow > 1.5 && this.crisp > 0.45) { this.crisp *= 0.8; this.slow = 0; }
    const d = Math.min(2, devicePixelRatio || 1), pw = Math.round(w * d * this.crisp), pH = Math.round(h * d * this.crisp); if (W.cv.width !== pw || W.cv.height !== pH) { W.cv.width = pw; W.cv.height = pH; } W.cv.style.width = w + 'px'; W.cv.style.height = h + 'px'; const H = this.hud.canvas; if (H.width !== Math.round(w * d) || H.height !== Math.round(h * d)) { H.width = Math.round(w * d); H.height = Math.round(h * d); }
    const mine: Spot = [f.p[0], f.p[1] + Math.sin(t * 3) * 0.003, f.p[2], f.yaw, f.pitch, f.roll], fl = v.players.map(p => { const s = p === m ? mine : this.tracks.at(p.rid, now); return s ? { rid: p.rid, f: flyer(v, p, s, now) } : null; }).filter((x): x is NonNullable<typeof x> => !!x), my = fl.filter(x => x.rid === m.rid)[0]; my.f.burn = this.turbo > now ? 1 : 0; this.bits.move(dt, fl);
    this.shake = Math.max(0, this.shake - dt * 2.2); const da = Math.atan2(Math.sin(f.yaw - this.yaw), Math.cos(f.yaw - this.yaw)); this.yaw += da * Math.min(1, dt * 7); this.pitch += (0.16 - f.vy * 0.28 - this.pitch) * Math.min(1, dt * 5); const sh = this.shake * 0.02, fov = (w > h ? 1.12 : 0.98) + (this.turbo > now ? 0.16 : 0);
    let cam = behind(f.p, this.yaw, this.pitch, 0.3, 0.085, t, fov, -f.roll * 0.22 + (Math.random() - 0.5) * sh);
    if (ph.k === 'intro') { // once round the course before the start
      const k = Math.min(1, (now - ph.at) / T.intro), e = k < 0.86 ? k / 0.86 : 1, o = c.on(c.len * e), a = c.on(c.len * e + 0.7); const tour = lookAt([o.p[0], o.p[1] + 0.14, o.p[2]], [a.p[0], a.p[1] + 0.02, a.p[2]], fov * 1.05), z = Math.max(0, (k - 0.86) / 0.14); cam = z > 0 ? { ...cam, p: [0, 1, 2].map(i => tour.p[i] + (cam.p[i] - tour.p[i]) * z) as V3, yaw: tour.yaw + Math.atan2(Math.sin(cam.yaw - tour.yaw), Math.cos(cam.yaw - tour.yaw)) * z, pitch: tour.pitch + (cam.pitch - tour.pitch) * z } : tour; }
    W.draw(cam, sceneOf(v, c, t, fl, f.g, this.bits, m.rid), f.p); this.over(v, m, fl, now, t, w, h, d, c.rings[f.g % c.rings.length].p, ph);
  }
  /** everything written on top of the picture */
  over(v: View, m: PubPlayer, fl: { rid: string; f: { p: V3 } }[], now: number, t: number, w: number, h: number, d: number, ring: V3, ph: { k: string; at: number }) {
    const g = this.hud, W = theWorld(), f = this.f!, c = course(v.course), text = (s: string, x: number, y: number, px: number, col = '#fff', al: CanvasTextAlign = 'center', face = "'Bungee', Impact, sans-serif", most = w - 24) => { g.font = `${px}px ${face}`; g.textAlign = al; g.lineWidth = Math.max(3, px * 0.16); g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,8,20,.75)'; g.strokeText(s, x, y, most); g.fillStyle = col; g.fillText(s, x, y, most); };
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const safe = this.safe();
    if (!W.ready) { g.fillStyle = '#17122a'; g.fillRect(0, 0, w, h); text(W.failed ? "This phone can't draw the room" : 'Setting the table…', w / 2, h / 2, 22); if (W.failed) text('The autopilot will fly for you. Watch the TV.', w / 2, h / 2 + 34, 15, '#cfc6e6', 'center', 'Nunito, sans-serif'); return; }
    for (const x of fl) { if (x.rid === m.rid) continue; const p = v.players.filter(q => q.rid === x.rid)[0], q = W.on([x.f.p[0], x.f.p[1] + 0.07, x.f.p[2]]); if (q.w < 0.15 || q.w > 5 || q.x < 0 || q.x > 1 || q.y < 0 || q.y > 1) continue; g.globalAlpha = Math.min(1, 1.6 - q.w * 0.3); text(p.name, q.x * w, q.y * h, Math.max(10, Math.min(18, 15 / Math.sqrt(q.w))), hue(v, p), 'center', 'Nunito, sans-serif'); g.globalAlpha = 1; }
    if (ph.k === 'race' || ph.k === 'grid') {
      const q = W.on(ring), out = q.w < 0.05 || q.x < 0.04 || q.x > 0.96 || q.y < 0.08 || q.y > 0.92; if (out && f.g < v.total) { let x = (q.x - 0.5) * (q.w < 0 ? -1 : 1), y = (q.y - 0.5) * (q.w < 0 ? -1 : 1); if (q.w < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; } const k = Math.max(Math.abs(x) / 0.4, Math.abs(y) / 0.3, 1e-3), X = w * (0.5 + x / k), Y = h * (0.5 + y / k), a = Math.atan2((y / k) * h, (x / k) * w); g.save(); g.translate(X, Y); g.rotate(a); const z = 1 + Math.sin(now / 130) * 0.1; g.scale(z, z); g.fillStyle = '#ffb21e'; g.strokeStyle = 'rgba(10,8,20,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(26, 0); g.lineTo(-14, -20); g.lineTo(-5, 0); g.lineTo(-14, 20); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      const y = safe + 44, place = m.fin ? m.place : 1 + v.players.filter(p => p !== m && (p.fin || p.d > f.d)).length, lap = Math.min(v.laps, 1 + Math.floor(Math.max(0, f.g - 1) / c.rings.length)); if (v.players.length > 1) { text(nth(place), 14, y, 40, place === 1 ? '#ffd05e' : '#fff', 'left'); text(`of ${v.players.length}`, 16, y + 20, 14, '#e6e0f5', 'left', 'Nunito, sans-serif'); }
      if (ph.k === 'race') { text(`Lap ${lap}/${v.laps}`, w / 2, safe + 30, 20); text(clock(Math.max(0, m.fin || now - ph.at)), w / 2, safe + 52, 16, '#e6e0f5', 'center', 'Nunito, sans-serif'); if (v.until) text(`${Math.max(0, Math.ceil((v.until - now) / 1000))} seconds left`, w / 2, safe + 76, 16, '#ffd05e', 'center', 'Nunito, sans-serif'); }
    }
    if (ph.k === 'intro') { text(c.name, w / 2, h * 0.2, Math.min(44, w * 0.1), '#ffd05e'); text(`${v.races > 1 ? `Race ${v.race + 1} of ${v.races}. ` : ''}${v.laps} lap${v.laps > 1 ? 's' : ''}`, w / 2, h * 0.2 + 32, 18, '#fff', 'center', 'Nunito, sans-serif'); text('Slide a thumb anywhere to steer', w / 2, h * 0.84, 20, '#fff', 'center', 'Nunito, sans-serif'); text(m.help === 2 ? 'Autopilot on: just join in' : 'Follow the gold rings', w / 2, h * 0.84 + 28, 20, '#ffd05e', 'center', 'Nunito, sans-serif'); }
    if (ph.k === 'grid') { const n = Math.ceil(-t); if (n > 0 && n <= 3) { const k = 1 - (-t - Math.floor(-t)); text(String(n), w / 2, h * 0.42, 110 + k * 30, ['#7de05a', '#ffb21e', '#ff5a4d'][n - 1]); } } if (ph.k === 'race' && t < 1) text('GO!', w / 2, h * 0.42, 110, '#7de05a');
    const a = (Date.now() - this.flash.at) / 1800; if (a < 1) { g.globalAlpha = Math.min(1, (1 - a) * 3); text(this.flash.t, w / 2, h * 0.3, Math.min(34, w * 0.085), this.flash.c); g.globalAlpha = 1; }
    if (m.snow > now) { const k = Math.min(1, (m.snow - now) / 900); g.fillStyle = `rgba(238,246,255,${0.82 * k})`; for (let i = 0; i < 26; i++) { const x = ((i * 137.5) % 100) / 100, y = ((i * 61.8) % 100) / 100, r = 16 + ((i * 37) % 44); g.beginPath(); g.arc(x * w, y * h + (1 - k) * 80, r * (0.6 + k * 0.5), 0, 7); g.fill(); } }
    if (this.turbo > now) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = Math.max(w, h) * (0.36 + Math.random() * 0.2); g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); g.lineTo(w / 2 + Math.cos(a) * r * 1.4, h / 2 + Math.sin(a) * r * 1.4); g.stroke(); } }
    const s = this.stick; if (s.id >= 0) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(s.x0, s.y0, 62, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(s.x0 + s.x * 62, s.y0 - s.y * 62, 24, 0, 7); g.fill(); }
    const it = ph.k === 'race' && v.you ? v.you.item : '', key = it + (ph.k === 'race' ? 1 : 0) + (f.lost > 5 ? 1 : 0); if (key !== this.item) { this.item = key; const b = this.el!.querySelector('.pitem') as HTMLElement; b.hidden = !it; if (it) b.innerHTML = `<i>${ITEMS[it].icon}</i>${ITEMS[it].name}`; (this.el!.querySelector('.pbrake') as HTMLElement).hidden = ph.k !== 'race'; (this.el!.querySelector('.pfix') as HTMLElement).hidden = f.lost <= 5 || ph.k !== 'race'; }
  }
  /** clear of the notch */
  safe() { return Math.max(0, (this.el!.querySelector('.pmenu') as HTMLElement).offsetTop - 10); }
}
