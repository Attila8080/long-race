// The game as anyone sees it: a camera on a world with everybody in it. The TV draws it from the game itself; phones with no TV, and a TV that is only
// watching, draw it from what they have been told, a moment behind for the others so that they move smoothly.
import { rr, type G2 } from '../party/stage';
import { figure } from '../party/cast';
import { oval as E, path as P, round as B, shade } from '../party/brush';
import { low } from '../party/light';
import { ART, LOOKS, POWER_WORDS, U, ahead, backdrop, foeArt, ground, hatArt, jumperArt, label, light, mothArt, stand, tidy } from './art';
import { ROWS, WORLDS, cell, foeAt, liftAt, present, POWERS, type Power, type World } from './world';
import { ballAt, bossAt, full, live, now as nowIn, type Ball, type Live } from './sim';
import { clockAt, pack, type Ev, type PubPlayer, type Snap, type State, type View } from './engine';

export const HUES = ['#ff5a5f', '#35b8f0', '#ffc02e', '#5fd06a', '#c77dff', '#ff8f3a', '#ff7ac0', '#2fd3c0'], SIDE = ['#ff4f55', '#3fbf5f'];
export const hueOf = (v: View, p: { rid: string; team: number }) => (v.teams ? SIDE[p.team] : HUES[v.players.map(q => q.rid).indexOf(p.rid) % HUES.length]);
export interface Pose { x: number; y: number; vx: number; vy: number; f: number; g: boolean; bub: boolean; fin: boolean; slam: boolean; pw: Power | ''; inv: number; tw: number }
const PW: (Power | '')[] = ['', 'deer', 'robin', 'snow', 'pud'];
export const unpack = (a: number[]): Pose => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], f: a[4], g: !!(a[5] & 1), bub: !!(a[5] & 2), fin: !!(a[5] & 4), slam: !!(a[5] & 8), pw: PW[a[5] >> 4] || '', inv: a[6], tw: a[7] });
export interface Scene { L: World; V: Live; t: number; poses: Record<string, Pose>; cam: number; evs: Ev[] }

