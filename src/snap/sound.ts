// What happened between two views, as a sound: a camera, cracking ice, crackers going off, and a crowd recorded for Champions
// (audio/Z*). Its own recordings are audio/L*, and its own tunes audio/K* (made by compose.py). me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import { T, type View } from './engine';
import { landAt, bangAt } from './words';
export const TUNES = { theme: ['K1_snap_theme', 'J3_jazz'], play: ['K2_snap_play', 'J2_lofi'], final: ['K3_snap_final', 'K2_snap_play', 'J2_lofi'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : v.step && v.step.kind === 'final' ? TUNES.final : TUNES.play; }
/** what is behind it all: a party round the table, hushed while everyone looks */
export function air(v: View): Record<string, number> { const k = v.phase.k; return k === 'play' || k === 'ready' ? { B2_party: 0.07 } : { B2_party: k === 'lobby' || k === 'over' ? 0.28 : 0.18 }; }

const CLIPS = ['L1_shutter', 'L2_popper', 'L3_ice', 'L4_rip', 'Z1_sleighbells', 'Z2_hohoho', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z7_partyhorn'];
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const bell = (n: number, at = 0, vol = 0.1, len = 0.9) => { const f = hz(n); tone(f, at, len, 'sine', vol); tone(f * 2, at, len * 0.6, 'sine', vol * 0.35); tone(f * 5.4, at, 0.18, 'sine', vol * 0.14); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.1) => l.forEach((n, i) => bell(n, at + i * gap, vol));
const click = (at = 0, vol = 0.5) => play('L1_shutter', vol, at);
const roll = (from: number, to: number) => { for (let t = from; t < to; t += 0.06) noise(t, 0.05, 0.07 + (0.16 * (t - from)) / (to - from), 200, 1.5); };
/** a cracker: the paper gives, then the bang, with some weight under it */
const cracker = (at: number, vol = 0.9) => { play('L4_rip', 0.5 * vol, Math.max(0, at - 0.35), 0.5); play('L2_popper', vol, at); tone(130, at, 0.35, 'sine', 0.3 * vol, 42); bells([84, 88, 91, 96, 100], 0.06, at + 0.12, 0.07); };
const trombone = (at = 0) => { [233, 220, 208].forEach((f, i) => tone(f, at + i * 0.26, 0.25, 'sawtooth', 0.05, f * 0.95)); tone(196, at + 0.78, 0.8, 'sawtooth', 0.06, 146); };
const found = (v: View) => { const c = v.step ? v.step.count : {}; return Object.keys(c).reduce((n, r) => n + c[r], 0); };
/** a clock's last few seconds */
export function tick(left: number) { tone(left % 2 ? 1100 : 1400, 0, 0.06, 'square', 0.05); if (left <= 3) bell(91, 0, 0.07, 0.4); }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), st = v.step;
  if (me) { phone(v, was, me, same); return; }
  if (same) {
    if (a.k === 'lobby') { preload(CLIPS); if (v.players.length > was.players.length) { click(); bells([72, 79], 0.12, 0.1); } }
    // somebody has named one: a click and a note, higher as more are found. It doesn't say who or which
    if (a.k === 'play' && found(v) > found(was)) { click(0, 0.35); bell(76 + [0, 2, 4, 7, 9, 12][found(v) % 6], 0.04, 0.08, 0.5); }
    return;
  }
  preload(CLIPS);
  switch (a.k) {
    case 'intro': roll(0.3, 1.35); cracker(1.4, 1); play('Z4_bigcheer', 0.4, 1.7, 3.6); play('Z1_sleighbells', 0.4, 1.8); break;
    case 'round': bells([65, 69, 72, 77, 81], 0.09); click(0.6); if (st!.kind === 'frost') { play('L3_ice', 0.8, 0.9); play('L3_ice', 0.5, 1.6, 0, 0.8); } if (st!.kind === 'final') { roll(0.4, 1.6); play('Z3_cheer', 0.35, 1.6, 2.4); } break;
    case 'pick': [0, 0.12, 0.24, 0.36].forEach((t, i) => { noise(t, 0.12, 0.1, 1200 + i * 500, 1.2); bell(74 + i * 3, t, 0.07, 0.5); }); break;
    case 'ready': cracker(0.35, 0.6); break;
    case 'play': if (st!.kind === 'frost') play('L3_ice', 0.7); st!.pics.slice(0, 6).forEach((_, i) => click(i * 0.07, 0.4)); break;
    case 'show': {
      const n = st!.pics.length, each = T.each / 1000, land = landAt(n) / 1000, none = st!.pics.filter(p => !(p.by || []).length).length;
      st!.pics.forEach((p, i) => { const t = i * each + 0.2; if ((p.by || []).length) { click(t, 0.45); bell(72 + [0, 2, 4, 5, 7, 9, 11, 12][i % 8], t, 0.1, 0.7); } else tone(150, t, 0.25, 'triangle', 0.13, 95); });
      if (n === 1) { if (none) trombone(0.4); } else if (none === n) play('Z6_aww', 0.4, land); else play('Z3_cheer', 0.3, land, 1.8);
      if (st!.full.length) { const at = bangAt(n) / 1000; roll(Math.max(0, at - 1), at); cracker(at, 1); play('Z4_bigcheer', 0.45, at + 0.2, 3); play('Z7_partyhorn', 0.3, at + 0.7); }
      break;
    }
    case 'over': roll(0.4, 2.5); cracker(2.6, 1); play('Z4_bigcheer', 0.5, 2.8, 6); play('Z7_partyhorn', 0.3, 3.4); play('Z2_hohoho', 0.6, 5.6); play('Z1_sleighbells', 0.4, 3); break;
  }
}
/** on a phone: right, wrong, and when it's your turn to choose. A phone showing the pictures itself also gets the crackers */
function phone(v: View, was: View, me: string, same: boolean) {
  const a = v.phase, y = v.you, z = was.you, st = v.step;
  if (same) { if (y && z && y.noteN !== z.noteN) { if (y.good) bells([79, 84], 0.07, 0, 0.1); else tone(170, 0, 0.18, 'triangle', 0.12, 120); } return; }
  preload(['L1_shutter', 'L2_popper', 'L4_rip']);
  if (a.k === 'pick' && st!.picker === me) bells([72, 76, 79, 84], 0.1); else if (a.k === 'play' && v.settings.pics === 'both') click(0, 0.35);
  else if (a.k === 'show' && y && (st!.full.includes(me) || st!.full.includes(y.side)) && v.settings.pics === 'both') cracker(landAt(st!.pics.length) / 1000, 0.6);
  else if (a.k === 'over') bells([72, 76, 79, 84, 88], 0.09);
}
