// Daft Sports Day on the screen: every lane at once, one event at a time, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, num, pix, scores, timer, txt } from '../ui';
import { EVENTS, FLY, HURDLES, TALL, WIDE, pies, type Snap } from './rules';
import { OX, OY, egg, eggPic, fieldPic, ground, hurdlePic, lane, pic, piePic, wellyPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
/** a result as it is read out */
export const read = (k: number, r: number) => (!r ? 'No result' : k < 2 ? r.toFixed(2) + ' s' : k < 4 ? r.toFixed(k === 2 ? 2 : 1) + ' m' : Math.round(r) + ' custard');
class Field implements Show<Snap> {
  tune = ['A9_sports_play']; fx = new Sparks(); shake = 0; private n = 1; private run: number[] = []; private was: number[] = []; private step: Record<string, number> = {}; private face9: number[] = []; private grab: number[] = []; private caught = new Set<string>(); private k = 0;
  reset() { this.fx.clear(); this.shake = 0; this.run = []; this.was = []; this.step = {}; this.face9 = []; this.grab = []; this.caught.clear(); }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.e.length !== b.e.length || a.k !== b.k || a.turn !== b.turn || a.part !== b.part) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, kk = Math.min(k, 1.5);
    return { ...near, t, clock: near.clock - past, since: near.since + (near.part === 1 ? past : 0), e: near.e.map((q, i) => { const p = a.e[i], r = b.e[i], c = q.slice(); for (const j of [0, 1, 5, 6, 7]) if (Math.abs(r[j] - p[j]) < 260) c[j] = lin(p[j], r[j], j === 0 || j === 6 ? kk : Math.min(1, k)); return c; }) };
  }
  /** the pie nearest to landing is out of the air */
  private gone(i: number, s: Snap) { let k = -1, d = 0.6; pies(s.seed, s.pace).forEach((p, j) => { const e = Math.abs(p.t - s.since); if (e < d && !this.caught.has(i + '.' + j)) { d = e; k = j; } }); if (k >= 0) this.caught.add(i + '.' + k); }
  hear(e: Ev, s: Snap) {
    const i = Math.round(e.y / 100), n = s.e.length, x = OX + e.x, y = OY + ground(i, n) - lane(n) * 0.4, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': case 'next': [523, 659, 784, 1047].forEach((f, j) => tone(f, j * 0.12, 0.16, 'square', 0.05)); tone(1047, 0.5, 0.4, 'square', 0.045); this.fx.clear(); this.caught.clear(); break; case 'again': [659, 784].forEach((f, j) => tone(f, j * 0.12, 0.14, 'square', 0.045)); break;
      case 'tick': tone(660, 0, 0.12, 'square', 0.05); break; case 'go': noise(0, 0.16, 0.2, 1300); tone(1320, 0.02, 0.3, 'square', 0.05); break; case 'jump': tone(330, 0, 0.14, 'triangle', 0.08, 700); break;
      case 'hop': tone([390, 520, 650][e.z] || 390, 0, 0.18, 'triangle', 0.1, 900); this.fx.burst(4, x, y + lane(n) * 0.3, 90, 7, ['#ffd8a0', '#e8a070'], 'dot', 0.35); break;
      case 'crack': noise(0, 0.12, 0.13, 2600); tone(240, 0, 0.2, 'sawtooth', 0.05, 110); this.fx.burst(9, x, y, 210, 9, ['#fff4dc', '#ffd23f', hue], 'dot', 0.55); this.shake = 0.12; break; case 'aim': tone(560, 0, 0.1, 'square', 0.04); break;
      case 'fling': tone(300, 0, 0.4, 'triangle', 0.08, 1300); break; case 'foul': [220, 165].forEach((f, j) => tone(f, j * 0.16, 0.2, 'sawtooth', 0.05)); this.fx.cry('Too far!', x, y, '#ff5a6a'); break;
      case 'splosh': noise(0, 0.35, 0.13, 700); this.fx.burst(14, x, y + lane(n) * 0.3, 260, 9, ['#8a6038', '#5a3a20', '#a8d8ee'], 'dot', 0.6); break; case 'thud': tone(120, 0, 0.14, 'triangle', 0.13, 60); this.fx.burst(6, x, y + lane(n) * 0.3, 140, 8, ['#7ed06a', '#8a6038'], 'dot', 0.4); break;
      case 'mark': this.fx.cry(e.z ? read(s.k, e.z / 100) : 'Oh dear!', x, y, hue); if (e.z) tone(988, 0.1, 0.16, 'triangle', 0.08); break; case 'home': tone(784, 0, 0.09, 'square', 0.045); tone(1175, 0.09, 0.16, 'square', 0.045); this.fx.burst(9, x, y, 240, 9, [hue, C.gold, '#fff'], 'star', 0.6); this.fx.cry(read(s.k, e.z / 100), x - 60, y, hue); break;
      case 'yum': case 'nab': this.grab[e.who] = s.t; this.gone(e.who, s); tone(e.k === 'yum' ? 1175 : 880, 0, 0.08, 'triangle', 0.08, 1500); this.fx.cry(e.k === 'yum' ? 'Yum! +' + e.z : '+' + e.z, x, y, hue); break; case 'splat': this.face9[e.who] = s.t; this.gone(e.who, s); noise(0, 0.14, 0.12, 900); tone(190, 0, 0.12, 'triangle', 0.08, 90); this.fx.burst(7, x, y - 10, 200, 8, ['#fff0a0', '#fff'], 'dot', 0.45); break;
      case 'tally': play('Z3_cheer', 0.45); break; case 'win': [784, 988, 1175, 1568].forEach((f, j) => tone(f, j * 0.09, 0.18, 'triangle', 0.1)); for (let j = 0; j < 3; j++) this.fx.burst(10, 500 + j * 460, 420, 420, 11, [hue, C.gold, '#fff'], 'star', 1); break; case 'stop': tone(1047, 0, 0.5, 'triangle', 0.1); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, n = this.n = s.e.length, V = EVENTS[s.k], h = lane(n), z = Math.min(1.45, h / 98), W = 104 * z, H = 112 * z; if (this.k !== s.k) { this.k = s.k; this.run = []; } this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); g.translate(OX, OY); if (this.shake > 0) g.translate(Math.sin(t * 90) * 11 * this.shake, Math.cos(t * 70) * 9 * this.shake); g.drawImage(fieldPic(s.k, n), 0, 0, WIDE, TALL);
    if (c.me >= 0 && s.part < 3) { const y = ground(c.me, n); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(40, y - h * 0.87, WIDE - 80, h); }
    const l = s.k === 4 ? pies(s.seed, s.pace) : [];
    s.e.forEach((q, i) => {
      const [x, up, st, foot, v, ang, wx, wh] = q, y = ground(i, n), dx = Math.max(0, x - (this.was[i] ?? x)); this.was[i] = x; this.run[i] = (this.run[i] || 0) + Math.min(30, dx) / (17 * z); const f = Math.floor(this.run[i]) % 4, won = s.part === 3 && q[10] === 1;
      if (s.k === 1) HURDLES.forEach((hx, j) => pic(g, hurdlePic(!!(q[13] & (1 << j))), hx, y - 25 * z, 44 * z, 60 * z)); g.fillStyle = 'rgba(40,16,10,.26)'; g.beginPath(); g.ellipse(x, y + 1, 26 * z * (1 - up / 260), 6 * z, 0, 0, 7); g.fill();
      if (s.k === 4) l.forEach((p, j) => { const left = p.t - s.since; if (left > FLY || left < -0.05 || s.part !== 1 || (left < 0.35 && this.caught.has(i + '.' + j))) return; const k = left / FLY, px = 858 + p.side * (46 * z + k * 580), py = y - 40 * z - Math.sin(k * 3.14) * h * 0.24; g.save(); g.translate(px, py); g.rotate(Math.sin(left * 9) * 0.3); pic(g, piePic(), 0, 0, 54 * z, 44 * z); g.restore(); });
      const pied = t - (this.face9[i] ?? -9), got = t - (this.grab[i] ?? -9), pose = won ? 8 : s.part === 0 ? 4 : s.k === 4 ? (pied >= 0 && pied < 0.45 ? 9 : got >= 0 && got < 0.22 ? (foot === 1 ? 10 : 11) : 4) : st === 1 || st === 5 ? 5 : st === 2 ? 6 : st === 3 ? 7 : st === 4 ? 11 : st === 6 && v < 0.15 ? 8 : st === 7 && v < 0.1 ? 6 : v > 0.04 ? f : 4;
      const bob = won || pose === 8 ? Math.abs(Math.sin(t * 8 + i)) * 9 * z : 0, a = Math.min(1, z); pic(g, eggPic(i, pose), x, y - 42 * z - up * a - bob, W, H);
      if (s.k === 3) { if (st === 3) { const r = 78 * z, A = (-ang * Math.PI) / 180, X = x + 16 * z, Y = y - 40 * z; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, (-82 * Math.PI) / 180, (-8 * Math.PI) / 180); g.fill(); g.fillStyle = '#5fd35a'; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, (-56 * Math.PI) / 180, (-34 * Math.PI) / 180); g.fill(); g.strokeStyle = '#2a1838'; g.lineWidth = 6; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(A) * r * 1.12, Y + Math.sin(A) * r * 1.12); g.stroke(); } const fly = st === 4 || st === 6; g.save(); if (fly) { g.translate(wx, y - 20 * z - wh * a); g.rotate(st === 4 ? t * 9 : 0.3); } else if (st < 4) g.translate(x - 30 * z, y - 52 * z); if (st !== 7) pic(g, wellyPic(i), 0, 0, 46 * z); g.restore(); }
      if (s.part === 1 && st === 0 && V.fast) { const w = 64 * z, X = Math.max(8, x - 58 * z - w), Y = y - 34 * z; g.fillStyle = 'rgba(30,10,30,.55)'; rr(g, X, Y, w, 11 * z, 5 * z); g.fill(); g.fillStyle = v > 1 ? '#7dff6b' : v > 0.7 ? C.gold : '#ff7a4a'; rr(g, X + 2, Y + 2, Math.max(3, (w - 4) * Math.min(1, v / 1.16)), 11 * z - 4, 4 * z); g.fill(); }
      const tag = (X: number, name: string, extra = '') => { g.font = '800 23px Nunito, sans-serif'; const w = Math.min(190, g.measureText(name).width) + 18 + (extra ? g.measureText(extra).width + 14 : 0), Y = y - h * 0.4; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, X, Y - 21, w, 30, 9); g.fill(); txt(g, name, X + 9, Y + 1, 23, HUES[i], 'left', 190); if (extra) txt(g, extra, X + w - 9, Y + 1, 23, '#fff', 'right'); };
      if (s.part === 0 && c.me < 0) tag(s.k === 4 ? x + 80 : x + 52 * z, c.name(i)); if (s.part === 2 && s.k !== 4) tag(1370, read(s.k, q[8])); if (s.part === 3) { g.globalAlpha = Math.min(1, (4 - s.clock) * 3); tag(s.k < 2 ? 640 : s.k === 4 ? 960 : 1040, `${q[10] ? nth(q[10]) : 'Oh dear'}  ${read(s.k, q[9])}`, '+' + num(q[11])); g.globalAlpha = 1; }
    });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me >= 0 && s.part === 0 && s.e[c.me]) { const x = Math.max(490, OX + s.e[c.me][0] + 130), y = OY + ground(c.me, n) + (c.me > n / 2 ? -h - 40 : 60); g.fillStyle = 'rgba(12,5,36,.9)'; rr(g, x - 385, y - 40, 770, 60, 14); g.fill(); txt(g, V.tell, x, y + 1, 35, '#fff', 'center', 740); }
    if (c.me < 0) { if (s.part === 0) { if (!s.turn) { pix(g, V.name, 960, 262, 46, C.gold); g.fillStyle = 'rgba(12,5,36,.86)'; g.font = '800 34px Nunito, sans-serif'; const w = g.measureText(V.tell).width + 50; rr(g, 960 - w / 2, 288, w, 52, 14); g.fill(); txt(g, V.tell, 960, 325, 34, '#fff', 'center'); } else pix(g, 'One more go!', 960, 290, 50, C.gold); if (s.clock < 3) pix(g, String(Math.max(1, Math.ceil(s.clock))), 960, 640, 130, '#fff'); } else if (s.part === 1 && s.since < 0.8) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, i => (s.part === 3 && s.e[i][10] === 1 ? 'w' : ''), (q, i) => { q.save(); q.scale(0.7, 0.7); egg(q, HUES[i], 4); q.restore(); if (s.part === 3 && s.e[i][10] === 1) { q.fillStyle = C.gold; q.beginPath(); q.arc(20, -22, 7, 0, 7); q.fill(); } }); timer(g, s.part === 1 ? s.clock : EVENTS[s.k].secs, `Event ${s.k + 1} of ${EVENTS.length}${EVENTS[s.k].tries > 1 ? `, go ${s.turn + 1}` : ''}`); }
  tick(s: Snap, was: Snap | null) { if (!was || s.part !== 1 || s.k === 4) return; s.e.forEach((q, i) => { if (q[3] !== was.e[i]?.[3] && q[2] === 0 && s.t - (this.step.t || 0) > 0.05) { this.step.t = s.t; noise(0, 0.03, 0.03, 500 + (q[3] % 2) * 300); } }); }
  look(s: Snap, me: number) { const q = s.e[me]; if (!q) return { x: 960, y: 610, w: 1720 }; const n = s.e.length, fly = s.k === 3 && (q[2] === 4 || q[2] === 6); return { x: OX + (s.k === 4 ? 858 : (fly ? q[6] : q[0]) + 130), y: OY + ground(me, n) - 40, w: s.k === 4 ? 860 : 820 }; }
  face(_: string, i: number) { return eggPic(i, 8); }
  line(s: Snap, me: number) { const q = s.e[me], V = EVENTS[s.k]; return s.part === 0 ? (s.turn ? 'One more go!' : V.name) + (s.clock < 3 ? '  ' + Math.max(1, Math.ceil(s.clock)) : '') : s.part === 3 && q ? `${q[10] ? nth(q[10]) + '  ' : ''}${read(s.k, q[9])}  +${num(q[11])}` : `${num(s.pts[me] || 0)}  Event ${s.k + 1}`; }
}
export const sportsShow: Show<Snap> = new Field();
