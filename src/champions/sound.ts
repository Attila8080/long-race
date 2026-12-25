// What happened between two views, as a sound: sleigh bells, a celesta, carols, a crowd and a sad trombone. The instruments
// follow the Xmas Quiz's (src/quiz/xmas-audio.ts), played on the party layer's tone and noise; the crowd, Santa, the snowball
// and some of the bells are recordings (audio/Z*, listed in audio/README.md). me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import type { View } from './engine';
/** Champions' own tunes, best first; each falls back to one the site already has until its file is in audio/ */
export const TUNES = { theme: ['V3_champions_theme', 'J2_lofi'], duel: ['V4_champions_duel', 'J2_lofi'], win: ['V5_champions_win', 'V3_champions_theme', 'J2_lofi'], play: ['V9_champions_play', 'J2_lofi'] };
export function tune(v: View): string[] {
  const k = v.phase.k; if (k === 'lobby' || k === 'intro') return TUNES.theme; if (k === 'over') return TUNES.win;
  return ['picked', 'bet', 'ready', 'buzz', 'answer', 'won'].includes(k) || (v.phase.k === 'said' && v.phase.duel) ? TUNES.duel : TUNES.play;
}
/** what is behind it all: a theatre full of people, who go quiet when it matters */
export function air(v: View): Record<string, number> { const k = v.phase.k; return ['picked', 'bet', 'ready', 'buzz', 'answer', 'reveal'].includes(k) ? { B1_theatre: 0.05 } : { B1_theatre: k === 'lobby' || k === 'intro' || k === 'over' ? 0.24 : 0.14 }; }
const CLIPS = { bells: 'Z1_sleighbells', ho: 'Z2_hohoho', cheer: 'Z3_cheer', big: 'Z4_bigcheer', snow: 'Z5_snowball', aww: 'Z6_aww', horn: 'Z7_partyhorn' };
/** the head to head reveal, in ms: the first champion, the second, the v, and the curtain. It lasts T.picked */
export const REVEAL = { a: 1000, b: 1650, v: 2300, out: 5000 };
export const LAND = 900; // how long an answer hangs in the air before the board says yes or no

// ---------- instruments ----------
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
function bell(n: number, t: number, vol = 0.13, len = 1.3) { const f = hz(n); tone(f, t, len, 'sine', vol); tone(f * 2, t, len * 0.7, 'sine', vol * 0.35); tone(f * 4.2, t, 0.25, 'sine', vol * 0.12); }
/** one shake of sleigh bells */
function shake(t: number, vol = 0.05) { for (let i = 0; i < 3; i++) { const f = 2600 + Math.random() * 2400; tone(f, t + Math.random() * 0.03, 0.2, 'sine', vol); tone(f * 1.47, t, 0.14, 'sine', vol * 0.6); } noise(t, 0.08, vol * 1.6, 8000, 0.8); }
const sleigh = (t: number, n: number, gap = 0.13, vol = 0.05) => { for (let i = 0; i < n; i++) shake(t + i * gap, vol * (i % 2 ? 0.6 : 1)); };
const carol = (l: [number, number][], t: number, beat: number, vol = 0.12) => { let at = t; for (const [n, d] of l) { if (n) { bell(n + 12, at, vol, Math.max(0.5, d * beat * 1.6)); tone(hz(n), at, d * beat, 'triangle', vol * 0.4); } at += d * beat; } };
/** the audience: a few friends, or the whole theatre */
const crowd = (t: number, len = 1.6, vol = 0.3, big = false) => play(big ? CLIPS.big : CLIPS.cheer, vol, t, len);
/** wah, wah, wah, waaah */
function trombone(t: number) { [233, 220, 208].forEach((f, i) => tone(f, t + i * 0.3, 0.28, 'sawtooth', 0.07, f * 0.95)); tone(196, t + 0.9, 0.95, 'sawtooth', 0.08, 146); }
/** a snowball in the face */
function splat(t: number) { play(CLIPS.snow, 0.9, t); tone(150, t, 0.25, 'sine', 0.2, 55); }
const ho = (t: number) => play(CLIPS.ho, 0.75, t);
const whoosh = (t: number) => { for (let i = 0; i < 9; i++) noise(t + i * 0.07, 0.16, 0.05 + 0.035 * (4 - Math.abs(4 - i)), 500 + i * 260, 1.4); };
/** a different buzzer for each podium: a sleigh-bell ding-dong and a reindeer's honk */
function buzzer(second: boolean) { if (second) { tone(210, 0, 0.18, 'sawtooth', 0.12, 330); tone(330, 0.16, 0.38, 'sawtooth', 0.12, 190); } else { bell(88, 0, 0.2); bell(84, 0.14, 0.2); } sleigh(0.05, 5, 0.07); }

