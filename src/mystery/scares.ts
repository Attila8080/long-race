// What makes the manor frightening, on the TV: the light and the dark, lightning, fog, a ghost, and the sound of it all.
// The 'Scares' setting: true is everything; false keeps the lamplight and the gentle sounds, with no flashes, scream or ghost.
// Lightning is one soft double flash, never a strobe.
import { play, preload, tone, noise, organ, echo, duck, bed } from '../party/audio';
import { W, H, type G2 } from '../party/stage';
import type { View } from './engine';
import { T } from './engine';
import { ROOMS, W0, xy } from './board';
import { light, low } from '../party/light';
import { LAMPS, TREE, BX, BY, BW, BH } from './art';

const ALL = ['X1_thunder', 'X2_scream', 'X3_howl', 'X4_owl', 'X5_creak', 'X6_steps', 'X7_heart', 'X8_laugh', 'X9_witch', 'Y1_whisper', 'Y2_stab', 'Y3_organ', 'Y4_wind', 'Z5_pages', 'Z6_gasp', 'Z7_glass', 'Z9_door'];
/** what each weapon sounds like, in the order of WEAPONS */
const ARMS = ['W1_turkey', 'W2_lights', 'W3_knife', 'W4_ice', 'W5_punch', 'W6_cane', 'W7_globe', 'W8_bell'];
/** what you hear while somebody is in a room */
const ROOM_BED: Record<number, Record<string, number>> = { 0: { Y4_wind: 0.5 }, 2: { Z4_pot: 0.6 }, 5: { Z2_clock: 0.7 }, 6: { Z3_drips: 0.8 }, 7: { Z2_clock: 0.5 }, 8: { Z1_fire: 0.8 } };
/** the TV or browser is set to reduce motion: thunder without the flash */
export const CALM = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
/** a clock striking somewhere in the house */
function strike(at = 0, vol = 0.09) { [[196, 1], [392, 0.5], [466, 0.35], [588, 0.25], [784, 0.15]].forEach(([f, a]) => tone(f, at, 2.6 * (0.4 + a * 0.6), 'sine', vol * a)); }
export function knock(times: number, vol = 0.5, at = 0) { for (let i = 0; i < times; i++) { noise(at + i * 0.24, 0.09, vol, 190, 1.2); tone(110, at + i * 0.24, 0.12, 'sine', vol * 0.3, 60); } }
/** one beat of the heart, with a thump under it that a small speaker still carries */
function beat(at: number, vol: number, rate = 1) { play('X7_heart', vol, at, 0.72 / rate, rate); tone(74, at, 0.16, 'sine', vol * 0.32, 42); tone(62, at + 0.24 / rate, 0.14, 'sine', vol * 0.2, 38); }

