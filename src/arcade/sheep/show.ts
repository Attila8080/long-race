// Sheep Lift on the screen: the valley, everything over it, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { SECS, TALL, WIDE, ground, way, wrap, type Snap } from './rules';
import { OX, OY, boltPic, foePic, pic, pinPic, sheepPic, tractor, tractorPic, valley } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, round = (a: number, b: number, k: number) => wrap(a + way(a, b) * k);
class Dusk implements Show<Snap> {
  tune = ['A9_sheep_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private eye = WIDE / 2; private rings: { x: number; y: number; t: number; c: string }[] = []; private word = { t: '', c: '', at: 9 };
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; this.rings = []; this.word.at = 9; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.s.length !== b.s.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, far = (p: number[], q: number[], x = 0) => Math.abs(way(p[x], q[x])) + Math.abs(p[x + 1] - q[x + 1]) > 240;
    return { ...near, t, clock: a.stage === b.stage ? near.clock - past : near.clock, s: near.s.map((q, i) => { const o = other.s[i]; return !o[3] !== !q[3] || far(o, q) ? q : [round(q[0], o[0], z), lin(q[1], o[1], z), ...q.slice(2)]; }), f: near.f.map(q => { const o = other.f.find(x => x[0] === q[0]); return o && !far(o, q, 2) ? [q[0], q[1], round(q[2], o[2], z), lin(q[3], o[3], z), q[4]] : q; }),
      flock: near.flock.map((q, i) => { const o = other.flock[i]; return !o || near.flock.length !== other.flock.length || far(o, q) ? q : [round(q[0], o[0], z), lin(q[1], o[1], z), q[2], q[3]]; }), shots: near.shots.map(q => [wrap(q[0] + q[3] * 1350 * past), q[1], q[2], q[3]]), pins: near.pins.map(q => [wrap(q[0] + q[2] * past), q[1] + q[3] * past, q[2], q[3]]) };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  /** where a spot in the valley is on the screen: a phone keeps its own tractor in the middle */
  private at(x: number) { return WIDE / 2 + way(this.eye, x); }
  hear(e: Ev, s: Snap) {
    const x = OX + this.at(e.x), y = OY + e.y, hue = HUES[e.who] || '#fff', say = (t: string, c: string) => { this.word = { t, c, at: 0 }; };
    switch (e.k) {
      case 'ready': [523, 659, 587, 784].forEach((f, i) => tone(f, i * 0.14, 0.13, 'square', 0.045)); this.fx.clear(); break; case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'fire': if (this.soon('f', s.t, 0.06)) tone(1300 + e.who * 40, 0, 0.09, 'sawtooth', 0.009, 300); break; case 'ping': if (this.soon('g', s.t, 0.05)) tone(1500, 0, 0.04, 'triangle', 0.03, 1100); this.fx.burst(3, x, y, 140, 6, ['#fff', hue]); break;
      case 'pop': if (this.soon('p', s.t, 0.04)) { noise(0, 0.16, 0.08, 800); tone(420, 0, 0.18, 'square', 0.03, 90); } this.fx.burst(9, x, y, 260, 9, [hue, '#ffd23f', '#ff9ad0'], 'star', 0.5); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'beam': tone(300, 0, 0.8, 'sine', 0.05, 620); if (this.soon('baa', s.t, 0.3)) baa(1); break; case 'drop': baa(1.3); this.fx.cry('Catch!', x, y - 10, '#fff'); break; case 'catch': [659, 988, 1319].forEach((f, i) => tone(f, i * 0.05, 0.1, 'triangle', 0.09)); this.fx.ring(x, y, 80, hue); this.fx.cry('Caught! +300', x, y - 20, hue); break;
      case 'home': [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.13, 'square', 0.045)); this.fx.burst(12, x, y - 10, 240, 9, [hue, '#fff', '#a4ec86'], 'star', 0.7); this.fx.cry('Home! +200', x, y - 40, hue); break; case 'thud': tone(140, 0, 0.12, 'sine', 0.09, 70); break;
      case 'taken': baa(0.8); [440, 415, 392, 330].forEach((f, i) => tone(f, i * 0.14, 0.18, 'sawtooth', 0.03)); this.fx.cry('Taken!', x, y + 30, C.pink); break;
      case 'horn': tone(233, 0, 0.5, 'sawtooth', 0.07); tone(294, 0, 0.5, 'sawtooth', 0.06); noise(0, 0.4, 0.08, 500); this.shake = 0.35; this.rings.push({ x: e.x, y: e.y, t: 0, c: hue }); break;
      case 'spit': if (this.soon('s', s.t, 0.1)) tone(520, 0, 0.09, 'square', 0.016, 240); break; case 'come': if (this.soon('c', s.t, 0.6)) tone(900, 0, 0.3, 'sine', 0.02, 500); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.16, 'square', 0.05)); play('Z3_cheer', 0.35, 0.1); say(e.z ? `Flock safe! +${e.z}` : 'They took the lot!', e.z ? '#7dff6b' : C.pink); break; case 'wave': tone(392, 0, 0.12, 'square', 0.04); tone(523, 0.12, 0.2, 'square', 0.04); say('Wave ' + e.z, C.gold); break;
      case 'out': noise(0, 0.25, 0.13, 600); tone(360, 0, 0.4, 'square', 0.05, 70); this.shake = 0.16; this.fx.burst(14, x, y, 280, 10, ['#d6dff2', hue, '#ffd23f']); break;
    }
  }
  tick(s: Snap) { if (s.stage === 1 && s.f.some(f => f[4] === 2) && this.soon('lift', s.t, 0.42)) tone(660, 0, 0.09, 'square', 0.018, 880); }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 8), mine = c.me >= 0 ? s.s[c.me] : null; this.eye = mine ? mine[0] : WIDE / 2; this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); g.translate(OX, OY); if (this.shake > 0) g.translate(Math.sin(t * 90) * 16 * this.shake, Math.cos(t * 70) * 13 * this.shake);
    const x0 = this.at(0), left = x0 > 0 ? x0 - WIDE : x0; if (left < -0.5) g.drawImage(valley(), left + WIDE - 2, 0, WIDE, TALL); g.drawImage(valley(), left, 0, WIDE, TALL);
    /** draws it there, and again at the other side when it is half over the edge */
    const put = (x: number, f: (x: number) => void) => { const q = this.at(x); f(q); if (q < 90) f(q + WIDE); else if (q > WIDE - 90) f(q - WIDE); };
    for (const q of s.f) if (q[1] === 0 && q[4]) put(q[2], x => { const y = q[3] + 14, y1 = ground(q[2]) + 6; const l = g.createLinearGradient(0, y, 0, y1); l.addColorStop(0, 'rgba(190,255,160,.75)'); l.addColorStop(1, 'rgba(190,255,160,.12)'); g.fillStyle = l; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.lineTo(x + 46, y1); g.lineTo(x - 46, y1); g.fill(); });
    for (const q of s.flock) if (q[2] !== 4) put(q[0], x => { const p = q[2] === 0 ? (q[3] && s.stage < 2 ? f2 % 2 : 0) : 2; if (q[2] === 2) { g.strokeStyle = C.gold; g.lineWidth = 4; g.beginPath(); g.arc(x, q[1] - 14, 36 + Math.sin(t * 9) * 4, 0, 7); g.stroke(); } if (q[2] === 0) pic(g, sheepPic(p && q[3] ? 1 : 0), x, q[1] - 22, 60, 50, q[3] < 0); else { g.save(); g.translate(x, q[1] - (q[2] === 3 ? 4 : 14)); g.rotate(Math.sin(t * 8 + q[0]) * 0.25); pic(g, sheepPic(2), 0, 0, 60, 50); g.restore(); } });
    for (const q of s.pins) put(q[0], x => pic(g, pinPic(), x, q[1], 32 + Math.sin(t * 12 + q[0]) * 3)); for (const q of s.shots) put(q[0], x => pic(g, boltPic(q[2]), x - q[3] * 20, q[1], 84, 13, q[3] < 0));
    for (const q of s.f) put(q[2], x => { g.save(); g.translate(x, q[3]); g.rotate(Math.sin(t * 3 + q[0]) * 0.09); pic(g, foePic(q[1], (f2 + q[0]) % 2), 0, -4, 98, 72); g.restore(); });
    const order = s.s.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) { const [xx, y, face, out, safe] = s.s[i]; if (out > 0) { const k = 1.7 - out; if (k < 1) put(xx, x => { g.save(); g.globalAlpha = 1 - k; g.translate(x, y + k * k * 240); g.rotate(k * 7); pic(g, tractorPic(i, 0), 0, 0, 100, 90); g.restore(); }); continue; }
      put(xx, x => { if (i === c.me && s.stage < 2) { g.globalAlpha = 0.7; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 62 + Math.sin(t * 5) * 3, 48, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45; pic(g, tractorPic(i, Math.floor(t * 16 + i) % 2), x, y + Math.sin(t * 6 + i) * 2, 100, 90, face < 0); g.globalAlpha = 1;
        if (c.me < 0 && (s.stage === 0 || s.clock > SECS - 4)) { g.font = '800 23px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 18; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y + 42, w, 30, 9); g.fill(); txt(g, c.name(i), x, y + 65, 23, HUES[i], 'center', 170); } }); }
    if (mine && !mine[3]) for (const q of s.flock) if (q[2] === 1 || q[2] === 2) { const dx = way(mine[0], q[0]), dy = q[1] - mine[1]; if (Math.abs(dx) < 330 && Math.abs(dy) < 200) continue; const a = Math.atan2(dy, dx); g.save(); g.translate(WIDE / 2 + Math.cos(a) * 150, mine[1] + Math.sin(a) * 120); g.rotate(a); g.fillStyle = q[2] === 2 ? C.gold : '#beffa0'; g.strokeStyle = '#1b1236'; g.lineWidth = 4; g.beginPath(); g.moveTo(24, 0); g.lineTo(-12, -16); g.lineTo(-4, 0); g.lineTo(-12, 16); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    this.rings = this.rings.filter(r => (r.t += c.dt) < 0.5); for (const r of this.rings) put(r.x, x => { g.globalAlpha = 1 - r.t * 2; g.strokeStyle = r.c; for (const k of [1, 0.75, 0.5]) { g.lineWidth = 12 * k; g.beginPath(); g.arc(x, r.y, 840 * r.t * k, 0, 7); g.stroke(); } g.globalAlpha = 1; });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); this.word.at += c.dt;
    if (c.me < 0) { if (s.stage === 0) pix(g, 'Guard the flock!', 960, 470, 64, C.gold); else if (s.stage === 2) pix(g, 'Time!', 960, 560, 120, C.gold); else if (s.clock > SECS - 1) pix(g, 'Go!', 960, 560, 130, '#7dff6b'); else if (this.word.at < 1.9) pix(g, this.word.t, 960, 440, 56, this.word.c); }
  }
  hud(g: G2, s: Snap, c: Shot) { const n = s.flock.filter(q => q[2] !== 4).length; scores(g, s.pts, c, i => String(s.s[i][5]), (q, i) => { q.save(); q.scale(0.56, 0.56); tractor(q, HUES[i], 1); q.restore(); for (let k = 0; k < s.s[i][5]; k++) { q.fillStyle = '#ffb52e'; q.beginPath(); q.arc(-12 + k * 12, 33, 4.6, 0, 7); q.fill(); } }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : SECS, `Wave ${s.wave}, ${n} sheep`); }
  look(s: Snap, me: number) { const q = s.s[me]; return q ? { x: 960, y: OY + q[1], w: 1080 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return tractorPic(i, 1); }
  line(s: Snap, me: number) { const q = s.s[me]; return s.stage === 0 ? 'Guard the flock!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}  Sheep ${s.flock.filter(p => p[2] !== 4).length}${q ? '  Horn ' + q[5] : ''}`; }
}
/** a sheep, more or less */
function baa(k: number) { for (let i = 0; i < 6; i++) tone((330 + (i % 2) * 38) * k, i * 0.05, 0.055, 'sawtooth', 0.028); }
export const sheepShow: Show<Snap> = new Dusk();
