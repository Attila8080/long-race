// What happened between two views, as a sound. The recordings are the site's own (audio/); the tunes are in compose.mjs.
// me = this phone's player, or '' for the TV. A noise sounds the same whether the house made it or a player did: that is the whole point of it.
import { tone, noise, play, preload, duck, organ } from '../party/audio';
import type { View } from './engine';
export const TUNES = { theme: ['Y5_lastout_theme', 'Q1_lobby'], room: ['Y6_lastout_room'], vault: ['Y7_lastout_vault', 'Y6_lastout_room'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : v.vault ? TUNES.vault : k === 'slam' ? [] : TUNES.room; }
/** what can be heard behind it all */
const BED: Record<string, Record<string, number>> = { cellar: { Z3_drips: 0.28, Z8_drone: 0.2 }, nursery: { Y4_wind: 0.08 }, pantry: { Z4_pot: 0.2, Z8_drone: 0.16 }, lift: { Z8_drone: 0.29, Y4_wind: 0.12 }, gallery: { Z2_clock: 0.24, Z8_drone: 0.12 } };
export function air(v: View): Record<string, number> { const k = v.phase.k; return (k === 'play' || k === 'card') && v.room ? BED[v.room] : k === 'over' || k === 'slam' ? {} : { Y4_wind: 0.1 }; }
const NEED = ['Z9_door', 'X5_creak', 'U4_creak', 'X7_heart', 'Y1_whisper', 'X2_scream', 'X1_thunder', 'X6_steps', 'X8_laugh', 'Y2_stab', 'Z6_gasp', 'N4_laugh', 'Z8_drone', 'Z3_drips', 'Y4_wind', 'Z4_pot', 'Z2_clock'];
export const ready = () => preload(NEED);
const bell = (f: number, at = 0, vol = 0.09, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const coins = (at = 0, n = 3, vol = 0.07) => { for (let i = 0; i < n; i++) { bell(1800 + ((i * 7) % 5) * 260, at + i * 0.055, vol, 0.25); } };
const thud = (at = 0, vol = 0.9) => { tone(74, at, 0.5, 'sine', vol * 0.45, 32); noise(at, 0.3, vol * 0.5, 120, 0.6); };
/** the house's noises, in the order of SIGNS */
export function sign(k: number, n: number) {
  const pan = ((n * 5) % 7) / 3.5 - 0.9; if (k === 0) play(n % 2 ? 'X5_creak' : 'U4_creak', 0.75, 0, 0, 0.75 + (n % 3) * 0.12, pan); else if (k === 1) { noise(0, 1.5, 0.3, 420, 0.5); noise(0.3, 1.6, 0.2, 900, 0.7); play('Y1_whisper', 0.35, 0.2, 2, 0.8, pan); }
  else if (k === 2) { tone(100, 0, 1.1, 'sawtooth', 0.05, 38); noise(0, 0.08, 0.35, 2600, 2); noise(0.9, 0.06, 0.3, 3000, 2); } else for (let i = 0; i < 4; i++) { play('X7_heart', 1.1, i * 0.72, 0.7); tone(66, i * 0.72, 0.16, 'sine', 0.3, 40); tone(58, i * 0.72 + 0.22, 0.14, 'sine', 0.2, 36); }
}
/** one note of the nursery's music box. n: how many have gone before */
const BOX = [76, 72, 67, 72, 76, 79, 77, 74, 71, 74, 77, 81, 79, 76, 72, 67, 69, 72, 76, 72, 74, 71, 67, 65];
export function boxNote(n: number) { const f = 440 * Math.pow(2, (BOX[n % BOX.length] - 69 + (Math.floor(n / BOX.length) % 2 ? 0 : 12)) / 12); bell(f * (1 - Math.min(0.02, n * 0.0002)), 0, 0.055, 1.1); }
/** they are turning round, and then they are looking */
export function turning(stare: boolean) { if (stare) { play('Y2_stab', 0.55, 0, 2.4); } else { play('X5_creak', 0.6, 0.1, 1.2, 1.4); tone(196, 0, 0.9, 'sine', 0.09, 90); } }
/** somebody looks out of the dark at one phone */
export function boo(loud: boolean) { if (loud) { play('X2_scream', 1, 0, 1.7); play('Y2_stab', 0.9, 0, 2); thud(0, 1); } else { play('Y1_whisper', 0.9); tone(90, 0, 0.8, 'sine', 0.16, 50); } }
export const taken = (val: number) => coins(0, val > 60 ? 6 : 2, 0.05);
export const prizeWon = () => { [659, 831, 988, 1319].forEach((f, i) => bell(f, i * 0.07, 0.08)); };
export const hiss = () => noise(0, 0.6, 0.55, 6200, 0.8);
export const bitten = () => { thud(0, 0.7); noise(0, 0.12, 0.7, 1500, 1); tone(520, 0.02, 0.3, 'sawtooth', 0.09, 110); };

export function sounds(v: View, was: View, me: string) {
  if (me) return; const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), r = v.r, q = was.r;
  if (!same) switch (a.k) {
    case 'intro': ready(); play('X1_thunder', 0.7); play('Z9_door', 0.8, 2.4); play('X8_laugh', 0.55, 7.2); organ([38, 45, 50, 53], 0.4, 4, 0.03, 0.4); return;
    case 'card': play('X5_creak', 0.8, 0, 0, 0.8); play('Z9_door', 0.4, 0.8, 0, 1.2); return;
    case 'play': play('X6_steps', 0.7, 0, 2.2); organ([38, 44], 0, 1.8, 0.03, 0.6); return;
    case 'slam': { const n = v.res.filter(x => x.trapped).length; if (n) { duck(0, 5); play('Z9_door', 2.2, 0, 0, 0.75); thud(0, 1.3); thud(0.09, 0.9); play('X1_thunder', 0.7, 0.15); if (v.settings.scares) play('X2_scream', v.settings.scares === 2 ? 0.9 : 0.5, 0.75, 2.2); play('X8_laugh', 0.7, 2.6); } else { play('Z9_door', 1, 0.2); play('Z6_gasp', 0.4, 0); } return; }
    case 'count': v.res.forEach((x, i) => { const at = (0.5 + i * 0.6) * v.sec / 1000; if (x.trapped) thud(at, 0.7); else coins(at, 5, 0.06); }); return;
    case 'stake': play('Z9_door', 1, 0, 0, 0.6); organ([31, 38, 43, 46], 0.4, 3, 0.035, 0.5); return;
    case 'pick': bell(523, 0, 0.09); bell(622, 0.14, 0.09); return;
    case 'open': for (let i = 0; i < 9; i++) { const at = (i * i * -0.018 + i * 0.47) * v.sec / 1000; tone(58, Math.max(0, at), 0.16, 'sine', 0.26, 38); } organ([50, 53, 56, 59], 0, 2.9 * v.sec / 1000, 0.028, 0.15); return;
    case 'dare': play('Y1_whisper', 0.5); return;
    case 'over': if (v.vault && v.vault.end === 'trap') { play('X8_laugh', 0.8); } [57, 60, 64, 69].forEach((n, i) => organ([n - 12, n], 0.3 + i * 0.35, 1.6, 0.03, 0.6)); organ([45, 57, 61, 64, 69, 73], 2, 3, 0.04, 0.8); return;
  }
  if (a.k === 'lobby') { ready(); if (v.players.length > was.players.length) { play('Z9_door', 0.35, 0, 0, 1.3); noise(0, 0.09, 0.3, 190, 1.2); } return; }
  if (r && q && a.k === 'play') {
    for (const g of r.signs) if (!q.signs.some(x => x.id === g.id)) sign(g.k, g.id);
    if (r.out.some((x, i) => x && !q.out[i])) { play('X6_steps', 0.6, 0, 1, 1.35, 0.8); play('X5_creak', 0.45, 0.3, 0.9, 1.3, 0.8); }
    if (r.prizes.some((x, i) => x !== q.prizes[i])) prizeWon(); if (r.hurt.some((x, i) => x > q.hurt[i])) { if (r.room === 'nursery') play('N4_laugh', 0.5, 0, 1.6, 1.5); else { bitten(); play('Z6_gasp', 0.35, 0.1); } }
  }
  const z = v.vault, y = was.vault; if (z && y && z.opened > y.opened) { if (z.boxes[z.box] === 2) { duck(0, 4); play('Y2_stab', 1, 0, 3); thud(0, 1.3); if (v.settings.scares) play('X2_scream', v.settings.scares === 2 ? 0.9 : 0.5, 0.1, 2); } else { prizeWon(); coins(0.3, 9, 0.06); } }
}
