// What happened between two views, as a sound: running feet, coins, crunches, the chaser's own noise, a crowd. Played on the
// party layer's tone and noise, plus recordings the site already has (audio/README.md). The three tunes, W1 to W3, were
// composed for this game. me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import type { View } from './engine';
/** best first; each falls back to one the site already had */
export const TUNES = { theme: ['W1_getaway_theme', 'J4_folk'], run: ['W2_getaway_run', 'J2_lofi'], dash: ['W3_getaway_dash', 'V8_mince_final'] };
export function tune(v: View): string[] {
  const k = v.phase.k; return ['rush', 'relay', 'hunt', 'push', 'pushed'].includes(k) ? TUNES.dash : ['deal', 'offer', 'ready', 'ask', 'show', 'ran', 'finalintro', 'swap'].includes(k) ? TUNES.run : TUNES.theme;
}
/** what is behind it all: a cold night on the hill, with something large in it */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { Y4_wind: 0.18, Z8_drone: ['ask', 'show', 'hunt', 'push', 'pushed'].includes(k) ? 0.2 : 0 }; }
/** when things land during the "show" after each question, in ms: the answer, the chaser's answer, the snap */
export const BEAT = { right: 900, chaser: 2300, snap: 3300 };
const CLIPS = { bells: 'Z1_sleighbells', cheer: 'Z3_cheer', big: 'Z4_bigcheer', aww: 'Z6_aww', horn: 'Z7_partyhorn', laugh: 'X8_laugh', witch: 'X9_witch', howl: 'X3_howl', wind: 'Y4_wind' };
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const pluck = (n: number, t: number, vol = 0.13, len = 0.5) => { tone(hz(n), t, len, 'triangle', vol); tone(hz(n) * 2, t, len * 0.5, 'sine', vol * 0.4); };
const bell = (n: number, t: number, vol = 0.12, len = 1.2) => { tone(hz(n), t, len, 'sine', vol); tone(hz(n) * 2.76, t, len * 0.5, 'sine', vol * 0.25); };
const coin = (t: number, up = 0, vol = 0.08) => { tone(hz(88 + up), t, 0.09, 'square', vol * 0.5); tone(hz(93 + up), t + 0.07, 0.35, 'square', vol * 0.5); tone(hz(93 + up), t + 0.07, 0.4, 'sine', vol); };
const feet = (t: number, n: number, vol = 0.12) => { for (let i = 0; i < n; i++) noise(t + i * 0.09, 0.05, vol * (i % 2 ? 0.7 : 1), 900 + (i % 2) * 500, 1.2); };
const stomp = (t: number, n: number) => { for (let i = 0; i < n; i++) { tone(95, t + i * 0.24, 0.2, 'sine', 0.3, 45); noise(t + i * 0.24, 0.1, 0.25, 300, 0.8); } };
/** teeth through a biscuit */
const crunch = (t: number) => { for (let i = 0; i < 7; i++) noise(t + i * 0.035 + Math.random() * 0.02, 0.05, 0.5 - i * 0.04, 1500 + Math.random() * 3000, 1.5); tone(180, t, 0.12, 'square', 0.08, 70); };
const wrong = (t: number) => { tone(196, t, 0.2, 'sawtooth', 0.06, 185); tone(147, t + 0.2, 0.45, 'sawtooth', 0.07, 130); };
const fanfare = (t: number, up = 0) => [[67, 0], [67, 0.13], [67, 0.26], [72, 0.4], [76, 0.62], [79, 0.84], [84, 1.06]].forEach(([n, d]) => { tone(hz(n + up), t + d, d > 1 ? 1.2 : 0.22, 'sawtooth', 0.05); bell(n + 12 + up, t + d, 0.09); });
/** each chaser announces themselves in their own way */
function call(face: number, t: number, vol = 0.5) { if (face === 0) { tone(700, t, 0.12, 'sawtooth', 0.07, 1100); tone(820, t + 0.18, 0.22, 'sawtooth', 0.07, 500); } else if (face === 1) play(CLIPS.laugh, vol, t, 2.6); else if (face === 2) { play(CLIPS.witch, vol * 0.8, t, 2.2); crunch(t + 0.1); } else play(CLIPS.howl, vol * 0.7, t, 2.4, 0.8); }
export function tick(left: number) { tone(left % 2 ? 900 : 1200, 0, 0.05, 'square', 0.05); if (left <= 3) tone(hz(81), 0, 0.2, 'triangle', 0.12); }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, moved = !(a.k === b.k && 'at' in a && 'at' in b && a.at === b.at);
  if (me) { phone(v, was, me, moved); return; }
  // things that happen inside a stretch of play
  if (a.k === 'rush') { v.order.forEach((r, i) => { if ((v.rush[r] || 0) > (was.rush[r] || 0) && r !== v.chaser.rid) coin(0, i % 5, 0.05); }); }
  if (a.k === 'ask' && !moved && v.ask && was.ask && v.ask.locked.length > was.ask.locked.length) { if (v.ask.locked.includes('*') && !was.ask.locked.includes('*')) { stomp(0, 2); tone(hz(50), 0.1, 0.7, 'sawtooth', 0.05); } else pluck(79, 0, 0.09, 0.2); }
  if (a.k === 'relay' && v.fin && was.fin && v.fin.res && !was.fin.res) { if (v.fin.res.ok) { pluck(72 + (v.fin.goal % 12), 0, 0.15); pluck(76 + (v.fin.goal % 12), 0.07, 0.15); feet(0.05, 4); } else { wrong(0); } }
  if (a.k === 'hunt' && v.fin && was.fin && v.fin.res && !was.fin.res && v.fin.res.ok) { stomp(0, 1); const near = v.fin.goal - v.fin.pos; tone(hz(62 - Math.min(12, near)), 0.05, 0.3, 'sawtooth', 0.06); if (near <= 0) { crunch(0.25); } }
  if (!moved) return;
  preload(Object.keys(CLIPS).map(k => CLIPS[k as keyof typeof CLIPS]));
  switch (a.k) {
    case 'lobby': if (v.players.length > was.players.length) { feet(0, 6); pluck(76, 0.2); pluck(83, 0.32); } break;
    case 'intro': play(CLIPS.wind, 0.35, 0, 5); stomp(0.6, 6); [45, 44, 43, 42].forEach((n, i) => tone(hz(n), 0.6 + i * 0.45, 0.6, 'sawtooth', 0.06)); noise(2.5, 1, 0.4, 400, 0.5); call(v.chaser.face, 2.7, 0.6); break;
    case 'rush': [0, 0.12, 0.24].forEach((t, i) => bell(79 + i * 5, t)); feet(0.3, 12); break;
    case 'rushed': fanfare(0, 0); play(CLIPS.cheer, 0.3, 0.8, 2); for (let i = 0; i < 9; i++) coin(1.6 + i * 0.09, i % 6, 0.05); break;
    case 'deal': call(v.chaser.face, 0.1, 0.4); [57, 60, 63].forEach((n, i) => pluck(n, 0.2 + i * 0.25, 0.12)); break;
    case 'offer': for (let i = 0; i < 6; i++) coin(i * 0.11, i, 0.06); break;
    case 'ready': [0, 1, 2].forEach(i => tone(hz(69), i, 0.18, 'square', 0.06)); feet(2.3, 8); break;
    case 'ask': pluck(69, 0); pluck(74, 0.1); break;
    case 'show': {
      for (let i = 0; i < 6; i++) noise(i * 0.14, 0.06, 0.08 + i * 0.03, 200, 1.5); // a little drum roll
      const R = BEAT.right / 1000, C = BEAT.chaser / 1000, S = BEAT.snap / 1000, up = v.runners.filter(r => { const o = was.runners.find(q => q.rid === r.rid); return o && r.pos > o.pos && r.st !== 'caught'; }).length, home = v.runners.some(r => r.st === 'home' && was.runners.some(o => o.rid === r.rid && o.st === 'run')), eaten = v.runners.filter(r => r.st === 'caught' && was.runners.some(o => o.rid === r.rid && o.st === 'run')).length;
      bell(84, R); bell(88, R + 0.08); if (up) feet(R + 0.2, 7); if (home) { fanfare(R + 0.4); play(CLIPS.cheer, 0.4, R + 0.6, 2.4); }
      if (v.chaser.pos > was.chaser.pos) stomp(C, 3); else { wrong(C); play(CLIPS.cheer, 0.18, C + 0.3, 1.2); }
      for (let i = 0; i < Math.min(3, eaten); i++) crunch(S + i * 0.3); if (eaten) { play(CLIPS.aww, 0.45, S + 0.5); call(v.chaser.face, S + 0.9, 0.35); } break;
    }
    case 'ran': if (v.runners.some(r => v.group.includes(r.rid) && r.st === 'home')) { fanfare(0); play(CLIPS.big, 0.4, 0.4, 3); } else { [60, 59, 58, 57].forEach((n, i) => tone(hz(n - 12), i * 0.35, 0.5, 'sawtooth', 0.07)); play(CLIPS.aww, 0.4, 0.4); } break;
    case 'finalintro': for (let i = 0; i < 22; i++) noise(i * 0.06, 0.05, 0.1 + i * 0.014, 180, 1.5); fanfare(1.4, 2); play(CLIPS.big, 0.35, 1.8, 3); break;
    case 'relay': bell(84, 0, 0.18); bell(91, 0.12, 0.18); feet(0.2, 10); break;
    case 'swap': play(CLIPS.horn, 0.35); play(CLIPS.cheer, 0.4, 0.2, 2.5); call(v.chaser.face, 3, 0.5); stomp(4.6, 7); break;
    case 'push': wrong(0); [72, 76, 79, 84].forEach((n, i) => pluck(n, 0.45 + i * 0.09, 0.13)); break;
    case 'pushed': if (v.fin && v.fin.pushed) { tone(300, 0, 0.35, 'sine', 0.15, 900); noise(0.3, 0.3, 0.4, 500, 0.6); play(CLIPS.cheer, 0.35, 0.3, 1.8); } else wrong(0); break;
    case 'over': if (a.won) { fanfare(0, 0); fanfare(1.6, 5); play(CLIPS.big, 0.6, 0, 6); play(CLIPS.horn, 0.35, 2.4); play(CLIPS.bells, 0.5, 0.5); for (let i = 0; i < 16; i++) coin(3 + i * 0.1, i % 7, 0.05); } else { for (let i = 0; i < 4; i++) crunch(i * 0.4); call(v.chaser.face, 1.6, 0.7); play(CLIPS.aww, 0.4, 1); [55, 54, 53, 48].forEach((n, i) => tone(hz(n), 2 + i * 0.4, i > 2 ? 1.4 : 0.35, 'sawtooth', 0.06)); } break;
  }
}
/** on a phone: only what is about you, quietly */
function phone(v: View, was: View, me: string, moved: boolean) {
  const a = v.phase, y = v.you, o = was.you; if (!y) return;
  if (a.k === 'rush' && y.rush && y.rush.res && !(o && o.rush && o.rush.n === y.rush.n && o.rush.res)) { if (y.rush.res.ok) coin(0, 0, 0.1); else tone(180, 0, 0.25, 'triangle', 0.14, 120); return; }
  if (a.k === 'relay' && v.fin && was.fin && v.fin.holder === me && was.fin.holder !== me) { pluck(84, 0, 0.14, 0.25); return; }
  if (!moved) return;
  const mine = v.runners.find(r => r.rid === me);
  if ((a.k === 'offer' && v.group.includes(me)) || (a.k === 'deal' && y.chasing) || (a.k === 'push' && !y.chasing)) { pluck(79, 0); pluck(84, 0.1); }
  else if (a.k === 'over' && (y.chasing ? !a.won : a.won)) [72, 76, 79, 84].forEach((n, i) => pluck(n, i * 0.1));
  else if (a.k === 'show' && mine && v.group.includes(me) && mine.st === 'caught' && was.runners.some(r => r.rid === me && r.st === 'run')) crunch(BEAT.snap / 1000);
}
