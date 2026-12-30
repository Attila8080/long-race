// What happened between two views, as a sound. The recordings are the site's own (audio/); the tunes are in compose.mjs. All of it comes from the TV, or from
// the hosting phone when there is none: a sound from the pocket of somebody hiding would give them away.
import { tone, noise, play, preload, duck, organ } from '../party/audio';
import type { View } from './engine';
export const TUNES = { theme: ['D1_dawn_theme', 'Q1_lobby'], town: ['D2_dawn_town'], hunt: ['D3_dawn_hunt', 'D2_dawn_town'] };
/** the last hours, and any hour with one person left, have the quicker tune. A search has none: you should hear every board creak */
export function tune(v: View): string[] { const k = v.phase.k, q = v.night; if (k === 'lobby' || k === 'dawn' || k === 'over' || k === 'brief') return TUNES.theme; if (k === 'search' || k === 'after') return []; return q && (q.hour >= q.hours - 2 || q.role.filter(r => r === 0).length === 1) ? TUNES.hunt : TUNES.town; }
export function air(v: View): Record<string, number> { const k = v.phase.k; return k === 'search' || k === 'after' ? { Z8_drone: 0.26, Z2_clock: 0.12 } : k === 'over' || k === 'dawn' ? {} : { Y4_wind: 0.16 }; }
const NEED = ['Z9_door', 'X5_creak', 'U4_creak', 'X7_heart', 'Y1_whisper', 'X2_scream', 'X6_steps', 'Y2_stab', 'Z6_gasp', 'Z8_drone', 'Y4_wind', 'Z2_clock', 'X3_howl', 'F4_meow', 'W8_bell'];
const bell = (f: number, at = 0, vol = 0.09, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const thud = (at = 0, vol = 0.9) => { tone(74, at, 0.5, 'sine', vol * 0.45, 32); noise(at, 0.3, vol * 0.5, 120, 0.6); };
const beat = (at: number, vol = 1) => { tone(62, at, 0.17, 'sine', 0.36 * vol, 38); tone(54, at + 0.24, 0.15, 'sine', 0.24 * vol, 34); };
const phone = (at = 0) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) tone(i % 2 ? 1180 : 980, at + k * 0.5 + i * 0.045, 0.045, 'square', 0.022); };
const shutter = (at = 0) => { noise(at, 0.05, 0.5, 3400, 1.5); noise(at + 0.09, 0.06, 0.4, 2400, 1.5); };
const engine = (at = 0) => { tone(58, at, 2.4, 'sawtooth', 0.07, 96); noise(at, 2.2, 0.16, 240, 0.8); };
const coins = (at = 0) => { for (let i = 0; i < 6; i++) bell(1700 + ((i * 7) % 5) * 260, at + i * 0.06, 0.05, 0.25); };
/** a breath let go in the dark */
export const puff = (pan = 0) => { noise(0, 0.35, 0.8, 1100, 0.9); noise(0.28, 0.6, 0.65, 620, 0.8); play('Y1_whisper', 0.35, 0, 0.7, 1.3, pan); };
/** heard again and again while anybody is searching: hearts, quicker as the time runs out */
export function pulse(n: number, late: boolean) { beat(0, late ? 1 : 0.7); if (n % 4 === 1) play(n % 8 === 1 ? 'X6_steps' : 'X5_creak', 0.4, 0.1, 1.1, 0.8 + (n % 3) * 0.12, ((n * 5) % 7) / 3.5 - 0.9); }
export const clueSound = (k: string) => { if (k === 'cam') { shutter(); shutter(0.3); } else if (k === 'seen') phone(); else if (k === 'prints') { for (let i = 0; i < 4; i++) noise(i * 0.2, 0.13, 0.55, 900, 0.8); } else play('X5_creak', 0.5); };

export function sounds(v: View, was: View) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), q = v.night, z = was.night, sec = v.sec / 1000;
  if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) { play('Z9_door', 0.35, 0, 0, 1.3); bell(880, 0.05, 0.05); } return; }
  if (!same) switch (a.k) {
    case 'brief': preload(NEED); play('X3_howl', 0.55, 0.6); play('W8_bell', 0.5, 0); organ([38, 45, 50, 53], 0.2, 3.6, 0.028, 0.4); return;
    case 'choose': play('W8_bell', 0.4, 0, 2.4, 0.8); return;
    case 'go': engine(); return;
    case 'search': play('Z9_door', 1.1, 0, 0, 0.8); thud(0.02, 0.8); play('X6_steps', 0.7, 0.5, 2); return;
    case 'after': if (q && q.clues.some(c => c.k === 'gone')) coins(0.4 * sec); return;
    case 'dawn': [57, 64, 69, 73, 76].forEach((n, i) => bell(440 * Math.pow(2, (n - 69) / 12), i * 0.16, 0.09, 1.6)); organ([45, 57, 61, 64], 0, 3, 0.03, 0.4); return;
    case 'over': [57, 60, 64, 69].forEach((n, i) => organ([n - 12, n], 0.2 + i * 0.35, 1.6, 0.03, 0.6)); organ([45, 57, 61, 64, 69, 73], 1.9, 3, 0.04, 0.8); return;
  }
  if (a.k === 'choose' && q && z) { if (q.in.filter(x => x).length > z.in.filter(x => x).length) { noise(0, 0.05, 0.25, 1800, 1); tone(520, 0, 0.08, 'triangle', 0.05); } return; }
  if (a.k !== 'search' || !q || !z) return;
  for (const p of q.puffs) if (!z.puffs.some(x => x.id === p.id)) puff(p.k % 2 ? 0.5 : -0.5);
  for (const o of q.opens) if (!z.opens.some(x => x.id === o.id)) {
    play('Z9_door', 1.4, 0, 0, 1.15); if (o.found.length) { duck(0, 3); thud(0, 1.4); play('Y2_stab', 1, 0, 3); if (v.settings.scares) play('X2_scream', 0.85, 0.08, 1.8); } else { thud(0, 0.7); if (o.id % 2) play('F4_meow', 0.6, 0.3); else play('Z6_gasp', 0.4, 0.2); }
  }
}
/** a door handle turning */
export const handle = () => { play('U4_creak', 0.9, 0, 1.1, 0.8); tone(110, 0, 1, 'sine', 0.12, 240); };
