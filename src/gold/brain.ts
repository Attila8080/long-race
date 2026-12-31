// The computer players. Each has a nature nobody is told, and judges the others only by what everybody has seen: who shared, who snatched, who was caught in a
// lie, and what they are saying now. They never look at a choice, a call or a hidden bauble that isn't theirs, except what a peek showed them.
import type { Chat, Move, State, Tip } from './engine';
import { BOT, type SayKind } from './lines';

/** greed: how much gold it takes. fib: how easily it lies. nose: how nosy. All 0 to 1 */
export interface Nature { greed: number; fib: number; nose: number; lv: number }
export interface Plan { move: Move | ''; talk: SayKind; done: boolean; spooked: boolean; nudged: boolean }
const rand = (a: number, b: number) => a + Math.random() * (b - a), any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)], clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const nature = (lv: number): Nature => ({ greed: [rand(0.02, 0.3), rand(0.12, 0.5), rand(0.28, 0.68)][lv], fib: [rand(0.1, 0.45), rand(0.3, 0.7), rand(0.55, 0.95)][lv], nose: [0.15, 0.35, 0.6][lv], lv });
export const noPlan = (): Plan => ({ move: '', talk: 'trust', done: false, spooked: false, nudged: false });
const me = (s: State, i: number) => s.players[s.order[i]], other = (s: State, i: number) => (s.round!.chair === i ? s.round!.mate : s.round!.chair);

/** what j has done to i, and in front of everybody */
export function history(s: State, i: number, j: number) {
  let shared = 0, snatched = 0, robbed = 0, kind = 0; for (const d of s.deals) { const J = d.a === j ? 0 : d.b === j ? 1 : -1; if (J < 0) continue; const m = J ? d.mb : d.ma, with1 = J ? d.a : d.b; if (m === 'share') shared++; else snatched++; if (with1 === i) { if (m === 'share') kind++; else if ((J ? d.ma : d.mb) === 'share') robbed++; } } return { shared, snatched, robbed, kind };
}
/** how likely j is to share with i, as far as i can tell */
export function trust(s: State, i: number, j: number): number {
  const h = history(s, i, j), r = s.round!, lv = me(s, i).nature.lv; let x = (h.shared + 1.6) / (h.shared + h.snatched + 2.9); x += h.kind * 0.12 - h.robbed * 0.24 - me(s, j).sum.lies * 0.05;
  if (r.said[j] === 'promise') x += lv === 2 ? 0.1 : 0.17; else if (r.said[j] === 'trust') x -= lv === 0 ? 0 : 0.1; if (r.pot > 900) x -= 0.06; if (s.n >= s.total - 1) x -= 0.08; return clamp(x, 0.05, 0.95);
}
export function claim(s: State, i: number): number {
  const h = s.round!.hid[i], n = me(s, i).nature, lie = Math.random() < n.fib; if (h === 0) return lie ? any([300, 300, 500, 500, 100]) : Math.random() < 0.25 ? -2 : 0; if (h === 100) return lie && Math.random() < 0.7 ? any([300, 500]) : 100; return h;
}
/** what a bauble is likely worth, given what was said about it */
function believed(s: State, i: number, j: number): { gold: number; coal: number } {
  const r = s.round!, c = r.claim[j], doubt = clamp(0.16 + me(s, j).sum.lies * 0.16 + me(s, i).nature.lv * 0.05, 0, 0.75); if (me(s, j).coal || c === 0) return { gold: 0, coal: 0.97 }; if (c === -2) return { gold: 220, coal: 0.4 }; return { gold: c * (1 - doubt) + 80 * doubt, coal: doubt * (c === 100 ? 0.4 : 0.7) };
}
export function pick(s: State, i: number): number {
  const r = s.round!, mine = r.open[i] + r.hid[i]; let best = -1, top = -1e9; s.order.forEach((_, j) => { if (j === i) return; const b = believed(s, i, j), pot = (r.over + mine + r.open[j] + b.gold) * (1 - b.coal / 2), last = s.deals.filter(d => (d.a === i && d.b === j) || (d.b === i && d.a === j)).length; const x = pot * (0.35 + trust(s, i, j)) * rand(0.8, 1.25) - last * 60; if (x > top) { top = x; best = j; } }); return best;
}

