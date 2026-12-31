// Pudding Bowl on the TV: the lane from behind the pudding, with a camera that runs down after it. Draws only from the view everyone may see.
// Kept light for a TV's small chip: every picture is made once, and a few hundred plain shapes make up a frame.
import { dots, light, put } from '../party/light';
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { act as figure, badge } from '../party/cast';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { DRINKS, since, type PubPlayer, type View } from './engine';
import { HALF, HEAD, PIT, PR, R, RED, Roll, SPOTS, TALL, TINY, line, patch } from './lane';
import { marks, tally } from './score';
import { SOLO, TRICK, colour, verdict } from './phone';
import { sounds, tune, air } from './sound';
import { PH, PW, SCENE, backdrop, ball, lamp, pin, rnd, wall } from './scene';

const C = { panel: 'rgba(8,28,44,.9)', gold: '#ffd05e', snow: '#f4faff', dim: '#a9c3d4', ink: '#0b1c2b', red: '#d8232f', good: '#7de0a0' };
const DISP = "'Chango', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MID = 960;
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)), clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), soft = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
// the camera: always looking straight down the lane, HZ is where the lane would meet the sky
const HZ = 400, F = 1450, UP = 0.95, BACK = -3.3, NEAR = HEAD - 3.05;
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; c: string; r: number };

