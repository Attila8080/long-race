// Coast Road on the screen: the road slice by slice from far to near, whoever stands on it, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, shade, timer, txt } from '../ui';
import { LONG, STAGES, road, type Snap } from './rules';
import { FAR, H, HUE, NAMES, OX, OY, SIDES, SKY, W, carPic, conePic, dog, dogPic, farPic, flamePic, lorryPic, sidePic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, FARSEE = 132, WIDE = 6300, UP = 4100, HILL = 4.2, TURN = 0.0005;
/** a little bigger than it should be when far away, so that nobody is lost from sight */
const size = (dz: number) => (WIDE / dz) * Math.pow(Math.max(1, dz / 8), 0.2);
class Drive implements Show<Snap> {
  tune = ['A9_coast_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private slide = 0; private at = (_z: number, x: number) => ({ x: 960 + x * 700, y: 900 }); private motor = 0;
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; this.slide = 0; this.motor = 0; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.c.length !== b.c.length || a.seed !== b.seed) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t;
    return { ...near, t, clock: a.stage === b.stage ? near.clock - past : near.clock, cam: lin(near.cam, other.cam, z), c: near.c.map((q, i) => { const o = other.c[i]; return !o[7] !== !q[7] || Math.abs(o[0] - q[0]) > 14 ? q : [lin(q[0], o[0], z), lin(q[1], o[1], z), q[2], q[3], Math.max(0, q[4] - past), q[5], q[6], q[7] ? Math.max(0.01, q[7] - past) : 0, q[8]]; }), o: near.o.map(q => { const o = other.o.find(x => x[0] === q[0]); return o ? [q[0], q[1], lin(q[2], o[2], z), q[3], q[4]] : q; }) };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const p = this.at(e.y, e.x / 100), x = p.x, y = p.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [0, 1.1, 2.2].forEach(d => tone(440, d, 0.22, 'square', 0.05)); this.fx.clear(); break; case 'go': tone(880, 0, 0.5, 'square', 0.06); noise(0, 0.5, 0.06, 500); break; case 'stop': (s.won ? [523, 659, 784, 1047, 1319] : [523, 466, 415, 349]).forEach((f, i) => tone(f, i * 0.12, 0.2, 'square', 0.05)); if (s.won) play('Z3_cheer', 0.5); break;
      case 'cone': if (this.soon('c' + e.who, s.t, 0.05)) { tone(988, 0, 0.06, 'square', 0.022); tone(1319, 0.05, 0.08, 'square', 0.022); } this.fx.burst(3, x, y - 40, 170, 7, ['#ff9ec4', '#fff1c4', '#9be0c0'], 'star', 0.4); break;
      case 'close': tone(700, 0, 0.16, 'sine', 0.05, 1200); this.fx.cry('Close! +50', x, y - 110, hue); break;
      case 'turbo': noise(0, 0.5, 0.09, 1300); tone(160, 0, 0.45, 'sawtooth', 0.04, 620); this.fx.burst(8, x, y - 20, 260, 10, ['#ff5a3c', '#ffb52e', '#fff'], 'dot', 0.5); break;
      case 'bump': noise(0, 0.14, 0.12, 700); tone(392, 0, 0.12, 'square', 0.05); tone(330, 0.02, 0.16, 'square', 0.05); this.shake = 0.14; this.fx.burst(9, x, y - 50, 280, 10, ['#fff', '#ffd23f', hue], 'star', 0.6); break;
      case 'crash': noise(0, 0.3, 0.14, 500); tone(300, 0, 0.4, 'square', 0.05, 70); this.shake = 0.24; this.fx.burst(14, x, y - 50, 320, 11, ['#e8cda0', '#5fbf5a', hue], 'dot', 0.7); break;
      case 'nudge': if (this.soon('n', s.t, 0.3)) tone(210, 0, 0.06, 'triangle', 0.06, 150); break; case 'lift': tone(420, 0, 0.35, 'triangle', 0.045, 900); break; case 'back': tone(900, 0, 0.2, 'triangle', 0.04, 520); break;
      case 'check': case 'finish': [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.07, 0.18, 'square', 0.055)); this.fx.cry('First! +' + e.z, x, y - 130, hue); this.fx.burst(20, x, y - 80, 420, 12, [hue, '#ffd23f', '#fff'], 'star', 1); break; case 'pass': tone(784, 0, 0.09, 'square', 0.03); this.fx.cry('+' + e.z, x, y - 120, hue); break;
    }
  }
  tick(s: Snap) { if (s.stage !== 1) return; if (s.clock < 6 && this.soon('t', s.t, 0.5)) tone(1050, 0, 0.04, 'square', 0.03); if (this.soon('m', s.t, 0.09)) { this.motor++; const v = Math.max(...s.c.map(c => c[2])); tone(58 + v * 46 + (this.motor % 2) * 5, 0, 0.1, 'sawtooth', 0.007); } }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, r = road(s.seed), mine = c.me >= 0 ? s.c[c.me] : null, cam = Math.max(0, mine && !mine[7] ? mine[0] - 8.6 : s.cam), cx = mine ? mine[1] * 0.55 : 0, base = Math.floor(cam), frac = cam - base; this.shake = Math.max(0, this.shake - c.dt);
    g.save(); g.beginPath(); g.rect(OX, OY, W, H); g.clip(); g.translate(OX, OY); if (this.shake > 0) g.translate(Math.sin(t * 90) * 18 * this.shake, Math.cos(t * 70) * 14 * this.shake);
    // where every slice stands: how far it has bent away, and how high it is
    const n = FARSEE + 4, bx: number[] = [], hy: number[] = []; let dx = -(r.bend[base] || 0) * frac * TURN, x = 0; for (let i = 0; i <= n; i++) { bx.push(x); x += dx; dx += (r.bend[base + i] || 0) * TURN; hy.push(r.high[base + i] || 0); }
    const eye = lin(r.high[base + 8] || 0, r.high[base + 9] || 0, frac), spot = (z: number, rx: number) => { const d = Math.max(2.5, z - cam), q = Math.max(0, Math.min(n - 1.01, z - base)), i = Math.floor(q), k = q - i; return { x: W / 2 + ((lin(bx[i], bx[i + 1], k) + rx - cx) * WIDE) / d, y: SKY + (UP + (eye - lin(hy[i], hy[i + 1], k)) * HILL) / d, d }; };
    this.at = (z, rx) => { const p = spot(Math.max(cam + 5, Math.min(cam + 120, z)), rx); return { x: OX + Math.max(40, Math.min(W - 40, p.x)), y: OY + p.y }; };
    const st = Math.min(STAGES - 1, Math.floor((cam + 30) / LONG)), into = (cam + 30) / LONG - st; this.slide += ((r.bend[base + 8] || 0) * (s.c.length ? (mine || s.c[0])[2] : 0) * c.dt) * 16; this.slide *= 1 - c.dt * 0.02; const sx = -(FAR - W) / 2 - Math.max(-280, Math.min(280, this.slide)), tip = Math.max(-46, Math.min(46, ((r.high[base + 40] || 0) - eye) * -0.02)), sky = (k: number) => g.drawImage(farPic(k), sx, tip - 46, FAR, SKY + 60);
    if (into < 0.05 && st) { sky(st - 1); g.globalAlpha = into / 0.05; sky(st); g.globalAlpha = 1; } else sky(st); const low = spot(cam + FARSEE, 0), hor = Math.min(SKY - 46 + tip + 2, low.y); g.fillStyle = HUE[st][3]; g.fillRect(-30, Math.max(hor, SKY - 40 + tip), W / 2 + 60, H); g.fillStyle = HUE[st][5]; g.beginPath(); g.moveTo(low.x - (3 * WIDE) / FARSEE, low.y + 4); g.lineTo(sx + 1010, SKY - 43 + tip); g.lineTo(W + 40, SKY - 43 + tip); g.lineTo(W + 40, H); g.lineTo(low.x, H); g.fill();
    // whoever and whatever stands on the road, by slice
    const on = new Map<number, (() => void)[]>(), put = (z: number, f: () => void) => { const k = Math.floor(z); if (z - cam < 3.4 || z - cam > FARSEE - 3) return; const l = on.get(k); if (l) l.push(f); else on.set(k, [f]); };
    for (let z = Math.ceil((cam + 4) / 9) * 9; z < cam + FARSEE - 4; z += 9) { const k = Math.min(STAGES - 1, Math.floor(z / LONG)), m = z / 9; if (z % LONG < 14 || z % LONG > LONG - 14) continue; for (const e of [0, 1]) { const p = SIDES[k][e][(m * 7 + e) % 3], far = (e ? 1 : -1) * (1.62 + ((m * 13 + e * 5) % 4) * 0.22); put(z + 0.01, () => { const q = spot(z, far), w = (WIDE / q.d) * 0.62; if (q.x > -w && q.x < W + w) g.drawImage(sidePic(p), q.x - w / 2, q.y - w * 1.447, w, w * 1.467); }); } }
    for (let k = 1; k <= STAGES; k++) { const z = k * LONG; put(z, () => this.gate(g, spot(z, -1.2), spot(z, 1.2), k === STAGES, t)); }
    for (const o of s.o) put(o[2], () => { const q = spot(o[2], o[3]), w = size(q.d) * (o[1] === 9 ? 0.105 : 0.42); if (o[1] === 9) { const h = Math.sin(t * 5 + o[0]) * w * 0.12; this.dark(g, q.x, q.y, w * 0.4); g.drawImage(conePic(o[0]), q.x - w / 2, q.y - w * 1.9 + h, w, w * 1.71); } else { this.dark(g, q.x, q.y, w * 0.44); g.drawImage(lorryPic(o[1]), q.x - w / 2, q.y - w * 1.256, w, w * 1.28); } });
    s.c.forEach((q, i) => { if (!q[7]) put(q[0], () => this.car(g, s, c, i, spot(q[0], q[1]), t)); });
    // the road, far to near
    const cuts: number[] = []; for (let z = base + 3; z < base + FARSEE - 1; z += z - base > 38 && z % 3 === 0 ? 3 : 1) cuts.push(z);
    for (let u = cuts.length - 2; u >= 0; u--) {
      const z = cuts[u], st3 = cuts[u + 1] - z, a = spot(Math.max(z, cam + 2.6), 0), b = spot(z + st3, 0), k = Math.min(STAGES - 1, Math.floor(z / LONG)), h = HUE[k], odd = Math.floor(z / 3) % 2, wa = WIDE / a.d, wb = WIDE / b.d;
      if (a.y > b.y - 0.5) { const y0 = b.y - 1, y1 = a.y + 0.5, q = (l0: number, l1: number, c1: string) => { g.fillStyle = c1; g.beginPath(); g.moveTo(b.x + l0 * wb, y0); g.lineTo(b.x + l1 * wb, y0); g.lineTo(a.x + l1 * wa, y1); g.lineTo(a.x + l0 * wa, y1); g.fill(); };
        const sea = Math.max(b.x - 3 * wb, a.x - 3 * wa); if (sea > -30) { g.fillStyle = h[3]; g.fillRect(-30, y0, sea + 30, y1 - y0); } q(-3.1, -1.05, odd ? h[4] : shade(h[4], -0.05)); g.fillStyle = odd ? h[5] : h[6]; g.beginPath(); g.moveTo(b.x + 1.05 * wb, y0); g.lineTo(Math.max(W + 30, b.x + 1.2 * wb), y0); g.lineTo(Math.max(W + 30, a.x + 1.2 * wa), y1); g.lineTo(a.x + 1.05 * wa, y1); g.fill(); if (odd) q(-3.2, -3.05, '#ffffff');
        for (const e of [-1, 1]) q(e * 1.13, e * 0.99, odd ? '#fdf6ff' : '#e8483c'); q(-1.02, 1.02, z % LONG < 3 && z > 3 ? '#ffffff' : k === 4 ? (odd ? '#454064' : '#403b5e') : odd ? '#70707e' : '#6a6a78'); if (odd) for (const l of [-0.5, 0, 0.5]) q(l - 0.014, l + 0.014, '#fff'); }
      for (let j = z + st3 - 1; j >= z; j--) { const l = on.get(j); if (l) for (const f of l) f(); }    }
    s.c.forEach((q, i) => { if (!q[7]) return; const k = 1 - Math.min(1, q[7] / 1.1), x2 = W * (0.12 + 0.76 * ((i + 0.5) / s.c.length)), y2 = 760 - Math.sin(k * 3.1) * 300; g.save(); g.translate(x2, y2 + (1 - k) * 260); g.rotate(Math.sin(t * 6) * 0.1); g.drawImage(carPic(i, Math.floor(t * 8) % 2, false), -80, -145, 160, 145); for (const e of [-1, 1]) { g.fillStyle = HUES[i]; g.beginPath(); g.ellipse(e * 34, -190 + Math.sin(t * 5 + e) * 5, 26, 32, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(e * 34, -158); g.lineTo(e * 22, -90); g.stroke(); } g.restore(); });
    this.map(g, s, c); g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore();
    if (s.stage === 0) { const k = Math.ceil(s.clock - 0.4); if (c.me < 0) pix(g, k > 0 ? String(Math.min(3, k)) : 'Go!', 960, 560, 170, k > 0 ? C.gold : '#7dff6b'); } else if (c.me < 0) { if (s.stage === 2) pix(g, s.won ? 'You made it!' : 'Out of time!', 960, 560, 90, s.won ? C.gold : C.pink); else { const top = Math.max(...s.c.map(q => q[0])), past = top - s.leg * LONG; if (s.leg && past < 110) { pix(g, 'More time!', 960, 470, 66, '#7dff6b'); pix(g, NAMES[Math.min(4, s.leg)], 960, 550, 40, '#fff'); } else if (s.clock < 6 && Math.floor(t * 4) % 2) pix(g, 'Hurry up!', 960, 470, 66, C.pink); } }
  }
  private dark(g: G2, x: number, y: number, r: number) { g.fillStyle = 'rgba(20,10,40,.3)'; g.beginPath(); g.ellipse(x, y, r * 1.1, r * 0.17, 0, 0, 7); g.fill(); }
  private car(g: G2, s: Snap, c: Shot, i: number, p: { x: number; y: number; d: number }, t: number) {
    const q = s.c[i], w = size(p.d) * 0.345, h = w * 0.905, me = c.me === i; this.dark(g, p.x, p.y, w * 0.5); if (q[6] && !q[4] && Math.floor(t * 10) % 2) g.globalAlpha = 0.55; g.save(); g.translate(p.x, p.y + (q[2] > 0.2 ? Math.sin(t * 31 + i) * w * 0.006 : 0)); if (Math.abs(q[1]) > 1.02 && q[2] > 0.1) g.translate(0, -Math.abs(Math.sin(t * 26)) * w * 0.05); if (q[4] > 0) g.scale(0.45 + 0.55 * Math.abs(Math.cos(q[4] * 12.5)), 1); else g.transform(1, q[3] * 0.045, -q[3] * 0.13, 1, 0, 0);
    if (q[5]) for (const e of [-1, 1]) g.drawImage(flamePic(Math.floor(t * 14) % 2), e * w * 0.2 - w * 0.17, -w * 0.06, w * 0.34, w * 0.27); g.drawImage(carPic(i, Math.floor(t * 9 + i) % 2, s.stage === 0 || q[2] < 0.5), -w / 2, -h * 0.968, w, h); g.restore(); g.globalAlpha = 1;
    if (me || (c.me < 0 && (s.stage === 0 || p.d < (t < 9 ? 60 : 26)))) { const f = me ? 0 : Math.max(17, Math.min(26, w * 0.13)), y = p.y - h * 0.98; if (me) { g.fillStyle = HUES[i]; g.beginPath(); g.moveTo(p.x - 13, y - 22); g.lineTo(p.x + 13, y - 22); g.lineTo(p.x, y - 4); g.fill(); } else { g.font = `800 ${f}px Nunito, sans-serif`; const nm = c.name(i), m = Math.min(150, g.measureText(nm).width) + 14; g.fillStyle = 'rgba(12,5,36,.8)'; rr(g, p.x - m / 2, y - f - 4, m, f + 7, 7); g.fill(); txt(g, nm, p.x, y - 3, f, HUES[i], 'center', 150); } }
  }
  private gate(g: G2, a: { x: number; y: number; d: number }, b: { x: number; y: number }, last: boolean, t: number) {
    const w = b.x - a.x, h = w * 0.46, th = w * 0.03; g.fillStyle = '#fff'; g.strokeStyle = '#1a1430'; g.lineWidth = Math.max(1, w * 0.004); for (const x of [a.x, b.x]) { g.beginPath(); g.rect(x - th / 2, a.y - h, th, h); g.fill(); g.stroke(); } const bh = w * 0.11; g.fillStyle = last ? '#1a1430' : '#e8483c'; g.beginPath(); g.rect(a.x - th, a.y - h - bh * 0.4, w + th * 2, bh); g.fill(); g.stroke();
    const n = 20, k = (w + th * 2) / n; for (let i = 0; i < n; i++) for (const r of last ? [0, 1] : [0]) { g.fillStyle = last ? ((i + r) % 2 ? '#fff' : '#1a1430') : (i + Math.floor(t * 4)) % 2 ? '#ffd23f' : '#fff'; if (last) g.fillRect(a.x - th + i * k, a.y - h - bh * 0.4 + (r * bh) / 2, k + 0.5, bh / 2); else { g.beginPath(); g.arc(a.x - th + (i + 0.5) * k, a.y - h + bh * 0.1, k * 0.24, 0, 7); g.fill(); } }
  }
  /** how far everybody has come, along the top */
  private map(g: G2, s: Snap, c: Shot) { if (c.me >= 0) return; const x0 = 330, w = W - 660, y = 34; g.fillStyle = 'rgba(16,8,44,.72)'; rr(g, x0 - 24, y - 20, w + 48, 40, 20); g.fill(); g.fillStyle = '#ffffff55'; g.fillRect(x0, y - 2, w, 4); for (let k = 0; k <= STAGES; k++) { g.fillStyle = k <= s.leg ? C.gold : '#fff'; g.beginPath(); g.arc(x0 + (w * k) / STAGES, y, 8, 0, 7); g.fill(); } s.c.forEach((q, i) => { g.fillStyle = HUES[i]; g.strokeStyle = '#1a1430'; g.lineWidth = 3; g.beginPath(); g.arc(x0 + w * Math.min(1, q[0] / (STAGES * LONG)), y, 11, 0, 7); g.fill(); g.stroke(); }); }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, i => String(Math.floor(s.c[i][8])), (q, i) => { q.save(); q.scale(0.52, 0.52); dog(q, i, HUES[i]); q.restore(); for (let k = 0; k < Math.floor(s.c[i][8]); k++) { q.fillStyle = '#ff5a3c'; q.beginPath(); q.arc(-14 + k * 14, 34, 5, 0, 7); q.fill(); } }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : [34, 28, 25][s.pace], NAMES[Math.min(4, s.leg)]); }
  look() { return { x: 960, y: 640, w: 1420 }; }
  face(_: string, i: number) { return dogPic(i); }
  line(s: Snap, me: number) { const q = s.c[me]; return s.stage === 0 ? 'Engines on!' : s.stage === 2 ? (s.won ? 'You made it!' : 'Out of time!') : `${clock(s.clock)}  ${num(s.pts[me] || 0)}${q ? '  Turbo ' + Math.floor(q[8]) : ''}`; }
}
export const coastShow: Show<Snap> = new Drive();