// ---------- share or snatch ----------
/** how much it is leaning towards snatching, 0 to 1 */
export function lean(s: State, i: number): number {
  const r = s.round!, j = other(s, i), h = history(s, i, j), n = me(s, i).nature, left = s.total - s.n - 1, p = trust(s, i, j), top = Math.max(...s.order.map(x => s.players[x].pts)), behind = clamp((top - me(s, i).pts) / 1500);
  let x = n.greed + (0.5 - p) * (n.lv === 0 ? 0.3 : 0.65); x += h.robbed * 0.28 - h.kind * 0.16; if (r.said[i] === 'promise') x -= 0.2; if (r.pot > 1000) x += 0.08; if (left < 2) x += 0.08 + n.lv * 0.05; x += behind * 0.1; if (r.pot < 250) x -= 0.12; return clamp(x, 0.03, 0.93);
}
export function plan(s: State, i: number, last: boolean): Plan {
  const n = me(s, i).nature, x = last ? leanLast(s, i) : s.round!.chair === i || s.round!.mate === i ? lean(s, i) : 0, move: Move = Math.random() < x ? 'snatch' : 'share', u = Math.random();
  // a plain promise is harder to break than something that only sounds like one, for people as well
  const talk: SayKind = move === 'share' ? (u < 0.62 ? 'promise' : u < 0.82 ? 'warn' : 'trust') : u < 0.12 + n.fib * 0.28 ? 'promise' : u < 0.86 ? 'trust' : 'warn'; return { ...noPlan(), move, talk };
}
export function decide(s: State, i: number): Move { const p = s.round!.plan[i], x = lean(s, i); if (!p.move) return Math.random() < x ? 'snatch' : 'share'; if (p.move === 'share' && Math.random() < (x - 0.45) * 0.7) return 'snatch'; if (p.move === 'snatch' && Math.random() < (0.32 - x) * 0.9) return 'share'; return p.move; }
/** would it like to look at the other's choice? */
export const nosy = (s: State, i: number) => me(s, i).bot && me(s, i).peek && s.round!.pot > 350 && Math.random() < me(s, i).nature.nose * (0.3 + s.n / Math.max(1, s.total));
/** think again: what a peek showed, or knowing that somebody has just looked */
export function second(s: State, i: number): Move {
  const r = s.round!, n = me(s, i).nature, was = r.move[i] as Move, saw = r.peeked[i], x = Math.random(); if (!me(s, i).bot) return was; if (saw === 'snatch') return x < 0.35 + n.greed * 0.7 ? 'snatch' : was; if (saw === 'share') return x < n.greed * 0.9 ? 'snatch' : 'share'; if (r.warned.includes(i)) return was === 'share' ? (x < 0.12 + n.greed * 0.3 ? 'snatch' : was) : x < 0.25 ? 'share' : was; return was;
}
export function leanLast(s: State, i: number): number { const n = me(s, i).nature, l = s.order.map(x => s.players[x].pts).sort((a, b) => b - a), mine = me(s, i).pts, k = s.order.length, gap = clamp((l[0] - mine) / s.round!.pot, 0, 1), snatchers = s.order.reduce((a, _, j) => a + (j === i ? 0 : 1 - trust(s, i, j)), 0); return clamp(n.greed * 0.7 + gap * 0.3 - (mine === l[0] ? 0.12 : 0) - (snatchers > 1.3 ? 0.1 : 0) - (s.round!.said[i] === 'promise' ? 0.1 : 0) - (k - 4) * 0.055, 0.04, 0.8); }
export const decideLast = (s: State, i: number): Move => { const p = s.round!.plan[i]; return p.move || (Math.random() < leanLast(s, i) ? 'snatch' : 'share'); };