// ---------- the accusation ----------
/** everything stops here, and the last breath before the answer is silent */
const HUSH = 0.88;
/** when the heart beats during an accusation, in seconds: slow, then faster and faster */
export function beats(total: number) { const out: number[] = [], end = total * HUSH - 0.1; for (let t = total * 0.03; t < end; t += Math.max(0.33, 1.02 - 0.74 * Math.pow(t / end, 1.3))) out.push(t); return out; }
/** one more pipe of the same uneasy chord each time, up to the moment it all stops */
const PIPES: [number, number[]][] = [[0, [26, 38]], [0.1, [45]], [0.2, [50, 53]], [0.31, [56]], [0.42, [59]], [0.52, [62]], [0.6, [65]], [0.67, [68]], [0.73, [71]], [0.78, [74, 77]], [0.82, [80, 83]]];
function build(total: number) {
  const stop = total * HUSH, bs = beats(total); duck(0, total + 1);
  play('Y2_stab', 0.4, 0, 4); bs.forEach((t, i) => { const k = i / bs.length; beat(t, 0.22 + 1.5 * k * k, 1 + k * 0.35); });
  PIPES.forEach(([a, n]) => organ(n, a * total, stop - a * total, 0.024 + a * 0.026, 0.15)); // each voice swells to the end
  // a run up the same chord, quicker every time round
  const run = [62, 65, 68, 71, 74, 71, 68, 65]; let t = total * 0.45, i = 0; while (t < stop - 0.1) { const k = (t / total - 0.45) / (HUSH - 0.45), d = 0.26 - 0.17 * k; organ([run[i % 8] + (k > 0.55 ? 12 : 0) + (k > 0.8 ? 3 : 0)], t, d * 0.85, 0.02 + k * 0.035); t += d; i++; }
  [0.12, 0.28, 0.44].forEach((a, n) => strike(a * total, 0.08 + n * 0.04)); // one stroke for each card
  noise(total * 0.55, stop - total * 0.55, 0.02, 300, 0.4);
}
/** right: one wolf in the silence, then the organ at last finds its major chord, and midnight strikes */
function triumph() {
  const h = T.howl / 1000; duck(0, h + 7); play('X3_howl', 1.3);
  organ([33, 45, 57, 61, 64, 67], h, 0.5, 0.05); organ([26, 38, 50, 57, 62, 66, 69], h + 0.55, 0.95, 0.05); organ([31, 43, 55, 59, 62, 67, 71], h + 1.55, 0.45, 0.05); organ([33, 45, 57, 61, 64, 69, 73], h + 2.05, 0.45, 0.05);
  organ([26, 38, 50, 54, 57, 62, 66, 69, 74, 78], h + 2.55, 3.8, 0.075); [74, 78, 81, 86, 90, 93, 98].forEach((n, i) => tone(440 * Math.pow(2, (n - 69) / 12), h + 2.6 + i * 0.09, 1.6, 'triangle', 0.05));
  for (let i = 0; i < 7; i++) { strike(h + 2.55 + i * 0.7, 0.15); if (i < 5) play('W8_bell', 0.5, h + 2.7 + i * 0.7, 0, 0.8 + (i % 3) * 0.2, i % 2 ? 0.5 : -0.5); }
}
/** wrong: the witch, and the organ running out of air */
function undone(on: boolean) { play('X9_witch', 1.5); organ([26, 38, 44, 50, 53, 56, 59], 0, 2.8, 0.045, 1, 0.55); play('Y3_organ', 0.8, 2.2); if (on) play('X1_thunder', 0.6, 0.4); play('Z9_door', 1, 4.4); duck(0.1, 5); }

type Box = { x: number; y: number; w: number; h: number };
const GLOW = new Map<string, HTMLCanvasElement>();
function glow(c: string) { let v = GLOW.get(c); if (!v) { v = document.createElement('canvas'); v.width = v.height = 128; const g = v.getContext('2d')!, q = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.18, 0.78], [0.42, 0.36], [0.7, 0.1], [1, 0]].forEach(([a, b]) => q.addColorStop(a, `rgba(${c},${b})`)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); GLOW.set(c, v); } return v; }
const Q = 4; // the light is worked out at a quarter of the size, where nobody can tell

