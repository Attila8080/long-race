// Crumbs! on the screen: the kitchen, everybody in it, and what it all sounds like.
import { play, tone, noise } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { COLS, isLeft, isCheese, maze, type SMover, type Snap } from './rules';
import { CELL, Floor, OX, OY, TALL, WIDE, catPic, cat, cheesePic, mouse, mousePic, pic, px, py, treatPic } from './look';

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], mixN = (a: number, b: number, k: number) => a + (b - a) * k;
let walls = '', wallsOf = -1; const open = (s: Snap, x: number, y: number) => { if (wallsOf !== s.seed) { wallsOf = s.seed; walls = maze(s.seed); } return walls[y * COLS + ((x + COLS) % COLS)] === '.'; };
/** a little further the way it was going, but not into a worktop */
const on = (s: Snap, m: SMover, by: number): SMover => { if (m.d < 0 || m.out) return m; const X = DX[m.d], Y = DY[m.d], at = X ? m.x * X : m.y * Y, to = at + by, stop = Math.ceil(at - 1e-6), z = stop * (X || Y), free = open(s, X ? z + X : Math.round(m.x), X ? Math.round(m.y) : z + Y), t = free ? to : Math.min(to, stop); return X ? { ...m, x: t * X } : { ...m, y: t * Y }; };