// ---------- the ones who are watching ----------
export function call(s: State, i: number): [Move, Move] { const r = s.round!, f = (j: number): Move => (trust(s, i, j) + rand(-0.22, 0.22) * (3 - me(s, i).nature.lv) / 2 < 0.5 ? 'snatch' : 'share'); return [f(r.chair), f(r.mate)]; }
/** a whisper, true or not, that would help its own call along */
export function tip(s: State, i: number): Tip | null { const r = s.round!, n = me(s, i).nature; if (!me(s, i).bot || Math.random() > 0.12 + n.nose * 0.4) return null; const k = Math.random() < 0.5 ? 0 : 1, to = k ? r.mate : r.chair, want = r.calls[i][k]; return { to, by: i, m: want === 'snatch' ? 'snatch' : Math.random() < n.fib * 0.3 ? 'snatch' : 'share' }; }

// ---------- talk ----------
export function say(s: State, i: number, heard: Chat | null, last: boolean, nth: number): { k: SayKind; t: string } | null {
  const r = s.round!, p = r.plan[i]; if (last) { if (Math.random() < 0.45 && nth === 0) { const k = p.move === 'snatch' ? any<SayKind>(['trust', 'promise', 'trust']) : any<SayKind>(['promise', 'promise', 'warn']); return { k, t: k === 'promise' ? 'I promise: I will share.' : k === 'trust' ? any(['Trust me, everybody.', 'I would never. Would I?']) : any([BOT.last[1], BOT.last[4], BOT.last[6]]) }; } return nth ? null : { k: 'chat', t: any([BOT.last[0], BOT.last[1], BOT.last[3], BOT.last[4], BOT.last[6]]) }; }
  const j = other(s, i), o = me(s, j).name, h = history(s, i, j), mine = history(s, j, i), fibbed = r.claim[j] > 0 && r.claim[j] !== r.hid[j], I = r.claim[i] > 0 && r.claim[i] !== r.hid[i], word = (n: number) => (n ? String(n) : 'coal'); let from = '', k: SayKind = 'chat';
  if (nth === 0 || !heard) { const l: string[] = []; if (h.robbed) l.push('robbed', 'robbed'); if (fibbed) l.push('liar', 'liar'); if (h.kind && !h.robbed) l.push('friend'); if (h.snatched > 1) l.push('thief'); if (I && p.talk === 'promise') l.push('sorry'); if (mine.shared > 1 && !mine.snatched) l.push('clean'); if (r.pot >= 1000) l.push('big'); if (l.length && nth === 0 && Math.random() < 0.7) from = any(l); else { from = p.talk; k = p.talk; } if (from === 'sorry') k = 'promise'; }
  else if (heard.k === 'promise') { if (!r.said[i] && p.talk === 'promise') { from = 'back'; k = 'promise'; } else if (!r.said[i] && p.talk === 'trust') { from = 'trust'; k = 'trust'; } else from = 'answer'; } else if (heard.k === 'chat') { from = r.said[i] ? 'answer' : p.talk; if (!r.said[i]) k = p.talk; } else if (heard.k === 'warn') { if (!r.said[i]) { from = p.talk === 'warn' ? 'threat' : p.talk; k = p.talk; } else from = 'threat'; } else if (!r.said[i]) { from = p.talk; k = p.talk; } else from = 'answer';
  let t = any(BOT[from] || BOT.answer); if (r.chat.some(c => c.t.slice(0, 12) === t.slice(0, 12))) t = any(BOT[from]); return { k, t: t.replace('{o}', o).replace('{n}', h.snatched === 2 ? 'twice' : `${h.snatched} times`).replace('{c}', word(r.claim[j])).replace('{h}', word(r.hid[j])).replace('{p}', String(r.pot)) };
}