export class Scares {
  flashAt = -1e9; darkAt = -1e9; ghostAt = -1e9; ghostRow = 0; eyesAt = -1e9; eyes: number[][] = []; next = 0; last = ''; fog: HTMLCanvasElement | null = null; ready = false;
  /** a device that can't keep up gets no fog, and light worked out every third frame */
  lit: HTMLCanvasElement | null = null; litAt = -1; slow = 0; tick = 0; level = 1; map: HTMLCanvasElement | null = null;
  /** the TV's sounds, and the effects that go with them, when the story moves on */
  event(v: View, was: View) {
    const a = v.phase, b = was.phase, t = performance.now(), on = v.settings.scare !== false;
    if (!this.ready) { echo(0.3); preload(ALL); preload(ARMS); this.ready = true; }
    if (v.haunt && v.haunt.at !== was.haunt?.at) this.spook(v.haunt.what, t);
    if (a.k === 'lobby') { if (v.players.length > was.players.length) knock(3); return; }
    if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
    const where = v.places[v.players[v.turn].suspect], pan = panOf(where), told = v.theories.length;
    switch (a.k) {
      case 'intro': if (on) { this.lightning(t, 0.9); play('X2_scream', 0.7, 1.1); } play('Y4_wind', 0.8, 0.4, 7); {
        // the story, then three cards into the envelope, the seal, and the deal (see opening() in tv.ts)
        const c = T.intro / 1000; organ([26, 38], 0.2, c * 0.52, 0.05, 0.3); organ([50, 53, 56], c * 0.26, c * 0.26, 0.03, 0.5); [0.54, 0.6, 0.66].forEach(q => { noise(q * c, 0.16, 0.5, 2600, 0.8); strike(q * c, 0.07); }); noise(0.75 * c, 0.14, 1, 150, 1); tone(90, 0.75 * c, 0.25, 'sine', 0.3, 45); for (let i = 0; i < 12; i++) noise((0.79 + i * 0.013) * c, 0.05, 0.4, 3200, 1);
      } break;
      case 'turn': strike(); if (!v.players[v.turn].bot) { knock(2, 0.7); } break;
      case 'rolled': if (a.dice.length) for (let i = 0; i < 9; i++) { noise(i * 0.07, 0.05, 0.5, 1500 + (i * 577) % 1400, 3); tone(700 + (i * 311) % 500, i * 0.07, 0.04, 'triangle', 0.05); } break; // bones
      case 'move': {
        const s = a.path.length * T.hop / 1000;
        if (a.tunnel) { play('X5_creak', 1, 0, 0, 0.7); play('Y1_whisper', 0.8, 0.3); play('Y4_wind', 0.8, 0, 3); this.darkAt = t; } else play('X6_steps', 1.3, 0, Math.max(0.6, s), 1, pan * 0.7); break;
      }
      case 'theory': play('X5_creak', 0.9, 0, 0, 1, pan); play('Z9_door', 0.6, 0.7, 0, 1, pan); this.enter(where, pan); break;
      case 'ask': if (a.i === 1) {
        // the weapon itself, and the organ's chord, which has one more note in it with every theory
        play(ARMS[v.theories[told - 1].cards[1] - W0], 1.1, 0.1, 4, 1, pan * 0.5); organ([26, 38, 50, 53, 56, 59, 62, 65, 68].slice(0, 2 + Math.min(7, told)), 0, 2.2, 0.03, 0.5); duck(0.4, 4); if (told % 3 === 0) play('X1_thunder', 0.35, 0.3, 4, 0.75);
      } else beat(0, 0.5 + a.i * 0.1); break;
      case 'show': play('Y1_whisper', 0.8); break;
      case 'end': if (b.k === 'show') { tone(622, 0, 0.5, 'sine', 0.08); tone(587, 0.16, 0.8, 'sine', 0.08); } else { play('Z6_gasp', 1); organ([38, 44, 50, 53, 59, 62], 0.35, 1.7, 0.04, 1); this.darkAt = t + 300; } break;
      case 'accuse': build(T.drum / 1000); if (on) this.lightning(t, 0, 0.4); break;
      case 'wrong': undone(on); if (on) this.lightning(t, 0, 0.15); break;
      case 'over': if (a.why === 'solved') triumph(); else if (a.why === 'escaped') { duck(0.1, 6); play('X8_laugh', 1.2); organ([26, 38, 44, 50, 56], 0, 4, 0.05, 1, 0.7); if (on) this.lightning(t, 0.9); } else { strike(0, 0.12); organ([38, 50, 57, 62, 66, 69], 0.6, 3, 0.05, 0.8); } break;
    }
  }
  red: HTMLCanvasElement | null = null; outTill = 0; shakeAt = -1e9;
  /** something a ghost asked for, from the phone of somebody who is out */
  spook(what: number, t: number) {
    if (what === 0) { knock(3, 1.1); knock(2, 1.3, 1.1); this.shakeAt = t; }
    else if (what === 1) { play('Y4_wind', 1, 0, 5); this.outTill = t + 3600; }
    else if (what === 2) { play('Y1_whisper', 1.3, 0, 0, 0.9, -0.7); play('Y1_whisper', 1.1, 1.4, 0, 1.1, 0.7); this.lookOut(t); }
    else if (what === 3) { this.walk(t); play('Y4_wind', 0.8, 0, 6); play('X6_steps', 1, 0.5, 5, 0.8); }
    else if (what === 4) { play('X5_creak', 1, 0, 0, 0.7); play('Z9_door', 1.8, 1.1, 0, 0.8); this.shakeAt = t + 1100; }
    else this.tune(0.04);
  }
  walk(t: number) { this.ghostAt = t; this.ghostRow = Math.random() < 0.5 ? 0.29 : 0.73; }
  lookOut(t: number) { this.eyesAt = t; this.eyes = Array.from({ length: 4 }, () => [Math.random(), Math.random(), Math.random() * 900]); }
  /** somebody practising, far away or not */
  tune(vol: number) { [[62, 0.5], [61, 0.25], [62, 1.2], [60, 0.25], [58, 0.25], [57, 0.25], [55, 0.25], [54, 0.6], [55, 1.8]].reduce((at, [n, d]) => { organ([n, n - 12], at, d * 0.92, vol, 0.8); return at + d; }, 0); }
  /** how far the picture is knocked sideways this instant */
  shake() { const s = (performance.now() - this.shakeAt) / 500; return CALM || s < 0 || s > 1 ? 0 : Math.sin(s * 40) * 7 * (1 - s); }
  /** a room greets whoever walks in */
  enter(r: number, pan: number) {
    if (r === 1) [62, 65, 69, 68, 65, 62, 61].forEach((n, i) => tone(440 * Math.pow(2, (n - 57) / 12), 1 + i * 0.34, 1.7, 'triangle', 0.07)); // the piano, on its own
    else if (r === 3) play('Z5_pages', 1, 1, 0, 0.9, pan); else if (r === 4) play('Z7_glass', 0.6, 1.1, 0, 1, pan);
  }
  lightning(t: number, thunder: number, at = 0) { if (!CALM) this.flashAt = t + at * 1000; if (thunder) play('X1_thunder', thunder, at + 0.25); }
  /** how bright the lightning is just now, 0 to 1 */
  flash() { const f = (performance.now() - this.flashAt) / 1000; return f < 0 || f > 1.1 ? 0 : f < 0.14 ? 0.7 * (f < 0.05 ? f / 0.05 : 1 - (f - 0.05) / 0.12) : f > 0.42 ? Math.pow(1 - (f - 0.42) / 0.68, 2) * Math.min(1, (f - 0.42) / 0.05) : 0; }
  /** the quiet sounds of the house, and of the room the detective is in */
  air(v: View) { const k = v.phase.k; if (k === 'lobby' || k === 'accuse' || k === 'wrong' || k === 'over') { bed({}); return; } bed({ Z8_drone: 0.45, ...(k === 'move' ? {} : ROOM_BED[v.places[v.players[v.turn].suspect]] || {}) }); }