/** what this screen has been told about a game somebody else is running */
export class Told {
  V: Live = live(); stop = -1; private snaps: { t: number; p: number[][] }[] = []; private order: string[] = []; cam = -1; evs: Ev[] = []; private n = 0; /** things done on this phone that the host may not have heard of yet */ mine: Record<string, number> = {}; begin = 0;
  hear(v: View) {
    if (v.phase.k === 'lobby') { this.stop = -1; return; } this.order = v.players.map(p => p.rid);
    if (v.stop !== this.stop || v.phase.k === 'intro') { if (v.stop !== this.stop) { this.evs = []; this.n = 0; } this.stop = v.stop; this.V = live(); this.snaps = []; this.cam = -1; this.mine = {}; }
    if (v.w) { const b = this.V.balls, t = clockAt(v.begin, Date.now()), old = this.V; this.V = { ...v.w, taken: { ...v.w.taken }, open: { ...v.w.open }, item: { ...v.w.item }, dead: { ...v.w.dead }, balls: b }; void t;
      const q = performance.now(); for (const k of Object.keys(this.mine)) { if (q - this.mine[k] > 1500) { delete this.mine[k]; continue; } const i = +k.slice(1); if (k[0] === 't') this.V.taken[i] = 1; else if (k[0] === 'o' && this.V.open[i] === undefined) this.V.open[i] = old.open[i]; else if (k[0] === 'd' && this.V.dead[i] === undefined) this.V.dead[i] = old.dead[i]; else if (k[0] === 'i') delete this.V.item[i]; } }
    if (v.b && !this.snaps.length) this.snaps = [{ t: -1, p: this.order.map(r => v.b![r]) }];
  }
  snap(d: Snap) {
    if (d.a !== this.stop || !Array.isArray(d.p)) return; const l = this.snaps, t = d.t / 1000; if (l.length && l[l.length - 1].t >= t) return; l.push({ t, p: d.p as number[][] }); if (l.length > 6) l.shift(); this.cam = d.c; const V = this.V;
    if (d.o && d.o.length) V.boss = { t: d.o[0], hp: d.o[1], most: d.o[2], hit: d.o[3] };
    for (const e of d.e) { if (e.n <= this.n) continue; this.n = e.n; this.evs.push(e); if (this.evs.length > 40) this.evs.shift(); switch (e.k) {
      case 'take': V.taken[e.i] = 1; break; case 'open': { const c = cell(this.L, e.i % this.L.w, Math.floor(e.i / this.L.w)); if (V.open[e.i] === undefined) V.open[e.i] = t; if (present(c) && c !== 'B') V.item[e.i] = 1; break; } case 'got': delete V.item[e.i]; V.open[e.i] = t; break; case 'full': delete V.open[e.i]; break;
      case 'bop': if (V.dead[e.i] === undefined) V.dead[e.i] = t; break; case 'splat': V.balls = V.balls.filter(b => b.n !== e.i); break;
      case 'throw': { const p = d.p[this.order.indexOf(e.r)]; V.balls.push({ n: e.i, x: e.x, y: e.y - 0.65, d: p ? +p[4] : 1, t, by: e.r }); break; } } }
  }
  get L() { return this.world; } world: World = WORLDS[0];
  /** where somebody was a moment ago */
  at(rid: string, t: number): Pose | null {
    const i = this.order.indexOf(rid), l = this.snaps; if (i < 0 || !l.length) return null; const q = t - 0.17; let a = l[0], b = l[0]; for (const s of l) { if (s.t <= q) a = s; b = s; if (s.t > q) break; } const p = a.p[i], z = b.p[i]; if (!p || !z) return null; const o = unpack(p);
    if (b === a || b.t <= a.t) { const d = Math.min(0.25, Math.max(0, q - a.t)); if (a.t > 0 && !o.bub) { o.x += o.vx * d; if (!o.g) o.y += o.vy * d; } return o; } const k = Math.max(0, Math.min(1, (q - a.t) / (b.t - a.t))); if (Math.abs(z[0] - p[0]) > 7) return k < 0.5 ? o : unpack(z);
    const u = unpack(k < 0.5 ? p : z); u.x = p[0] + (z[0] - p[0]) * k; u.y = p[1] + (z[1] - p[1]) * k; u.vx = p[2] + (z[2] - p[2]) * k; u.vy = p[3] + (z[3] - p[3]) * k; return u;
  }
  scene(v: View, now: number): Scene {
    this.world = WORLDS[v.world]; const t = v.begin && now >= v.begin && v.phase.k !== 'intro' ? clockAt(v.begin, now) : 0, poses: Record<string, Pose> = {}; for (const p of v.players) { const a = this.at(p.rid, t) || (v.b && v.b[p.rid] ? unpack(v.b[p.rid]) : null); if (a) poses[p.rid] = a; }
    this.V.balls = this.V.balls.filter(b => t - b.t < 1.6); return { L: this.world, V: this.V, t: v.phase.k === 'play' ? t : v.phase.k === 'intro' ? 0 : this.snaps.length ? this.snaps[this.snaps.length - 1].t : 0, poses, cam: this.cam, evs: this.evs };
  }
}
/** the scene of a game this page is running */
export function sceneOf(s: State, v: View): Scene { const poses: Record<string, Pose> = {}; for (const p of v.players) { const q = s.players[p.rid]; if (q) poses[p.rid] = unpack(pack(q.b)); } return { L: WORLDS[v.world], V: s.w, t: s.phase.k === 'intro' ? 0 : s.done / 1000, poses, cam: s.cam, evs: s.evs }; }

