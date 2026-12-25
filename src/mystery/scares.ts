// What makes the manor frightening, on the TV: gloom, fog, lightning, a ghost and eyes in the dark, each with its sound.
// The 'Scares' setting: true is everything; false keeps the gloom and the gentle sounds, with no flashes, scream or ghost.
// Lightning is one soft double flash, never a strobe.
import { play, preload, tone, noise } from '../party/audio';
import type { G2 } from '../party/stage';
import type { View } from './engine';
import { T } from './engine';

const ALL = ['X1_thunder', 'X2_scream', 'X3_howl', 'X4_owl', 'X5_creak', 'X6_steps', 'X7_heart', 'X8_laugh', 'X9_witch', 'Y1_whisper', 'Y2_stab', 'Y3_organ', 'Y4_wind'];
/** the TV or browser is set to reduce motion: thunder without the flash */
const CALM = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
type Box = { x: number; y: number; w: number; h: number };
/** a clock striking somewhere in the house */
function strike(at = 0, vol = 0.09) { [[196, 1], [392, 0.5], [466, 0.35], [588, 0.25], [784, 0.15]].forEach(([f, a]) => tone(f, at, 2.6 * (0.4 + a * 0.6), 'sine', vol * a)); }
export function knock(times: number, vol = 0.5) { for (let i = 0; i < times; i++) { noise(i * 0.24, 0.09, vol, 190, 1.2); tone(110, i * 0.24, 0.12, 'sine', vol * 0.3, 60); } }