class Kitchen implements Show<Snap> {
  tune = ['A5_crumbs_play']; floor = new Floor(); fx = new Sparks(); shake = 0; private chew = 0;
  reset() { this.fx.clear(); this.shake = 0; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (k > 1) return { ...b, t: b.t + (b.t - a.t) * (k - 1), m: b.m.map(m => on(b, m, Math.min(0.9, (b.t - a.t) * (k - 1) * 6.5))) };
    const near = k > 0.5 ? b : a; if (a.seed !== b.seed || a.heat !== b.heat || a.m.length !== b.m.length) return near;
    return { ...near, food: a.food, t: mixN(a.t, b.t, k), clock: a.stage === b.stage ? mixN(a.clock, b.clock, k) : near.clock, m: b.m.map((q, i) => { const p = a.m[i]; if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 2.5 || p.out !== q.out) return near.m[i]; const x = mixN(p.x, q.x, k), y = mixN(p.y, q.y, k), s = near.m[i]; if (Math.abs(p.x - q.x) > 0.01 && Math.abs(p.y - q.y) > 0.01) { // round a corner, not across it
      const far = Math.abs(p.x - q.x) + Math.abs(p.y - q.y), go = far * k, flat = p.d < 0 ? q.d % 2 === 1 : p.d % 2 === 0, l1 = flat ? Math.abs(q.x - p.x) : Math.abs(q.y - p.y), sx = Math.sign(q.x - p.x), sy = Math.sign(q.y - p.y); return flat ? (go < l1 ? { ...s, d: p.d, x: p.x + sx * go, y: p.y } : { ...s, x: q.x, y: p.y + sy * (go - l1) }) : go < l1 ? { ...s, d: p.d, x: p.x, y: p.y + sy * go } : { ...s, x: p.x + sx * (go - l1), y: q.y }; } return { ...s, x, y }; }) };
  }
  hear(e: Ev, s: Snap) {
    const x = px(e.x), y = py(e.y), hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.12, 'square', 0.045)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break;
      case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'cheese': [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.05, 0.12, 'square', 0.05)); this.fx.ring(x, y, 110, '#ffd23f'); this.fx.burst(14, x, y, 260, 9, ['#ffd23f', '#fff2a8'], 'star'); this.fx.cry('Brave!', x, y, '#ffd23f'); break;
      case 'treat': [784, 988, 1319].forEach((f, i) => tone(f, i * 0.06, 0.13, 'triangle', 0.11)); this.fx.burst(12, x, y, 220, 8, [hue, '#fff'], 'star'); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'plop': tone(620, 0, 0.1, 'sine', 0.06, 380); break;
      case 'bop': noise(0, 0.12, 0.16, 700); tone(300, 0, 0.35, 'square', 0.06, 1200); this.fx.burst(16, x, y, 330, 11, [hue, '#fff', '#ffd23f'], 'star', 0.8); this.fx.ring(x, y, 90, hue); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'catch': tone(900, 0, 0.5, 'square', 0.06, 110); play('Z6_gasp', 0.25); this.shake = 0.3; this.fx.burst(14, x, y, 260, 10, [hue, '#ff4f9a', '#fff']); if (e.z) this.fx.cry('Caught!', x, y, HUES[e.z - 1]); else this.fx.cry('Eek!', x, y, '#fff'); break;
      case 'back': tone(500, 0, 0.12, 'triangle', 0.05, 800); break; case 'dash': noise(0, 0.18, 0.08, 1800, 1.4); this.fx.burst(6, x, y, 120, 9, ['rgba(255,255,255,.8)']); break;
      case 'clear': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, 0.2, 'square', 0.05)); play('Z3_cheer', 0.4); this.fx.burst(40, 960, 600, 800, 12, ['#ffd23f', '#ff4f9a', '#3fe6ff', '#58d66b'], 'star', 1.2); break;
    }
  }
  /** munching: from the crumbs that have gone */
  tick(s: Snap, was: Snap | null) { if (was && was.seed === s.seed && was.food !== s.food && s.t - this.chew > 0.085) { this.chew = s.t; tone(Math.floor(s.t * 11) % 2 ? 330 : 262, 0, 0.045, 'square', 0.022, 200); } if (s.t < this.chew) this.chew = 0; }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t; this.shake = Math.max(0, this.shake - c.dt); g.save(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 7 * this.shake * 3, Math.cos(t * 70) * 5 * this.shake * 3);
    this.floor.draw(g, s.seed, s.food, k => isLeft(s.food, k)); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip();
    for (let k = 0; k < COLS * 17; k++) if (isCheese(k) && isLeft(s.food, k)) pic(g, cheesePic(), px(k % COLS), py(Math.floor(k / COLS)), 58 + Math.sin(t * 6 + k) * 5);
    if (s.treat) { const f = s.treat[3]; if (f > 2 || Math.floor(f * 6) % 2) pic(g, treatPic(s.treat[2]), px(s.treat[0]), py(s.treat[1]) - Math.abs(Math.sin(t * 4)) * 6, 62); }
    const bold = Math.max(0, ...s.m.map(m => (m.cat ? 0 : m.brave))), tags = s.stage === 0 || (s.stage === 1 && c.me < 0 && s.clock > 46.5), l = s.m.slice().sort((a, b) => a.y - b.y);
    for (const m of l) {
      if (m.out) continue; const x = px(m.x), y = py(m.y), step = m.d >= 0 && s.stage === 1 ? Math.floor(t * 9 + m.i) % 2 : 0;
      if (m.i >= 0 && (m.cat || m.i === c.me)) { g.globalAlpha = 0.55; g.strokeStyle = HUES[m.i]; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y + 16, 34 + Math.sin(t * 5) * 2, 17, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (m.dash) { g.globalAlpha = 0.3; for (const k of [1, 2]) pic(g, m.cat ? catPic(m.i, m.kind, m.d, false, false, 0) : mousePic(m.i, m.d, m.brave > 0, 0), x - (DX[m.d] || 0) * 20 * k, y - (DY[m.d] || 0) * 20 * k, 72); g.globalAlpha = 1; }
      if (m.safe && Math.floor(t * 10) % 2 && s.stage === 1) g.globalAlpha = 0.4;
      if (m.cat) pic(g, catPic(m.i, m.kind, m.d, m.run, m.run && bold < 1.6 && Math.floor(t * 6) % 2 === 0, step), x, y - 4, 80); else pic(g, mousePic(m.i, m.d, m.brave > 0, step), x, y - 2, m.brave > 0 ? 94 : 76); g.globalAlpha = 1;
      if (tags && m.i >= 0 && !(m.cat && s.stage === 0)) { const X = Math.max(OX + 90, Math.min(OX + WIDE - 90, x)); g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(m.i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, X - w / 2, y - 70, w, 32, 10); g.fill(); txt(g, c.name(m.i), X, y - 46, 24, HUES[m.i], 'center', 170); }
    }
    this.fx.draw(g, c.dt); g.restore();
    if (s.stage === 0) { this.say(g, s, c); } else if (s.stage === 1 && s.fresh) pix(g, 'All clean!', 960, 620, 84, C.gold); else if (s.stage === 1 && s.clock > (s.pts.length < 2 ? 79.2 : 49.2)) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold);
  }
  /** before each turn: who is what */
  private say(g: G2, s: Snap, c: Shot) {
    const cats = s.m.filter(m => m.cat && m.i >= 0), n = cats.length; if (c.me >= 0) return; // a phone has its own line for this
    g.fillStyle = 'rgba(12,5,36,.9)'; g.fillRect(OX, 236, WIDE, 170); g.fillStyle = C.pink; g.fillRect(OX, 236, WIDE, 5); g.fillRect(OX, 401, WIDE, 5);
    if (!n) { pix(g, 'Eat the lot!', 960, 344, 56, C.gold); return; } const w = 360, x0 = 960 - (n * w) / 2 + 40; pix(g, n > 1 ? 'The cats' : 'The cat', 960, 288, 28, C.snow); cats.forEach((m, i) => { pic(g, catPic(m.i, 0, 0, false, false, 0), x0 + i * w, 348, 84); txt(g, c.name(m.i), x0 + 54 + i * w, 363, 40, HUES[m.i], 'left', w - 110); });
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, i => { const m = s.m.find(q => q.i === i); return m && m.cat ? 'cat' : 'mouse'; }, (q, i) => { const m = s.m.find(o => o.i === i); q.scale(0.86, 0.86); if (m && m.cat) cat(q, HUES[i], 0, { tag: 'y' }); else mouse(q, HUES[i], 0); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : s.pts.length < 2 ? 80 : 50, s.heats > 1 ? `Turn ${s.heat + 1} of ${s.heats}` : 'One turn'); }
  look(s: Snap, me: number) { const m = s.m.find(q => q.i === me); return m ? { x: px(m.x), y: py(m.y), w: CELL * 12.5 } : { x: 960, y: 610, w: 1720 }; }
  face(role: string, i: number) { return role === 'cat' ? catPic(i, 0, 0, false, false, 0) : mousePic(i, 0, false, 0); }
  line(s: Snap, me: number) { const m = s.m.find(q => q.i === me); return s.stage === 0 ? (m && m.cat ? 'You are a cat!' : 'You are a mouse!') : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const crumbsShow: Show<Snap> = new Kitchen();