// ---------- bits of wool in the air, and words that float up ----------
interface Bit { x: number; y: number; vx: number; vy: number; c: string; at: number; life: number; r: number }
export class Bits {
  l: Bit[] = []; words: { t: string; c: string; x: number; y: number; at: number }[] = []; private n = 0; shake = 0;
  burst(x: number, y: number, n: number, cs: string[], v = 6, r = 9, life = 0.7) { if (light.on) n = Math.ceil(n * 0.6); for (let i = 0; i < n && this.l.length < (light.on ? 70 : 160); i++) { const a = Math.random() * 6.28, q = v * (0.4 + Math.random() * 0.7); this.l.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.5, c: cs[i % cs.length], at: 0, life: life * (0.6 + Math.random() * 0.6), r: r * (0.6 + Math.random() * 0.7) }); } }
  say(t: string, c: string, x: number, y: number) { this.words.push({ t, c, x, y, at: 0 }); if (this.words.length > 10) this.words.shift(); }
  /** things that have happened since last time. Returns the new ones, for the ears */
  hear(evs: Ev[], L: World, name: (r: string) => string, hue: (r: string) => string): Ev[] {
    const top = evs.length ? evs[evs.length - 1].n : 0; if (top < this.n) this.n = 0; if (!this.n && top > 6) this.n = top - 1; const fresh = evs.filter(e => e.n > this.n); this.n = top; const k = LOOKS[L.id];
    for (const e of fresh) { const X = (e.i % L.w) + 0.5, Y = Math.floor(e.i / L.w) + 0.5; switch (e.k) {
      case 'take': { const c = cell(L, e.i % L.w, Math.floor(e.i / L.w)); if (c === 'P') { this.burst(X, Y, 18, ['#ffd24f', '#fff6cf', '#f6a91c'], 8, 11); this.say('+100', '#ffd24f', X, Y); } else this.burst(X, Y, 5, k.wool, 4, 7, 0.45); break; }
      case 'open': { const c = cell(L, e.i % L.w, Math.floor(e.i / L.w)); if (c === 'X') this.burst(X, Y, 14, [k.trim, k.knit, shade(k.trim, -0.3)], 8, 14); else { this.burst(X, Y - 0.6, 10, k.wool, 7, 9); if (c === 'B') this.say('+50', '#fff3e2', X, Y - 1); } break; }
      case 'got': { const p = POWERS[cell(L, e.i % L.w, Math.floor(e.i / L.w))]; if (p) this.say(POWER_WORDS[p][0], hue(e.r), X, Y - 1.6); this.burst(X, Y - 1, 12, ['#fff', hue(e.r)], 6, 9); break; }
      case 'bop': { const f = L.foes[e.i]; this.burst(e.x, e.y, 12, f && f.k === 'moth' ? ['#c9b1e6', '#ffe08a'] : f && f.k === 'sprout' ? ['#74c04a', '#d5f5a4'] : ['#8fe0c8', '#ffe08a', '#fff'], 7, 10); this.say('+20', '#fff3e2', e.x, e.y - 0.8); break; }
      case 'boss': this.burst(e.x, e.y, 34, ['#d9a5c9', '#ffd98a', '#fff'], 12, 15, 1.1); this.shake = 1; this.say(e.i ? `${e.i} to go!` : 'She has had enough!', '#ffd24f', e.x, e.y - 2); break;
      case 'lost': this.burst(e.x, e.y - 0.7, 14, [hue(e.r), '#fff3e2'], 7, 9); break; case 'bubble': this.burst(e.x, Math.min(14, e.y) - 0.5, 14, ['#dff4ff', '#fff'], 6, 9); break; case 'late': this.say('Keep up!', '#dff4ff', e.x, e.y - 1.2); break;
      case 'pop': this.burst(e.x, e.y - 0.6, 12, ['#dff4ff', '#fff'], 7, 8, 0.5); break; case 'splat': this.burst(e.x, e.y, 9, ['#fff', '#cfeaff'], 5, 9, 0.5); break; case 'slam': this.burst(e.x, e.y, 12, [k.trim, '#fff'], 7, 10, 0.5); this.shake = Math.max(this.shake, 0.5); break; case 'land': this.burst(e.x, e.y, 3, [k.trim], 2.5, 7, 0.35); break; case 'spring': this.burst(e.x, e.y, 5, ['#ff8aa2', '#fff'], 4, 8, 0.4); break;
      case 'home': this.burst(e.x, e.y - 1, 26, ['#ffd24f', '#fff', hue(e.r)], 10, 11, 1); this.say(`${name(e.r)} is home!`, hue(e.r), e.x, e.y - 2.2); break; case 'lamp': this.burst(X, e.y - 1.6, 10, ['#ffd24f', '#fff6cf'], 5, 8); break;
    } } return fresh;
  }
  move(dt: number) { this.shake = Math.max(0, this.shake - dt * 2.4); for (const b of this.l) { b.at += dt; b.vy += 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.l = this.l.filter(b => b.at < b.life); this.words.forEach(w => { w.at += dt; w.y -= dt * 0.9; }); this.words = this.words.filter(w => w.at < 1.6); }
  draw(g: G2) { for (const b of this.l) { const k = b.r * (1 - (b.at / b.life) * 0.7); g.fillStyle = b.c; g.fillRect(b.x * U - k / 2, b.y * U - k / 2, k, k); } for (const w of this.words) { const s = Math.min(1, w.at * 7); g.globalAlpha = Math.min(1, (1.6 - w.at) * 3); stand(g, label(w.t, w.c, 32), w.x * U, w.y * U, s, s); g.globalAlpha = 1; } }
}

