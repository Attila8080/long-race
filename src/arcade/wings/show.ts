// Tin Wings on the screen: the city, everything over it, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { TALL, VY, WIDE, type Snap } from './rules';
import { OX, OY, bigPic, bird, birdPic, chickPic, city, clockPic, cuckooPic, foePic, giftPic, pic, pinPic, shotPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, TOYS = ['Pop gun', 'Fan', 'Lightning', 'Chicks'];
const read = (c: number) => ({ who: c % 8, k: (c >> 3) % 4, d: c & 32 ? 1 : -1, vy: VY[c >> 6] || 0 });
class Flight implements Show<Snap> {
  tune = ['A10_wings_play']; fx = new Sparks(); shake = 0; private last = 0; private hum: Record<string, number> = {};
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.b.length !== b.b.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, to = (p: number, q: number, far: number) => (Math.abs(p - q) > far ? p : lin(p, q, z));
    return { ...near, t, far: lin(near.far, other.far, z), clock: a.stage === b.stage ? near.clock - past : near.clock, b: near.b.map((q, i) => { const o = other.b[i]; return !o[3] !== !q[3] || Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) > 300 ? q : [lin(q[0], o[0], z), lin(q[1], o[1], z), ...q.slice(2)]; }),
      f: near.f.map(q => { const o = other.f.find(x => x[0] === q[0]); return o ? [q[0], q[1], to(q[2], o[2], 200), to(q[3], o[3], 200), q[4]] : q; }), shots: near.shots.map(q => { const s = read(q[2]); return [q[0] + s.d * (s.k === 2 ? 1500 : 1200) * past, q[1] + s.vy * past, q[2]]; }), pins: near.pins.map(q => [q[0] + q[2] * past, q[1] + q[3] * past, q[2], q[3]]), boss: near.boss && other.boss ? [to(near.boss[0], other.boss[0], 200), to(near.boss[1], other.boss[1], 200), ...near.boss.slice(2)] : near.boss };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [392, 494, 587, 784, 587, 988].forEach((f, i) => tone(f, i * 0.12, 0.12, 'square', 0.045)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'fire': if (this.soon('f', s.t, 0.06)) tone(1000 + e.who * 45, 0, 0.05, 'square', 0.01, 460); break; case 'zap': if (this.soon('z', s.t, 0.1)) { tone(1500, 0, 0.16, 'sawtooth', 0.022, 220); noise(0, 0.1, 0.03, 3200); } break;
      case 'ping': if (this.soon('p', s.t, 0.06)) tone(1700, 0, 0.04, 'triangle', 0.03, 1200); this.fx.burst(3, x, y, 130, 6, ['#fff', hue]); break;
      case 'pop': if (this.soon('o', s.t, 0.04)) { noise(0, 0.1, 0.07, 950); tone(480, 0, 0.13, 'square', 0.03, 130); } this.fx.burst(8, x, y, 230, 9, [hue, '#ffe08a', '#d6dff2'], 'star', 0.5); if (e.z >= 100) this.fx.cry('+' + e.z, x, y, hue); break;
      case 'toy': [784, 988, 1319].forEach((f, i) => tone(f, i * 0.05, 0.11, 'triangle', 0.09)); this.fx.ring(x, y, 80, hue); this.fx.cry(TOYS[e.z] + '!', x, y - 20, hue); break; case 'swap': tone(660, 0, 0.05, 'square', 0.03); tone(880, 0.05, 0.07, 'square', 0.03); this.fx.cry(TOYS[e.z], x, y - 10, hue); break;
      case 'join': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.06, 0.16, 'square', 0.055)); this.fx.ring(x, y, 170, hue); this.fx.burst(22, x, y, 380, 11, [hue, HUES[e.z - 1] || '#fff', '#ffd23f'], 'star', 1); this.fx.cry('Joined up!', x, y - 60, C.gold); break;
      case 'part': tone(880, 0, 0.12, 'triangle', 0.06, 440); this.fx.ring(x, y, 110, '#d6dff2'); break; case 'clang': tone(330, 0, 0.18, 'square', 0.05, 240); noise(0, 0.08, 0.1, 2400); this.fx.burst(6, x, y, 260, 8, ['#d6dff2', '#ffd23f']); break;
      case 'spit': if (this.soon('s', s.t, 0.1)) tone(260, 0, 0.08, 'sine', 0.035, 180); break; case 'turn': tone(523, 0, 0.18, 'triangle', 0.045, 784); break;
      case 'boss': for (let i = 0; i < 4; i++) { tone(262, i * 0.42, 0.4, 'triangle', 0.1); tone(131, i * 0.42, 0.4, 'square', 0.03); } break; case 'cuckoo': tone(784, 0, 0.17, 'triangle', 0.11); tone(622, 0.22, 0.26, 'triangle', 0.11); this.fx.cry('Cuckoo!', x, y - 50, '#8fd8ff'); break;
      case 'hit': if (this.soon('h', s.t, 0.06)) tone(740, 0, 0.05, 'square', 0.03, 380); this.fx.burst(4, x, y, 190, 8, ['#ffe27a', hue, '#fff'], 'star', 0.4); break;
      case 'beat': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, 0.2, 'square', 0.055)); play('Z3_cheer', 0.45, 0.2); this.shake = 0.7; for (let i = 0; i < 4; i++) this.fx.burst(12, x - 90 + i * 60, y - 60 + (i % 2) * 120, 520, 14, ['#ffd23f', '#d6dff2', hue, '#fff'], 'star', 1.2); this.fx.cry('+800', x, y - 140, hue); break;
      case 'out': noise(0, 0.25, 0.13, 600); tone(360, 0, 0.4, 'square', 0.05, 70); this.shake = 0.18; this.fx.burst(14, x, y, 280, 10, ['#d6dff2', hue, '#ffd23f']); break;
    }
  }
  tick(s: Snap) { if (!s.boss || s.boss[4] > 0) return; const k = Math.floor(s.t * 2); if (k !== this.last) { this.last = k; tone(k % 2 ? 1250 : 940, 0, 0.03, 'square', 0.022); } }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 9); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 18 * this.shake, Math.cos(t * 70) * 14 * this.shake); city(g, s.far); g.translate(OX, OY);
    if (s.boss) { const [x, y, left, out, gone] = s.boss; if (gone > 0) g.globalAlpha = Math.max(0, Math.min(1, gone / 1.5)); const dy = gone > 0 ? (2.2 - gone) * 120 : 0; g.save(); g.translate(x, y + dy); g.rotate(gone > 0 ? (2.2 - gone) * 0.4 : Math.sin(t * 2) * 0.03); if (gone <= 0) { const a = Math.sin(t * 3) * 0.4; g.strokeStyle = '#1c1230'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 130); g.lineTo(Math.sin(a) * 150, 130 + Math.cos(a) * 118); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#1c1230'; g.beginPath(); g.arc(Math.sin(a) * 150, 130 + Math.cos(a) * 118, 30, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(Math.sin(a) * 150, 130 + Math.cos(a) * 118, 25, 0, 7); g.fill(); } if (out && gone <= 0) pic(g, cuckooPic(), out * 185, -70 + Math.sin(t * 20) * 3, 230, 130, out < 0); g.drawImage(clockPic(), -210, -260, 420, 520); g.strokeStyle = '#1c1230'; g.lineCap = 'round'; for (const [q, l, w] of [[t * 1.6, 60, 8], [t * 0.4, 40, 11]]) { g.lineWidth = w; g.beginPath(); g.moveTo(0, 26); g.lineTo(Math.cos(q) * l, 26 + Math.sin(q) * l); g.stroke(); } g.restore(); g.globalAlpha = 1; if (gone <= 0) { g.fillStyle = 'rgba(28,14,50,.8)'; rr(g, 558, 14, 600, 30, 12); g.fill(); g.fillStyle = left < 0.3 ? C.pink : '#ffb84a'; rr(g, 563, 19, Math.max(8, 590 * left), 20, 9); g.fill(); } }
    for (const q of s.gifts) if (q[3] > 2 || Math.floor(t * 8) % 2) pic(g, giftPic(q[2]), q[0], q[1] + Math.sin(t * 4 + q[0]) * 4, 84 + (q[2] === 4 ? 14 + Math.sin(t * 6) * 6 : 0));
    for (const f of s.f) pic(g, foePic(f[1], (f2 + f[0]) % 2), f[2], f[3], 180, 108, f[4] < 0); for (const q of s.shots) { const z = read(q[2]), p = shotPic(z.who, z.k); if (z.vy) { g.save(); g.translate(q[0], q[1]); g.rotate(Math.atan2(z.vy, z.d * 1200)); g.drawImage(p, -21, -11, 42, 22); g.restore(); } else if (z.k === 2) pic(g, p, q[0], q[1], 170, 54, z.d < 0); else pic(g, p, q[0], q[1], 44, 23, z.d < 0); } for (const q of s.pins) pic(g, pinPic(), q[0], q[1], 40);
    const order = s.b.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) {
      const [x, y, face, out, safe, gun, lv, mate, join, lead, shield] = s.b[i]; if (out > 0) { const k = 1.8 - out; if (k < 1.1) { g.save(); g.globalAlpha = 1 - k / 1.1; g.translate(x, y + k * k * 260); g.rotate(k * 7); pic(g, birdPic(i, false), 0, 0, 122, 103); g.restore(); } continue; } if (join > 0 && !lead) continue; const me = i === c.me || (join > 0 && mate === c.me);
      if (me && s.stage < 2) { g.globalAlpha = 0.8; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, (join > 0 ? 118 : 72) + Math.sin(t * 5) * 3, join > 0 ? 96 : 56, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45; const yy = y + Math.sin(t * 6 + i) * 3;
      if (join > 0) { if (join > 2.5 || Math.floor(t * 8) % 2) pic(g, bigPic(i, mate, Math.floor(t * 7) % 2 === 0), x, yy, 226, 196); else pic(g, birdPic(i, true), x, yy, 122, 103, face < 0); for (let k = 0; k < shield; k++) { g.fillStyle = C.gold; g.beginPath(); g.arc(x - 27 + k * 18, y + 100, 6, 0, 7); g.fill(); } } else pic(g, birdPic(i, Math.floor(t * 9 + i) % 2 === 0), x, yy, 122, 103, face < 0); if (gun === 3) for (let k = 0; k < Math.min(2, lv); k++) pic(g, chickPic(i), x - face * 6, y + (k ? 62 : -62) + Math.sin(t * 9 + k * 2) * 4, 42, 42, face < 0); g.globalAlpha = 1;
    }
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 102)) s.b.forEach((q, i) => { const x = Math.max(80, Math.min(WIDE - 80, q[0])), y = q[1] + 76; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), x, y - 1, 24, HUES[i], 'center', 170); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me < 0) { if (s.stage === 0) pix(g, 'Wound up and ready!', 960, 520, 60, C.gold); else if (s.stage === 1 && s.clock > 104.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.56, 0.56); bird(q, HUES[i]); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 105, s.boss ? 'The cuckoo clock!' : s.way > 0 ? 'Flying right' : 'Flying left'); }
  look(s: Snap, me: number) { const q = s.b[me]; return q ? { x: OX + q[0], y: OY + q[1], w: 1180 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return birdPic(i, true); }
  line(s: Snap, me: number) { const q = s.b[me]; return s.stage === 0 ? 'Wound up and ready!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}${q ? '  ' + TOYS[q[5]] : ''}`; }
}
export const wingsShow: Show<Snap> = new Flight();