export class BowlTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; phoneFx = true; before: View | null = null; cam = NEAR; roll: Roll | null = null; rolled = ''; bits: Bit[] = []; heard = 0; aim = { x: 0, to: 0, s: 0 }; small: HTMLCanvasElement | null = null; toast = { at: 0, t: -1e9 };
  flakes = Array.from({ length: 60 }, (_, i) => ({ x: rnd(i, 1) * W, y: rnd(i, 2) * H, r: 1.4 + rnd(i, 3) * 3 }));
  /** on a phone with no TV: the middle of the picture while someone bowls, all of it for the scores */
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; if (me.busy) return null; return k === 'ready' || k === 'aim' || k === 'roll' || k === 'show' ? [450, 90, 1020, 790] : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; if (v.bar && v.bar.at !== this.toast.at) this.toast = { at: v.bar.at, t: i.now }; }
    const ph = v.phase, t = 'at' in ph ? i.now - ph.at : 0;
    switch (ph.k) {
      case 'lobby': g.drawImage(backdrop('_lane', 0.45), 0, 0, W, H); this.snow(g, i.dt); this.lobby(g, v, i); return;
      case 'intro': this.world(g, v, i.now, i.dt, NEAR + 0.2 - soft(t / 6000) * 1.2); this.title(g, 'Pudding Bowl', v.solo ? 'Every bowler for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, `${v.frames} frames, two puddings each. Leave no nutcracker standing.`, t); return;
      case 'board': case 'over': g.drawImage(backdrop('_lane', 0.62), 0, 0, W, H); this.snow(g, i.dt); this.table(g, v, t); return;
      default: this.play(g, v, i.now, t, i.dt);
    }
  }
  snow(g: G2, dt: number) { g.fillStyle = 'rgba(255,255,255,.75)'; const t = performance.now(); for (const f of this.flakes) { f.y += (20 + f.r * 26) * dt; f.x += Math.sin(t / 1500 + f.r * 9) * 14 * dt; if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; } g.fillRect(f.x, f.y, f.r * 1.7, f.r * 1.7); } }
  title(g: G2, big: string, over: string, under: string, t: number) {
    const a = ease(t / 500); g.globalAlpha = a; g.fillStyle = 'rgba(6,18,32,.62)'; g.fillRect(0, 250, W, 420); g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `800 48px ${TEXT}`; g.fillText(over, MID, 340, 1500); g.fillStyle = C.snow; fit(g, big, 1660, 150, 70); g.fillText(big, MID, 500 + (1 - a) * 40, 1700); g.font = `800 42px ${TEXT}`; wrap(g, under, MID, 600, 1500, 54, 2); g.globalAlpha = 1;
  }

  // ---------- the lane ----------
  /** where a spot on the lane, z above the ice, is on the screen; k is how many dots a metre is there */
  at(x: number, y: number, z = 0) { const d = Math.max(0.35, y - this.cam), k = F / d; return { x: MID + x * k, y: HZ + (UP - z) * k, k }; }
  strip(g: G2, l: number, r: number, y0: number, y1: number, fill: string | CanvasGradient, z = 0) { const a = this.at(l, y0, z), b = this.at(l, y1, z), c = this.at(r, y1, z), d = this.at(r, y0, z); g.fillStyle = fill; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.fill(); }
  /** everything but the words */
  world(g: G2, v: View, now: number, dt: number, cam: number, plain = true) {
    this.cam = cam; const c = v.go, ph = v.phase, near = cam + 0.75, far = PIT + 0.15;
    const rails = c ? c.rails : false, black = c && c.trick === 'ice' && ph.k !== 'show' ? patch(c.way) : null, sky = backdrop('_lane', 0);
    // while the camera stands still, so does the lane: a TV paints it once and puts the same picture down until it moves
    const same = [cam.toFixed(4), rails, black ? c!.way : '', (sky as any).late].join(); if (light.on && plain && same === this.same) {
      if (!this.lane || this.lane.width !== dots(W)) { this.lane = document.createElement('canvas'); this.lane.width = dots(W); this.lane.height = dots(H); this.laid = ''; }
      if (this.laid !== same) { this.laid = same; const q = this.lane.getContext('2d')!; q.setTransform(dots(W) / W, 0, 0, dots(H) / H, 0, 0); q.fillStyle = '#0d0813'; q.fillRect(0, 0, W, H); this.ground(q, cam, near, far, rails, black, sky); } g.drawImage(this.lane, 0, 0, W, H);
    } else this.ground(g, cam, near, far, rails, black, sky); this.same = plain ? same : '';
    this.actors(g, v, now, dt, cam);
  }
  same = ''; laid = ''; lane: HTMLCanvasElement | null = null; field: HTMLCanvasElement | null = null;
  /** the market, the snow and the lane, as seen from cam */
  ground(g: G2, cam: number, near: number, far: number, rails: boolean, black: ReturnType<typeof patch> | null, sky: HTMLCanvasElement) {
    // the market comes nearer as the camera runs in, but slowly, being so far away
    const z = 42 / (42 - (cam - BACK) * 0.9); g.drawImage(sky, MID - MID * z, HZ - (HZ + 152) * z, W * z, 864 * z);
    const wash = (g: G2) => { const snow = g.createLinearGradient(0, HZ + 60, 0, H); snow.addColorStop(0, 'rgba(44,74,92,0)'); snow.addColorStop(0.12, '#3b6076'); snow.addColorStop(0.5, '#6e97ab'); snow.addColorStop(1, '#8fb4c4'); g.fillStyle = snow; g.fillRect(0, HZ + 56, W, H - HZ - 56); };
    if (light.on) { const top = HZ + 56, w = dots(W), h = dots(H - top); if (!this.field || this.field.width !== w) { this.field = document.createElement('canvas'); this.field.width = w; this.field.height = h; const q = this.field.getContext('2d')!; q.scale(w / W, h / (H - top)); q.translate(0, -top); wash(q); } g.drawImage(this.field, 0, top, W, H - top); } else wash(g);
    for (let n = 6; n >= 0; n--) { const y = -1 + n * 2.6; if (y < cam + 1) continue; const p = this.at(1.45, y), h = p.k * 1.15, w = h * 0.545; for (const s of [-1, 1]) g.drawImage(lamp(), MID + s * (p.x - MID) - w / 2, p.y - h, w, h); }
    this.strip(g, -HALF - 0.3, HALF + 0.3, near, far, '#d9ecf4'); this.strip(g, -HALF - 0.24, HALF + 0.24, near, far, '#081520');
    const ice = g.createLinearGradient(0, this.at(0, far).y, 0, H); ice.addColorStop(0, '#cfeaf6'); ice.addColorStop(0.35, '#a5d2e6'); ice.addColorStop(1, '#79b4cf'); this.strip(g, -HALF, HALF, near, far, ice);
    g.strokeStyle = 'rgba(255,255,255,.35)'; for (let n = -3; n <= 3; n++) { const a = this.at(n * 0.15, near), b = this.at(n * 0.15, far); g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    for (let y = Math.ceil(near); y < HEAD - 1; y += 1) this.strip(g, -HALF, HALF, y, y + 0.05, 'rgba(255,255,255,.28)'); if (near < 0.05) this.strip(g, -HALF, HALF, 0, 0.09, C.red);
    for (let n = -2; n <= 2; n++) { const y = 3.4 - Math.abs(n) * 0.3; if (y < near) continue; const a = this.at(n * 0.17 - 0.035, y), b = this.at(n * 0.17, y + 0.5), d = this.at(n * 0.17 + 0.035, y); g.fillStyle = 'rgba(200,40,50,.75)'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(d.x, d.y); g.fill(); }
    // the lamps, in the ice
    g.fillStyle = 'rgba(255,214,130,.13)'; for (let n = 1; n < 6; n++) { const y = -1 + n * 2.6; if (y > near + 0.4) for (const s of [-1, 1]) this.strip(g, s * 0.36 - 0.06, s * 0.36 + 0.06, y - 0.4, y + 0.5, g.fillStyle as string); }
    if (black) { const q = black, a = this.at(q.x, q.y), e = (this.at(0, q.y - q.b).y - this.at(0, q.y + q.b).y) / 2; if (q.y - q.b > near) { g.fillStyle = 'rgba(12,30,56,.75)'; g.beginPath(); g.ellipse(a.x, a.y, q.a * a.k, Math.min(200, e), 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.stroke(); } }
    { const p = this.at(0, PIT + 0.12), w = 1.75 * p.k; g.drawImage(wall(), p.x - w / 2, p.y - w * 0.38, w, w * 0.417); }
    if (rails) for (const s of [-1, 1]) for (let y = Math.max(-0.3, Math.floor(near / 0.5) * 0.5), n = Math.round(y * 2); y < HEAD - 0.2; y += 0.5, n++) { const a = Math.max(y, near); if (y + 0.5 <= near) continue; const p = this.at(s * HALF, a), q = this.at(s * HALF, y + 0.5), p2 = this.at(s * HALF, a, 0.13), q2 = this.at(s * HALF, y + 0.5, 0.13); g.fillStyle = n % 2 ? '#fff4ee' : C.red; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.lineTo(q2.x, q2.y); g.lineTo(p2.x, p2.y); g.fill(); }
  }
  /** whatever moves on it: nutcrackers and pudding, furthest first */
  actors(g: G2, v: View, now: number, dt: number, cam: number) {
    const c = v.go, ph = v.phase;
    const r = this.roll, things: { y: number; f: () => void }[] = [], drop = ph.k === 'ready' ? now - ph.at : 9e9;
    if (r && c && (ph.k === 'roll' || ph.k === 'show')) for (const p of r.pins) { if (!p.gone) things.push({ y: p.y, f: () => this.soldier(g, p.i, p.x, p.y, p.fall, p.dx, p.dy, 0) }); }
    else (c ? c.pins : SPOTS.map((_, n) => n)).forEach(n => { const [x, y] = SPOTS[n], a = clamp((drop - n * 45) / 420); if (a > 0) things.push({ y, f: () => this.soldier(g, n, x, y, 0, 0, 1, a < 1 ? (1 - a * a) * 0.9 : 0) }); });
    if (c && (ph.k === 'aim' || (ph.k === 'ready' && cam < 0) || (r && ph.k === 'roll' && !r.out))) {
      const tiny = c.trick === 'sprout', rad = tiny ? TINY : R, sw = c.tipsy && ph.k === 'aim' ? Math.sin((now / 1000) * 1.9) * 0.018 * c.tipsy : 0, on = r && ph.k === 'roll', x = on ? r!.x : this.aim.x + sw, y = on ? r!.y : 0, zz = on ? (r!.gutter ? -0.07 : r!.z) : 0;
      things.push({ y: y - 0.001, f: () => { const s = this.at(x, y, r && r.gutter ? -0.07 : 0), p = this.at(x, y, zz + rad), q = rad * p.k; g.fillStyle = `rgba(4,20,36,${0.42 / (1 + zz * 4)})`; g.beginPath(); g.ellipse(s.x + q * 0.12, s.y, q * 1.05, q * 0.3, 0, 0, 7); g.fill(); g.globalAlpha = 0.16; g.drawImage(ball(0, tiny), s.x - q, s.y - q * 0.1, q * 2, q * 1.5); g.globalAlpha = 1; g.drawImage(ball(y / rad, tiny), p.x - q, p.y - q, q * 2, q * 2); } });
    }
    things.sort((a, b) => b.y - a.y).forEach(q => q.f());
    if (c && c.trick === 'gust' && ph.k !== 'show') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.lineCap = 'round'; for (let n = 0; n < 14; n++) { const u = ((now / 900 + rnd(n)) % 1) * 1.4 - 0.2, x = MID + (u - 0.5) * c.way * 1500, y = 440 + rnd(n, 2) * 420; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + c.way * 60, y - 16, x + c.way * 130, y); g.stroke(); } }
    for (let n = this.bits.length - 1; n >= 0; n--) { const b = this.bits[n]; b.t -= dt; if (b.t <= 0) { this.bits.splice(n, 1); continue; } b.vz -= 5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.3; } if (b.y < cam + 0.5) continue; const p = this.at(b.x, b.y, b.z), s = b.r * p.k; g.globalAlpha = clamp(b.t * 2); g.fillStyle = b.c; g.fillRect(p.x - s / 2, p.y - s / 2, s, s); } g.globalAlpha = 1;
  }
  /** a nutcracker somewhere between upright and flat on the ice, pointing the way he fell */
  soldier(g: G2, i: number, x: number, y: number, fall: number, dx: number, dy: number, up: number) {
    const a = fall * Math.PI / 2, s = Math.sin(a), lift = up + PR * s * 0.8, f = this.at(x, y, lift), h = this.at(x + dx * TALL * s, y + dy * TALL * s, lift + TALL * Math.cos(a)); if (y < this.cam + 0.45) return;
    const vx = h.x - f.x, vy = h.y - f.y, len = Math.max(0.42 * TALL * f.k, Math.hypot(vx, vy)), w = (TALL * f.k * PW) / PH; const g0 = this.at(x + dx * TALL * s * 0.5, y, 0); g.fillStyle = 'rgba(4,20,36,.3)'; g.beginPath(); g.ellipse(g0.x, g0.y, w * (0.5 + s * 0.6), w * 0.17, 0, 0, 7); g.fill();
    g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(vx, -vy)); put(g, pin(i), -w / 2, -len, w, len); g.restore();
  }
  burst(x: number, y: number, z: number, n: number, cs: string[], v = 1.6) { for (let i = 0; i < n && this.bits.length < 90; i++) this.bits.push({ x, y, z, vx: (Math.random() - 0.5) * v * 1.6, vy: (Math.random() - 0.4) * v, vz: Math.random() * v * 1.3, t: 0.5 + Math.random() * 0.9, c: cs[i % cs.length], r: 0.012 + Math.random() * 0.02 }); }

  // ---------- somebody's go ----------
  play(g: G2, v: View, now: number, t: number, dt: number) {
    const c = v.go!, ph = v.phase, id = `${c.who}/${c.frame}/${c.ball}`; let cam = BACK;
    if ((ph.k === 'roll' || ph.k === 'show') && c.th) {
      if (this.rolled !== id) { this.rolled = id; this.roll = new Roll(c.th, c.pins); this.heard = 0; }
      const r = this.roll!; if (ph.k === 'roll') r.to(since(ph, now)); else r.end();
      if (r.bumps.length > this.heard && ph.k === 'roll') for (const b of r.bumps.slice(this.heard)) { if (b.k === 'ball') this.burst(b.x, b.y, 0.2, 9, ['#fff', '#fff', C.gold, '#ff6f62']); else if (b.k === 'pin') this.burst(b.x, b.y, 0.15, 3, ['#fff', C.gold]); else if (b.k !== 'ice') this.burst(b.x, b.y, 0.02, 10, ['#fff', '#cfeaf6'], 1); } this.heard = r.bumps.length;
      cam = Math.max(BACK, Math.min(NEAR, r.y - 3.4));
    } else {
      this.rolled = ''; this.roll = null; const a = c.aim || { x: 0, to: 0, s: 0 }, e = Math.min(1, dt * 9); if (ph.k === 'ready') this.aim = { x: 0, to: 0, s: 0 }; this.aim = { x: this.aim.x + (a.x - this.aim.x) * e, to: this.aim.to + (a.to - this.aim.to) * e, s: this.aim.s + (a.s - this.aim.s) * e };
      cam = ph.k === 'ready' ? NEAR + (BACK - NEAR) * soft((t - 1100) / 1500 * (2800 / Math.max(1, v.until - ph.at))) : c.ball ? NEAR + (BACK - NEAR) * soft(t / 800) : BACK;
    }
    // too much sherry: the lane is painted small and stretched, which blurs it and is less work, not more; then once again, beside itself
    const n = ph.k === 'show' ? 0 : c.tipsy; if (n) {
      const k = 1 / (3 + n * 1.9), s = (this.small = this.small || document.createElement('canvas')), w = Math.round(W * k), h = Math.round(H * k); if (s.width !== w) { s.width = w; s.height = h; } const o = s.getContext('2d')!; o.setTransform(k, 0, 0, k, 0, 0); this.world(o, v, now, dt, cam, false);
      const q = now / 1000, dx = Math.sin(q * 1.3) * 9 * n, dy = Math.cos(q * 0.9) * 4 * n, big = 1 + 0.012 * n; g.imageSmoothingEnabled = true; g.drawImage(s, MID - MID * big - dx, (H - H * big) / 2 - dy, W * big, H * big); g.globalAlpha = 0.45; g.drawImage(s, MID - MID * big + dx, (H - H * big) / 2 + dy, W * big, H * big); g.globalAlpha = 1;
    } else this.world(g, v, now, dt, cam);
    if (ph.k === 'aim' && c.aim) { // the way it is pointing
      this.cam = cam; g.setLineDash([22, 20]); g.lineDashOffset = -now / 30; g.strokeStyle = 'rgba(255,208,94,.95)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); line({ ...this.aim, p: 0.7, rails: c.rails }).forEach(([x, y], i) => { const p = this.at(x, y); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke(); g.setLineDash([]);
    }
    this.hud(g, v, now, t);
  }
  hud(g: G2, v: View, now: number, t: number) {
    const c = v.go!, ph = v.phase, me = v.players.find(p => p.rid === c.who)!, col = colour(v, me), bit = (s: string, y: number, size: number, fill: string, a = 1) => { g.globalAlpha = a; g.textAlign = 'center'; fit(g, s, 960, size, 30); g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = C.ink; g.strokeText(s, MID, y); g.fillStyle = fill; g.fillText(s, MID, y); g.globalAlpha = 1; };
    const say = (a: string, b = '', y = 150) => { g.textAlign = 'center'; const w = 940; g.fillStyle = C.panel; rr(g, MID - w / 2, y - 48, w, b ? 122 : 74, 24); g.fill(); g.fillStyle = C.snow; fit(g, a, w - 60, 44, 24); g.fillText(a, MID, y + 6); if (b) { g.fillStyle = C.gold; g.font = `800 30px ${TEXT}`; g.fillText(b, MID, y + 54, w - 50); } };
    if (ph.k === 'ready') {
      const k = c.trick ? TRICK[c.trick] : null, by = v.players.find(p => p.rid === c.by), last = c.frame === v.frames - 1;
      if (k) say(`${k.icon} ${k.name} for ${me.name}!`, `With love from ${by ? by.name : 'somebody'}`); else say(`${me.name} is up`, last ? 'The last frame' : `Frame ${c.frame + 1} of ${v.frames}`);
    } else if (ph.k === 'aim') say(c.pins.length < 10 ? `${me.name} has ${c.pins.length} to clear` : `${me.name} is lining up`, c.tipsy ? ['', 'A little merry', 'Merry', 'Very merry', 'Seeing double', 'Which lane is it?'][c.tipsy] : c.steady ? 'A steady hand, thanks to a soft drink' : c.trick ? `${TRICK[c.trick].icon} ${TRICK[c.trick].name}` : '');
    else if (ph.k === 'roll' && c.th) { const over = c.th.p > RED; if (over && now - ph.at < 1700 / ph.rate) bit('It slipped!', 230, 96, '#ff8a7a'); this.power(g, c.th.p); if (c.elf) say('An elf gives it a push'); }
    else if (ph.k === 'show') { const s = verdict(v), top = c.down.length === c.pins.length, a = ease(t / 260), wob = top ? 1 + Math.sin(t / 90) * 0.03 : 1; g.save(); g.translate(MID, 270); g.scale((1.7 - a * 0.7) * wob, (1.7 - a * 0.7) * wob); g.translate(-MID, -270); bit(s, 300, top ? 190 : 110, top ? C.gold : c.down.length ? C.snow : '#ff8a7a', a); g.restore(); if (top && t < 1200 && this.bits.length < 60) this.burst((Math.random() - 0.5) * 1.6, HEAD - 0.6, 1.0, 3, [C.gold, C.red, '#fff', C.good, '#7fd4ff'], 1.4); }
    // whoever is up, standing by the lane
    const mood = ph.k === 'show' ? (c.down.length === c.pins.length || c.down.length >= 8 ? 'happy' : c.down.length < 3 ? 'sad' : 'idle') : ph.k === 'aim' ? 'think' : 'idle'; figure(g, me.icon, col, mood, 250, 876, 400, now, 1, c.trick === ''); if (me.drink) { g.fillStyle = '#fff'; g.font = '78px sans-serif'; g.textAlign = 'center'; g.fillText(DRINKS.find(d => d.id === me.drink)!.icon, 420, 856); }
    // which are still standing, as bowlers draw it
    g.fillStyle = C.panel; rr(g, 1588, 170, 300, 268, 26); g.fill(); const left = ph.k === 'show' ? c.pins.filter(i => !c.down.includes(i)) : c.pins; SPOTS.forEach(([x, y], i) => { const on = left.includes(i); g.fillStyle = on ? C.snow : '#24465a'; g.beginPath(); g.arc(1738 + x * 205, 396 - (y - HEAD) * 218, on ? 25 : 14, 0, 7); g.fill(); if (on) { g.strokeStyle = C.red; g.lineWidth = 6; g.stroke(); } });
    if (ph.k === 'aim') { const s = Math.max(0, v.until - now) / 1000; if (s < 15) { g.textAlign = 'center'; g.fillStyle = s < 6 ? '#ff8a7a' : C.gold; g.font = `80px ${DISP}`; g.fillText(String(Math.ceil(s)), 1738, 540); } }
    this.pills(g, v);
    // along the bottom: this scorecard, and everybody else
    g.fillStyle = C.panel; rr(g, 20, 880, W - 40, 150, 28); g.fill(); badge(g, me.icon, col, 96, 962, 48); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `38px ${DISP}`; g.fillText(me.name, 162, 946, 240); g.fillStyle = C.gold; g.font = `800 30px ${TEXT}`; g.fillText(ph.k === 'roll' ? '…' : `${me.score}`, 162, 992); this.cells(g, v, me, 410, 891, 640, 128);
    const ps = v.players.filter(p => p !== me), cw = Math.min(124, 810 / Math.max(1, ps.length)); ps.forEach((p, i) => { const x = 1480 + (i - (ps.length - 1) / 2) * cw, R2 = Math.min(36, cw / 2 - 6); g.globalAlpha = p.online ? 1 : 0.4; badge(g, p.icon, colour(v, p), x, 930, R2); g.globalAlpha = 1; g.textAlign = 'center'; g.fillStyle = p.rid === v.next ? C.gold : C.snow; g.font = `800 25px ${TEXT}`; g.fillText(brief(g, p.name, cw - 8), x, 989, cw - 8); g.fillStyle = p.rid === v.next ? C.gold : C.dim; g.fillText(p.rid === v.next ? 'Next up' : String(p.score), x, 1018, cw - 6); if (p.drink) { g.font = '30px sans-serif'; g.fillText(DRINKS.find(d => d.id === p.drink)!.icon, x + R2, 958); } });
    const o = v.bar, w = o && v.players.find(p => p.rid === o.who); if (o && w && now - this.toast.t < 4200) { const d = DRINKS.find(x => x.id === o.d)!, a = Math.min(ease((now - this.toast.t) / 300), clamp((4200 - (now - this.toast.t)) / 400)); g.globalAlpha = a; g.fillStyle = C.red; rr(g, 1290, 804, 600, 62, 31); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 30px ${TEXT}`; g.fillText(`${d.icon} ${w.name}: ${d.name.toLowerCase()}, please!`, 1590, 845, 560); g.globalAlpha = 1; }
  }
  power(g: G2, p: number) { const x = 1588, y = 470, w = 300; g.fillStyle = C.panel; rr(g, x, y, w, 100, 24); g.fill(); g.fillStyle = '#24465a'; g.fillRect(x + 24, y + 54, w - 48, 24); g.fillStyle = p > RED ? '#ff5a4a' : C.good; g.fillRect(x + 24, y + 54, (w - 48) * p, 24); g.fillStyle = C.red; g.fillRect(x + 22 + (w - 48) * RED, y + 46, 5, 40); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 28px ${TEXT}`; g.fillText(`Power ${Math.round(p * 100)}%`, x + w / 2, y + 38); }
  pills(g: G2, v: View) { v.sides.forEach((s, n) => { const x = n ? W - 344 : 24; g.fillStyle = SOLO[n]; rr(g, x, 18, 320, 92, 30); g.fill(); g.fillStyle = C.ink; g.textAlign = 'left'; g.font = `800 30px ${TEXT}`; g.fillText(s.name, x + 24, s.each > 1 ? 58 : 74, 150); if (s.each > 1) { g.font = `800 25px ${TEXT}`; g.fillText(`each pin x${+s.each.toFixed(2)}`, x + 24, 88); } g.textAlign = 'right'; g.font = `60px ${DISP}`; g.fillText(v.phase.k === 'roll' ? '…' : String(s.score), x + 298, 86, 150); }); }
  /** a scorecard: what each pudding took, and the running total once it is sure */
  cells(g: G2, v: View, p: PubPlayer, x: number, y: number, w: number, h: number) {
    const cw = w / v.frames, t = tally(p.frames, v.frames), live = v.phase.k === 'roll' && v.go!.who === p.rid; let sum = 0;
    for (let i = 0; i < v.frames; i++) { const f = p.frames[i], now = v.go && v.go.who === p.rid && v.go.frame === i; g.fillStyle = now ? '#2d5c76' : '#163449'; rr(g, x + i * cw + 3, y, cw - 6, h, 12); g.fill(); g.textAlign = 'center'; if (!f || !f.length) { g.fillStyle = now ? '#a9d3e8' : '#4f7a92'; g.font = `800 ${Math.min(h * 0.34, 40)}px ${TEXT}`; g.fillText(String(i + 1), x + (i + 0.5) * cw, y + h * 0.62); continue; } sum += t[i].pts; const m = marks(f).join(' '); g.fillStyle = /[X/]/.test(m) ? C.gold : C.snow; g.font = `800 ${Math.min(h * 0.34, 44)}px ${TEXT}`; g.fillText(m, x + (i + 0.5) * cw, y + h * 0.4, cw - 12); if (t[i].sure && !live) { g.fillStyle = C.snow; g.font = `${Math.min(h * 0.36, 44)}px ${DISP}`; g.fillText(String(sum), x + (i + 0.5) * cw, y + h * 0.84, cw - 12); } }
  }

  // ---------- everyone's scorecards ----------
  table(g: G2, v: View, t: number) {
    const over = v.phase.k === 'over', l = v.players.slice().sort((a, b) => b.score - a.score), tops = l.filter(p => p.score === l[0].score), stars = tops.map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), scaled = v.sides.some(s => s.each > 1);
    const head = !over ? `After frame ${v.players[0].frames.length}` : v.solo ? (v.players.length < 2 ? `${l[0].score} pins!` : `${stars} ${tops.length > 1 ? 'win' : 'wins'}!`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`;
    g.textAlign = 'center'; g.fillStyle = !over || v.solo || win.length > 1 ? C.gold : SOLO[v.sides.indexOf(win[0])]; g.shadowColor = 'rgba(0,10,20,.8)'; g.shadowBlur = 20; fit(g, head, 1500, over ? 120 : 84, 50); g.fillText(head, MID, 150, 1700); g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(v.solo ? (over ? 'The pudding is all yours' : `${stars} ${tops.length > 1 ? 'are' : 'is'} in front`) : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}${over ? `. Star bowler: ${stars}!` : ''}`, MID, 214, 1700); g.shadowBlur = 0;
    const x = 110, w = W - 220, rh = Math.min(112, 660 / l.length), y0 = 250; g.fillStyle = C.panel; rr(g, x - 24, y0, w + 48, rh * l.length + 28, 28); g.fill();
    l.forEach((p, i) => { const a = ease((t - i * 90) / 400), y = y0 + 14 + rh * i, m = y + rh / 2; g.globalAlpha = a; badge(g, p.icon, colour(v, p), x + 46, m + 4, Math.min(40, rh / 2 - 7)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; g.fillText(p.name + (p.drink ? ' ' + DRINKS.find(d => d.id === p.drink)!.icon : ''), x + 104, m + 12, 260); this.cells(g, v, p, x + 380, y + 5, 1050, rh - 10); g.textAlign = 'right'; g.fillStyle = C.gold; g.font = `${Math.min(56, rh * 0.62)}px ${DISP}`; g.fillText(String(scaled ? p.pts : p.score), x + w - 8, m + 18, 150); if (scaled && p.pts !== p.score) { g.fillStyle = C.dim; g.font = `800 24px ${TEXT}`; g.fillText(`${p.score} pins x${+v.sides.find(s => s.id === p.side)!.each.toFixed(2)}`, x + w - 8, y + rh - 6); } g.globalAlpha = 1; });
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658, m = v.settings.teams; g.textAlign = 'center'; g.shadowColor = 'rgba(0,10,20,.8)'; g.shadowBlur = 22; g.fillStyle = C.gold; g.font = `112px ${DISP}`; g.fillText('Pudding Bowl', 622, 160, 1140); g.font = `800 38px ${TEXT}`; g.fillStyle = C.snow; g.fillText('Ten nutcrackers. One pudding. No mercy.', 622, 232, 1130); g.shadowBlur = 0;
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Free for all' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1010, 1140); } }
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `82px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = C.panel; rr(g, x, 280, w, 670, 26); g.fill(); g.fillStyle = c; rr(g, x + 12, 292, w - 24, 88, 18); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `42px ${DISP}`; g.fillText(head, x + w / 2, 351, w - 50); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 480); }
    const rows = Math.ceil(8 / cols), rh = Math.min(120, 540 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 400 + (k % rows) * rh, R2 = Math.min(42, rh / 2 - 4); badge(g, p.icon, colour(v, p), px + R2, y + rh / 2, R2); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R2 * 2 + 18, y + rh / 2 + 11, w / cols - (p.bot && p.rails ? 350 : p.bot || p.rails ? 276 : 160)); const tag = [p.bot ? 'computer' : '', p.rails ? 'rails' : ''].filter(Boolean).join(', '); if (tag) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText(tag, px + w / cols - 46, y + rh / 2 + 9); } });
  }
}
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; return s; }
