// Prickle Dash on the screen: the road, the canal, the gates, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { GATES, isRoad, isWater, lanes, things, type SHog, type Snap } from './rules';
import { CX, CY, OX, OY, TALL, WIDE, applePic, flatPic, hog, hogPic, pic, px, py, street, thing } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, lay = (s: Snap) => lanes(s.seed, s.level, s.pace);
class Street implements Show<Snap> {
  tune = ['A6_prickle_play']; fx = new Sparks(); shake = 0; private horn = 0;
  reset() { this.fx.clear(); this.shake = 0; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (k > 1) { const by = Math.min(0.25, (b.t - a.t) * (k - 1)), L = lay(b); return { ...b, t: b.t + by, h: b.h.map(h => { const l = L[Math.round(h.y)]; return l && isWater(Math.round(h.y)) && !h.up && !h.out && b.stage === 1 ? { ...h, x: h.x + l.v * by } : h; }) }; }
    const near = k > 0.5 ? b : a; if (a.seed !== b.seed || a.level !== b.level || a.h.length !== b.h.length) return near;
    return { ...near, t: lin(a.t, b.t, k), clock: a.stage === b.stage ? lin(a.clock, b.clock, k) : near.clock, h: b.h.map((q, i) => { const p = a.h[i]; if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 3.2 || !p.out !== !q.out) return near.h[i]; return { ...near.h[i], x: lin(p.x, q.x, k), y: lin(p.y, q.y, k), up: Math.max(lin(p.up, q.up, k), Math.abs(p.y - q.y) > 0.6 ? Math.sin(k * Math.PI) * 0.7 : 0) }; }) };
  }
  hear(e: Ev) {
    const x = px(e.x / 10), y = py(e.y / 10), hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [392, 523, 659, 523, 784].forEach((f, i) => tone(f, i * 0.14, 0.12, 'square', 0.045)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break;
      case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'hop': tone(330 + e.who * 24, 0, 0.07, 'square', 0.018, 560 + e.who * 24); break;
      case 'hedge': noise(0, 0.12, 0.07, 1400); this.fx.burst(6, x, y - 50, 120, 8, ['#58b257', '#2f7d42']); break;
      case 'curl': tone(500, 0, 0.16, 'triangle', 0.07, 240); this.fx.ring(x, y, 56, hue); break;
      case 'bump': noise(0, 0.12, 0.15, 500); tone(260, 0, 0.3, 'square', 0.055, 70); this.shake = 0.2; this.fx.burst(10, x, y, 230, 8, [hue, '#fff'], 'star'); this.fx.cry('Ouch!', x, y, '#fff'); break;
      case 'splash': noise(0, 0.35, 0.14, 1100, 0.8); tone(420, 0.02, 0.25, 'sine', 0.06, 130); this.fx.burst(16, x, y, 260, 9, ['#bfeaff', '#fff', '#5fc3ee']); this.fx.ring(x, y, 70, '#dff6ff'); break;
      case 'home': [659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.13, 'square', 0.05)); this.fx.burst(18, x, y, 280, 10, [hue, '#ffd23f', '#fff'], 'star', 0.9); this.fx.cry('+' + e.z, x, y + 70, hue); break;
      case 'full': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.25 + i * 0.09, 0.2, 'square', 0.05)); play('Z3_cheer', 0.4, 0.2); this.fx.burst(34, 960, 320, 800, 12, ['#ffd23f', '#ff4f9a', '#3fe6ff', '#58d66b'], 'star', 1.2); break;
      case 'level': tone(784, 0, 0.12, 'square', 0.05); tone(1047, 0.12, 0.25, 'square', 0.05); break;
    }
  }
  /** a horn now and then, when somebody is standing in the road */
  tick(s: Snap) { if (s.t < this.horn - 9) this.horn = 0; if (s.stage === 1 && s.t > this.horn && s.h.some(h => !h.out && !h.up && isRoad(Math.round(h.y)))) { this.horn = s.t + 5 + Math.random() * 6; const f = Math.random() < 0.5 ? 300 : 392; tone(f, 0, 0.12, 'sawtooth', 0.022); tone(f * 1.26, 0, 0.12, 'sawtooth', 0.022); tone(f, 0.17, 0.2, 'sawtooth', 0.022); } }
  private one(g: G2, s: Snap, h: SHog, c: Shot) {
    const x = px(h.x), y = py(h.y), t = s.t; if (h.out) { if (h.how) { const k = 1.7 - h.out; g.strokeStyle = 'rgba(230,248,255,.8)'; g.lineWidth = 4; for (let i = 0; i < 2; i++) { const r = ((k * 0.9 + i * 0.5) % 1) * 46; g.globalAlpha = Math.max(0, 1 - r / 46); g.beginPath(); g.ellipse(x, y + 6, r, r * 0.5, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; } else { pic(g, flatPic(h.i), x, y + 14, 104, 72); for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; pix(g, '*', x + Math.cos(a) * 32, y - 12 + Math.sin(a) * 10, 20, C.gold); } } return; }
    const water = isWater(Math.round(h.y)), up = h.up * 30, bob = water && !h.up ? Math.sin(t * 3 + h.i) * 2 : 0; if (up) { g.fillStyle = 'rgba(6,2,20,.3)'; g.beginPath(); g.ellipse(x, y + 24, 24 - h.up * 6, 9, 0, 0, 7); g.fill(); }
    if (h.i === c.me && s.stage < 2) { g.globalAlpha = 0.7; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y + 20, 38 + Math.sin(t * 5) * 2, 15, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (h.safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45; pic(g, hogPic(h.i, h.d, h.curl ? 'curl' : h.up ? 'hop' : ''), x + (h.curl ? Math.sin(t * 40) * 2 : 0), y - 4 - up + bob, 88 + h.up * 12); g.globalAlpha = 1;
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, L = lay(s); this.shake = Math.max(0, this.shake - c.dt); g.save(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 5 * this.shake * 4, Math.cos(t * 70) * 4 * this.shake * 4); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); street(g);
    g.strokeStyle = 'rgba(220,245,255,.28)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); L.forEach((l, y) => { if (l && isWater(y)) for (let i = 0; i < 7; i++) { const x = OX + (((i * 260 + y * 97 + l.v * t * CX) % (WIDE + 120)) + WIDE + 120) % (WIDE + 120) - 60, Y = py(y) + ((i * 37) % 44) - 22; g.moveTo(x, Y); g.lineTo(x + 34, Y); } }); g.stroke();
    GATES.forEach((q, k) => { const x = px(q), y = py(0) + 4; if (s.gates[k] >= 0) { pic(g, hogPic(s.gates[k], 1), x, y - Math.abs(Math.sin(t * 5 + k)) * (s.full ? 12 : 3), 84); } else if (s.apple === k) pic(g, applePic(), x, y - 2 - Math.abs(Math.sin(t * 4)) * 6, 58); else if (s.stage < 2) { g.globalAlpha = 0.55 + Math.sin(t * 4 + k) * 0.35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 13, y + 13); g.lineTo(x, y - 3); g.lineTo(x + 13, y + 13); g.fill(); g.globalAlpha = 1; } });
    const row = (y: number) => { const l = L[y]; if (!l) return; things(l, t).forEach((x, k) => { const w = l.len * CX + 6, X = OX + (x + 0.5 + l.len / 2) * CX; if (X + w / 2 < OX || X - w / 2 > OX + WIDE) return; pic(g, thing(l.kind, l.len, (k + y) % 6, l.v < 0), X, py(y) + (isWater(y) ? Math.sin(t * 2 + k + y) * 1.5 : isRoad(y) ? Math.sin(t * 22 + k) * 0.8 : 0), w, 96); }); };
    for (let y = 1; y < 6; y++) row(y); const by = s.h.slice().sort((a, b) => a.y - b.y || a.x - b.x); for (let y = 0; y < 13; y++) { const l = by.filter(h => Math.round(h.y) === y), flat = (h: SHog) => !!h.out || h.curl; for (const h of l) if (flat(h)) this.one(g, s, h, c); if (isRoad(y)) row(y); for (const h of l) if (!flat(h)) this.one(g, s, h, c); }
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 77)) for (const h of s.h) if (!h.out) { const x = Math.max(OX + 80, Math.min(OX + WIDE - 80, px(h.x))), y = py(h.y) - 58 - (h.i % 2) * 34; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(160, g.measureText(c.name(h.i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 25, w, 32, 10); g.fill(); txt(g, c.name(h.i), x, y - 1, 24, HUES[h.i], 'center', 160); }
    this.fx.draw(g, c.dt); g.restore();
    if (c.me < 0 && s.stage === 0) pix(g, 'To the garden!', 960, 620, 80, C.gold); else if (s.stage === 1 && s.full) pix(g, 'All home! +50', 960, 620, 76, C.gold); else if (s.stage === 1 && s.clock > 79.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold);
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.8, 0.8); hog(q, HUES[i], 0); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 80, `Street ${s.level + 1}`); }
  look(s: Snap, me: number) { const h = s.h.find(q => q.i === me); return h ? { x: px(h.x), y: py(h.y) - CY, w: CX * 14.5 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return hogPic(i, 0); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Get to a garden gate' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const prickleShow: Show<Snap> = new Street();
