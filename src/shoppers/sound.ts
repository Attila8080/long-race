// What happened between two views, as a sound: a shop till, a shop bell, a ratcheting wheel. The crowd was recorded for Champions (audio/Z*).
// me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import type { View } from './engine';
/** when each reveal lands on the TV, in ms from the start of its phase. The phones wait for the same moment */
export const LAND = { bids: 4200, ladder: 3400, hilo: 1600, line: 5000, snow: 4800, stock: 8200, drop: 7600, wheel: 4300, fshow: 9800 };
export const landAt = (v: View): number => { const k = v.phase.k; return k === 'show' ? LAND[v.round!.game as keyof typeof LAND] : k === 'bids' ? LAND.bids : k === 'drop' ? LAND.drop : k === 'fshow' ? LAND.fshow : 0; };

const bell = (f: number, at = 0, vol = 0.1, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.35); };
const run = (l: number[], gap = 0.11, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
export const till = (at = 0) => { noise(at, 0.05, 0.3, 2600, 2); noise(at + 0.09, 0.07, 0.25, 900, 1.5); bell(2093, at + 0.16, 0.13, 1.1); bell(2637, at + 0.18, 0.08, 1); };
export const pop = (at = 0, f = 620) => tone(f, at, 0.09, 'triangle', 0.1, f * 1.5);
export const tock = (hi = false) => tone(hi ? 1250 : 940, 0, 0.05, 'square', 0.045);
export const rung = (n: number) => tone(330 * Math.pow(1.03, n), 0, 0.07, 'triangle', 0.09);
export const fall = (at = 0) => { tone(900, at, 1.1, 'sine', 0.12, 110); play('Z5_snowball', 0.6, at + 1.1); };
export const flip = (at = 0) => { noise(at, 0.06, 0.22, 3200, 1.5); tone(880, at + 0.03, 0.08, 'triangle', 0.08); };
export const good = (at = 0) => run([523, 659, 784, 1047], 0.09, at);
const shopBell = (at = 0) => { bell(1568, at, 0.12); bell(1976, at + 0.13, 0.12); };
const buzz = (at = 0) => { tone(150, at, 0.5, 'sawtooth', 0.09); tone(142, at, 0.5, 'sawtooth', 0.07); };
const roll = (len: number, at = 0) => { const n = Math.floor(len / 0.055); for (let i = 0; i < n; i++) noise(at + i * 0.055, 0.05, 0.05 + (0.13 * i) / n, 210, 1.5); };
/** the wheel's ratchet, slowing down */
const ratchet = (len: number) => { for (let t = 0, i = 0; t < len; i++) { noise(t, 0.03, 0.2, 1900 + (i % 2) * 300, 4); t += 0.035 + 0.3 * Math.pow(t / len, 4); } };
const crowd = (at = 0, big = false) => play(big ? 'Z4_bigcheer' : 'Z3_cheer', big ? 0.4 : 0.3, at, big ? 4 : 1.8), aww = (at = 0) => play('Z6_aww', 0.35, at);

/** composed in code for this game (see compose.mjs); each falls back to a tune the site already has */
export const TUNES = { theme: ['W1_shop_theme', 'J3_jazz'], play: ['W2_shop_play', 'J2_lofi'], final: ['W3_shop_final', 'W2_shop_play', 'J2_lofi'] };
export function tune(v: View): string[] { const k = v.phase.k; return ['lobby', 'intro', 'over'].includes(k) ? TUNES.theme : ['wheelintro', 'spin', 'stick', 'respin', 'wheelshow', 'finalintro', 'win1', 'win2', 'fbid', 'fshow'].includes(k) ? TUNES.final : TUNES.play; }
/** what is behind it all: the shopping street on Christmas Eve */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { B3_market: ['lobby', 'intro', 'over', 'doors'].includes(k) ? 0.24 : ['spin', 'respin', 'fbid'].includes(k) ? 0.07 : 0.14 }; }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), y = v.you, z = was.you;
  if (me) { // a phone only speaks up for its owner
    if (!same && (['bid', 'aim', 'stick', 'win1', 'fbid'].includes(a.k) || (a.k === 'play') || (a.k === 'doors' && v.round!.picker === me))) run([784, 1175], 0.1, 0, 0.07);
    if (y && z && y.noteN !== z.noteN) buzz();
    if (y && z && same && y.hist.length > z.hist.length) { const r = y.hist[y.hist.length - 1].r; if (r === 'hit') till(); else if (r === 'up') tone(440, 0, 0.18, 'triangle', 0.12, 720); else tone(520, 0, 0.18, 'triangle', 0.12, 300); }
    return;
  }
  if (same) {
    if (a.k === 'lobby') { preload(['Z1_sleighbells', 'Z3_cheer', 'Z4_bigcheer', 'Z5_snowball', 'Z6_aww']); if (v.players.length > was.players.length) shopBell(); }
    else if (v.done.length > was.done.length) pop(0, 520 + v.done.length * 40);
    return;
  }
  const L = landAt(v) / 1000, r = v.round;
  switch (a.k) {
    case 'intro': play('Z1_sleighbells', 0.4); shopBell(0.2); run([392, 523, 659, 784, 659, 784, 1047], 0.13, 0.7); break;
    case 'bid': shopBell(); break;
    case 'bids': roll(1.6, L - 1.7); if (r!.over && !r!.winners.length) { buzz(L); aww(L); } else { till(L); if (r!.over) aww(L + 0.3); else { good(L + 0.4); if (Object.keys(r!.got).some(x => r!.got[x] >= 200)) crowd(L + 0.3, true); else crowd(L + 0.3); } } break;
    case 'doors': run([659, 784, 988], 0.12); break;
    case 'gintro': play('Z1_sleighbells', 0.3); run([523, 659, 784, 1047], 0.1, 0.1); break;
    case 'play': bell(1319, 0, 0.09); break;
    case 'aim': shopBell(); break;
    case 'score': run([392, 494, 587, 784], 0.12); break;
    case 'wheelintro': roll(1.4); run([392, 494, 587, 784, 988], 0.12, 1.4); crowd(1.4); break;
    case 'spin': case 'respin': ratchet(4.1); break;
    case 'wheelshow': if (v.wheel!.best.length) { good(); crowd(0.1, Object.keys(v.wheel!.got).some(x => v.wheel!.got[x] >= 200)); } else { buzz(); aww(0.2); } break;
    case 'finalintro': roll(2); run([392, 494, 587, 784, 988, 1175], 0.13, 2); play('Z1_sleighbells', 0.4, 2); break;
    case 'win1': case 'win2': run([784, 988, 1175, 1568], 0.09); crowd(0.2); break;
    case 'fshow': roll(1.6, L - 1.7); if (v.fin!.best.length) { till(L); good(L + 0.4); crowd(L + 0.2, true); } else { buzz(L); aww(L + 0.2); } break;
    case 'over': play('Z1_sleighbells', 0.4); crowd(0.2, true); run([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13); break;
  }
}
