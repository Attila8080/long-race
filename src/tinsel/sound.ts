// What happened between two views, as a sound: dice in a cup, coins, a gavel, sleigh bells, and recordings the other games already use.
// me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import { T, type View } from './engine';
const bell = (f: number, at = 0, vol = 0.09, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.08) => l.forEach((f, i) => bell(f, at + i * gap, vol));
/** a coin on a pile of coins */
const clink = (at: number, vol = 0.06) => { const f = 2300 + Math.random() * 900; tone(f, at, 0.16, 'sine', vol); tone(f * 1.52, at, 0.09, 'sine', vol * 0.6); };
const coins = (n: number, at = 0) => { for (let i = 0; i < Math.min(9, 2 + Math.floor(n / 60)); i++) clink(at + i * 0.07 + Math.random() * 0.02); };
const rattle = () => { for (let i = 0; i < 9; i++) noise(i * 0.085 + Math.random() * 0.03, 0.045, 0.24, 1500 + Math.random() * 1400, 2.5); for (const t of [0.95, 1.12, 1.24, 1.32]) noise(t, 0.06, 0.36, 700 + Math.random() * 500, 1.6); };
const gavel = (at: number) => { noise(at, 0.09, 0.8, 420, 1.2); tone(190, at, 0.14, 'triangle', 0.2, 110); };
const down = (at = 0) => { tone(330, at, 0.25, 'triangle', 0.1, 260); tone(247, at + 0.22, 0.45, 'triangle', 0.1, 165); };
/** a token landing on the next square, a little higher each time */
export const step = (n: number) => { noise(0, 0.04, 0.16, 900 + n * 40, 2); tone(420 + n * 26, 0, 0.07, 'triangle', 0.06); };
/** a player's row on the last count */
export const count = (n: number) => { coins(400); bell(523 * Math.pow(2, n / 12), 0.25, 0.09); };
export const TUNES = { theme: ['R1_tinsel_theme', 'J4_folk'], play: ['R2_tinsel_play', 'J1_musicbox'], final: ['R3_tinsel_final', 'V8_mince_final'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : v.last || k === 'count' ? TUNES.final : TUNES.play; }
/** the market in the square, and the fire when someone gets to the fireside */
export function air(v: View): Record<string, number> { const ph = v.phase; return ph.k === 'lobby' || ph.k === 'over' || ph.k === 'count' ? {} : ph.k === 'note' && ph.what === 'kitty' ? { B3_market: 0.05, Z1_fire: 0.28 } : { B3_market: 0.09 }; }
let ready = false;
export function sounds(v: View, was: View, me: string) {
  if (!ready) { ready = true; preload(['L2_popper', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z1_sleighbells']); }
  const ph = v.phase, at = (x: View) => x.phase.k + ('at' in x.phase ? x.phase.at : ''), mine = 'by' in ph && ph.by === me, tv = !me;
  // a deal, a tree or a star, whoever's go it is
  const last = v.news[v.news.length - 1]; if (tv && last && last.n > (was.news.length ? was.news[was.news.length - 1].n : 0)) { if (last.k === 'star') { bells([784, 988, 1175, 1568, 1976], 0.09); play('Z3_cheer', 0.3, 0.3, 1.8); } else if (last.k === 'tree') { bells([659, 988, 1319], 0.08); noise(0, 0.25, 0.12, 2600); } else if (last.k === 'trade') { bells([523, 659, 784, 1047], 0.13); coins(200, 0.3); } else down(); }
  if (me && v.you && was.you) { const n = (x: View) => x.you!.offers.filter(o => o.to === me).map(o => o.id); if (n(v).some(i => !n(was).includes(i))) bells([1047, 1319, 1047, 1319], 0.12, 0, 0.12); }
  if (at(v) === at(was)) { if (tv && v.bidders.length > was.bidders.length) { noise(0, 0.12, 0.2, 2400, 1); bell(880, 0.05, 0.04, 0.3); } return; }
  if (me) { if (ph.k === 'turn' && mine) bells([784, 1047], 0.12, 0, 0.12); else if (ph.k === 'auction') bells([659, 659, 988], 0.11); else if (ph.k === 'debt' && mine) down(); return; }
  switch (ph.k) {
    case 'intro': play('Z1_sleighbells', 0.4, 0.2, 5); bells([523, 659, 784, 1047, 1319], 0.16, 0.4); break;
    case 'turn': bell(ph.again ? 1175 : 880, 0, 0.06, 0.5); if (ph.again) bell(1568, 0.12, 0.06, 0.6); break;
    case 'move': if (ph.d) rattle(); else noise(0, 0.4, 0.2, 1300, 1); if (ph.wage) coins(500, ((ph.d ? T.dice : T.settle) + 300) / 1000); break;
    case 'buy': bells([659, 784], 0.12, 0, 0.06); break;
    case 'auction': gavel(0); gavel(0.28); break;
    case 'sold': gavel(0); gavel(0.22); if (ph.by) { gavel(0.6); coins(ph.n, 0.8); } else down(0.4); break;
    case 'card': play('L2_popper', 0.55); noise(0, 0.12, 0.5, 1500, 0.6); bells([1047, 1319, 1568], 0.08, 0.25, 0.05); break;
    case 'note': switch (ph.what) {
      case 'bought': bells([523, 659, 784], 0.1); coins(-ph.n, 0.25); break;
      case 'rent': case 'bill': coins(-ph.n); down(0.3); if (ph.n <= -250) play('Z6_aww', 0.35, 0.5); break;
      case 'coins': case 'home': case 'each': coins(Math.abs(ph.n)); if (ph.n > 0) bells([784, 988], 0.1, 0.3); else down(0.3); break;
      case 'kitty': if (ph.n) { coins(600); coins(600, 0.4); if (ph.n >= 200) play('Z3_cheer', 0.32, 0.4, 2); } break;
      case 'slide': for (let i = 0; i < 6; i++) noise(i * 0.16, 0.5, 0.26, 260 + i * 90, 0.8); tone(520, 0, 1, 'sine', 0.08, 130); play('Z6_aww', 0.3, 0.9); break;
      case 'still': down(); break; case 'shovel': noise(0, 0.25, 0.4, 3000, 1.2); bell(1319, 0.25); break;
      case 'tree': bells([659, 988, 1319], 0.09); break; case 'own': case 'friend': case 'guest': case 'visit': bell(659, 0, 0.04, 0.4); break;
    } break;
    case 'debt': tone(110, 0, 0.9, 'triangle', 0.16, 98); tone(104, 0.4, 1, 'triangle', 0.14, 82); break;
    case 'broke': down(); down(0.5); play('Z6_aww', 0.45, 0.4); break;
    case 'last': for (let i = 0; i < 6; i++) bell(i % 2 ? 784 : 1047, i * 0.3, 0.11, 1.2); break;
    case 'over': play('Z4_bigcheer', 0.4, 0, 4); bells([523, 659, 784, 1047, 1319, 1568], 0.12); break;
  }
}
