// What happened between two views, as a sound. Recordings are the site's own (audio/), plus a snore, a sniff and a shush of this game's.
// me = this phone's player, or '' for the TV. The tunes are in compose.mjs.
import { tone, noise, play, preload } from '../party/audio';
import type { PubRound, View } from './engine';
const bell = (f: number, at = 0, vol = 0.1, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.35); tone(f * 5.4, at, len * 0.2, 'sine', vol * 0.18); };
const bells = (l: number[], gap = 0.12, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
/** a slide whistle, up or down */
const slide = (at: number, a: number, b: number, len = 0.5) => { tone(a, at, len, 'sine', 0.11, b); tone(a * 2, at, len, 'sine', 0.03, b * 2); };
const thud = (at = 0, vol = 0.8) => { play('R7_knock', vol, at, 0, 0.55); noise(at, 0.14, 0.16, 170); };
/** a small voice, asking for something: up at the end */
const murmur = (at = 0) => { tone(420, at, 0.16, 'triangle', 0.1, 470); tone(400, at + 0.2, 0.14, 'triangle', 0.09, 440); tone(440, at + 0.38, 0.3, 'triangle', 0.1, 620); };

export const TUNES = { theme: ['S1_hush_theme', 'J4_folk'], fly: ['S2_hush_fly', 'S1_hush_theme', 'J3_jazz'], tiptoe: ['S3_hush_tiptoe', 'J3_jazz'], lullaby: ['S4_hush_lullaby', 'S3_hush_tiptoe'] };
export function tune(v: View): string[] {
  const k = v.phase.k; if (k === 'lobby' || k === 'intro' || k === 'over') return TUNES.theme;
  return v.now === 'fly' || v.now === 'climb' ? TUNES.fly : v.now === 'shush' ? TUNES.lullaby : TUNES.tiptoe;
}
/** is any phone's microphone on? */
export const listening = (v: View) => { const r = v.r; return v.phase.k === 'play' && !!r && (r.g === 'creep' || r.g === 'shush') && r.mics > 0; };
/** the TV has just made a noise of its own in a quiet round: for how long the microphones shouldn't count it, in milliseconds */
export function loudTv(v: View, was: View): number {
  const r = v.r, q = was.r; if (!r || !q || v.phase.k !== 'play' || was.phase.k !== 'play') return v.phase.k !== was.phase.k ? 1800 : 0;
  if (r.g === 'creep' && q.g === 'creep') return more(r.caught, q.caught) ? 1500 : r.extra.length > q.extra.length ? 1400 : more(r.placed, q.placed) ? 700 : 0;
  if (r.g === 'shush' && q.g === 'shush') return r.end && !q.end ? 4000 : r.last && (!q.last || r.last.t !== q.last.t) ? (r.last.k === 'ok' ? 1100 : 2200) : r.n > q.n ? 1100 : 0; return 0;
}
/** what is behind it all: wind outdoors, the fire indoors */
export function air(v: View): Record<string, number> { const k = v.phase.k, out = v.now === 'fly' || v.now === 'roof'; return { Y4_wind: k === 'play' && out ? (v.now === 'roof' ? 0.26 : 0.14) : 0.03, Z1_fire: k !== 'lobby' && k !== 'intro' && k !== 'over' && (v.now === 'creep' || v.now === 'elf' || v.now === 'sort') ? (listening(v) ? 0.04 : 0.12) : 0 }; }
const NEED = ['Z1_sleighbells', 'Z2_hohoho', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z6_gasp', 'Z5_snowball', 'R7_knock', 'X5_creak', 'U4_creak', 'N4_laugh', 'S5_snore', 'S6_dogsnore', 'S7_sob', 'S8_wail', 'S9_shh', 'Y4_wind', 'Z1_fire'];

/** whoever is asleep: one breath, or stirring, or caught somebody */
/** soft: phones are listening, so the TV keeps its voice down */
export function nap(who: string, what: 'breath' | 'stir', soft = false) { if (what === 'breath') play(who === 'dog' ? 'S6_dogsnore' : 'S5_snore', soft ? 0.13 : 0.42, 0, 0, who === 'gran' ? 1.35 : who === 'dog' ? 0.8 : 0.9); else { play('U4_creak', 0.5); tone(196, 0.05, 0.5, 'triangle', 0.13, 262); tone(988, 0, 0.09, 'square', 0.035); tone(988, 0.14, 0.09, 'square', 0.035); } }

/** a grade landing, and the shine on a good one */
export function slam(s: string) { thud(0, 0.55); noise(0, 0.22, 0.12, 900); if (s[0] === 'S') bells([1047, 1319, 1568, 2093], 0.05, 0.08, 0.07); else if (s[0] === 'A') bells([1047, 1568], 0.06, 0.08, 0.06); else if (s[0] === 'E') tone(150, 0.05, 0.4, 'triangle', 0.1, 95); }
/** the last ten seconds */
export function tick(last: boolean) { tone(last ? 1245 : 932, 0, 0.07, 'square', 0.03); if (last) tone(1245, 0.25, 0.07, 'square', 0.03); }
const more = (a: number[], b: number[]) => a.some((x, i) => x > (b[i] || 0)), sum = (l: number[]) => l.reduce((a, x) => a + x, 0);
export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), r = v.r, q = was.r;
  if (me) { if (same && a.k === 'play' && r && q && r.g === q.g) mine(v, r, q); return; } // a phone only speaks up for its owner
  if (!same) {
    if (a.k === 'intro') { preload(NEED); play('Z1_sleighbells', 0.4); play('Z2_hohoho', 0.45, 0.5); }
    else if (a.k === 'card') bells([523, 659, 784], 0.1); else if (a.k === 'play') { if (v.now === 'fly') play('Z1_sleighbells', 0.45); else if (v.now === 'elf') play('N4_laugh', 0.35, 0.1, 1.5, 1.35); else if (v.now === 'shush') play('S7_sob', 0.5); bell(784, 0, 0.09); }
    else if (a.k === 'done') { const n = v.stars[v.stars.length - 1] || 0; for (let i = 0; i < n; i++) bells([[659, 988], [784, 1175], [988, 1568]][i], 0.07, 0.5 + i * 0.55, 0.12); if (n === 3) play('Z3_cheer', 0.35, 2, 2); else if (!n) { play('Z6_aww', 0.4, 0.3); } }
    else if (a.k === 'over') { play('Z4_bigcheer', 0.45, 0.2, 4); play('Z2_hohoho', 0.5, 1.4); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.14, 0.4); }
    return;
  }
  if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) bells([659, 988]); return; }
  if (a.k !== 'play' || !r || !q) return;
  if (r.g === 'fly' && q.g === 'fly') { if (r.hit.length > q.hit.length) { thud(0, 0.9); play('Z6_gasp', 0.35, 0.05); play('Z1_sleighbells', 0.35); } if (r.gifts > q.gifts) bells([784, 988, 1175], 0.06, 0, 0.09); else if (more(r.caught, q.caught)) bell(1319 + (sum(r.caught) % 5) * 130, 0, 0.045, 0.4); if (more(r.hurt, q.hurt)) thud(0, 0.45); }
  if (r.g === 'roof' && q.g === 'roof') { if (more(r.slips, q.slips)) { slide(0, 900, 220, 0.5); play('Z5_snowball', 0.6, 0.45); } if (more(r.home, q.home)) bells([659, 784, 988], 0.07); }
  if (r.g === 'elf' && q.g === 'elf') { if (r.stage !== q.stage && r.stage === 'show') { if (r.passed[r.passed.length - 1]) bells([523, 659, 784, 1047], 0.08); else { play('N4_laugh', 0.45, 0.1, 1.8, 1.35); tone(196, 0, 0.5, 'triangle', 0.12, 130); } } else if (r.i !== q.i) bells([659, 784], 0.09); else if (r.in.filter(x => x).length > q.in.filter(x => x).length) tone(880, 0, 0.08, 'triangle', 0.06); }
  if (r.g === 'sort' && q.g === 'sort') { if (r.ans.length && !q.ans.length) r.ans.forEach((x, i) => (x === r.team[i] ? bell(523 + i * 130, 0.4 + i * 0.45, 0.11) : thud(0.4 + i * 0.45, 0.5))); else if (r.sent.filter(x => x).length > q.sent.filter(x => x).length) bells([784, 988], 0.07); }
  if (r.g === 'creep' && q.g === 'creep') { if (more(r.caught, q.caught)) { play('Z6_gasp', 0.45); play('X5_creak', 0.6); } if (more(r.placed, q.placed)) bell(1047, 0, 0.05, 0.5); }
  if (r.g === 'shush' && q.g === 'shush') {
    if (r.end && !q.end) { if (r.end === 'asleep') bells([784, 659, 523, 392], 0.3, 0.1, 0.09); else if (r.end === 'cried') { play('S8_wail', 0.7); play('S8_wail', 0.7, 1.3); play('Z6_gasp', 0.35, 0.3); } else play('Z6_aww', 0.35); }
    else if (r.last && (!q.last || r.last.t !== q.last.t)) { if (r.last.k === 'ok') bells([659, 988], 0.08); else if (r.last.k === 'shh') play('S9_shh', 0.6); else { play('S7_sob', 0.6); if (r.last.k === 'wrong') tone(220, 0, 0.3, 'triangle', 0.1, 165); } }
    else if (r.n > q.n) { if (r.shh) play('S9_shh', 0.7); else murmur(); }
  }
  if (r.g === 'climb' && q.g === 'climb') { if (r.up && !q.up) { play('Z3_cheer', 0.4, 0, 2.4); bells([523, 659, 784, 1047, 1319], 0.08); } else if (sum(r.hauls) > sum(q.hauls)) tone(330, 0, 0.12, 'triangle', 0.05, 440); if (more(r.slip, q.slip)) { play('Z5_snowball', 0.35); } else if (sum(r.good) > sum(q.good)) noise(0, 0.05, 0.05, 900); }
}
/** on a phone: only what happened to its owner */
function mine(v: View, r: PubRound, q: PubRound) {
  const i = v.you ? v.you.me : -1; if (i < 0) return;
  if (r.g === 'fly' && q.g === 'fly') { if (r.caught[i] > q.caught[i]) bell(1568, 0, 0.05, 0.3); if (r.hurt[i] > q.hurt[i]) thud(0, 0.4); }
  if (r.g === 'creep' && q.g === 'creep') { if (r.placed[i] > q.placed[i]) bells([1047, 1319], 0.06, 0, 0.06); if (r.caught[i] > q.caught[i]) tone(196, 0, 0.4, 'triangle', 0.12, 120); }
  if (r.g === 'shush' && q.g === 'shush' && r.last && (!q.last || q.last.t !== r.last.t) && r.last.who === i) { if (r.last.k === 'ok') bells([784, 1175], 0.07); else tone(196, 0, 0.3, 'triangle', 0.12, 140); }
}
