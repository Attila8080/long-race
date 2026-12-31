// What it sounds like: bells that climb a scale while you keep finding them, springs, cannons, and a tune for each zone.
import { tone, noise, play, preload } from '../party/audio';
import type { Ev, View } from './engine';
const bell = (f: number, at = 0, vol = 0.1, len = 0.6) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.07, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
export const TUNES = { theme: ['A1_pelt_theme', 'O2_buzz_race'], hills: ['A2_pelt_hills', 'A1_pelt_theme'], cold: ['A3_pelt_cold', 'A2_pelt_hills'], boss: ['A4_pelt_stole', 'A3_pelt_cold'] };
export function tune(v: View, boss: boolean): string[] { const k = v.phase.k; if (k !== 'run' && k !== 'intro') return TUNES.theme; return boss || v.zone === 3 ? TUNES.boss : v.zone === 2 ? TUNES.cold : TUNES.hills; }
const SCALE = [784, 880, 988, 1175, 1319, 1568, 1760, 1976]; let run = 0, ranAt = 0; const last: Record<string, number> = {};
/** one thing that happened. soft: to somebody else, on a phone of your own */
export function hear(e: Ev, soft = false) {
  const now = performance.now(), v = soft ? 0.3 : 1; if (now - (last[e.k] || 0) < 50) return; last[e.k] = now;
  switch (e.k) {
    case 'bell': run = now - ranAt < 500 ? Math.min(7, run + 1) : 0; ranAt = now; bell(SCALE[run], 0, 0.055 * v, 0.3); break; case 'gold': bells([784, 988, 1175, 1568, 1976], 0.06, 0, 0.11 * v); break;
    case 'jump': tone(330, 0, 0.16, 'triangle', 0.07 * v, 720); break; case 'bounce': tone(150, 0, 0.3, 'sine', 0.16 * v, 620); noise(0, 0.08, 0.14 * v, 200); break; case 'dart': noise(0, 0.25, 0.14 * v, 1800, 1); tone(500, 0, 0.2, 'triangle', 0.06 * v, 1100); break; case 'twirl': tone(520, 0, 0.18, 'triangle', 0.08 * v, 1040); break; case 'glide': noise(0, 0.35, 0.06 * v, 900, 1); break;
    case 'land': noise(0, 0.06, 0.06 * v, 260); break; case 'roll': tone(240, 0, 0.18, 'triangle', 0.06 * v, 120); break; case 'wind': tone(180 + e.z * 60, 0, 0.16, 'sawtooth', 0.045 * v, 420 + e.z * 120); break; case 'dash': noise(0, 0.32, 0.2 * v, 1300, 1); tone(260, 0, 0.3, 'sawtooth', 0.06 * v, 900); break; case 'skid': noise(0, 0.14, 0.05 * v, 3000, 2); break;
    case 'spring': tone(190, 0, 0.32, 'sine', 0.14 * v, 900); tone(380, 0.03, 0.3, 'triangle', 0.05 * v, 1400); break; case 'pad': tone(300, 0, 0.35, 'sawtooth', 0.05 * v, 1300); noise(0, 0.3, 0.1 * v, 2200, 1); break; case 'bump': bell(620, 0, 0.12 * v, 0.2); tone(180, 0, 0.12, 'square', 0.05 * v, 420); break;
    case 'gun': tone(130, 0, 0.45, 'square', 0.035 * v, 240); break; case 'shot': noise(0, 0.5, 0.4 * v, 160); tone(120, 0, 0.4, 'sine', 0.24 * v, 42); break; case 'smash': tone(420, 0, 0.14, 'square', 0.06 * v, 120); noise(0.01, 0.1, 0.15 * v, 420); bell(1175, 0.05, 0.05 * v, 0.2); break; case 'crate': noise(0, 0.22, 0.24 * v, 600); tone(170, 0, 0.14, 'square', 0.05 * v, 70); break;
    case 'gift': bells([523, 659, 784, 1047], 0.05, 0, 0.1 * v); break; case 'hurt': tone(480, 0, 0.35, 'triangle', 0.12 * v, 160); break; case 'spill': bells([1568, 1319, 1175, 988, 880], 0.045, 0, 0.07 * v); break; case 'shield': noise(0, 0.25, 0.12 * v, 2600, 2); bell(420, 0, 0.1 * v, 0.4); break; case 'gust': noise(0, 0.9, 0.2 * v, 700, 1); break;
    case 'lost': tone(620, 0, 0.6, 'triangle', 0.1 * v, 110); break; case 'back': bells([659, 880], 0.08, 0, 0.07 * v); break; case 'boss': tone(98, 0, 1.4, 'sawtooth', 0.08 * v, 62); tone(147, 0.2, 1.2, 'sawtooth', 0.06 * v, 92); break; case 'bosshit': tone(620, 0, 0.35, 'square', 0.07 * v, 130); noise(0, 0.2, 0.25 * v, 320); break;
    case 'bossdown': play('Z4_bigcheer', 0.35 * v); noise(0, 0.6, 0.3 * v, 200); tone(520, 0, 0.8, 'sawtooth', 0.07 * v, 80); break; case 'fin': play('Z3_cheer', 0.35 * v); bells([523, 659, 784, 1047, 784, 1047], 0.08, 0, 0.1 * v); break;
  }
}
let beep = -1;
/** 3, 2, 1, go, and the last ten seconds: called for every picture */
export function count(v: View, now: number, left: number) {
  const n = v.phase.k === 'intro' ? Math.ceil((v.begin - now) / 1000) : v.phase.k === 'run' ? (left <= 10 && left > 0 ? -Math.ceil(left) : 0) : 50;
  if (n !== beep) { if (n > 0 && n <= 3) tone(440, 0, 0.2, 'square', 0.06); else if (n === 0 && beep > 0 && beep < 4) { tone(880, 0, 0.6, 'square', 0.07); play('Z7_partyhorn', 0.25); } else if (n < 0) tone(990, 0, 0.07, 'square', 0.04); } beep = n;
}
export function turn(v: View, was: View) {
  if (v.phase.k === was.phase.k) { if (v.phase.k === 'lobby' && v.players.length > was.players.length) bells([659, 988]); return; }
  switch (v.phase.k) { case 'intro': bells([392, 523, 659, 784], 0.1, 0.1); preload(['Z3_cheer', 'Z4_bigcheer', 'Z7_partyhorn']); break; case 'result': play('Z3_cheer', 0.3); break; case 'over': play('Z4_bigcheer', 0.45); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.3); break; }
}
