// Mole Patrol on the screen: the patch, the tunnels, everybody in them, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { DIRS, S, TALL, WIDE, mid, open, type Snap } from './rules';
import { OX, OY, eyesPic, mole, molePic, patch, pestPic, pic, rockPic, turnipPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k;
class Underground implements Show<Snap> {
  tune = ['A13_moles_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private was = ''; private d: number[] = [];
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.m.length !== b.m.length || a.wave !== b.wave) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, far = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, go = (q: number[], o: number[] | undefined, x: number) => { if (!o || Math.abs(o[x] - q[x]) + Math.abs(o[x + 1] - q[x + 1]) > 120) return q; const n = q.slice(); n[x] = lin(q[x], o[x], z); n[x + 1] = lin(q[x + 1], o[x + 1], z); return n; };
    return { ...near, t, clock: near.clock - (a.stage === b.stage ? past : 0), m: near.m.map((q, i) => (!q[4] !== !far.m[i][4] ? q : go(q, far.m[i], 0))), f: near.f.map(q => go(q, far.f.find(o => o[0] === q[0]), 2)), rocks: near.rocks.map(q => go(q, far.rocks.find(o => o[0] === q[0]), 1)) };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [330, 392, 494, 392, 587, 494].forEach((f, i) => tone(f, i * 0.12, 0.12, 'square', 0.045)); this.fx.clear(); break; case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'dig': if (this.soon('d', s.t, 0.07)) noise(0, 0.05, 0.045, 700); this.fx.burst(3, x, y, 120, 6, ['#b9663a', '#e0a870']); break; case 'miss': tone(500, 0, 0.09, 'triangle', 0.05, 260); break;
      case 'puff': tone(300 + e.z * 130, 0, 0.13, 'square', 0.04, 480 + e.z * 170); this.fx.burst(3, x, y, 100, 6, ['#fff', hue]); break; case 'pop': noise(0, 0.14, 0.15, 1500); [784, 1047, 1319].forEach((f, i) => tone(f, 0.04 + i * 0.05, 0.1, 'square', 0.045)); this.fx.ring(x, y, 90, hue); this.fx.burst(14, x, y, 300, 11, ['#ff6a7a', '#ffd23f', hue, '#fff'], 'star', 0.7); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'wobble': [180, 160, 180, 160].forEach((f, i) => tone(f, i * 0.1, 0.08, 'triangle', 0.09)); break; case 'drop': tone(700, 0, 0.45, 'triangle', 0.06, 120); break; case 'crash': noise(0, 0.25, 0.17, 380); this.shake = 0.25; this.fx.burst(10, x, y, 230, 11, ['#b9b3c6', '#7a728c']); break; case 'squash': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.05, 0.12, 'square', 0.055)); this.fx.burst(16, x, y, 330, 11, ['#ffd23f', hue, '#fff'], 'star', 0.8); this.fx.cry('Squash! +' + e.z, x, y - 10, hue); break;
      case 'ghost': [420, 390, 420, 370].forEach((f, i) => tone(f, i * 0.12, 0.13, 'sine', 0.05)); break; case 'heat': tone(260, 0, 0.6, 'sawtooth', 0.02, 720); break; case 'fire': noise(0, 0.6, 0.12, 1100); break; case 'turnip': [1175, 1568].forEach((f, i) => tone(f, i * 0.1, 0.16, 'triangle', 0.06)); this.fx.ring(x, y, 70, C.gold); break; case 'eat': [659, 880, 1109, 1319].forEach((f, i) => tone(f, i * 0.05, 0.1, 'square', 0.05)); this.fx.burst(12, x, y, 240, 9, ['#ffd23f', '#ffe56a', hue], 'star'); this.fx.cry('+400', x, y, hue); break;
      case 'out': noise(0, 0.2, 0.12, 600); tone(420, 0, 0.45, 'square', 0.05, 80); this.shake = 0.18; this.fx.burst(12, x, y, 240, 9, ['#7a5f86', hue, '#fff']); break; case 'clear': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.16, 'square', 0.05)); play('Z3_cheer', 0.3); break; case 'wave': tone(392, 0, 0.12, 'square', 0.045); tone(523, 0.12, 0.2, 'square', 0.045); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 7); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 14 * this.shake, Math.cos(t * 70) * 12 * this.shake); if (this.was !== s.dug) { this.was = s.dug; this.d = open(s.dug); } patch(g, s.wave, this.d); g.translate(OX, OY);
    if (s.turnip && (s.turnip[2] > 2 || Math.floor(t * 8) % 2)) { const p = mid(s.turnip[0], s.turnip[1]); pic(g, turnipPic(), p.x, p.y + Math.sin(t * 4) * 4, 84); }
    for (const q of s.rocks) pic(g, rockPic(q[3] === 3), q[1] + (q[3] === 1 ? Math.sin(t * 40) * 3.4 : 0), q[2], 84, 78);
    for (const q of s.f) { const [, k, x, y, puff, ghost, face, fire] = q; if (ghost) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.setLineDash([7, 8]); g.beginPath(); g.ellipse(x, y, 29, 26, t, 0, 7); g.stroke(); g.setLineDash([]); pic(g, eyesPic(k), x, y - 3 + Math.sin(t * 5) * 3, 70, 50, face < 0); continue; }
      if (fire > 0 && fire < 0.7) { const l = Math.min(1, (0.7 - fire) / 0.15) * S * 2.6, w = 18 + Math.sin(t * 40) * 4; for (const [a, b, col] of [[1, 1.35, 'rgba(255,90,20,.85)'], [0.85, 0.9, '#ffb02e'], [0.6, 0.45, '#fff3b0']] as const) { g.fillStyle = col; g.beginPath(); g.moveTo(x + face * 26, y); g.quadraticCurveTo(x + face * l * a * 0.6, y - w * b * 1.7, x + face * (26 + l * a), y - w * b * 0.4); g.quadraticCurveTo(x + face * l * a * 1.08, y, x + face * (26 + l * a), y + w * b * 0.4); g.quadraticCurveTo(x + face * l * a * 0.6, y + w * b * 1.7, x + face * 26, y); g.fill(); } }
      const wob = puff ? Math.sin(t * 22) * puff * 0.9 : 0; pic(g, pestPic(k, Math.min(3, puff), puff ? 0 : f2 % 2, k > 0 && fire > 0.7), x + wob, y, 190, 170, face < 0); }
    const order = s.m.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) { const [x, y, face, going, out, safe, hose] = s.m[i]; if (out > 0) { const k = 1.8 - out; if (k < 1) { g.save(); g.globalAlpha = 1 - k; g.translate(x, y - k * 40); g.rotate(k * 9); g.scale(1 - k * 0.5, 1 - k * 0.5); g.drawImage(molePic(i, 0), -40, -40, 80, 80); g.restore(); } continue; }
      const v = DIRS[face]; if (hose) { const x1 = x + v[0] * hose, y1 = y + v[1] * hose, n = Math.sin(t * 26) * 5; for (const [w, col] of [[11, '#1c1024'], [6, HUES[i]]] as const) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + v[0] * 26, y + v[1] * 26); g.quadraticCurveTo((x + x1) / 2 + v[1] * n, (y + y1) / 2 + v[0] * n, x1 - v[0] * 14, y1 - v[1] * 14); g.stroke(); } g.fillStyle = '#1c1024'; g.beginPath(); g.arc(x1 - v[0] * 12, y1 - v[1] * 12, 10, 0, 7); g.fill(); g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(x1 - v[0] * 12, y1 - v[1] * 12, 6.4, 0, 7); g.fill(); }
      if (i === c.me && s.stage < 2) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 43 + Math.sin(t * 5) * 3, 0, 7); g.stroke(); } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45; g.save(); g.translate(x, y); if (face === 2) g.scale(-1, 1); else if (face === 1) g.rotate(Math.PI / 2); else if (face === 3) g.rotate(-Math.PI / 2); const h = molePic(i, going ? (Math.floor(t * 9 + i) % 2 ? 1 : -1) : hose ? (Math.floor(t * 9) % 2) : 0); g.drawImage(h, -40, -41, 80, 80); g.restore(); g.globalAlpha = 1; }
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 97)) s.m.forEach((q, i) => { const x = Math.max(80, Math.min(WIDE - 80, q[0])), y = q[1] + 68; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), x, y - 1, 24, HUES[i], 'center', 170); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me < 0) { if (s.stage === 0) pix(g, 'Dig for victory!', 960, 600, 72, C.gold); else if (s.stage === 1 && s.clock > 99.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold); else if (s.rest > 0) pix(g, 'All clear! On to the next patch', 960, 640, 50, C.gold); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.62, 0.62); q.translate(-2, 6); mole(q, HUES[i]); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 100, s.f.length ? `Patch ${s.wave + 1}, ${s.f.length} to pop` : `Patch ${s.wave + 1}`); }
  look(s: Snap, me: number) { const q = s.m[me]; return q ? { x: OX + q[0], y: OY + q[1], w: 1000 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return molePic(i, 0); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Dig for victory!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const molesShow: Show<Snap> = new Underground();