// ---------- somebody in a woolly jumper ----------
const HI = 112, WI = 81;
export function person(g: G2, p: { icon: number }, c: string, a: Pose, t: number, seed: number) {
  const x = a.x * U, y = a.y * U, run = a.g && Math.abs(a.vx) > 0.8, q = a.x * 2.6, sit = a.bub, spin = t - a.tw < 0.35 && !a.slam ? (t - a.tw) / 0.35 : -1, wink = a.inv > t && Math.floor(t * 12) % 2 === 0; if (wink) g.globalAlpha = 0.45;
  const mood = a.bub || (a.inv - t > 1.7) ? 'sad' : a.fin || (!a.g && a.vy < 2) ? 'happy' : 'idle', im = figure(p.icon, c, mood, { blink: mood === 'idle' && (t + seed) % 3.4 < 0.12, wave: a.fin && Math.floor(t * 5) % 2 === 0, scale: 0.7 });
  g.save(); g.translate(x, y); if (a.f < 0) g.scale(-1, 1); if (spin >= 0) g.scale(Math.cos(spin * Math.PI * 4), 1); if (!a.g && !sit) g.rotate(Math.max(-0.22, Math.min(0.22, a.vx * 0.012 * a.f))); else if (run) g.rotate(0.07);
  const st = a.slam ? 1.12 : a.g ? 1 : Math.max(0.94, Math.min(1.08, 1 + Math.abs(a.vy) * 0.006 - 0.02)), bob = run ? Math.abs(Math.sin(q)) * 5 : a.fin ? Math.abs(Math.sin(t * 7 + seed)) * 14 : 0, boot = shade(c, -0.55);
  for (const s of [-1, 1]) { const w = run ? Math.sin(q + (s > 0 ? Math.PI : 0)) : 0, bx = s * 13 + w * 13, by = (run ? -Math.max(0, Math.cos(q + (s > 0 ? Math.PI : 0))) * 11 : a.g || a.fin ? 0 : s > 0 ? -7 : -2) - (a.fin ? bob * 0.6 : 0); g.fillStyle = '#2b2136'; g.fillRect(bx - 6, by - 20, 12, 14); E(g, bx + 3, by - 6.5, 14, 8, boot); E(g, bx + 1, by - 9, 6, 3, 'rgba(255,255,255,.35)'); }
  g.translate(0, -12 - bob); g.scale(2 - st, st); g.drawImage(im, -WI / 2, -HI, WI, HI); if (a.pw) { const h = hatArt(a.pw); stand(g, h, 0, -HI + 68 + (a.pw === 'pud' ? 4 : 0), 0.72, 0.72); } g.restore();
  if (wink) g.globalAlpha = 1; if (a.pw === 'robin' && !a.g && a.vy > 0 && a.vy < 4) for (const s of [-1, 1]) P(g, `M${x + s * 26} ${y - 52} q${s * 34} ${-30 + Math.sin(t * 22) * 12} ${s * 46} ${6 + Math.sin(t * 22) * 14} q${s * -26} 10 ${s * -46} 4Z`, '#d8372f', '#5a0e0a', 3);
  if (sit) stand(g, ART.bubble(), x, y + 26, 1 + Math.sin(t * 3 + seed) * 0.03, 1 - Math.sin(t * 3 + seed) * 0.03);
}

