// Snow Mercy's pictures, and the range itself: the backdrop, the targets, snowballs flying and landing, points and splats. The TV draws it, and so does every phone
// when there is no TV. The targets and blasters are photographs of models (art.py); a picture of the same name in art/ replaces any of them. The backdrops are
// S1_mercy_<world>, and until one is there a place from another game stands in.
import { oval as E, round as B, line as L, glow, once, type G2 } from '../party/brush';
import { dots, light, put } from '../party/light';
import { ART, type StartScene } from '../party/start';
import { TUNES } from './sound';
import { BELTS, SHELF, SHIP, WEST, bullseye, weak, what, where, world, type Kind, type Target, type WorldId } from './worlds';
import { here, teams, tick, type PubPlayer, type Shot, type View } from './engine';

export const C = { panel: 'rgba(14,18,42,.86)', gold: '#ffd24a', snow: '#f7faff', dim: '#b9c6e6', ink: '#0e1230', red: '#ff5a5f', good: '#7df0a0' };
export const DISP = "Bangers, Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
const HUES = ['#ff6b5e', '#45b8ff', '#ffc93a', '#5fdc84', '#ff8ad4', '#b094ff', '#ff9d45', '#5fe0d8'], SIDE = ['#ff6464', '#54dc7e'];
export const hue = (v: { settings: View['settings']; players: { rid: string }[] }, p: { rid: string; side: 0 | 1 }) => (teams(v) ? SIDE[p.side] : HUES[Math.max(0, v.players.findIndex(q => q.rid === p.rid)) % HUES.length]);

const store = new Map<string, HTMLCanvasElement>(), loaded = new Map<string, HTMLImageElement>();
const file = (id: string) => ART.find(a => a.split('.')[0] === id);
/** a picture from art/ once it has arrived */
export function pic(id: string): HTMLImageElement | null { let i = loaded.get(id); if (!i) { const f = file(id); if (!f) return null; i = new Image(); i.src = '../art/' + f; loaded.set(id, i); } return i.complete && i.naturalWidth ? i : null; }
const PIC: Partial<Record<Kind, string>> = { robin: 'F3_robinbird', bauble: 'B1_gold_bauble' };
export const thing = (k: string) => pic(PIC[k as Kind] || 'B2_mercy_' + k);
export const thingUrl = (k: string) => { const f = file(PIC[k as Kind] || 'B2_mercy_' + k); return f ? '../art/' + f : ''; };
const kinds = (w: WorldId): Kind[] => { const s = new Set<Kind>(), r = () => Math.random(); for (const [, m] of [...world(w).mix, ...world(w).big]) for (let i = 0; i < 24; i++) s.add(m(r).k); return Array.from(s); };
/** fetch what the next world needs before it is needed, one world at a time */
let got = ''; export function ready(w: WorldId) { if (got === w) return; got = w; kinds(w).forEach(thing); thing('snowball'); pic(scene(w)); }
const scene = (w: WorldId) => (file(world(w).art) ? world(w).art : world(w).old);

