// What happened between two views, as a sound: real bowling (audio/R*), bells, and the crowd recorded for Champions (audio/Z*).
// me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import type { View } from './engine';
import { Roll } from './lane';
const bell = (f: number, at = 0, vol = 0.1, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.35); tone(f * 5.4, at, len * 0.2, 'sine', vol * 0.18); };
const bells = (l: number[], gap = 0.12, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
const crowd = (at = 0, big = false) => play(big ? 'Z4_bigcheer' : 'Z3_cheer', big ? 0.45 : 0.32, at, big ? 4 : 1.8);
/** a slide whistle, up or down */
const slide = (at: number, a: number, b: number, len = 0.5) => { tone(a, at, len, 'sine', 0.11, b); tone(a * 2, at, len, 'sine', 0.03, b * 2); };
export const TUNES = { theme: ['R1_pudding_theme', 'J4_folk'], play: ['R2_pudding_play', 'J3_jazz'], last: ['R3_pudding_last', 'R2_pudding_play', 'J3_jazz'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : v.go && v.go.frame === v.frames - 1 ? TUNES.last : TUNES.play; }
/** what is behind it all: the market */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { B3_market: k === 'lobby' || k === 'over' ? 0.2 : 0.13, Y4_wind: v.go && v.go.trick === 'gust' && (k === 'ready' || k === 'aim' || k === 'roll') ? 0.28 : 0.04 }; }
const NEED = ['R4_roll', 'R5_strike', 'R6_pins', 'R7_knock', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z6_gasp', 'Z5_snowball', 'Y4_wind', 'Z1_sleighbells', 'L3_ice', 'N4_laugh'];

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at);
  if (me) { // a phone only speaks up for its owner
    if (!same && a.k === 'ready' && v.go!.who === me) bells([784, 988, 1319], 0.11); if (v.you && was.you && v.you.laid.length > was.you.laid.length) { tone(330, 0, 0.14, 'triangle', 0.1); tone(311, 0.14, 0.14, 'triangle', 0.1); tone(294, 0.28, 0.4, 'triangle', 0.1); } return;
  }
  if (same) { if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) bells([659, 988]); } return; }
  const c = v.go;
  switch (a.k) {
    case 'intro': play('Z1_sleighbells', 0.4); bells([392, 494, 587, 784, 988], 0.14, 0.3); play('R5_strike', 0.7, 1.6); crowd(2.1); break;
    case 'ready':
      if (c!.trick) { play('N4_laugh', 0.5, 0.2, 1.8); if (c!.trick === 'gust') { play('Y4_wind', 0.7, 0.3, 3); } else if (c!.trick === 'ice') play('L3_ice', 0.6, 0.4); else slide(0.4, 900, 240, 0.7); } else bells([523, 659, 784], 0.1); break;
    case 'aim': tone(660, 0, 0.12, 'triangle', 0.06); break;
    case 'roll': {
      const r = new Roll(c!.th!, c!.pins).end(), k = 1 / a.rate, n = r.down().length, first = r.bumps.filter(x => x.k === 'ball')[0], gut = r.bumps.filter(x => x.k === 'gutter')[0], over = (gut || first || { t: r.stop }).t * k;
      play('R4_roll', 0.75, 0, Math.max(0.4, over + 0.1), c!.trick === 'sprout' ? 1.7 : 0.8 + c!.th!.p * 0.4);
      for (const x of r.bumps) { if (x.k === 'jump') { play('R7_knock', 0.8, x.t * k, 0, 0.6); noise(x.t * k, 0.12, 0.16, 180); } if (x.k === 'rail') { tone(240, x.t * k, 0.22, 'triangle', 0.16, 170); play('R7_knock', 0.4, x.t * k); } if (x.k === 'ice') slide(x.t * k, 500, 1500, 0.35); }
      if (r.jumps || r.bumps.some(x => x.k === 'jump')) play('Z6_gasp', 0.4, 0.25);
      if (gut) { play('R7_knock', 0.9, gut.t * k, 0, 0.5); slide(gut.t * k + 0.15, 620, 150, 0.9); }
      if (first) { if (n >= 7) play('R5_strike', 0.95, first.t * k); else if (n >= 3) play('R6_pins', 0.95, first.t * k); else play('R7_knock', 0.9, first.t * k); if (n < 7 && n > 0) r.bumps.filter(x => x.k === 'pin').slice(0, 4).forEach(x => play('R7_knock', 0.35, x.t * k, 0, 1.15)); }
      break;
    }
    case 'show': {
      const n = c!.down.length, all = n === c!.pins.length;
      if (all) { bells([523, 659, 784, 1047, 1319, 1568], 0.08, 0, 0.12); crowd(0.05, c!.ball === 0 || c!.pins.length === 10); play('Z1_sleighbells', 0.35, 0.2); } else if (!n) { play('Z6_aww', 0.45); tone(196, 0, 0.35, 'triangle', 0.13, 140); tone(147, 0.3, 0.6, 'triangle', 0.13, 92); } else if (n >= 7) { bells([659, 784], 0.1); crowd(); } else bell(659, 0, 0.08); break;
    }
    case 'board': bells([392, 494, 587, 784], 0.12); break;
    case 'over': play('Z1_sleighbells', 0.4); play('R5_strike', 0.6); crowd(0.3, true); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.14, 0.4); break;
  }
}
