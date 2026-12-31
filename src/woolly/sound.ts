// What it sounds like: wool that plinks up a scale, springs, beasts, and a tune for each kind of world.
import { tone, noise, play, preload } from '../party/audio';
import type { Ev, View } from './engine';
import { cell, type World } from './world';
const bell = (f: number, at = 0, vol = 0.1, len = 0.7) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.08, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
export const TUNES = { theme: ['W1_woolly_theme', 'J4_folk'], bright: ['W2_woolly_run', 'W1_woolly_theme'], dark: ['W3_woolly_caves', 'W2_woolly_run'], boss: ['W4_woolly_moth', 'W3_woolly_caves'] };
export function tune(v: View, boss: boolean): string[] { const k = v.phase.k; if (k !== 'play' && k !== 'intro') return TUNES.theme; return boss ? TUNES.boss : v.world === 4 || v.world === 5 || v.world === 2 ? TUNES.dark : TUNES.bright; }
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319]; let run = 0, ranAt = 0;
let last: Record<string, number> = {};
/** one thing that happened. soft: it was somebody else, on a phone of your own */
export function hear(e: Ev, L: World, soft = false) {
  const now = performance.now(), v = soft ? 0.35 : 1; if (now - (last[e.k] || 0) < 45) return; last[e.k] = now;
  switch (e.k) {
    case 'take': if (cell(L, e.i % L.w, Math.floor(e.i / L.w)) === 'P') bells([784, 988, 1175, 1568], 0.06, 0, 0.1 * v); else { run = now - ranAt < 700 ? Math.min(7, run + 1) : 0; ranAt = now; bell(SCALE[run], 0, 0.07 * v, 0.35); } break;
    case 'jump': tone(300, 0, 0.16, 'triangle', 0.07 * v, 620); break; case 'air': tone(440, 0, 0.18, 'triangle', 0.08 * v, 940); break; case 'land': noise(0, 0.07, 0.07 * v, 260); break; case 'twirl': noise(0, 0.22, 0.08 * v, 1500, 1.2); break;
    case 'spring': tone(190, 0, 0.32, 'sine', 0.13 * v, 860); tone(380, 0.03, 0.3, 'triangle', 0.05 * v, 1300); break; case 'head': tone(130, 0, 0.09, 'square', 0.04 * v, 90); break; case 'slam': noise(0, 0.22, 0.3 * v, 130); tone(110, 0, 0.25, 'sine', 0.2 * v, 48); break;
    case 'open': if (cell(L, e.i % L.w, Math.floor(e.i / L.w)) === 'X') { noise(0, 0.16, 0.18 * v, 500); tone(200, 0, 0.1, 'square', 0.04 * v, 90); } else { tone(150, 0, 0.09, 'square', 0.05 * v, 240); bells([659, 880, 1109], 0.05, 0.04, 0.08 * v); } break;
    case 'got': bells([523, 659, 784, 1047, 1319], 0.06, 0, 0.1 * v); break; case 'bop': tone(420, 0, 0.14, 'square', 0.06 * v, 120); noise(0.01, 0.09, 0.14 * v, 420); break;
    case 'boss': play('Z4_bigcheer', 0.35 * v); tone(520, 0, 0.7, 'sawtooth', 0.07 * v, 90); noise(0, 0.4, 0.3 * v, 220); break; case 'begin': tone(98, 0, 1.6, 'sawtooth', 0.07 * v, 62); tone(147, 0.2, 1.4, 'sawtooth', 0.05 * v, 92); noise(0.1, 1.2, 0.14 * v, 300); break;
    case 'lost': noise(0, 0.25, 0.13 * v, 900, 2); tone(520, 0, 0.35, 'triangle', 0.09 * v, 200); break; case 'bubble': case 'late': tone(300, 0, 0.5, 'sine', 0.11 * v, 1100); play('Z6_aww', 0.16 * v); break; case 'pop': tone(900, 0, 0.07, 'sine', 0.13 * v, 1700); noise(0, 0.05, 0.1 * v, 2400); break;
    case 'throw': tone(620, 0, 0.15, 'triangle', 0.06 * v, 260); break; case 'splat': play('Z5_snowball', 0.4 * v); break; case 'lamp': bells([587, 880], 0.1, 0, 0.07 * v); break; case 'home': play('Z3_cheer', 0.35 * v); bells([523, 659, 784, 1047, 784, 1047], 0.09, 0, 0.1 * v); break;
  }
}
let beep = -1;
/** 3, 2, 1, go: called for every picture */
export function count(v: View, now: number) { const n = v.phase.k === 'intro' ? Math.ceil((v.begin - now) / 1000) : 0; if (n !== beep) { if (n > 0 && n <= 3) tone(440, 0, 0.2, 'square', 0.06); else if (n === 0 && beep === 1) { tone(880, 0, 0.6, 'square', 0.07); play('Z7_partyhorn', 0.25); } } beep = n; }
export function turn(v: View, was: View) {
  if (v.phase.k === was.phase.k) { if (v.phase.k === 'lobby' && v.players.length > was.players.length) bells([659, 988]); return; }
  switch (v.phase.k) { case 'intro': play('Z1_sleighbells', 0.35); bells([392, 494, 587, 784], 0.12, 0.15); preload(['Z3_cheer', 'Z4_bigcheer', 'Z5_snowball', 'Z6_aww', 'Z7_partyhorn']); break; case 'result': bells([523, 659, 784, 1047], 0.12); play('Z3_cheer', 0.3); break; case 'over': play('Z4_bigcheer', 0.45); play('Z7_partyhorn', 0.4, 0.6); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.3); break; }
}