const big = new Map<string, HTMLCanvasElement>();
/** the whole stage painted once, at the TV's own size. Only the few in use are kept */
function sheet(key: string, paint: (g: G2) => void) { const k = dots(1920) / 1920, id = key + ',' + k; if (!big.has(id) && big.size > 2) { const o = big.keys().next().value!; big.get(o)!.width = 0; big.delete(o); } return once(big, id, 1920 * k, 1080 * k, g => { g.scale(k, k); paint(g); }); }
const plank = (g: G2, y: number, h: number, a: string, b: string) => { g.fillStyle = 'rgba(0,0,10,.35)'; g.fillRect(0, y + h, 1920, 14); g.fillStyle = L(g, 0, y, 0, y + h, a, b); g.fillRect(0, y, 1920, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y, 1920, 3); };
/** something to hide behind: what stands there is cut off at y, so its top edge is there */
const cover = (g: G2, k: string, x: number, y: number, s: number) => { const i = thing(k), h = 170 * s; E(g, x, y + h * 0.92, 125 * s, 20 * s, 'rgba(8,10,34,.45)'); if (i) { const w = (h * i.naturalWidth) / i.naturalHeight; g.drawImage(i, x - w / 2, y - 14 * s, w, h); } };
const pane = (g: G2, x: number, y: number, s: number) => { const w = 210 * s, h = 270 * s; g.fillStyle = '#3a1e14'; g.fillRect(x - w / 2 - 14 * s, y - h - 14 * s, w + 28 * s, h + 14 * s); g.fillStyle = glow(g, x, y - h * 0.4, 10, h * 0.8, '#ffcf6a', '#d8792a', '#5a2414'); g.fillRect(x - w / 2, y - h, w, h); [-1, 1].forEach(k => { g.fillStyle = '#1f6a5a'; g.fillRect(x + k * (w / 2 + 46 * s) - 32 * s, y - h, 64 * s, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let n = 1; n < 9; n++) g.fillRect(x + k * (w / 2 + 46 * s) - 26 * s, y - h + (n * h) / 9, 52 * s, 5 * s); }); };
const sill = (g: G2, x: number, y: number, s: number) => { g.fillStyle = '#5a3020'; g.fillRect(x - 135 * s, y, 270 * s, 26 * s); B(g, x, y + 2 * s, 138 * s, 13 * s, '#f0f6ff'); };
/** a wooden ship stuck in the ice, for when there is no picture of one */
function ship(g: G2) {
  g.lineCap = 'round'; for (const [x, h] of [[640, 470], [960, 520], [1290, 460]]) { g.strokeStyle = '#3a2418'; g.lineWidth = 26; g.beginPath(); g.moveTo(x, 560); g.lineTo(x, 560 - h); g.stroke(); for (const k of [0.45, 0.85]) { g.lineWidth = 14; g.beginPath(); g.moveTo(x - 170 * (1.2 - k), 560 - h * k); g.lineTo(x + 170 * (1.2 - k), 560 - h * k); g.stroke(); const y = 560 - h * k, w = 160 * (1.2 - k); g.fillStyle = L(g, 0, y, 0, y + h * 0.3, '#e8eef8', '#9fb2d0'); g.beginPath(); g.moveTo(x - w, y + 6); g.lineTo(x + w, y + 6); g.quadraticCurveTo(x + w * 0.8, y + h * 0.2, x + w * 0.95, y + h * 0.33); g.quadraticCurveTo(x, y + h * 0.24, x - w * 0.95, y + h * 0.33); g.quadraticCurveTo(x - w * 0.8, y + h * 0.2, x - w, y + 6); g.fill(); } }
  g.fillStyle = L(g, 0, 540, 0, 800, '#7a4626', '#3a1e12'); g.beginPath(); g.moveTo(250, 500); g.quadraticCurveTo(960, 610, 1670, 500); g.quadraticCurveTo(1640, 700, 1500, 800); g.lineTo(420, 800); g.quadraticCurveTo(290, 700, 250, 500); g.fill(); g.strokeStyle = 'rgba(20,8,4,.5)'; g.lineWidth = 4; for (let n = 1; n < 6; n++) { g.beginPath(); g.moveTo(262 + n * 24, 512 + n * 46); g.quadraticCurveTo(960, 605 + n * 40, 1658 - n * 24, 512 + n * 46); g.stroke(); } g.strokeStyle = '#ffc44a'; g.lineWidth = 9; g.beginPath(); g.moveTo(250, 503); g.quadraticCurveTo(960, 613, 1670, 503); g.stroke();
  for (let n = 0; n < 7; n++) { const x = 480 + n * 160; g.fillStyle = '#ffc44a'; g.fillRect(x - 34, 646, 68, 58); g.fillStyle = '#150a0c'; g.fillRect(x - 26, 654, 52, 42); } for (let n = 0; n < 15; n++) B(g, 400 + n * 80, 806 + (n % 3) * 8, 70, 30, '#dcecff');
}
/** the backdrop, with what targets run along or hide behind painted in when a stand-in is used */
export function backdrop(w: WorldId, dark = 0) {
  const id = scene(w), i = pic(id), own = id === world(w).art, props = !own && (w === 'west' || w === 'pirates') && !!thing('crate') && !!thing('barrel');
  return sheet(['back', w, id, i ? 1 : 0, props ? 1 : 0, dark].join(), g => {
    g.fillStyle = L(g, 0, 0, 0, 1080, '#101a44', '#3a5a94'); g.fillRect(0, 0, 1920, 1080); if (i) g.drawImage(i, 0, 0, 1920, 1080);
    if (!own) {
      if (w === 'fair') { SHELF.forEach(([y, s]) => plank(g, y, 26 * s, '#e0483f', '#8a1c28')); for (let n = 0; n < 16; n++) { g.fillStyle = n % 2 ? '#fff3dc' : '#d8303a'; g.beginPath(); g.moveTo(n * 120, 0); g.lineTo(n * 120 + 120, 0); g.lineTo(n * 120 + 120, 92); g.arc(n * 120 + 60, 92, 60, 0, Math.PI); g.fill(); } }
      if (w === 'robots') BELTS.forEach(([y, s]) => { plank(g, y, 30 * s, '#6a7396', '#2a3050'); for (let x = 20; x < 1920; x += 60) E(g, x, y + 15 * s, 9 * s, 9 * s, '#ffc44a'); });
      if (w === 'west') WEST.forEach(([x, y, s], n) => { if (n < 4) { pane(g, x, y, s); sill(g, x, y, s); } else cover(g, n % 2 ? 'barrel' : 'crate', x, y, s); }); if (w === 'pirates') { ship(g); SHIP.slice(5).forEach(([x, y, s], n) => cover(g, n % 2 ? 'barrel' : 'crate', x, y, s)); }
      if (w === 'aliens' || w === 'robots') { g.fillStyle = w === 'aliens' ? 'rgba(90,30,160,.22)' : 'rgba(255,90,30,.12)'; g.fillRect(0, 0, 1920, 1080); }
    }
    g.fillStyle = L(g, 0, 820, 0, 1080, 'rgba(8,10,30,0)', 'rgba(8,10,30,.72)'); g.fillRect(0, 820, 1920, 260); g.fillStyle = L(g, 0, 0, 0, 130, 'rgba(8,10,30,.6)', 'rgba(8,10,30,0)'); g.fillRect(0, 0, 1920, 130);
    if (dark) { g.fillStyle = `rgba(8,10,30,${dark})`; g.fillRect(0, 0, 1920, 1080); }
  });
}

