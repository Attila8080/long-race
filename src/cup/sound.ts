// Tournament Night's sounds: made in code, with the crowd from the other games' recordings.
import { noise, play, preload, tone } from '../party/audio';
import { TUNES } from './scene';
import type { View } from './engine';
export function tune(v: View): string[] { const k = v.phase.k; return k === 'over' ? TUNES.win : k === 'vote' || k === 'ready' || k === 'swap' || k === 'result' ? TUNES.tense : TUNES.theme; }
export const air = (v: View): Record<string, number> => ({ B2_party: v.phase.k === 'over' ? 0.24 : v.phase.k === 'result' || v.phase.k === 'swap' ? 0.06 : 0.15 });
export const bells = (n: number[], gap: number, vol = 0.1) => n.forEach((f, i) => tone(f, i * gap, 0.5, 'triangle', vol));
export const tick = (last: boolean) => tone(last ? 1320 : 880, 0, 0.09, 'square', 0.05);
export const drop = (i: number) => { tone(300 + i * 60, 0, 0.16, 'triangle', 0.14); noise(0, 0.08, 0.1, 900); };
export const count = (n: number) => tone(520 + (n % 12) * 40, 0, 0.05, 'square', 0.03);
export function moment(v: View) {
  switch (v.phase.k) {
    case 'intro': bells([466, 587, 698, 932], 0.12); play('Z3_cheer', 0.4, 0.2, 4); preload(['Z4_bigcheer', 'Z6_aww', 'Z7_partyhorn']); break;
    case 'vote': bells([587, 784], 0.1); if (v.lost) play('Z6_aww', 0.3); break;
    case 'ready': bells([466, 587, 698], 0.09); noise(0, 0.5, 0.12, 1800); break;
    case 'away': bells([698, 932, 1175], 0.07); break;
    case 'table': if (v.news.some(n => n.k === 'out')) play('Z6_aww', 0.45, 0.8); else play('Z3_cheer', 0.35, 0.8, 3); if (v.news.some(n => n.k === 'back')) bells([523, 659, 784, 1047], 0.1); break;
    case 'swap': bells([392, 370, 349, 330], 0.14); break;
    case 'swapped': if (v.deal && v.deal.saved) { play('Z4_bigcheer', 0.35, 0.9, 3); tone(1175, 0.9, 0.6, 'triangle', 0.14); } else { noise(0.8, 0.4, 0.2, 700); play('Z6_aww', 0.35, 1); } break;
    case 'over': play('Z4_bigcheer', 0.5, 0.3); play('Z7_partyhorn', 0.4, 0.9); bells([466, 587, 698, 932, 698, 932, 1175, 1397], 0.13, 0.12); break;
  }
}
