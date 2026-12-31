// What Snow Mercy sounds like. The TV has the music, the splats and the creatures; each phone only its own blaster, at once, so that firing feels like firing.
import { tone, noise, play, preload } from '../party/audio';
import { GUNS, here, type GunId, type Result, type View } from './engine';
import { what } from './worlds';
const bell = (f: number, at = 0, vol = 0.1, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
export const TUNES = { theme: ['M1_mercy_theme', 'J3_jazz'], fair: ['M2_mercy_fair'], zombies: ['M3_mercy_zombies'], aliens: ['M4_mercy_aliens'], west: ['M5_mercy_west'], pirates: ['M6_mercy_pirates'], robots: ['M7_mercy_robots'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'play' || (k === 'intro' && !!v.tour.length) ? [...TUNES[here(v).id], ...TUNES.theme] : TUNES.theme; }

/** a blaster going off, on the phone that fired it */
export const own = {
  fire: (g: GunId, big: boolean) => {
    if (g === 'popper') { tone(520, 0, 0.09, 'triangle', 0.2, 170); noise(0, 0.05, 0.16, 1600); } else if (g === 'blizzard') { noise(0, 0.32, 0.4, 620, 0.5); tone(150, 0, 0.22, 'triangle', 0.26, 55); } else if (g === 'flurry') { tone(760, 0, 0.05, 'triangle', 0.12, 330); noise(0, 0.03, 0.1, 2400); } else { tone(1900, 0, 0.16, 'sine', 0.13, 480); noise(0, 0.12, 0.2, 3200, 1.5); tone(210, 0, 0.12, 'triangle', 0.16, 80); }
    if (big) { tone(95, 0, 0.3, 'sine', 0.26, 45); }
  },
  hit: (r: Result, streak: number) => { const up = Math.pow(2, Math.min(12, streak) / 12); if (r === 'bull') bells([1047 * up, 1568 * up], 0.05, 0, 0.09); else if (r === 'kill') tone(740 * up, 0, 0.12, 'triangle', 0.12, 1100 * up); else if (r === 'hit') tone(420, 0, 0.07, 'square', 0.05, 380); else if (r === 'friend') { tone(330, 0, 0.35, 'sawtooth', 0.08, 140); tone(300, 0.16, 0.4, 'sawtooth', 0.08, 110); } else if (r === 'gift') bells([784, 988, 1175, 1568], 0.06, 0, 0.1); },
  load: (g: GunId) => { [0, 0.16, 0.32].forEach(a => { noise(a, 0.05, 0.16, 1100 + a * 900, 2); tone(260 + a * 500, a, 0.05, 'square', 0.04); }); noise(GUNS[g].load / 1000 - 0.1, 0.08, 0.24, 700, 2); },
  dry: () => { tone(180, 0, 0.05, 'square', 0.09); },
};
/** a creature with nothing to say worth recording: a comic voice made of two or three slides */
function voice(k: string, gentle: boolean) {
  const r = 0.9 + Math.random() * 0.25; if (/zombie|brute/.test(k)) { if (gentle) tone(300 * r, 0, 0.3, 'triangle', 0.07, 420 * r); else { const d = k === 'brute' ? 0.6 : 1; tone(150 * r * d, 0, 0.5, 'sawtooth', 0.05, 82 * r * d); tone(156 * r * d, 0.02, 0.5, 'sawtooth', 0.04, 78 * r * d); } }
  else if (/alien|saucer|mother/.test(k)) { tone(880 * r, 0, 0.09, 'sine', 0.07, 1500 * r); tone(1300 * r, 0.09, 0.14, 'sine', 0.07, 520 * r); } else if (/bandit/.test(k)) tone(520 * r, 0, 0.16, 'triangle', 0.09, 260 * r); else if (/pirate|captain/.test(k)) [0, 0.05, 0.1, 0.15].forEach((a, i) => tone((900 + (i % 2) * 260) * r, a, 0.04, 'square', 0.045));
  else if (/robot|boss|parcel/.test(k)) { tone(330 * r, 0, 0.08, 'square', 0.05); tone(495 * r, 0.09, 0.08, 'square', 0.05); tone(247 * r, 0.18, 0.12, 'square', 0.05); } else if (/duck|gold/.test(k)) { tone(620 * r, 0, 0.08, 'sawtooth', 0.05, 420 * r); tone(560 * r, 0.1, 0.1, 'sawtooth', 0.05, 340 * r); } else if (k === 'balloon') noise(0, 0.09, 0.4, 1500, 0.4); else if (k === 'bauble') bells([2093 * r, 2637 * r], 0.03, 0, 0.05);
}
let seen = 0, bit = 0, count = -1;
/** the last seconds, and the lights before a round */
export function clicks(v: View, now: number) { const k = v.phase.k; if (k !== 'play' && k !== 'intro') { count = -1; return; } const n = Math.ceil((v.until - now) / 1000); if (n === count) return; count = n; if (k === 'intro' && n <= 3 && n > 0) tone(440, 0, 0.18, 'square', 0.06); else if (k === 'play' && n <= 5 && n > 0) tone(n === 1 ? 990 : 660, 0, 0.1, 'square', 0.05); }
export function sounds(v: View, was: View) {
  const a = v.phase, b = was.phase, same = a.k === b.k && v.stop === was.stop, gentle = v.settings.pace === 'gentle';
  if (!same) { switch (a.k) { case 'intro': play('Z1_sleighbells', 0.35); bells([392, 523, 659, 784], 0.09, 0.1); preload(['Z3_cheer', 'Z4_bigcheer', 'Z5_snowball', 'Z6_aww', 'Z7_partyhorn']); break; case 'play': tone(880, 0, 0.5, 'square', 0.07); seen = 0; bit = 0; break; case 'tally': bells([523, 659, 784, 1047], 0.1); play('Z3_cheer', 0.4); break; case 'over': play('Z4_bigcheer', 0.45); play('Z7_partyhorn', 0.4, 0.5); bells([523, 659, 784, 1047, 1319, 1568], 0.12, 0.2); break; } }
  else if (a.k === 'lobby' && v.players.length > was.players.length) bells([659, 988]);
  let n = 0; for (const s of v.shots) { if (s.n <= seen) continue; seen = s.n; if (n++ > 3) continue; if (s.on.length) { play('Z5_snowball', 0.34, 0.1, 0.5, 0.9 + Math.random() * 0.3); const d = s.on.filter(o => o.dead)[0]; if (s.res === 'friend') play('Z6_aww', 0.35, 0.15); else if (s.res === 'gift') bells([784, 1047, 1319, 1568], 0.06, 0.1); else if (d) voice(d.k, gentle); if (d && what(d.k).pts >= 80) play('Z3_cheer', 0.4, 0.1); } else noise(0.1, 0.12, 0.09, 900, 0.6); }
  for (const x of v.bites) { if (x.n <= bit) continue; bit = x.n; noise(0, 0.5, 0.4, 420, 0.5); tone(190, 0, 0.5, 'triangle', 0.18, 60); }
  if (v.beaten && !was.beaten) { play('Z4_bigcheer', 0.5); [0, 0.2, 0.4, 0.7].forEach((t, i) => { noise(t, 0.6, 0.35, 300 + i * 80, 0.4); tone(120, t, 0.5, 'triangle', 0.2, 40); }); }
  const big = (q: View) => q.targets.some(t => t.k === 'boss' || t.k === 'mother' || t.k === 'brute' || t.k === 'captain' || t.k === 'star'); if (same && a.k === 'play' && big(v) && !big(was)) { tone(98, 0, 0.9, 'sawtooth', 0.07, 70); tone(147, 0.1, 0.9, 'sawtooth', 0.05, 104); }
}
