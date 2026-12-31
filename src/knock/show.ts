// A moment of the fight as a picture. The TV and, when there is no TV, every phone use the same painter; only where it looks and how finely it paints differ.
// On the page that works the fight out, the picture is of this very moment. Everywhere else it is made from the snapshots that arrive, a tenth of a second late, so there is always a next one to move towards.
import { W, H, rr, type G2 } from '../party/stage';
import { light, low } from '../party/light';
import { arena, shift, type Slab } from './arena';
import { bird, cane, cracker, figure, fine, hueOf, pie } from './look';
import { ground, room } from './scene';
import { fight, shown, unpack, type Fig, type Shown, type View } from './engine';
import type { Event } from './world';
import { WHO } from './cast';

const LATE = 115, held: { at: number; d: Shown }[] = [];
export function feed(raw: any, at: number) { const d = unpack(raw); if (!d) return; const z = held[held.length - 1]; if (z && (at < z.at || d.t < z.d.t)) held.length = 0; held.push({ at, d }); if (held.length > 9) held.shift(); }
function fromFeed(now: number): Shown | null {
  const n = held.length; if (!n || now - held[n - 1].at > 6000) return null; const t = now - LATE; let i = held.findIndex(x => x.at > t); if (i === 0) return held[0].d; if (i < 0) { const z = held[n - 1], k = Math.min(0.12, (t - z.at) / 1000); return { ...z.d, t: z.d.t + k, figs: z.d.figs.map(f => ({ ...f, x: f.x + f.vx * k, y: f.y + f.vy * k, pt: f.pt + k })) }; }
  const a = held[i - 1], b = held[i], k = (t - a.at) / (b.at - a.at || 1), m = (p: number, q: number) => p + (q - p) * k, far = (p: Fig, q: Fig) => Math.hypot(p.x - q.x, p.y - q.y) > 420;
  return { ...(k > 0.5 ? b.d : a.d), t: m(a.d.t, b.d.t), tip: m(a.d.tip, b.d.tip), ev: a.d.ev, figs: a.d.figs.map(f => { const q = b.d.figs.find(x => x.rid === f.rid); if (!q || far(f, q)) return q && k > 0.5 ? q : f; const s = k > 0.5 ? q : f; return { ...s, x: m(f.x, q.x), y: m(f.y, q.y), vx: m(f.vx, q.vx), vy: m(f.vy, q.vy), pt: f.pose === q.pose && q.pt >= f.pt ? m(f.pt, q.pt) : s === q ? Math.max(0, q.pt - (1 - k) * (b.at - a.at) / 1000) : f.pt + (t - a.at) / 1000 }; }), shots: (k > 0.5 ? b.d.shots : a.d.shots).map(s => { const o = (k > 0.5 ? a.d : b.d).shots.find(x => x.k === s.k && Math.sign(x.vx) === Math.sign(s.vx) && Math.hypot(x.x - s.x, x.y - s.y) < 160); return o ? (k > 0.5 ? { ...s, x: m(o.x, s.x), y: m(o.y, s.y) } : { ...s, x: m(s.x, o.x), y: m(s.y, o.y) }) : s; }) };
}
export function moment(now: number): Shown | null { const w = fight(now); return w ? shown(w) : fromFeed(now); }
export const forgetFeed = () => { held.length = 0; };