// each right answer rings the next line of Jingle Bells; the best one gets a fa la la
const LINES: [number, number][][] = [[[71, 1], [71, 1], [71, 2]], [[71, 1], [71, 1], [71, 2]], [[71, 1], [74, 1], [67, 1.5], [69, 0.5], [71, 2]], [[72, 1], [72, 1], [72, 1.5], [72, 0.5], [72, 1], [71, 1], [71, 2]], [[74, 1], [74, 1], [72, 1], [69, 1], [67, 2]]];
const FALALA: [number, number][] = [[69, 0.5], [71, 0.5], [72, 0.5], [69, 0.5], [71, 1.5], [69, 0.5], [67, 1], [66, 1], [67, 2]];
const WISH: [number, number][] = [[62, 1], [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [64, 1], [64, 1], [64, 1], [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [66, 1], [62, 1], [62, 1], [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 1], [64, 1], [62, 0.5], [62, 0.5], [64, 1], [69, 1], [66, 1], [67, 2]];

/** a clock's last few seconds */
export function tick(left: number) { tone(left % 2 ? 1100 : 1400, 0, 0.06, 'square', 0.05); if (left <= 3) bell(96, 0, 0.07, 0.4); }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase; if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
  if (me) { phone(v, me); return; }
  preload(Object.keys(CLIPS).map(k => CLIPS[k as keyof typeof CLIPS]));
  const land = LAND / 1000, r = v.round;
  switch (a.k) {
    case 'lobby': if (v.players.length > was.players.length) { sleigh(0, 3, 0.1); bell(84, 0.05); bell(91, 0.17); } break;
    case 'intro': sleigh(0, 22, 0.13); carol(LINES[2].concat(LINES[4]), 0.2, 0.24); ho(3); crowd(3.2, 2.6, 0.4, true); play(CLIPS.bells, 0.5); break;
    case 'round': [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => bell(n, i * 0.06, 0.1, 1.1)); sleigh(0.4, 4); if (r && r.swap.length) { whoosh(1.2); ho(1.5); } break;
    case 'vote': bell(79, 0); bell(76, 0.22); sleigh(0.1, 3); break;
    case 'picked': { // a drum roll in the dark, one bang for each champion, a bigger one for the v, then the curtain goes up
      const k = REVEAL; for (let i = 0; i < 14; i++) noise(i * 0.065, 0.06, 0.08 + i * 0.014, 190, 1.5);
      [k.a, k.b].forEach((t, n) => { tone(110, t / 1000, 0.5, 'sine', 0.3, 45); noise(t / 1000, 0.25, 0.35, 900, 0.6); [55, 62, 67].forEach(m => tone(hz(m + n * 5), t / 1000, 0.55, 'sawtooth', 0.045)); });
      tone(90, k.v / 1000, 0.9, 'sine', 0.34, 38); noise(k.v / 1000, 0.7, 0.35, 5200, 0.5); [67, 72, 76, 79, 84].forEach((n, i) => { bell(n, k.v / 1000 + i * 0.07, 0.14, 1.3); tone(hz(n - 12), k.v / 1000 + i * 0.07, 0.9, 'sawtooth', 0.035); }); crowd(k.v / 1000 + 0.1, 3.4, 0.5, true); whoosh(k.out / 1000); sleigh(k.out / 1000, 9, 0.08); break;
    }
    case 'bet': [0, 0.09, 0.2].forEach((t, i) => bell(96 + i * 3, t, 0.08, 0.4)); noise(0.05, 0.12, 0.2, 6500, 3); break; // coins
    case 'ready': [0, 1, 2].forEach(i => { bell(72, (i * a_ready(v)) / 3, 0.18, 0.7); shake((i * a_ready(v)) / 3); }); break;
    case 'buzz': bell(84, 0, 0.2); bell(88, 0, 0.14); noise(0, 0.3, 0.2, 5000); break;
    case 'answer': if (b.k === 'buzz') buzzer(!!r && a.by === r.champs[1]); else bell(79, 0, 0.1); break;
    case 'board': bell(86, 0, 0.09, 0.6); shake(0, 0.04); break;
    case 'said':
      for (let i = 0; i < 6; i++) noise(i * 0.14, 0.06, 0.1 + i * 0.03, 200, 1.5); // a little drum roll
      if (a.hit === 0) { carol(FALALA, land, 0.17, 0.14); sleigh(land, 12, 0.1); crowd(land + 0.2, 3.4, 0.5, true); play(CLIPS.horn, 0.35, land + 1.5); }
      else if (a.hit > 0) { const n = r ? r.slots.filter(Boolean).length - 1 : 0; carol(LINES[Math.max(0, n) % LINES.length], land, 0.17, 0.15); sleigh(land, 5, 0.1); crowd(land + 0.1, 1.5, 0.28); }
      else { splat(land); trombone(land + 0.25); play(CLIPS.aww, 0.4, land + 0.5); }
      break;
    case 'won': [67, 72, 76, 79, 84].forEach((n, i) => bell(n, i * 0.1, 0.14, 1.4)); sleigh(0.1, 8, 0.1); crowd(0.3, 2.6, 0.4); break;
    case 'steal': [0, 0.28, 0.56, 0.84].forEach((t, i) => { tone(hz(55 - i), t, 0.12, 'triangle', 0.2); tone(hz(67 - i), t + 0.14, 0.08, 'triangle', 0.1); }); play(CLIPS.bells, 0.6, 1); whoosh(1.4); break; // tiptoes, then the sleigh
    case 'steals': if (a.list.some(x => x.hit >= 0)) { ho(land); carol(FALALA, land + 1.2, 0.16, 0.12); play(CLIPS.bells, 0.6, land); crowd(land + 0.6, 3.6, 0.5, true); } else { splat(land); trombone(land + 0.25); } break;
    case 'reveal': a.list.forEach((_, i) => { bell(76 + i * 2, i * 0.9, 0.11, 0.9); shake(i * 0.9, 0.04); }); break;
    case 'score': crowd(0, 2, 0.25); sleigh(0, 4); break;
    case 'finalintro': for (let i = 0; i < 24; i++) noise(i * 0.06, 0.05, 0.1 + i * 0.014, 180, 1.5); [60, 67, 72, 76, 79, 84].forEach((n, i) => bell(n, 1.4 + i * 0.09, 0.15, 1.8)); sleigh(1.4, 12); crowd(1.7, 3, 0.45, true); break;
    case 'final': bell(84, 0, 0.2); bell(91, 0.12, 0.2); sleigh(0, 4); break;
    case 'finalshow': r!.slots.forEach((x, i) => { bell(91 - i * 2, i * 0.7, 0.13, 0.9); if (x && x.who && x.who.length) sleigh(i * 0.7, 2, 0.1); }); break;
    case 'over': carol(WISH, 0.1, 0.26, 0.12); sleigh(0.1, 40, 0.13, 0.045); crowd(0, 6, 0.55, true); play(CLIPS.horn, 0.35, 2.6); play(CLIPS.horn, 0.3, 3.3); [1.2, 2.3, 3.1, 4.4, 5.6, 6.3].forEach(t => { tone(300, t - 0.5, 0.5, 'sine', 0.05, 1500); noise(t, 0.5, 0.5, 700, 0.4); noise(t + 0.1, 0.7, 0.2, 5000, 0.6); }); ho(5.4); break;
  }
}
const a_ready = (v: View) => ('at' in v.phase ? (v.until - v.phase.at) / 1000 : 3);
/** on a phone: only what is about you, quietly */
function phone(v: View, me: string) {
  const a = v.phase, y = v.you; if (!y) return;
  if ((a.k === 'board' && a.by === me) || (a.k === 'picked' && v.round!.champs.includes(me))) { bell(84, 0, 0.1); bell(91, 0.12, 0.1); shake(0.05); }
  else if (a.k === 'answer' && a.by === me) sleigh(0, 3, 0.08);
  else if (a.k === 'won' && y.betWon) { if (y.betWon > 0) [84, 88, 91, 96].forEach((n, i) => bell(n, i * 0.08, 0.1, 0.6)); else tone(196, 0, 0.4, 'triangle', 0.12, 130); }
  else if (a.k === 'over') sleigh(0, 8);
}
