// What happened between two views, as a sound. Each right answer rings one note higher up the scale, so a good climb sounds like
// one. The crowd, bells and party horn are the recordings Champions uses (audio/Z*). me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import { land, T, type View } from './engine';
/** composed for this game by Claude (see README.md here); each falls back to one the site already has */
export const TUNES = { theme: ['T1_tree_theme', 'J1_musicbox'], climb: ['T2_tree_climb', 'J2_lofi'], final: ['T3_tree_final', 'V8_mince_final', 'J2_lofi'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : v.round && v.round.final ? TUNES.final : TUNES.climb; }
/** what is behind it all: the town square: people below, and more wind the higher you climb */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { B3_market: k === 'said' ? 0.04 : k === 'climb' ? 0.11 : 0.21, Y4_wind: v.round && !['lobby', 'over', 'score'].includes(k) ? 0.04 + 0.018 * Math.min(10, v.round.right) : 0.04 }; }
const CLIPS = ['Z1_sleighbells', 'Z2_hohoho', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z7_partyhorn'];
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12), SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 96];
function bell(n: number, t: number, vol = 0.13, len = 1.3) { const f = hz(n); tone(f, t, len, 'sine', vol); tone(f * 2, t, len * 0.7, 'sine', vol * 0.35); tone(f * 4.2, t, 0.25, 'sine', vol * 0.12); }
const run = (l: number[], t = 0, gap = 0.09, vol = 0.12) => l.forEach((n, i) => bell(n, t + i * gap, vol));
/** the light running up the tree: a tick on every branch, rising */
function climb(hit: number, t = 0) { const n = hit >= 0 ? 10 - hit : 11; for (let i = 0; i < n; i++) tone(hz(60 + i * 2), t + (i * T.step) / 1000, 0.12, 'triangle', 0.13); }
/** falling off: a slide whistle down, a thump of snow, and the crowd is sorry for you */
function fall(t: number, big: boolean) { tone(900, t, big ? 1.1 : 0.45, 'sine', 0.13, big ? 90 : 240); noise(t + (big ? 1.05 : 0.4), 0.4, big ? 0.7 : 0.3, 220, 0.6); tone(98, t + (big ? 1.05 : 0.4), 0.5, 'sine', 0.25, 45); if (big) play('Z6_aww', 0.6, t + 0.9); }
export function tick(left: number) { tone(left % 2 ? 1000 : 1300, 0, 0.06, 'square', 0.045); }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, r = v.round; if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
  if (me) { phone(v, was, me); return; }
  preload(CLIPS); const at = 'hit' in a ? land(a.hit) / 1000 : 0;
  switch (a.k) {
    case 'lobby': if (v.players.length > was.players.length) run([79, 84]); break;
    case 'intro': run([67, 71, 74, 79, 83, 86, 91], 0.1, 0.12); play('Z1_sleighbells', 0.5); play('Z4_bigcheer', 0.35, 0.8, 3); break;
    case 'round': case 'finalintro': run([72, 76, 79, 84, 88]); play('Z1_sleighbells', 0.35, 0.2, 1.5); if (a.k === 'finalintro') for (let i = 0; i < 20; i++) noise(i * 0.07, 0.05, 0.08 + i * 0.013, 180, 1.5); break;
    case 'vote': case 'choose': run([76, 72], 0, 0.2); break;
    case 'picked': run([67, 72, 76, 79], 0, 0.1); play('Z3_cheer', 0.4, 0.3, 2.2); break;
    case 'guess': run([84, 88, 91], 0, 0.07, 0.08); break;
    case 'climb': case 'turn': bell(84, 0, 0.09, 0.6); break;
    case 'ask': tone(520, 0, 0.35, 'sine', 0.12, 760); tone(520, 0.45, 0.35, 'sine', 0.12, 760); break;
    case 'said': if (a.risk) for (let i = 0; i < 8; i++) { tone(65, i * 0.7, 0.16, 'sine', 0.3, 45); tone(58, i * 0.7 + 0.2, 0.16, 'sine', 0.2, 42); } break;
    case 'boss': [0, 0.22, 0.44].forEach(t => { tone(440, t, 0.18, 'square', 0.1); tone(330, t, 0.18, 'sawtooth', 0.09); }); break;
    case 'thrown': climb(a.hit); if (a.hit >= 0) { bell(84, at, 0.12); fall(at + 0.4, true); } else { run([79, 84, 88], at); play('Z3_cheer', 0.45, at, 2); } break;
    case 'judge': case 'tried': climb(a.hit); if (a.hit < 0) { fall(at, a.fatal); break; }
      if (a.hit === 0) { run([84, 88, 91, 96, 100], at, 0.08, 0.16); play('Z4_bigcheer', 0.5, at + 0.1, 3); play('Z7_partyhorn', 0.3, at + 0.8); }
      else { const n = SCALE[Math.min(9, Math.max(0, (r ? r.right : 1) - 1))]; run([n, n + 4, n + 7], at, 0.07, 0.15); if (r && !r.final && r.right === 5) { play('Z4_bigcheer', 0.5, at + 0.2, 3); play('Z1_sleighbells', 0.6, at); } else play('Z3_cheer', 0.25, at + 0.1, 1.4); }
      break;
    case 'ended': if (r && r.end === 'fall') break; run([67, 72, 76, 79, 84, 88], 0, 0.1, 0.15); play('Z4_bigcheer', 0.5, 0.2, 3.5); if (r && r.end === 'full') { play('Z7_partyhorn', 0.4, 1); play('Z2_hohoho', 0.7, 1.6); } break;
    case 'poach': [0, 0.28, 0.56, 0.84].forEach((t, i) => tone(hz(55 - i), t, 0.14, 'triangle', 0.2)); break;
    case 'poached': if (a.list.some(x => x.hit >= 0)) { play('Z2_hohoho', 0.6, 0.9); run([79, 83, 86], 0.9); } else fall(0.9, false); break;
    case 'reveal': case 'finalshow': a.list.forEach((_, i) => bell(74 + i * 2, (i * T.reveal) / 1000, 0.1, 0.8)); break;
    case 'score': play('Z3_cheer', 0.25, 0, 1.8); break;
    case 'over': run([67, 72, 76, 79, 76, 79, 84, 88, 91, 96], 0, 0.14, 0.15); play('Z4_bigcheer', 0.6, 0.2, 6); play('Z1_sleighbells', 0.5); play('Z7_partyhorn', 0.35, 2); play('Z2_hohoho', 0.7, 3.2); break;
  }
}
/** on a phone: only what is about you, quietly */
function phone(v: View, was: View, me: string) {
  const a = v.phase; if ('by' in a && a.by === me && (a.k === 'climb' || a.k === 'turn')) run([84, 91], 0, 0.12, 0.09);
  else if ((a.k === 'ask' && a.who === me) || (v.you && v.you.canBoss && !(was.you && was.you.canBoss))) run([91, 91], 0, 0.16, 0.1);
}