  /** now and then, while people think, something stirs. The wolf is kept for a right answer */
  stir(v: View, t: number) {
    const quiet = v.phase.k === 'turn' || v.phase.k === 'rolled' || v.phase.k === 'theory' || v.phase.k === 'end', on = v.settings.scare !== false;
    if (!this.next) this.next = t + 9000; if (!quiet || t < this.next) return;
    this.next = t + 14000 + Math.random() * 20000;
    const kinds = on ? ['storm', 'ghost', 'eyes', 'organ', 'wind', 'creak'] : ['eyes', 'organ', 'wind', 'creak'], all = kinds.filter(k => k !== this.last), k = this.last = all[Math.floor(Math.random() * all.length)];
    switch (k) {
      case 'storm': this.lightning(t, 0.7); break;
      case 'ghost': this.walk(t); play('Y1_whisper', 0.9); play('Y4_wind', 0.6, 0, 6); break;
      case 'eyes': this.lookOut(t); play('X4_owl', 0.8, 0, 0, 1, -0.6); break;
      case 'organ': this.tune(0.016); break;
      case 'wind': play('Y4_wind', 0.9, 0, 11); this.darkAt = t; break;
      case 'creak': play('X5_creak', 0.9, 0, 0, 0.8, 0.6); play('X6_steps', 0.9, 1.6, 4, 0.85, 0.4); break;
    }
  }

