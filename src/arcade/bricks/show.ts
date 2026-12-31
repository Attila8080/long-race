// Wall to Wall on the screen: the wall, the dogs, the balls and the cat, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { BH, BW, HALF, LONG, SECS, TALL, TOP, WIDE, type Snap } from './rules';
import { OX, OY, ballPic, brickPic, catPic, dog, dogPic, facePic, gardenPic, pic, treatPic, woofPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, TREATS = ['Longer!', 'More balls!', 'Woof! Woof!', 'Bowling ball!'], UP = [392, 440, 494, 523, 587, 659, 698, 784, 880, 988, 1047];
class Garden implements Show<Snap> {
  tune = ['A9_bricks_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private word = { t: '', c: '', at: 9 }; private face_: number[] = []; private hop: number[] = []; private note = 0; private trail: Record<number, number[][]> = {}; private built = 9;
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; this.word.at = 9; this.face_ = []; this.hop = []; this.note = 0; this.trail = {}; this.built = 9; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.dogs.length !== b.dogs.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t;
    const two = (q: number[], o: number[] | undefined, x: number): number[] => { if (!o || Math.abs(o[x] - q[x]) + Math.abs(o[x + 1] - q[x + 1]) > 330) return q; const c = q.slice(); c[x] = lin(q[x], o[x], z); c[x + 1] = lin(q[x + 1], o[x + 1], z); return c; }, by = (l: number[][], q: number[]) => l.find(o => o[0] === q[0]);
    return { ...near, t, clock: a.stage === b.stage ? Math.max(0, near.clock - past) : near.clock, dogs: near.dogs.map((q, i) => two(q, other.dogs[i], 0)), balls: near.balls.map(q => two(q, by(other.balls, q), 1)), bones: near.bones.map(q => two(q, by(other.bones, q), 2)), woofs: near.woofs.map(q => two(q, by(other.woofs, q), 1)), cat: Math.abs(a.cat[0] - b.cat[0]) < 200 ? [lin(near.cat[0], other.cat[0], z), near.cat[1]] : near.cat };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff', say = (t: string, c: string) => { this.word = { t, c, at: 0 }; };
    switch (e.k) {
      case 'ready': [349, 440, 523, 698].forEach((f, i) => tone(f, i * 0.11, 0.12, 'triangle', 0.1)); this.fx.clear(); this.built = 0; break; case 'go': tone(1568, 0, 0.1, 'triangle', 0.1); tone(1568, 0.14, 0.24, 'triangle', 0.1); break; case 'stop': [698, 523, 440, 349].forEach((f, i) => tone(f, i * 0.12, 0.15, 'triangle', 0.1)); break;
      case 'brick': { if (this.soon('b', s.t, 0.035)) { this.note = this.soon('n', s.t, 0.5) ? 0 : (this.note + 1) % UP.length; tone(UP[this.note], 0, 0.08, 'triangle', 0.075); noise(0, 0.03, 0.03, 3000); } const row = Math.floor((e.y - TOP) / BH); this.fx.burst(5, x, y, 170, 8, [['#e0604a', '#e8804a', '#f0a84a', '#8cc05a', '#4ab0a8', '#5a90dc', '#9a78dc', '#dc6aa8'][row & 7], '#fff'], 'star', 0.4); if (e.z > 130) this.fx.cry('+' + e.z, x, y, hue); break; }
      case 'chip': if (this.soon('k', s.t, 0.04)) tone(1250, 0, 0.05, 'square', 0.03, 1000); this.fx.burst(3, x, y, 100, 5, ['#d8d8ea'], 'dot', 0.3); break; case 'tick': if (this.soon('t', s.t, 0.06)) tone(520, 0, 0.03, 'triangle', 0.035); break; case 'bat': this.hop[e.who] = s.t; if (this.soon('p', s.t, 0.05)) tone(262, 0, 0.09, 'triangle', 0.11, 390); break;
      case 'whack': this.hop[e.who] = s.t; tone(196, 0, 0.12, 'square', 0.06, 520); noise(0, 0.06, 0.06, 1800); this.fx.burst(6, x, y, 200, 8, [hue, '#fff'], 'star', 0.35); break; case 'swing': if (this.soon('s' + e.who, s.t, 0.2)) tone(300, 0, 0.06, 'sine', 0.035, 420); this.hop[e.who] = s.t; break; case 'serve': tone(330, 0, 0.12, 'triangle', 0.08, 660); break;
      case 'woof': if (this.soon('w', s.t, 0.12)) { tone(300, 0, 0.08, 'sawtooth', 0.06, 180); tone(300, 0.1, 0.08, 'sawtooth', 0.05, 180); } break; case 'drop': if (this.soon('d', s.t, 0.1)) tone(330, 0, 0.35, 'sine', 0.08, 90); this.fx.burst(6, x, y, 130, 8, ['#8ccf6a', hue], 'dot', 0.4); break; case 'new': tone(660, 0, 0.07, 'triangle', 0.05); break;
      case 'treat': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.05, 0.08, 'square', 0.035)); this.fx.cry(TREATS[e.z] || '', x, y - 20, hue); break; case 'miaow': tone(520, 0, 0.35, 'sawtooth', 0.04, 780); tone(760, 0.3, 0.3, 'sawtooth', 0.035, 430); break; case 'cat': tone(900, 0, 0.3, 'sawtooth', 0.06, 300); this.fx.cry('Shoo! +' + e.z, x, y + 30, hue); this.fx.burst(12, x, y, 260, 10, ['#8876b0', '#fff', C.gold], 'star', 0.6); break;
      case 'clear': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.14, 'triangle', 0.1)); play('Z3_cheer', 0.25); say('Wall down!', hue); this.fx.cry('Last brick! +' + e.z, x, y, hue); this.shake = 0.25; break; case 'wall': say('Another wall!', C.gold); this.built = 0; [262, 330, 392].forEach((f, i) => tone(f, i * 0.08, 0.1, 'square', 0.035)); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t; this.built += c.dt; this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); g.translate(OX, OY); if (this.shake > 0) g.translate(Math.sin(t * 90) * 14 * this.shake, Math.cos(t * 70) * 10 * this.shake); g.drawImage(gardenPic(s.rest ? Math.max(1, s.lv - 1) : s.lv), 0, 0, WIDE, TALL);
    /** a new wall drops in, a row at a time from the bottom */
    s.wall.forEach((r, j) => { const late = this.built - (s.wall.length - 1 - j) * 0.06, up = late < 0.35 ? (1 - Math.max(0, late) / 0.35) ** 2 * 420 : 0, y = TOP + (j + 0.5) * BH - up; for (let i = 0; i < r.length; i++) { const k = +r[i]; if (k) pic(g, brickPic(k, j, (i + j) & 1), (i + 0.5) * BW, y, BW, BH); } });
    if (s.cat[0] > -150) pic(g, catPic(Math.floor(t * 7) % 2), s.cat[0], 76 + Math.abs(Math.sin(t * 11)) * -3, 130, 90, s.cat[1] < 0); for (const o of s.woofs) pic(g, woofPic(), o[1], o[2], 24, 44); for (const o of s.bones) pic(g, treatPic(o[1]), o[2] + Math.sin(t * 5 + o[0]) * 5, o[3], 60, 44);
    s.dogs.map((q, i) => ({ q, i })).sort((a, b) => a.q[1] - b.q[1]).forEach(({ q, i }) => {
      const [x, y, dir, whack, long, bark, big] = q, h = long > 0 && !(long < 2 && Math.floor(t * 9) % 2) ? LONG : HALF; if (dir) this.face_[i] = dir; const f = (this.face_[i] ??= i % 2 ? -1 : 1), p = t - (this.hop[i] ?? -9), up = p >= 0 && p < 0.16 ? Math.sin((p / 0.16) * Math.PI) * (whack ? 14 : 8) : 0, step = dir ? Math.floor(t * 11) % 2 : 0; g.fillStyle = 'rgba(10,30,20,.28)'; g.beginPath(); g.ellipse(x, y + 36, h * 0.95, 9, 0, 0, 7); g.fill(); if (i === c.me && s.stage < 2) { g.globalAlpha = 0.8; g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(x, y + 36, h + 14 + Math.sin(t * 5) * 3, 14, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      pic(g, dogPic(i, h, step), x + f * 2, y - 4 - up, h * 2 + 60, 100, f < 0); if (bark > 0 || big > 0) { g.fillStyle = 'rgba(12,5,36,.6)'; g.fillRect(x - 40, y + 42, 80, 7); g.fillStyle = bark > 0 ? '#ffd23f' : '#b08aff'; g.fillRect(x - 40, y + 42, 80 * Math.min(1, bark ? bark / 8 : big / 9), 7); }
      if (c.me < 0 && (s.stage === 0 || s.clock > SECS - 4)) { g.font = '800 22px Nunito, sans-serif'; const w = Math.min(150, g.measureText(c.name(i)).width) + 16, yy = y - (s.dogs.length > 3 && i % 2 === 0 ? 100 : 78); g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, yy - 21, w, 28, 8); g.fill(); txt(g, c.name(i), x, yy, 22, HUES[i], 'center', 150); }
    });
    const live: Record<number, number[][]> = {}; for (const [n, x, y, who, big, on] of s.balls) { const l = (live[n] = this.trail[n] || []); if (l.length && Math.hypot(l[l.length - 1][0] - x, l[l.length - 1][1] - y) > 200) l.length = 0; l.push([x, y]); if (l.length > 7) l.shift(); if (!on) l.forEach((p, k) => { g.globalAlpha = (k / l.length) * 0.35; g.fillStyle = HUES[who] || '#fff'; g.beginPath(); g.arc(p[0], p[1], (big ? 20 : 12) * (0.4 + (k / l.length) * 0.6), 0, 7); g.fill(); }); g.globalAlpha = 1; g.save(); g.translate(x, y); g.rotate(on ? 0 : t * 6 + n); pic(g, ballPic(who, !!big), 0, 0, big ? 50 : 32); g.restore(); } this.trail = live;
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); this.word.at += c.dt; if (c.me < 0) { if (s.stage === 0) pix(g, 'Knock down the wall!', 960, 700, 54, C.gold); else if (s.stage === 2) pix(g, 'Time!', 960, 700, 120, C.gold); else if (s.clock > SECS - 1) pix(g, 'Go!', 960, 700, 130, '#7dff6b'); else if (this.word.at < 1.8) pix(g, this.word.t, 960, 700, 60, this.word.c); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.save(); q.scale(0.62, 0.62); q.translate(-4, 6); dog(q, HUES[i], 48); q.restore(); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : SECS, `Wall ${s.lv}`); }
  look(s: Snap, me: number) { const q = s.dogs[me], w = 1000; return q ? { x: OX + Math.max(w / 2 - 40, Math.min(WIDE - w / 2 + 40, q[0])), y: OY + TALL / 2 + 26, w } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return facePic(i); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Knock down the wall!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}  Wall ${s.lv}`; }
}
export const bricksShow: Show<Snap> = new Garden();