// ---------- small pictures, painted once ----------
const splat = (n: number) => once(store, 'splat' + n, 220, 220, g => {
  g.translate(110, 110); for (let i = 0; i < 15; i++) { const a = i * 0.42 + n, r = 44 + ((i * 37 + n * 17) % 50); g.strokeStyle = '#f4f9ff'; g.lineWidth = 10 + (i % 3) * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); E(g, Math.cos(a) * (r + 12), Math.sin(a) * (r + 12), 5 + (i % 4), 5 + (i % 4), '#ffffff'); }
  E(g, 0, 0, 46, 43, '#ffffff'); E(g, 8, 10, 34, 30, 'rgba(150,185,235,.45)'); E(g, -6, -6, 32, 28, '#ffffff');
});
const flash = () => once(store, 'flash', 200, 200, g => { g.fillStyle = glow(g, 100, 100, 4, 100, 'rgba(255,255,255,.95)', 'rgba(255,240,180,.5)', 'rgba(255,220,120,0)'); g.fillRect(0, 0, 200, 200); });
const goo = (c: string) => once(store, 'goo' + c, 700, 620, g => { g.translate(350, 270); for (let i = 0; i < 22; i++) { const a = i * 0.29, r = 150 + ((i * 53) % 130); g.strokeStyle = c; g.lineWidth = 36 + (i % 4) * 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); g.stroke(); } E(g, 0, 0, 190, 160, c); for (let i = 0; i < 6; i++) { g.lineWidth = 26; g.beginPath(); g.moveTo(-150 + i * 60, 60); g.lineTo(-150 + i * 60, 170 + ((i * 47) % 130)); g.stroke(); } E(g, -60, -60, 60, 34, 'rgba(255,255,255,.35)', -0.4); });
/** where someone is aiming: a ring of their colour */
const cross = (c: string) => once(store, 'cross' + c, 120, 120, g => { g.translate(60, 60); for (const [w, s] of [[13, 'rgba(10,12,34,.8)'], [7, c]] as [number, string][]) { g.strokeStyle = s; g.lineWidth = w; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 40, i * 1.5708 + 0.32, i * 1.5708 + 1.25); g.stroke(); g.beginPath(); g.moveTo(Math.cos(i * 1.5708) * 30, Math.sin(i * 1.5708) * 30); g.lineTo(Math.cos(i * 1.5708) * 52, Math.sin(i * 1.5708) * 52); g.stroke(); } } E(g, 0, 0, 6, 6, '#fff'); });
export function text(g: G2, s: string, x: number, y: number, px: number, col: string = C.snow, al: CanvasTextAlign = 'center', font = DISP, most = 1700, edge = 0.16) { g.font = `${font === TEXT ? '800 ' : ''}${px}px ${font}`; g.textAlign = al; if (edge) { g.lineWidth = px * edge; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,12,34,.85)'; g.strokeText(s, x, y, most); } g.fillStyle = col; g.fillText(s, x, y, most); }

/** a picture h tall on the stage, standing on (x, y), turned and mirrored as asked. Sizes go in small steps, so that copies made at the TV's own size can be used again */
function stand(g: G2, k: string, x: number, y: number, h: number, lean = 0, flip = false, sx = 1, sy = 1) {
  const i = thing(k); h = Math.max(6, Math.round(h / 6) * 6); if (!i) { B(g, x, y - h / 2, h * 0.35, h / 2, '#9fb4e8'); return; } const w = (h * i.naturalWidth) / i.naturalHeight;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (lean) g.rotate(lean); if (flip || sx !== 1 || sy !== 1) g.scale(flip ? -sx : sx, sy); put(g, i, -w / 2, -h, w, h); g.restore();
}
/** things that turn about their middle rather than their feet */
const spins = (t: Target) => t.m === 'arc';
const FACES_LEFT = ['duck', 'gold'], FACES_RIGHT = ['robin'];

interface Pop { t: Target; x: number; y: number; h: number; lean: number; flip: boolean; at: number; dx: number }
interface Fly { x: number; y: number; from: number; at: number; big: boolean; n: number; hit: boolean; size: number }
interface Float { s: string; x: number; y: number; at: number; c: string; px: number }
const FLIGHT = 120;

export class Range {
  private seen = 0; private bitten = 0; private pops: Pop[] = []; private fly: Fly[] = []; private floats: Float[] = []; private goos: { x: number; at: number; c: string }[] = []; private hurt = new Map<number, number>(); private aim = new Map<string, [number, number]>(); private world = ''; private last: Target[] = [];
  /** the shots since the last picture. me: this phone's own player, whose snowballs are already in the air (shoot) */
  hear(v: View, now: number, slot: (rid: string) => number, me = '') {
    const w = v.stop + v.phase.k; if (w !== this.world) { this.world = w; this.pops = []; this.fly = []; this.floats = []; this.goos = []; this.hurt.clear(); this.last = []; this.seen = v.phase.k === 'play' ? 0 : this.seen; this.bitten = 0; }
    for (const s of v.shots) { if (s.n <= this.seen) continue; this.seen = s.n; if (now - s.at > 1200) continue; this.shot(v, s, now, slot(s.by), s.by === me); }
    for (const b of v.bites) { if (b.n <= this.bitten) continue; this.bitten = b.n; if (now - b.at < 1500) this.goos.push({ x: b.x, at: now, c: /zombie|brute/.test(b.k) ? '#8fdc5a' : /alien/.test(b.k) ? '#c58aff' : '#eaf4ff' }); }
  }
  private shot(v: View, s: Shot, now: number, from: number, mine: boolean) {
    const p = v.players.filter(q => q.rid === s.by)[0], c = p ? hue(v, p) : C.gold, t0 = mine ? now - FLIGHT : now; if (!mine) this.shoot(s.x, s.y, from, now, s.big || s.g === 'blizzard', !!s.on.length);
    for (const o of s.on) { this.hurt.set(o.i, t0 + FLIGHT); if (o.dead) { const t = this.last.find(q => q.i === o.i); if (t) { const q = where(t, tick(v, now)); this.pops.push({ t, x: o.x, y: o.y, h: what(o.k).h * o.s, lean: q.lean, flip: this.flip(t), at: t0 + FLIGHT, dx: s.x < o.x ? 1 : -1 }); } } }
    if (s.pts || s.t) { const o = s.on[0], y = Math.max(150, (o ? o.y - (what(o.k).h * o.s) / 2 : s.y) - 14); this.floats.push({ s: (s.pts > 0 ? '+' : '') + s.pts + (s.res === 'bull' && o && o.k !== 'boss' ? ' Bullseye!' : ''), x: s.x, y, at: t0 + FLIGHT, c: s.pts < 0 ? C.red : c, px: s.res === 'bull' || s.pts >= 60 ? 62 : 48 }); if (s.t) this.floats.push({ s: s.t, x: s.x, y: y - 62, at: t0 + FLIGHT, c: C.gold, px: 58 }); if (this.floats.length > 9) this.floats.splice(0, this.floats.length - 9); }
  }
  /** a snowball sets off from the bottom of the screen */
  shoot(x: number, y: number, from: number, now: number, big: boolean, hit: boolean) { this.fly.push({ x, y, from, at: now, big, n: this.fly.length % 3, hit, size: big ? 1.7 : 1 }); if (this.fly.length > 26) this.fly.shift(); }
  private flip(t: Target) { const right = t.m === 'slide' && t.p[2] > t.p[0]; return FACES_LEFT.includes(t.k) ? right : FACES_RIGHT.includes(t.k) ? t.m === 'slide' && !right : false; }

  draw(g: G2, v: View, now: number) {
    const w = here(v), tt = tick(v, now), frozen = !!v.ice && now >= v.ice.from && now < v.ice.to, sec = now / 1000; ready(w.id); g.drawImage(backdrop(w.id), 0, 0, 1920, 1080); this.last = v.targets;
    const l = v.targets.map(t => ({ t, q: where(t, tt) })).filter(o => o.t.at <= tt && tt < o.t.at + o.t.life).sort((a, b) => (a.t.k === 'boss' ? -1 : b.t.k === 'boss' ? 1 : a.q.y - b.q.y));
    for (const { t, q } of l) this.target(g, t, q, tt, now, sec);
    // whatever has just been knocked down: still for as long as the snowball is in the air, then over it goes
    this.pops = this.pops.filter(p => now - p.at < 620); for (const p of this.pops) { const a = (now - p.at) / 620; if (a < 0) { stand(g, p.t.k, p.x, p.y + p.h / 2, p.h, p.lean, p.flip); continue; } if (p.t.k === 'balloon' || p.t.k === 'gift') continue; g.globalAlpha = Math.min(1, (1 - a) * 2.2); g.save(); g.translate(p.x + p.dx * a * 90, p.y - Math.sin(Math.min(1, a * 1.5) * Math.PI) * 80 + a * a * 260); g.rotate(p.lean + p.dx * a * 2.4); const k = 1 - a * 0.35; stand(g, p.t.k, 0, (p.h * k) / 2, p.h * k, 0, p.flip); g.restore(); g.globalAlpha = 1; }
    if (frozen) { g.fillStyle = 'rgba(150,215,255,.2)'; g.fillRect(0, 0, 1920, 1080); }
    // snowballs in the air, then where they land
    this.fly = this.fly.filter(f => now - f.at < 620); const ball = thing('snowball');
    for (const f of this.fly) { const a = (now - f.at) / FLIGHT; if (a < 1) { const k = 1 - Math.pow(1 - Math.max(0, a), 1.6), r = (96 - 62 * k) * f.size, x = f.from + (f.x - f.from) * k, y = 1000 + (f.y - 1000) * k - Math.sin(k * Math.PI) * 60; if (ball) g.drawImage(ball, x - r / 2, y - r / 2, r, r); else E(g, x, y, r / 2, r / 2, '#fff'); }
      else { const b = (now - f.at - FLIGHT) / 500, r = 190 * f.size * (0.55 + 0.45 * Math.min(1, b * 7)) * (f.hit ? 1 : 0.75); g.globalAlpha = Math.max(0, 1 - b * b); if (f.hit && b < 0.25) g.drawImage(flash(), f.x - r * 0.8, f.y - r * 0.8, r * 1.6, r * 1.6); g.drawImage(splat(f.n), f.x - r / 2, f.y - r / 2 + b * 26, r, r); g.globalAlpha = 1; } }
    this.floats = this.floats.filter(f => now - f.at < 950); for (const f of this.floats) { const a = (now - f.at) / 950; if (a < 0) continue; g.globalAlpha = Math.min(1, (1 - a) * 2.5); text(g, f.s, Math.max(150, Math.min(1770, f.x)), f.y - a * 70, f.px * Math.min(1, 0.6 + a * 5), f.c); g.globalAlpha = 1; }
    this.goos = this.goos.filter(b => now - b.at < 2300); for (const b of this.goos) { const a = (now - b.at) / 2300, r = Math.min(1, a * 14); g.globalAlpha = Math.min(1, (1 - a) * 2) * 0.93; g.drawImage(goo(b.c), b.x - 390 * r, 300 + a * a * 260 - 200 * r, 780 * r, 690 * r); g.globalAlpha = 1; if (a < 0.5) text(g, 'Splat!', b.x, 600, 120, C.gold); }
  }
  private target(g: G2, t: Target, q: ReturnType<typeof where>, tt: number, now: number, sec: number) {
    const k = what(t.k), h = k.h * q.s, hit = this.hurt.get(t.i) || 0, since = now - hit, shake = since >= 0 && since < 180 ? Math.sin(since / 14) * 9 * (1 - since / 180) : 0; if (q.up <= 0.02) return;
    if (t.m === 'walk' || (t.m === 'slide' && /zombie|alien2|pirate/.test(t.k))) { g.globalAlpha = 0.35; E(g, q.x, q.y, (k.w * q.s) / 2.1, h * 0.045, '#0a0e28'); g.globalAlpha = 1; }
    const step = t.m === 'walk' ? Math.abs(Math.sin(tt / 230 + t.i)) * h * 0.03 : 0, bob = t.k === 'star' ? 1 + Math.sin(sec * 9) * 0.05 : 1;
    if (t.k === 'star' || t.k === 'gold' || t.k === 'gift') { const r = h * (0.95 + Math.sin(sec * 6) * 0.08); g.globalAlpha = 0.55; g.drawImage(flash(), q.x - r, q.y - h / 2 - r, r * 2, r * 2); g.globalAlpha = 1; }
    if (t.m === 'fall' && t.k !== 'balloon') { const r = h * 0.85, y = q.y - h * 1.25; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(q.x + s * r * 0.75, y); g.lineTo(q.x, q.y - h * 0.86); g.stroke(); } g.drawImage(chute(), q.x - r, y - r * 0.82, r * 2, r); }
    if (spins(t)) { g.save(); g.translate(q.x + shake, q.y - h / 2); g.rotate(Math.sin(q.lean) * 0.5); stand(g, t.k, 0, h / 2, h); g.restore(); }
    else if (q.up < 1) { g.save(); g.beginPath(); g.rect(q.x - h, q.y - h * 1.3, h * 2, h * 1.3); g.clip(); stand(g, t.k, q.x + shake, q.y + h * (1 - q.up), h * bob, 0, this.flip(t)); g.restore(); if (t.m === 'walk') g.drawImage(splat(1), q.x - h * 0.4, q.y - h * 0.16, h * 0.8, h * 0.3); }
    else stand(g, t.k, q.x + shake, q.y - step, h * bob, q.lean, this.flip(t));
    if (since >= 0 && since < 90 && t.max > 2 && t.k !== 'boss') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; stand(g, t.k, q.x + shake, q.y - step, h, q.lean, this.flip(t)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (t.k === 'boss') { const z = weak(t, tt), r = z[2] * h * (1.05 + Math.sin(sec * 8) * 0.1), x = q.x + z[0] * h, y = q.y + h * (1 - q.up) - z[1] * h; if (q.up === 1) { g.globalAlpha = 0.6; g.drawImage(flash(), x - r * 1.5, y - r * 1.5, r * 3, r * 3); g.globalAlpha = 1; g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ff3a2a'; g.stroke(); } this.bar(g, 960, 142, 760, t.hp / t.max, 30); }
    else if (t.max >= 10) this.bar(g, q.x, q.y - h - 26, Math.max(90, k.w * q.s * 0.8), t.hp / t.max, 14);
  }
  private bar(g: G2, x: number, y: number, w: number, k: number, h: number) { g.fillStyle = 'rgba(10,12,34,.85)'; g.fillRect(x - w / 2 - 5, y - 5, w + 10, h + 10); g.fillStyle = '#5a2030'; g.fillRect(x - w / 2, y, w, h); g.fillStyle = k > 0.5 ? '#7df0a0' : k > 0.25 ? '#ffd24a' : '#ff5a5f'; g.fillRect(x - w / 2, y, w * Math.max(0, k), h); }
  /** everybody's rings, drawn a little behind so that they glide */
  aims(g: G2, v: View, dt: number, badge: (p: PubPlayer, x: number, y: number) => void) {
    for (const p of v.players) { const a = v.aims[p.rid]; if (!a || (!p.bot && !p.online)) continue; let q = this.aim.get(p.rid); if (!q) this.aim.set(p.rid, (q = [a[0], a[1]])); const k = Math.min(1, dt * (p.bot ? 9 : 26)); q[0] += (a[0] - q[0]) * k; q[1] += (a[1] - q[1]) * k; this.ring(g, hue(v, p), q[0], q[1], p.power === 'big' ? 190 : p.gun === 'blizzard' ? 170 : 100); badge(p, q[0], q[1]); }
  }
  ring(g: G2, c: string, x: number, y: number, r: number) { g.drawImage(cross(c), Math.round(x - r / 2), Math.round(y - r / 2), r, r); }
}
const chute = () => once(store, 'chute', 300, 150, g => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff6ea' : '#e8364a'; g.beginPath(); g.moveTo(i * 50, 124); g.quadraticCurveTo(i * 50 + 25, 104, i * 50 + 50, 124); g.quadraticCurveTo(i < 3 ? i * 50 + 90 : i * 50 + 40, 10, 150, 6); g.quadraticCurveTo(i < 3 ? i * 50 + 10 : i * 50 - 40, 10, i * 50, 124); g.fill(); } });
export { bullseye };

export const SCENE: StartScene = {
  art: 'S1_mercy', music: TUNES.theme, snow: true,
  paint(g) { const i = pic('S1_dawn_fair'); g.fillStyle = L(g, 0, 0, 0, 1080, '#0d1440', '#2a4a8a', '#cfe2ff'); g.fillRect(0, 0, 1920, 1080); if (i) g.drawImage(i, 0, 0, 1920, 1080); for (const [k, x, y, h] of [['saucer', 1450, 330, 190], ['zombie1', 1130, 900, 430], ['alien0', 1690, 930, 400], ['robot0', 1420, 960, 450]] as [string, number, number, number][]) stand(g, k, x, y, h); },
  how: [['Your phone is your blaster', 'Slide a thumb to aim and tap to fire. Or point the phone at the TV and tap.'], ['Hit things in a row', 'Four hits in a row doubles your points, and it goes up to five times. The middle of a target pays more.'], ['Shoot the red presents', 'Inside: rapid fire, giant snowballs, double points, or everything freezes.'], ['Leave the friends alone', "The robins and the sheriff cost you points, and you lose your run."]],
};