export interface Eye { /** squares to the left edge, and down to the top */ x: number; y: number; /** the picture's size in units of a 72nd of a square */ w: number; h: number }
/** draw the lot. g is set so that one unit is a 72nd of a square and 0,0 is the picture's top left */
export function paint(g: G2, s: Scene, v: View, eye: Eye, bits: Bits, me = '') {
  const { L, V, t } = s, k = LOOKS[L.id], sh = bits.shake && !low() ? bits.shake : 0, cx = Math.max(0, eye.x), x0 = Math.floor(cx) - 1, x1 = Math.ceil(cx + eye.w / U) + 1; tidy(L.id); ahead(L, cx); g.save(); g.translate(Math.sin(t * 60) * sh * 8, -eye.y * U + Math.cos(t * 47) * sh * 8);
  backdrop(g, L.id, cx, eye.w, eye.y * U, eye.h); g.translate(-Math.round(cx * U * 4) / 4, 0);
  // the wind, lifts, and things on the ground
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineCap = 'round'; for (const w of L.winds) if (w[1] > x0 && w[0] < x1) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(w[0] * U, w[2] * U, (w[1] - w[0]) * U, (w[3] - w[2]) * U); g.lineWidth = 5; g.beginPath(); for (let i = 0; i < (w[1] - w[0]) * 1.5; i++) { const X = (w[0] + 0.4 + ((i * 0.618) % 1) * (w[1] - w[0] - 0.8)) * U, h = w[3] - w[2], Y = (w[3] - ((t * 5 + i * 1.7) % h)) * U; g.moveTo(X, Y); g.lineTo(X, Y - 46); } g.stroke(); }
  ground(g, L, x0, x1);
  if (L.finish > x0 - 3 && L.finish < x1 + 2) { let r = 0; while (r < ROWS && L.cells[r][L.finish] !== 'F') r++; stand(g, ART.post(k), L.finish * U + 126, (r + 1) * U + 4); }
  for (let x = Math.max(0, x0); x <= Math.min(L.w - 1, x1); x++) for (let y = 0; y < ROWS; y++) {
    const c = L.cells[y][x]; if (c === ' ' || c === '#' || c === '=' || c === 'i' || c === '^' || c === 'F') continue; const i = y * L.w + x, X = x * U + 36, Y = y * U;
    if (c === 'o') { if (!V.taken[i]) stand(g, ART.ball(k.wool[(x + y) % 3]), X, Y + 62 + Math.sin(t * 3 + x * 0.7) * 5); } else if (c === 'P') { if (!V.taken[i]) stand(g, ART.gold(), X, Y + 74 + Math.sin(t * 2.4 + x) * 5, Math.max(0.12, Math.abs(Math.cos(t * 2.2)))); }
    else if (c === 'X') { if (nowIn(L, V, x, y) !== ' ') stand(g, ART.block(k), X, Y + U); } else if (c === 'G') { if (nowIn(L, V, x, y) !== ' ') stand(g, ART.door(k), X, Y + U); }
    else if (present(c)) { const o = V.open[i], shut = full(V, i, c, t) && !V.item[i], q = o === undefined ? 9 : t - o; stand(g, ART.present(c, !shut), X, Y + 74 - (q < 0.25 ? Math.sin((q / 0.25) * Math.PI) * 18 : 0)); if (V.item[i]) stand(g, jumperArt(POWERS[c]), X, Y - 4 + Math.sin(t * 4) * 5); }
    else if (c === 'S') stand(g, ART.spring(Math.floor(t * 2) % 2 === 0), X, Y + 74); else if (c === 'C') { const on = s.evs.some(e => e.k === 'lamp' && e.i === x) || Object.keys(s.poses).some(r => s.poses[r].x > x); stand(g, ART.lamp(on), X, Y + 74); }
    else if (c === '<' || c === '>') { const d = c === '>' ? 1 : -1, o = (((t * 2.6 * d) % 1) + 1) % 1; g.strokeStyle = '#ffcf5a'; g.lineWidth = 5; const A = X - 36 + o * U; g.beginPath(); g.moveTo(A - d * 5, Y + 5); g.lineTo(A + d * 5, Y + 12); g.lineTo(A - d * 5, Y + 19); g.stroke(); }
  }
  for (const l of L.lifts) { const [x, y] = liftAt(l, t); if (x + l.w < x0 || x > x1) continue; const X = x * U, Y = y * U, w = l.w * U; g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, X, Y + 4, w, 30, 14); g.fill(); g.fillStyle = k.scarf[0]; rr(g, X, Y - 2, w, 30, 14); g.fill(); g.fillStyle = k.scarf[1]; for (let i = 0; i < l.w * 2; i++) g.fillRect(X + 18 + i * 36, Y - 2, 12, 30); g.strokeStyle = k.ink; g.lineWidth = 4; rr(g, X, Y - 2, w, 30, 14); g.stroke(); B(g, X + 10, Y + 13, 13, 13, '#fff3e2'); B(g, X + w - 10, Y + 13, 13, 13, '#fff3e2'); }
  L.foes.forEach((f, n) => { const d = V.dead[n], T = d === undefined ? t : d, [x, y, w] = foeAt(f, T); if (x < x0 - 1 || x > x1 + 1) return; if (d !== undefined) { const q = t - d; if (q < 0.7) stand(g, foeArt(f.k, 0), x * U, (y + q * q * 14 - q * 5) * U, w, -0.9, q * 5); return; } if (f.k === 'sprout' && y > ROWS + 0.8) return; const fl = Math.floor(t * (f.k === 'moth' ? 11 : 5) + n) % 2; stand(g, foeArt(f.k, fl), x * U, y * U + 3, f.k === 'pin' || w > 0 ? 1 : -1, 1); });
  if (L.boss && V.boss) { const m = bossAt(L, V.boss, t), hit = t - V.boss.hit < 0.8; for (const p of m.pins) stand(g, ART.pin(), p[0] * U, p[1] * U); if (m.y > -4) { if (m.k === 'fly' && !hit) { g.fillStyle = 'rgba(0,0,0,.22)'; E(g, m.x * U, L.boss[2] * U + 6, 90, 12, 'rgba(0,0,0,.22)'); } stand(g, mothArt(hit || m.k === 'sit' ? 2 : m.k === 'dive' ? 0 : (Math.floor(t * 6) % 2 as 0 | 1)), m.x * U, m.y * U + 26 + (m.k === 'sit' ? Math.sin(t * 9) * 3 : 0), hit && Math.floor(t * 14) % 2 ? 0.94 : 1, 1); } }
  // everybody, you last
  const l = v.players.slice().sort((a, b) => +(a.rid === me) - +(b.rid === me)); for (const p of l) { const a = s.poses[p.rid]; if (!a || a.x < x0 - 1 || a.x > x1 + 1) continue; if (a.y - 1.4 > ROWS && !a.bub) continue; person(g, p, hueOf(v, p), a, t, p.icon); }
  // names, each a line higher when it would lie on top of another
  const put: [number, number][] = []; for (const p of l) { const a = s.poses[p.rid]; if (!a || p.rid === me || a.x < x0 || a.x > x1) continue; const X = a.x * U; let Y = (a.y - (a.pw ? 2.2 : 1.85)) * U + (a.bub ? -30 : 0); for (let i = 0; i < put.length; i++) if (Math.abs(put[i][0] - X) < 104 && Math.abs(put[i][1] - Y) < 27) { Y = put[i][1] - 28; i = -1; } put.push([X, Y]); stand(g, label(p.name.split(' ')[0] + (p.elf ? ' 🧝' : ''), hueOf(v, p)), X, Y); if (a.y < 0.6) P(g, `M${X - 16} 44 L${X} 14 L${X + 16} 44Z`, hueOf(v, p), '#fff', 4); }
  for (const b of V.balls as Ball[]) { const [x, y] = ballAt(b, t); stand(g, ART.snow(), x * U, y * U + 20); } bits.draw(g); g.restore();
}
export type { PubPlayer };
