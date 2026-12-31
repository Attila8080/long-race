// Hop Till You Drop on the screen: the hill, whose blocks are whose, the frogs, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, num, pix, scores, timer, txt } from '../ui';
import { HILLS, TALL, WIDE, beside, count, nth, place, spot, type Snap } from './rules';
import { OX, OY, foePic, frog, frogPic, jungle, padPic, pic, topPic } from './look';
const hop = (q: number[]) => ({ r: q[0], c: q[1], fr: q[2], fc: q[3], k: q[4], high: q[6] });
class Hill implements Show<Snap> {
  tune = ['A12_hop_play']; fx = new Sparks(); shake = 0; private last = 0; private hum: Record<string, number> = {};
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.f.length !== b.f.length || a.size !== b.size) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, t = a.t + (b.t - a.t) * Math.min(k, 1.7), past = t - near.t, still = near.show > 0 || near.stage !== 1, on = (q: number[], stop: boolean) => (stop ? q : [...q.slice(0, 4), q[4] >= 1 && past > 0 && q[0] >= 0 && q[4] < 1.01 ? q[4] : Math.max(0, q[4] + past / q[5]), ...q.slice(5)]);
    return { ...near, t, clock: near.clock - (a.stage === b.stage && !near.show ? past : 0), gong: near.gong - (still ? 0 : past), show: near.show ? Math.max(0.01, near.show - past) : 0, f: near.f.map(q => { const o = on(q, still); if (q[9] > 0) o[9] = Math.max(0.01, q[9] - past); return o; }), foes: near.foes.map(q => on(q, still || near.ice > 0)) };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff', S = [0, 2, 4, 7, 9, 12, 14, 16];
    switch (e.k) {
      case 'ready': [392, 494, 587, 494, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.12, 'square', 0.045)); this.fx.clear(); break; case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'hop': if (this.soon('h', s.t, 0.05)) tone(330 * Math.pow(2, S[e.who] / 12), 0, 0.09, 'square', 0.016, 660 * Math.pow(2, S[e.who] / 12)); break; case 'leap': tone(300, 0, 0.3, 'square', 0.035, 1100); this.fx.ring(x, y, 60, hue); break;
      case 'paint': if (this.soon('p', s.t, 0.05)) tone(523 * Math.pow(2, S[e.who] / 12), 0, 0.07, 'triangle', 0.045); this.fx.burst(4, x, y, 130, 7, [hue]); break; case 'steal': if (this.soon('s', s.t, 0.05)) { tone(880, 0, 0.05, 'square', 0.022); tone(1175, 0.05, 0.07, 'square', 0.022); } this.fx.burst(6, x, y, 170, 8, [hue, '#fff'], 'star', 0.45); break;
      case 'bonk': if (this.soon('b', s.t, 0.12)) tone(180, 0, 0.09, 'triangle', 0.05, 90); break; case 'hatch': [330, 311, 294, 277].forEach((f, i) => tone(f, i * 0.07, 0.09, 'sawtooth', 0.025)); noise(0, 0.12, 0.08, 2600); this.fx.burst(9, x, y - 20, 210, 9, ['#ecd9ff', '#8a4fd0']); break;
      case 'wash': if (this.soon('w', s.t, 0.1)) tone(1200, 0, 0.1, 'sine', 0.03, 600); this.fx.burst(5, x, y, 110, 6, ['#c9f0ff', '#fff']); break; case 'snail': [660, 880, 1320].forEach((f, i) => tone(f, i * 0.06, 0.1, 'square', 0.05)); this.fx.burst(12, x, y, 240, 9, ['#ffe08a', hue], 'star'); this.fx.cry('+300', x, y - 20, hue); break;
      case 'ice': [1568, 1319, 1760, 2093].forEach((f, i) => tone(f, i * 0.07, 0.2, 'triangle', 0.05)); this.fx.ring(x, y, 200, '#a8fff0'); this.fx.cry('Freeze!', x, y - 20, '#a8fff0'); break; case 'ride': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.14, 'triangle', 0.07)); this.fx.ring(x, y, 80, '#8df08a'); break;
      case 'lured': [1047, 880, 698, 523, 392].forEach((f, i) => tone(f, i * 0.09, 0.12, 'square', 0.045)); this.fx.cry('Snake off! +500', Math.max(420, Math.min(1500, x)), y - 60, hue); break; case 'fall': tone(900, 0, 0.7, 'square', 0.045, 110); break;
      case 'out': noise(0, 0.18, 0.12, 700); tone(420, 0, 0.35, 'square', 0.05, 90); this.shake = 0.2; this.fx.burst(12, x, y - 20, 250, 10, [hue, '#fff', '#ffd23f'], 'star'); this.fx.cry('Ribbit!', x, y - 50, hue); break;
      case 'all': play('Z3_cheer', 0.5); this.fx.cry('The whole hill! +500', 960, 420, C.gold); break; case 'gong': tone(196, 0, 1.4, 'triangle', 0.2); tone(294, 0, 1.1, 'sine', 0.09); tone(415, 0, 0.8, 'sine', 0.05); noise(0, 0.3, 0.05, 900); [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.5 + i * 0.09, 0.14, 'square', 0.045)); this.fx.ring(x, y, 420, C.gold); break;
    }
  }
  tick(s: Snap) { if (s.stage !== 1 || s.show || s.gong > 4.05) return; const k = Math.ceil(s.gong); if (k !== this.last) { this.last = k; if (k > 0) tone(k === 1 ? 1175 : 880, 0, 0.08, 'square', 0.05); } }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, H = HILLS[s.size], f2 = Math.floor(t * 7), big = H.w / 114; this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 14 * this.shake, Math.cos(t * 70) * 10 * this.shake); jungle(g, s.size); g.translate(OX, OY);
    for (let r = 0; r < H.rows; r++) for (let q = 0; q < count(H, r); q++) { const o = s.own[nth(H, r, q)]; if (o === '.') continue; const p = spot(H, r, q), up = s.show > 0 ? Math.max(0, Math.sin((s.show * 5 + r * 0.7 + q * 0.4))) * 16 : 0; pic(g, topPic(s.size, +o), p.x, p.y - up, H.w + 6, H.h * 0.7 + 6); }
    s.pads.forEach((p, i) => { const b = beside(H, p), a = spot(H, b[0], b[1]); pic(g, padPic(i), a.x, a.y + 6 + Math.sin(t * 2.4 + i) * 6, 130 * Math.min(1.1, big), 70 * Math.min(1.1, big)); });
    // whatever is further down the hill stands in front
    const all: { y: number; go: () => void }[] = []; const shadow = (x: number, y: number, z: number) => { g.fillStyle = 'rgba(10,20,30,.38)'; g.beginPath(); g.ellipse(x, y + 4, 26 * big * Math.max(0.35, 1 - z / 400), 8 * big, 0, 0, 7); g.fill(); };
    for (const q of s.foes) { const h = hop(q), p = place(H, h), k = q[8], a = spot(H, q[0], q[1]), b = q[2] < 0 ? a : spot(H, q[2], q[3]); if (q[0] > 20) continue; all.push({ y: p.y, go: () => { if (h.k <= 1) shadow(p.x, p.y, p.z); const y = p.y - p.z - (k === 2 ? 34 : 22) * big, cold = s.ice > 0; if (k === 0) { g.save(); g.translate(p.x, y); g.rotate((cold ? 0 : Math.sin(h.k * Math.PI) * 0.5) * (a.x < b.x ? -1 : 1)); g.drawImage(foePic(0, 0), -60 * big, -62 * big, 120 * big, 124 * big); g.restore(); } else pic(g, foePic(k, k === 2 ? (h.k < 0.9 ? 0 : 1) : f2 % 2), p.x, y, 120 * big, 124 * big, a.x < b.x); if (cold && k < 3) { g.globalAlpha = 0.45; g.fillStyle = '#bff6ff'; rr(g, p.x - 34 * big, y - 38 * big, 68 * big, 76 * big, 14); g.fill(); g.globalAlpha = 1; } } }); }
    const at: number[][] = []; s.f.forEach((q, i) => { const h = hop(q), out = q[7], safe = q[8], ride = q[9]; let p = place(H, h); const me = i === c.me; if (ride > 0) { const k = 1 - ride / 1.3, a = spot(H, q[0], q[1]), b = spot(H, 0, (H.base - 1) / 2), e = k * k * (3 - 2 * k); p = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - 90 - a.y) * e, z: 0 }; } at[i] = [p.x, p.y - p.z];
      if (out > 0 && q[0] >= 0 && h.k <= 1.01) { const k = 1.7 - out; if (k > 1) return; all.push({ y: p.y + 1, go: () => { g.save(); g.globalAlpha = 1 - k; g.translate(p.x, p.y - 24 * big - Math.sin(k * 3) * 70); g.rotate(k * 9); g.drawImage(frogPic(i, true, false), -55 * big, -50 * big, 110 * big, 100 * big); g.restore(); } }); return; }
      all.push({ y: p.y + (me ? 0.5 : 0.2), go: () => { const y = p.y - p.z - 30 * big; if (ride > 0) pic(g, padPic(0), p.x, p.y + 8, 130, 70); else if (h.k <= 1) shadow(p.x, p.y, p.z); if (me && s.stage < 2) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(p.x, p.y + 2, 40 * big + Math.sin(t * 5) * 3, 14 * big, 0, 0, 7); g.stroke(); } if (safe && s.stage === 1 && !s.show && Math.floor(t * 10) % 2) g.globalAlpha = 0.45; pic(g, frogPic(i, h.k < 1 || out > 0, !!q[11]), p.x, y, 110 * big, 100 * big, q[10] < 0); g.globalAlpha = 1; } }); }); all.sort((a, b) => a.y - b.y).forEach(q => q.go());
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 92)) at.forEach((q, i) => { const x = Math.max(80, Math.min(WIDE - 80, q[0])), y = q[1] - 86 * big; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), x, y - 1, 24, HUES[i], 'center', 170); });
    if (s.show > 0) s.paid.forEach((p, i) => { if (!p || !at[i]) return; pix(g, '+' + p, Math.max(90, Math.min(WIDE - 90, at[i][0])), at[i][1] - 84 * big - (2.6 - s.show) * 16, 30, HUES[i]); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me < 0) { if (s.stage === 0) pix(g, 'Paint the hill!', 960, 560, 72, C.gold); else if (s.stage === 1 && !s.rounds && s.clock > 94.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold); else if (s.show > 0) pix(g, 'Gong!', 330, 330, 80, C.gold); else if (s.gong < 4 && s.stage === 1) pix(g, String(Math.ceil(s.gong)), 330, 360, 120, C.pink); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.56, 0.56); q.translate(0, 6); frog(q, HUES[i]); }); const left = 5 - s.rounds; timer(g, s.stage === 1 ? Math.max(0, s.show ? 0 : s.gong) : s.stage ? 0 : 19, left > 1 ? `To the gong, ${left} to go` : left ? 'The last gong' : 'All done'); }
  look(s: Snap, me: number) { const q = s.f[me], H = HILLS[s.size]; if (!q) return { x: 960, y: 610, w: 1720 }; const p = q[7] > 0 || q[0] < 0 ? { x: 858, y: 440 } : place(H, { ...hop(q), k: Math.min(1, q[4]) }); return { x: OX + (s.size ? p.x : 858), y: OY + 430, w: 1060 }; }
  face(_: string, i: number) { return frogPic(i, false, false); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Paint the hill!' : s.stage === 2 ? 'Time!' : s.show > 0 ? `Gong! +${s.paid[me] || 0}` : `Gong in ${Math.max(0, Math.ceil(s.gong))}  ${num(s.pts[me] || 0)}`; }
}
export const hopShow: Show<Snap> = new Hill();