interface Bit { x: number; y: number; vx: number; vy: number; r: number; t: number; far: number; c: string; k: 'dot' | 'star' | 'ring' | 'smoke' }
export type Look = { x: number; y: number; w: number; h: number };
export class Painter {
  private bits: Bit[] = []; private seen = -1; shake = 0; private at = ''; cries: { t: string; x: number; y: number; c: string; at: number }[] = []; /** each fighter's wobble as last drawn, so a jump in it can be made to show */ private wob: Record<string, { n: number; at: number }> = {};
  constructor(private hears: ((e: Event, s: Shown) => void) | null) {}
  hue(v: View, rid: string) { const i = v.players.findIndex(p => p.rid === rid), p = v.players[i]; return p ? hueOf(v.settings.sides === 'teams' ? v.players.filter((q, k) => q.side === p.side && k < i).length * 2 : i, p.side, v.settings.sides === 'teams') : '#fff'; }
  /** what has happened since the last picture */
  private news(v: View, s: Shown) {
    const id = v.phase.k === 'lobby' ? '' : v.arena + v.round; if (id !== this.at || !s.ev.length || s.ev[s.ev.length - 1].n < this.seen) { this.at = id; this.bits = []; this.cries = []; this.wob = {}; this.seen = s.ev.length ? (s.t < 0.5 ? 0 : s.ev[s.ev.length - 1].n) : 0; }
    for (const e of s.ev) { if (e.n <= this.seen) continue; this.seen = e.n; this.hears?.(e, s); this.see(e, s, v); }
  }
  private burst(n: number, x: number, y: number, v: number, r: number, c: string[], k: Bit['k'] = 'dot', far = 0.5) { if (low()) n = Math.ceil(n * 0.6); for (let i = 0; i < n && this.bits.length < (light.on ? 70 : 160); i++) { const a = Math.random() * 6.28, q = v * (0.35 + Math.random() * 0.65); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: r * (0.6 + Math.random() * 0.7), t: 0, far: far * (0.6 + Math.random() * 0.7), c: c[i % c.length], k }); } }
  private cry(t: string, x: number, y: number, c: string) { this.cries.push({ t, x: Math.max(240, Math.min(W - 240, x)), y: Math.max(120, Math.min(820, y)), c, at: performance.now() }); if (this.cries.length > 4) this.cries.shift(); }
  private see(e: Event, s: Shown, v: View) {
    const f = s.figs[e.b], hue = f ? this.hue(v, f.rid) : '#fff'; switch (e.k) {
      case 'hit': this.burst(3 + Math.round(e.z * 5), e.x, e.y, 260 + e.z * 260, 7 + e.z * 3, ['#fff', '#ffe27a', hue], 'dot', 0.42); this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 26 + e.z * 26, t: 0, far: 0.16 + e.z * 0.04, c: '#fff', k: 'star' }); if (e.z > 1.1) this.shake = Math.max(this.shake, e.z * 6); if (e.z > 1.75) this.cry(['CRACK!', 'WALLOP!', 'CLONK!', 'THWACK!'][e.n % 4], e.x, e.y - 70, '#ffe27a'); break;
      case 'block': this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 34, t: 0, far: 0.2, c: '#9fe6ff', k: 'ring' }); break; case 'break': this.burst(18, e.x, e.y, 420, 9, ['#9fe6ff', '#fff'], 'dot', 0.7); this.cry('GUARD BROKEN', e.x, e.y - 60, '#9fe6ff'); break;
      case 'jump': case 'land': case 'thud': this.burst(4, e.x, e.y, 110, 11, ['rgba(240,230,255,.6)'], 'smoke', 0.4); break; case 'hop': this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 30, t: 0, far: 0.25, c: 'rgba(255,255,255,.8)', k: 'ring' }); break; case 'dodge': this.burst(4, e.x, e.y, 90, 12, ['rgba(255,255,255,.5)'], 'smoke', 0.35); break;
      case 'out': { this.shake = 18; const n = f ? v.players.find(p => p.rid === f.rid) : undefined; this.burst(30, e.x, e.y, 900, 13, [hue, '#fff', '#ffe27a'], 'dot', 1); this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 210, t: 0, far: 0.55, c: hue, k: 'ring' }); if (n) this.cry(`${n.name} is off the shelf!`, 960, 210, hue); break; }
      case 'ring': for (let i = 0; i < 3; i++) this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 120 + i * 24, t: -i * 0.07, far: 0.3, c: '#ffe27a', k: 'ring' }); break; case 'bang': this.shake = 12; this.burst(24, e.x, e.y, 620, 11, ['#ff5a4d', '#ffe27a', '#4fd67c', '#3fb6ff', '#fff'], 'dot', 0.9); this.bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 120, t: 0, far: 0.3, c: '#fff', k: 'star' }); break;
      case 'puff': this.burst(6, e.x, e.y, 160, 8, ['#fff', '#dfeaff'], 'dot', 0.4); break; case 'eat': this.burst(9, e.x, e.y, 200, 7, ['#7dffa0', '#fff'], 'dot', 0.6); break; case 'back': this.bits.push({ x: e.x, y: e.y - 50, vx: 0, vy: 0, r: 90, t: 0, far: 0.4, c: '#fff', k: 'ring' }); break; case 'sudden': this.cry('SUDDEN DEATH', 960, 330, '#ff7a6b'); this.shake = 10; break; case 'whistle': this.cry('TOOT TOOT!', 955, 640, '#fff'); break;
    }
  }
  /** the room, the ground and everybody. look: which part of the stage; null is all of it, as on a TV. scale: screen dots to one of the stage's */
  draw(g: G2, v: View, s: Shown, now: number, dt: number, scale: number, me = '') {
    this.news(v, s); const a = arena(v.arena), px = fine(scale), r = room(v.arena); g.drawImage(r, 0, 0, W, H); this.shake = Math.max(0, this.shake - dt * 46); g.save(); if (this.shake > 0.5) g.translate(Math.round((Math.random() - 0.5) * this.shake), Math.round((Math.random() - 0.5) * this.shake));
    const gs = light.on ? light.scale : Math.min(1.6, Math.max(0.6, Math.round(scale * 5) / 5)), S: Slab[] = a.slabs.map((q, i) => { const d = shift(a, i, s.t, s.tip); return { x: q.x + d[0], y: q.y + d[1], w: q.w, h: q.h }; });
    if (a.id === 'scales') { g.strokeStyle = '#20131f'; g.lineCap = 'round'; for (const [c, w] of [['#20131f', 22], ['#d9a83f', 13]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(S[1].x + S[1].w / 2, S[1].y + 66); g.lineTo(960, 850); g.lineTo(S[2].x + S[2].w / 2, S[2].y + 66); g.stroke(); } }
    [...S.keys()].reverse().forEach(i => { if (S[i].y < 1100) ground(g, a, i, S[i], gs); });
    for (const p of s.gifts) { g.save(); g.translate(p.x, p.y + Math.sin(now / 260) * 3); g.globalAlpha = 0.35; g.fillStyle = '#ffe9a8'; g.beginPath(); g.ellipse(0, -14, 40, 34, 0, 0, 7); g.fill(); g.globalAlpha = 1; if (p.k === 'pie') pie(g); else if (p.k === 'cane') { g.translate(-12, -12); g.scale(0.8, 0.8); cane(g); } else { g.translate(0, -14); cracker(g); } g.restore(); }
    const order = s.figs.slice().sort((p, q) => (p.rid === me ? 1 : 0) - (q.rid === me ? 1 : 0));
    for (const f of order) { if (f.gone) continue; const hue = this.hue(v, f.rid); if (f.bird) { bird(g, f, { px, now, hue }); this.tag(g, v, f, f.x, f.y - 34, hue); continue; }
      const h = WHO[f.who].h; if (f.pose === 'steam' && f.pt > 0.15 && Math.random() < 0.7) for (let i = 0; i < 2; i++) this.bits.push({ x: f.x + f.face * 62, y: f.y - 66, vx: f.face * (380 + Math.random() * 160), vy: (Math.random() - 0.6) * 120, r: 20 + Math.random() * 14, t: 0, far: 0.38, c: 'rgba(240,248,255,.7)', k: 'smoke' });
      if (f.pose === 'stun' && Math.hypot(f.vx, f.vy) > 700 && Math.random() < 0.6) this.bits.push({ x: f.x, y: f.y - h / 2, vx: 0, vy: 0, r: 17, t: 0, far: 0.4, c: hue, k: 'smoke' });
      this.swipe(g, f, hue); g.globalAlpha = f.inv && Math.floor(now / 70) % 2 ? 0.5 : 1; figure(g, f, { px, now, hue, me: f.rid === me }); g.globalAlpha = 1;
      if (f.pose === 'guard') { const q = 0.5 + f.guard / 200; g.globalAlpha = 0.34; g.fillStyle = f.guard < 30 ? '#ff8f7a' : '#8fe3ff'; g.beginPath(); g.ellipse(f.x, f.y - h / 2, (h * 0.55 + 22) * q, (h * 0.6 + 20) * q, 0, 0, 7); g.fill(); g.globalAlpha = 0.9; g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha = 1; }
      if (f.dizzy) for (let i = 0; i < 3; i++) { const q = now / 200 + i * 2.1; star(g, f.x + Math.cos(q) * 38, f.y - h - 12 + Math.sin(q) * 9, 10, '#ffe27a'); }
      if (f.wind > 0.22) { const q = Math.min(1, f.wind); g.globalAlpha = 0.5 + Math.sin(now / 30) * 0.3; g.lineWidth = 5; g.strokeStyle = '#ffe27a'; g.beginPath(); g.ellipse(f.x, f.y - h / 2, 74 - q * 16, 74 - q * 16, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      this.tag(g, v, f, f.x, f.y - h - 26, hue, me);
    }
    for (const q of s.shots) this.shot(g, q, now); this.fly(g, dt); this.edges(g, v, s, now); g.restore();
  }
  /** the sweep of an arm, so a hit can be seen to reach */
  private swipe(g: G2, f: Fig, hue: string) {
    const big = f.pose.slice(0, 3) === 'big' || f.pose === 'cane', k = f.pose.replace('big', ''); if (!['side', 'up', 'down', 'cane', 'crunch'].includes(k)) return; const t = f.pt - (k === 'crunch' ? 0.4 : 0.07); if (t < 0 || t > 0.2) return; const h = WHO[f.who].h, R = (big || k === 'crunch' ? 112 : 84) * WHO[f.who].reach; g.save(); g.translate(f.x, f.y - h * 0.5); g.scale(f.face, 1); if (k === 'up') g.rotate(-1.4); if (k === 'down') { g.translate(0, h * 0.35); g.scale(1.1, 0.4); }
    g.globalAlpha = Math.max(0, 0.75 * (1 - t / 0.2)); g.fillStyle = big ? '#ffe27a' : hue; const a0 = k === 'down' ? 0 : -1.1 + t * 3, a1 = k === 'down' ? 6.28 : 0.9 + t * 1.5; g.beginPath(); g.arc(0, 0, R, a0, a1); g.arc(k === 'down' ? 0 : -16, 0, R * 0.66, a1, a0, true); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1;
  }
  private shot(g: G2, q: Shown['shots'][0], now: number) {
    g.save(); g.translate(q.x, q.y); switch (q.k) {
      case 'yarn': g.rotate(now / 90 * Math.sign(q.vx)); disc(g, 27, '#20131f'); disc(g, 24, '#ff86b4'); g.strokeStyle = '#fff'; g.globalAlpha = 0.6; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, 0, 22, 8 + i * 5, i * 1.05, 0, 7); g.stroke(); } break;
      case 'flame': g.scale(Math.sign(q.vx) || 1, 1); g.fillStyle = '#ff7a28'; g.beginPath(); g.moveTo(22, 0); g.quadraticCurveTo(0, -24, -46 - Math.sin(now / 30) * 10, 0); g.quadraticCurveTo(0, 24, 22, 0); g.fill(); g.fillStyle = '#ffe27a'; g.beginPath(); g.ellipse(2, 0, 14, 9, 0, 0, 7); g.fill(); break;
      case 'needle': g.rotate(Math.atan2(-120 + q.t * 900, q.vx)); g.strokeStyle = '#20131f'; g.lineCap = 'round'; g.lineWidth = 11; g.beginPath(); g.moveTo(-17, 0); g.lineTo(17, 0); g.stroke(); g.strokeStyle = '#d8ffd0'; g.lineWidth = 6; g.stroke(); break;
      case 'snow': disc(g, 23, '#20131f'); disc(g, 20, '#f4f9ff'); break; default: g.rotate(now / 80); cracker(g); } g.restore();
  }
  private fly(g: G2, dt: number) {
    this.bits = this.bits.filter(b => (b.t += dt) < b.far); for (const b of this.bits) { if (b.t < 0) continue; const k = b.t / b.far; if (b.k === 'dot') { b.vy += 900 * dt; } b.vx *= 1 - dt * 2; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = 1 - k; g.fillStyle = b.c; g.strokeStyle = b.c;
      if (b.k === 'dot') { g.beginPath(); g.arc(b.x, b.y, b.r * (1 - k * 0.6), 0, 7); g.fill(); } else if (b.k === 'smoke') { g.globalAlpha = (1 - k) * 0.55; g.beginPath(); g.arc(b.x, b.y, b.r * (0.7 + k), 0, 7); g.fill(); } else if (b.k === 'ring') { g.lineWidth = 10 * (1 - k) + 1; g.beginPath(); g.arc(b.x, b.y, b.r * (0.25 + 0.75 * Math.sqrt(k)), 0, 7); g.stroke(); } else star(g, b.x, b.y, b.r * (0.7 + k * 0.6), b.c, 7); } g.globalAlpha = 1;
    const now = performance.now(); this.cries = this.cries.filter(c => now - c.at < 1500); for (const c of this.cries) { const t = (now - c.at) / 1500, z = t < 0.08 ? 0.6 + t * 6 : 1; g.globalAlpha = Math.min(1, (1 - t) * 3); words(g, c.t, c.x, c.y - t * 26, 50 * z, c.c); } g.globalAlpha = 1;
  }
  /** a name over a head; a phone's own fighter gets an arrow too */
  private tag(g: G2, v: View, f: Fig, x: number, y: number, hue: string, me = '') { const p = v.players.find(q => q.rid === f.rid); if (!p) return; g.font = '800 22px Nunito, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,30,.85)'; g.strokeText(p.name, x, y, 190); g.fillStyle = hue; g.fillText(p.name, x, y, 190); if (f.rid === me) { g.beginPath(); g.moveTo(x - 11, y - 42); g.lineTo(x + 11, y - 42); g.lineTo(x, y - 26); g.closePath(); g.stroke(); g.fill(); } }
  /** somebody is past the edge of the picture: where, and that they are still in it */
  private edges(g: G2, v: View, s: Shown, now: number) { for (const f of s.figs) { if (f.gone || f.bird) continue; const y0 = f.y - 50; if (f.x > -20 && f.x < W + 20 && y0 > -20 && y0 < H) continue; const x = Math.max(62, Math.min(W - 62, f.x)), y = Math.max(62, Math.min(H - 190, y0)), a = Math.atan2(y0 - y, f.x - x), hue = this.hue(v, f.rid); g.save(); g.translate(x, y); g.save(); g.rotate(a); g.fillStyle = hue; g.beginPath(); g.moveTo(60 + Math.sin(now / 90) * 5, 0); g.lineTo(34, -20); g.lineTo(34, 20); g.fill(); g.restore(); disc(g, 42, hue); disc(g, 36, '#2a1c3c'); g.beginPath(); g.arc(0, 0, 36, 0, 7); g.clip(); g.scale(0.52, 0.52); figure(g, { ...f, x: 0, y: 52 }, { px: 0.8, now, hue }); g.restore(); } }
}
const disc = (g: G2, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
export function star(g: G2, x: number, y: number, r: number, c: string, n = 5) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - 1.57, q = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
export const DISP = "'Bowlby One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export function words(g: G2, s: string, x: number, y: number, px: number, c: string, font = `${px}px ${DISP}`, al: CanvasTextAlign = 'center', most = 1700) { g.font = font; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = Math.max(4, px * 0.17); g.strokeStyle = 'rgba(24,10,32,.88)'; g.strokeText(s, x, y, most); g.fillStyle = c; g.fillText(s, x, y, most); }
/** calm, warm, hot */
export const heat = (w: number) => (w < 40 ? '#ffffff' : w < 80 ? '#ffe27a' : w < 120 ? '#ffb04a' : w < 160 ? '#ff7a4a' : '#ff4a5e');
export { rr };