export class Scares {
  flashAt = -1e9; darkAt = -1e9; ghostAt = -1e9; ghostRow = 0; eyesAt = -1e9; eyes: number[][] = []; next = 0; last = ''; fog: HTMLCanvasElement | null = null; ready = false; seed = 0;
  /** the TV's sounds, and the effects that go with them, when the story moves on */
  event(v: View, was: View) {
    const a = v.phase, b = was.phase, t = performance.now(), on = v.settings.scare !== false;
    if (!this.ready) { preload(ALL); this.ready = true; }
    if (a.k === 'lobby') { if (v.players.length > was.players.length) knock(3); return; }
    if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
    switch (a.k) {
      case 'intro': if (on) { this.lightning(t, 0.9); play('X2_scream', 0.7, 1.1); } play('Y4_wind', 0.8, 0.4, 7); for (let i = 0; i < 3; i++) strike(2.6 + i * 1.3); break;
      case 'turn': strike(); break;
      case 'rolled': if (a.dice.length) for (let i = 0; i < 9; i++) { noise(i * 0.07, 0.05, 0.5, 1500 + (i * 577) % 1400, 3); tone(700 + (i * 311) % 500, i * 0.07, 0.04, 'triangle', 0.05); } break; // bones
      case 'move': {
        const s = a.path.length * T.hop / 1000;
        if (a.tunnel) { play('X5_creak', 1, 0, 0, 0.7); play('Y1_whisper', 0.8, 0.3); play('Y4_wind', 0.8, 0, 3); this.darkAt = t; } else play('X6_steps', 1.3, 0, Math.max(0.6, s)); break;
      }
      case 'theory': play('X5_creak', 1); break;
      case 'ask': if (a.i === 1) { play('X1_thunder', 0.35, 0, 4, 0.75); tone(98, 0, 1.6, 'triangle', 0.14); tone(104, 0, 1.6, 'triangle', 0.1); } else knock(1, 0.4); break;
      case 'show': play('Y1_whisper', 0.8); break;
      case 'end': if (b.k === 'show') { tone(622, 0, 0.5, 'sine', 0.08); tone(587, 0.16, 0.8, 'sine', 0.08); } else { play('X9_witch', 0.9); this.darkAt = t; } break;
      case 'accuse': play('Y2_stab', 0.9, 0, 5); for (let s = 0; s < T.drum / 1000; s += 3.64) play('X7_heart', 1, s, Math.min(3.64, T.drum / 1000 - s)); if (on) this.lightning(t, 0, 0.4); break;
      case 'wrong': play('X8_laugh', 1); play('Y3_organ', 0.8, 0.6); this.darkAt = t; if (on) this.lightning(t, 0.6, 0.7); break;
      case 'over': if (a.why === 'escaped') { play('X8_laugh', 1); play('X3_howl', 0.8, 1.8); if (on) this.lightning(t, 0.9); } else { if (on) this.lightning(t, 0.6); strike(0, 0.12); [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.9 + i * 0.12, 1.5, 'triangle', 0.08)); } break;
    }
  }
  lightning(t: number, thunder: number, at = 0) { if (!CALM) this.flashAt = t + at * 1000; if (thunder) play('X1_thunder', thunder, at + 0.25); }

  /** now and then, while people think, something stirs */
  stir(v: View, t: number) {
    const quiet = v.phase.k === 'turn' || v.phase.k === 'rolled' || v.phase.k === 'theory' || v.phase.k === 'end', on = v.settings.scare !== false;
    if (!this.next) this.next = t + 9000; if (!quiet || t < this.next) return;
    this.next = t + 14000 + Math.random() * 20000;
    const kinds = on ? ['storm', 'ghost', 'eyes', 'howl', 'wind', 'creak'] : ['eyes', 'howl', 'wind', 'creak'], all = kinds.filter(k => k !== this.last), k = this.last = all[Math.floor(Math.random() * all.length)];
    switch (k) {
      case 'storm': this.lightning(t, 0.7); break;
      case 'ghost': this.ghostAt = t; this.ghostRow = Math.random() < 0.5 ? 0.29 : 0.73; play('Y1_whisper', 0.9); play('Y4_wind', 0.6, 0, 6); break;
      case 'eyes': this.eyesAt = t; this.eyes = Array.from({ length: 4 }, () => [Math.random(), Math.random(), Math.random() * 900]); play('X4_owl', 0.8); break;
      case 'howl': play('X3_howl', 0.7); break;
      case 'wind': play('Y4_wind', 0.9, 0, 11); this.darkAt = t; break;
      case 'creak': play('X5_creak', 0.9, 0, 0, 0.8); play('X6_steps', 0.9, 1.6, 4, 0.85); break;
    }
  }

  /** over the floor plan, under everything written. at = whoever's turn it is, holding the only candle */
  gloom(g: G2, v: View, b: Box, at: { x: number; y: number } | null) {
    const t = performance.now(); if (v.phase.k !== 'over') this.stir(v, t);
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
    // the lights gutter, twice, and come back
    const d = (t - this.darkAt) / 1000, gutter = d >= 0 && d < 1.8 ? 0.42 * Math.max(0, Math.sin(d * 6.2)) * (1 - d / 1.8) + 0.1 * (1 - d / 1.8) : 0;
    const x = at ? at.x : b.x + b.w / 2, y = at ? at.y : b.y + b.h / 2, r = 330 + Math.sin(t / 130) * 5 + Math.sin(t / 47) * 3;
    const q = g.createRadialGradient(x, y, 40, x, y, r * 2.4); q.addColorStop(0, `rgba(255,176,84,${0.12 * (1 - gutter)})`); q.addColorStop(0.24, `rgba(30,12,30,${0.1 + gutter})`); q.addColorStop(0.62, `rgba(8,3,20,${0.4 + gutter})`); q.addColorStop(1, `rgba(5,2,16,${Math.min(0.92, 0.56 + gutter)})`);
    g.fillStyle = q; g.fillRect(b.x, b.y, b.w, b.h);
    this.watching(g, b, t); this.ghost(g, b, t); this.mist(g, b, t);
    g.restore();
  }
  mist(g: G2, b: Box, t: number) {
    if (!this.fog) { const c = this.fog = document.createElement('canvas'); c.width = 700; c.height = 260; const f = c.getContext('2d')!; for (let i = 0; i < 16; i++) { const x = 110 + (i * 197) % 480, y = 100 + (i * 53) % 60, r = 60 + (i * 31) % 38, q = f.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(190,200,225,.13)'); q.addColorStop(1, 'rgba(190,200,225,0)'); f.fillStyle = q; f.fillRect(x - r, y - r, r * 2, r * 2); } }
    for (let i = 0; i < 5; i++) { const w = 760 + i * 60, x = b.x - w + ((t * (0.012 + i * 0.004) + i * 470) % (b.w + w)); g.globalAlpha = 0.9; g.drawImage(this.fog, x, b.y + b.h * (0.1 + i * 0.19) + Math.sin(t / 2600 + i) * 14, w, 260); } g.globalAlpha = 1;
  }
  ghost(g: G2, b: Box, t: number) {
    const s = (t - this.ghostAt) / 7000; if (s < 0 || s > 1) return;
    const x = b.x - 80 + s * (b.w + 160), y = b.y + b.h * this.ghostRow + Math.sin(t / 420) * 12; g.save(); g.translate(x, y); g.globalAlpha = 0.62 * Math.sin(s * Math.PI);
    const q = g.createRadialGradient(0, 0, 10, 0, 0, 120); q.addColorStop(0, 'rgba(190,225,255,.6)'); q.addColorStop(1, 'rgba(190,225,255,0)'); g.fillStyle = q; g.fillRect(-120, -120, 240, 240);
    g.fillStyle = '#e8f3ff'; g.beginPath(); g.moveTo(-34, 58); g.bezierCurveTo(-40, -10, -34, -56, 4, -56); g.bezierCurveTo(40, -56, 40, -10, 32, 40); for (let i = 0; i < 4; i++) g.quadraticCurveTo(24 - i * 17, 74 + Math.sin(t / 180 + i) * 8, 16 - i * 17, 48); g.lineTo(-62, 66); g.closePath(); g.fill();
    g.fillStyle = '#1a1030'; [[-6, -24, 5, 8], [16, -24, 5, 8], [5, -2, 6, 11]].forEach(([a, c, w, h]) => { g.beginPath(); g.ellipse(a, c, w, h, 0, 0, 7); g.fill(); }); g.restore();
  }
  watching(g: G2, b: Box, t: number) {
    const s = (t - this.eyesAt) / 6000; if (s < 0 || s > 1) return;
    this.eyes.forEach(([a, c, d], i) => { const x = b.x + (i % 2 ? 0.05 + a * 0.18 : 0.77 + a * 0.18) * b.w, y = b.y + (0.06 + ((i >> 1) + c * 0.8) * 0.44) * b.h, blink = (t + d * 3) % 1900 < 130 ? 0.1 : 1; g.globalAlpha = Math.min(1, Math.sin(s * Math.PI) * 1.6);
      g.shadowColor = '#ffb020'; g.shadowBlur = 16; g.fillStyle = '#ffd24a'; [-11, 11].forEach(o => { g.beginPath(); g.ellipse(x + o, y, 7, 6 * blink, 0, 0, 7); g.fill(); }); g.shadowBlur = 0; g.fillStyle = '#1a0a10'; [-11, 11].forEach(o => { g.beginPath(); g.ellipse(x + o, y, 2, 5 * blink, 0, 0, 7); g.fill(); }); }); g.globalAlpha = 1;
  }
  /** over everything: lightning, and the red pulse of an accusation in time with the heartbeat */
  over(g: G2, v: View, w: number, h: number, now: number) {
    const ph = v.phase, t = performance.now(), f = (t - this.flashAt) / 1000;
    if (ph.k === 'accuse' || ph.k === 'wrong') {
      const s = Math.max(0, (now - ph.at) / 1000), beat = ph.k === 'accuse' ? 0.22 + 0.3 * Math.pow(Math.max(0, Math.sin((s / 0.91) * Math.PI * 2 - 0.4)), 3) : 0.5 * Math.max(0.25, 1 - s / 4), q = g.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.62);
      q.addColorStop(0, 'rgba(150,0,20,0)'); q.addColorStop(1, `rgba(150,0,20,${beat})`); g.fillStyle = q; g.fillRect(0, 0, w, h);
    }
    if (f >= 0 && f < 1.1) { const a = f < 0.14 ? 0.5 * (f / 0.05 > 1 ? 1 - (f - 0.05) / 0.12 : f / 0.05) : f > 0.42 ? 0.62 * Math.pow(1 - (f - 0.42) / 0.68, 2) * Math.min(1, (f - 0.42) / 0.05) : 0; if (a > 0) { g.fillStyle = `rgba(214,226,255,${a})`; g.fillRect(0, 0, w, h); } }
  }
}