  // ---------- light ----------
  /** how brightly the house should be lit at this point in the story */
  want(v: View, now: number) {
    const p = v.phase; if (p.k === 'lobby') return 1.15; if (!('at' in p)) return 1; const s = now - p.at; if (performance.now() < this.outTill) return 0;
    if (p.k === 'accuse') return s < T.drum * HUSH ? 0.5 - 0.3 * s / T.drum : 0; if (p.k === 'wrong') return s < 3200 ? 0.1 : 0.7;
    if (p.k === 'over') return p.why === 'solved' ? (s < T.howl ? 0 : 1.9) : 0.7; return p.k === 'ask' || p.k === 'show' ? 0.75 : 1;
  }
  /** darkens the floor plan and lets every lamp, fire and candle light its own corner. at = whoever's turn it is, carrying a candle */
  light(g: G2, v: View, now: number, dt: number, at: { x: number; y: number } | null, house: HTMLCanvasElement | null = null) {
    const t = performance.now(); if (v.phase.k !== 'lobby' && v.phase.k !== 'over') this.stir(v, t); this.air(v);
    const w = this.want(v, now); this.level += (w - this.level) * Math.min(1, dt * (w > 1.5 ? 6 : 2.6));
    const d = (t - this.darkAt) / 1000, gut = d >= 0 && d < 1.8 ? 1 - (0.75 * Math.max(0, Math.sin(d * 6.2)) + 0.15) * (1 - d / 1.8) : 1, l = this.level * gut, fl = this.flash();
    this.slow += ((dt > 0.042 ? 1 : 0) - this.slow) * 0.02; if (low()) this.slow = 1; else if (light.on) this.slow = 0.5; const skip = this.slow > 0.6 && !!this.map && ++this.tick % 3 !== 0;
    if (!this.map) { this.map = document.createElement('canvas'); this.map.width = BW / Q; this.map.height = BH / Q; }
    if (!skip) this.lamps(this.map.getContext('2d')!, t, l, gut, fl, at);
    if (house) {
      // a slow TV gets the house and its light as one picture, made again four or five times a second, and at once in a lightning flash
      if (!this.lit || this.lit.width !== house.width) { this.lit = document.createElement('canvas'); this.lit.width = house.width; this.lit.height = house.height; this.litAt = -1; }
      if (this.litAt < 0 || t - this.litAt > 220 || fl > 0) {
        const m = this.lit.getContext('2d')!, k = house.width / W; this.litAt = t; m.globalCompositeOperation = 'source-over'; m.drawImage(house, 0, 0); m.globalCompositeOperation = 'multiply'; m.drawImage(this.map, BX * k, BY * k, BW * k, BH * k);
      }
      g.drawImage(this.lit, 0, 0, W, H);
    } else { g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(this.map, BX, BY, BW, BH); g.restore(); }
    this.flames(g, t, l);
  }
  lamps(m: G2, t: number, l: number, gut: number, fl: number, at: { x: number; y: number } | null) {
    const base = 0.35 + 0.65 * Math.min(1, l) + Math.max(0, l - 1) * 1.6; m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1;
    m.fillStyle = `rgb(${Math.min(255, 74 * base + 190 * fl) | 0},${Math.min(255, 62 * base + 200 * fl) | 0},${Math.min(255, 104 * base + 215 * fl) | 0})`; m.fillRect(0, 0, BW / Q, BH / Q); m.globalCompositeOperation = 'lighter';
    const put = (x: number, y: number, r: number, c: string, a: number) => { if (a <= 0.01) return; m.globalAlpha = Math.min(1, a); m.drawImage(glow(c), (x - BX - r) / Q, (y - BY - r) / Q, r * 2 / Q, r * 2 / Q); };
    LAMPS.forEach((o, i) => { const q = o.kind === 'fire' ? 0.8 + 0.12 * Math.sin(t / 90 + i) + 0.1 * Math.sin(t / 37 + i * 3) : o.kind === 'candle' ? 0.82 + 0.07 * Math.sin(t / 130 + i * 2) + 0.05 * Math.sin(t / 53 + i) : o.kind === 'moon' ? 0.7 + fl : 0.85; put(o.x, o.y, o.r, o.c, q * (o.kind === 'moon' ? Math.max(0.5, l) : l)); });
    if (at) put(at.x, at.y, 190 + Math.sin(t / 120) * 5, '255,206,140', 0.75 * gut);
  }
  /** the flames themselves, the tree's lights, and sparks from the fire */
  flames(g: G2, t: number, l: number) {
    g.save(); g.globalCompositeOperation = 'lighter'; const a = Math.min(1, l);
    const one = (x: number, y: number, s: number, n: number) => { const h = s * (13 + 3 * Math.sin(t / 70 + n * 2) + 2 * Math.sin(t / 31 + n)), w = s * 4.4, b = Math.sin(t / 160 + n) * s * 1.8; g.globalAlpha = a * 0.5; g.drawImage(glow('255,150,60'), x - s * 20, y - s * 24, s * 40, s * 40); g.globalAlpha = a; [['#ff7a1e', 1], ['#ffd873', 0.6]].forEach(([c, k]) => { const z = k as number; g.fillStyle = c as string; g.beginPath(); g.moveTo(x - w * z, y); g.quadraticCurveTo(x - w * z, y - h * 0.5 * z, x + b * z, y - h * z); g.quadraticCurveTo(x + w * z, y - h * 0.5 * z, x + w * z, y); g.quadraticCurveTo(x, y + w * z, x - w * z, y); g.fill(); }); };
    LAMPS.forEach((o, i) => { if (!o.flame) return; if (o.kind === 'fire') [-28, -10, 9, 27].forEach((q, n) => one(o.x + 12 + (n % 2) * 6, o.y + q + 8, 1.9, i + n * 1.7)); else one(o.x, o.y - 2, o.flame, i); });
    TREE.forEach(o => { const q = 0.35 + 0.65 * Math.max(0, Math.sin(t / 620 + o.n * 1.9)); g.globalAlpha = q * a; g.drawImage(glow(o.c), o.x - 15, o.y - 15, 30, 30); });
    const f = LAMPS.find(o => o.flame === 3)!; for (let n = 0; n < 7; n++) { const s = ((t / 1700 + n * 0.37) % 1); g.globalAlpha = a * (1 - s) * 0.9; g.fillStyle = '#ffb050'; g.fillRect(f.x + 8 - s * 46 + Math.sin(t / 260 + n) * 6, f.y - 34 + n * 11 - s * 26, 2.4, 2.4); }
    g.restore();
  }
  /** what moves in the dark, over the plan */
  haunt(g: G2) { const t = performance.now(), b = { x: BX, y: BY, w: BW, h: BH }; g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); this.watching(g, b, t); this.ghost(g, b, t); if (this.slow < 0.6) this.mist(g, b, t); g.restore(); }
  mist(g: G2, b: Box, t: number) {
    if (!this.fog) { const c = this.fog = document.createElement('canvas'); c.width = 700; c.height = 260; const f = c.getContext('2d')!; for (let i = 0; i < 16; i++) { const x = 110 + (i * 197) % 480, y = 100 + (i * 53) % 60, r = 60 + (i * 31) % 38, q = f.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(170,180,215,.085)'); q.addColorStop(1, 'rgba(170,180,215,0)'); f.fillStyle = q; f.fillRect(x - r, y - r, r * 2, r * 2); } }
    for (let i = 0; i < 5; i++) { const w = 760 + i * 60, x = b.x - w + ((t * (0.012 + i * 0.004) + i * 470) % (b.w + w)); g.drawImage(this.fog, x, b.y + b.h * (0.1 + i * 0.19) + Math.sin(t / 2600 + i) * 14, w, 260); }
  }
  ghost(g: G2, b: Box, t: number) {
    const s = (t - this.ghostAt) / 7000; if (s < 0 || s > 1) return;
    const x = b.x - 80 + s * (b.w + 160), y = b.y + b.h * this.ghostRow + Math.sin(t / 420) * 12, a = Math.sin(s * Math.PI); g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * a; g.drawImage(glow('150,200,255'), -150, -150, 300, 300); g.globalCompositeOperation = 'source-over';
    // a lady in a long veil, trailing off into nothing
    g.globalAlpha = 0.7 * a; const q = g.createLinearGradient(34, -60, -90, 80); q.addColorStop(0, '#f4faff'); q.addColorStop(0.5, 'rgba(190,220,255,.75)'); q.addColorStop(1, 'rgba(150,190,255,0)'); g.fillStyle = q; const u = (n: number) => Math.sin(t / 240 + n) * 7;
    g.beginPath(); g.moveTo(4, -62); g.bezierCurveTo(34, -62, 38, -30, 30, -12); g.bezierCurveTo(44, 10, 36, 46, 26 + u(0), 70); g.quadraticCurveTo(12, 56, 2 + u(1), 78); g.quadraticCurveTo(-14, 60, -34 + u(2), 82); g.quadraticCurveTo(-40, 62, -72 + u(3), 76); g.bezierCurveTo(-46, 40, -36, 10, -24, -14); g.bezierCurveTo(-34, -40, -20, -62, 4, -62); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; [0, 1, 2].forEach(n => { g.beginPath(); g.moveTo(-6 + n * 11, -8); g.quadraticCurveTo(-10 + n * 12, 30, -30 + n * 22 + u(n), 66); g.stroke(); }); g.strokeStyle = 'rgba(235,246,255,.9)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, -2); g.quadraticCurveTo(44, -2 + u(4) * 0.5, 62, -14 + u(4)); g.stroke();
    g.fillStyle = 'rgba(18,16,48,.92)'; [[1, -36, 4.6, 7], [18, -36, 4.6, 7], [11, -19, 4, 8]].forEach(([c, d, w, h]) => { g.beginPath(); g.ellipse(c, d, w, h, 0, 0, 7); g.fill(); }); g.restore();
  }
  watching(g: G2, b: Box, t: number) {
    const s = (t - this.eyesAt) / 6000; if (s < 0 || s > 1) return;
    this.eyes.forEach(([a, c, d], i) => { const x = b.x + (i % 2 ? 0.05 + a * 0.18 : 0.77 + a * 0.18) * b.w, y = b.y + (0.06 + ((i >> 1) + c * 0.8) * 0.44) * b.h, blink = (t + d * 3) % 1900 < 130 ? 0.1 : 1; g.globalAlpha = Math.min(1, Math.sin(s * Math.PI) * 1.6);
      g.drawImage(glow('255,150,30'), x - 40, y - 30, 80, 60); g.fillStyle = '#ffd24a'; [-11, 11].forEach(o => { g.beginPath(); g.ellipse(x + o, y, 7, 6 * blink, 0, 0, 7); g.fill(); }); g.fillStyle = '#1a0a10'; [-11, 11].forEach(o => { g.beginPath(); g.ellipse(x + o, y, 2, 5 * blink, 0, 0, 7); g.fill(); }); }); g.globalAlpha = 1;
  }
  /** 0 to 1: how hard the heart is beating this instant */
  pulse(v: View, now: number) { const p = v.phase; if (p.k !== 'accuse') return 0; const s = (now - p.at) / 1000; let last = -9; for (const t of beats(T.drum / 1000)) if (t <= s) last = t; return Math.max(0, 1 - (s - last) / 0.45) * (0.35 + 0.65 * Math.min(1, s / (T.drum / 1000 * HUSH))); }
  /** over everything: lightning, and the red pulse of an accusation in time with the heartbeat */
  over(g: G2, v: View, w: number, h: number, now: number) {
    const ph = v.phase, f = this.flash();
    if (ph.k === 'accuse' || ph.k === 'wrong') {
      const s = Math.max(0, (now - ph.at) / 1000), hush = ph.k === 'accuse' && s > T.drum / 1000 * HUSH, a = ph.k === 'accuse' ? (hush ? 0 : 0.12 + 0.62 * this.pulse(v, now)) : 0.6 * Math.max(0.2, 1 - s / 5);
      // the red is painted once, and only fades in and out
      const cw = Math.round(w * light.scale), ch = Math.round(h * light.scale); if (!this.red || this.red.width !== cw) { this.red = document.createElement('canvas'); this.red.width = cw; this.red.height = ch; const m = this.red.getContext('2d')!, q = m.createRadialGradient(cw / 2, ch / 2, ch * 0.42, cw / 2, ch / 2, cw * 0.62); q.addColorStop(0, 'rgba(150,0,20,0)'); q.addColorStop(1, 'rgb(150,0,20)'); m.fillStyle = q; m.fillRect(0, 0, cw, ch); }
      if (a > 0.004) { g.globalAlpha = a; g.drawImage(this.red, 0, 0, w, h); g.globalAlpha = 1; } if (hush) { g.fillStyle = 'rgba(3,0,8,.6)'; g.fillRect(0, 0, w, h); }
    }
    if (f > 0) { g.fillStyle = `rgba(214,226,255,${0.3 * f})`; g.fillRect(0, 0, w, h); }
  }
}
/** where on the TV a place is, left to right, for the speakers */
function panOf(p: number) { const x = p < 100 ? ROOMS[p].x + ROOMS[p].w / 2 : xy(p).x; return Math.max(-0.8, Math.min(0.8, (x / 14 - 1) * 0.8)); }
