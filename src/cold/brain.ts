// How the computer players think. Everything here works from a View: exactly what that player's own phone is sent, so they can't cheat.
// A theory is one full answer to "who is cold?". Each is weighed by how well it explains what has happened: who slept where, who says whose bed was
// empty, how people voted. A guest's suspicion is the weight of all the theories in which they are cold.
import type { Chat, ChatKind, Night, Trial, View } from './engine';
import { dice, mates, ROOMS } from './engine';
import { CODES, clueText, holds, possible } from './jobs';

interface Theory { cold: string[]; /** tempted over during night `from` */ turned: string; from: number; w: number }
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const roomOf = (n: Night, r: string) => n.rooms.find(x => x.who.includes(r))!;
const nameOf = (v: View, r: string) => { const p = v.players.find(q => q.rid === r); return p ? p.name : 'Nobody'; };
const living = (v: View) => v.players.filter(p => !p.out).map(p => p.rid);
/** the nights that everybody has heard about */
const told = (v: View) => v.nights.filter(n => n.says.length || n.frozen || n.n < v.nights.length || !['bed', 'night', 'whisper'].includes(v.phase.k));

function combos(l: string[], k: number): string[][] { if (!k) return [[]]; const out: string[][] = []; l.forEach((x, i) => combos(l.slice(i + 1), k - 1).forEach(c => out.push([x, ...c]))); return out; }
/** when somebody went out: a night's number, or the number of nights before the vote that sent them out, plus a half */
function gone(v: View, r: string): number { const f = v.nights.find(n => n.frozen === r); if (f) return f.n; const i = v.bans.findIndex(b => b.who === r); return i < 0 ? 99 : v.bans[i].heart ? i + 1.5 : v.nights.length + 0.5; }

/** how likely night n is to have gone the way it did if these were the Cold Hearts that night. me: also use what I saw myself */
function nightFits(v: View, n: Night, cold: string[], me: string): number {
  const y = v.you!, V = n.frozen, about = cold.filter(c => roomOf(n, c)); if (!about.length) return V ? 1e-4 : 1;
  const isCold = (r: string) => cold.includes(r); let all = 0, sum = 0;
  for (const c of about) {
    const room = roomOf(n, c), warm = room.who.filter(r => r !== c && !isCold(r)).length, leave = Math.pow(n.dark ? 0.8 : 0.16, warm), stay = warm ? 0.3 : 0; all += leave + stay;
    // two ways it can have been c: out of bed and into the victim's room, or no further than the next bed
    for (const left of [true, false]) {
      if (V ? left === room.who.includes(V) : !left && !stay) continue; // going visiting, they like a victim with company: it throws the blame on the company
      const pull = (q: string) => (roomOf(n, q).who.length > 1 ? 2 : 1); let others = 0; n.rooms.forEach(x => { if (x !== room) x.who.forEach(q => { if (!isCold(q)) others += pull(q); }); }); let p = left ? (leave * (V ? pull(V) : 1)) / Math.max(1, others) : stay / warm;
      for (const x of n.says) {
        const really = left && x.about === c;
        if (x.by === me) continue; // I know what I saw
        p *= isCold(x.by) ? (x.empty ? (isCold(x.about) ? 0.03 : 0.22) : 0.78) : x.empty === really ? 0.97 : 0.03;
      }
      if (me) y.saw.forEach(x => { if (x.n === n.n && x.empty !== (left && x.r === c)) p *= 1e-3; });
      if (me) y.beams.forEach(b => { if (b.n === n.n && b.out !== (left && b.r === c)) p *= 1e-3; });
      n.claims.forEach(q => { if (q.kind === 'lantern' && q.by !== me) p *= isCold(q.by) ? (q.out ? (isCold(q.about) ? 0.03 : 0.2) : 0.3) : q.out === (left && q.about === c) ? 0.6 : 0.03; });
      if (n.heard && !(n.heard.creak === (left && (n.heard.room === room.room || (!V || roomOf(n, V).room === n.heard.room))) || (!V && !n.heard.creak))) p *= 1e-3;
      sum += p;
    }
  }
  return sum / all + 1e-6;
}
/** how often each sort of guest passes on a false clue, or lets a sack go through the ice. A warm guest might, for the gold */
const LIE = { cold: 0.45, warm: 0.02 }, DROP = { cold: 0.6, warm: 0.07 };
/** the orders the dials may have had to be in, with whose clues each would make false */
const falsehoods = (t: Trial) => (t.open ? [t.code] : possible(t.tried)).map(c => t.posts.filter(x => !holds(x.c, c)).map(x => x.by));
/** how likely a job is to have gone the way it did if these were the Cold Hearts. One clue in every vault is wrong by accident */
function jobFits(t: Trial, wrongs: string[][], cold: string[], me: string, drops: number[]): number {
  const isCold = (r: string) => cold.includes(r);
  if (t.k === 'vault') {
    const lie = (r: string) => (r === me ? 0.5 : isCold(r) ? LIE.cold : LIE.warm); let sum = 0;
    for (const w of wrongs) { let p = 1; t.posts.forEach(x => { p *= w.includes(x.by) ? lie(x.by) : 1 - lie(x.by); }); let dud = w.length ? 0 : 0.05; w.forEach(r => { dud += 1 / lie(r); }); sum += p * dud; }
    return wrongs.length ? sum / wrongs.length : 1;
  }
  const mine = t.crew.includes(me) ? 1 : 0, lost = t.lost - (mine && drops.includes(t.day) ? 1 : 0); let ways = [1];
  t.crew.forEach(r => { if (r === me) return; const p = isCold(r) ? DROP.cold : DROP.warm, next = ways.map(x => x * (1 - p)).concat(0); ways.forEach((x, i) => { next[i + 1] += x * p; }); ways = next; }); return (ways[lost] || 0) + 1e-6;
}
/** every theory that fits what is known for certain, weighed. keen: how much the evidence counts, 0 to 1. as: think as if this player were warm, whatever they are */
export function theories(v: View, me: string, keen = 1): Theory[] {
  const y = v.you!, all = v.players.map(p => p.rid), heart = (r: string) => v.players.find(p => p.rid === r)!.heart, nights = told(v), out: Theory[] = [], end = new Map(all.map(r => [r, gone(v, r)] as [string, number]));
  // the nights on which somebody may have been asked to turn: nobody froze, and one Cold Heart was known to be left
  const quiet = v.settings.tempt && v.colds > 1 ? nights.filter(n => !n.frozen && v.colds - v.bans.filter((b, i) => b.heart === 'cold' && i + 1 < n.n).length === 1) : [];
  const jobs = v.trials.map(t => ({ t, w: t.k === 'vault' ? falsehoods(t) : [] }));
  for (const c of combos(all.filter(r => r !== me), v.colds)) {
    const turns: [string, number][] = [['', 0]]; quiet.forEach(n => n.rooms.forEach(x => x.who.forEach(r => { if (!c.includes(r) && r !== me) turns.push([r, n.n]); })));
    for (const [turned, from] of turns) {
      const cold = turned ? [...c, turned] : c, isCold = (r: string, n: number) => c.includes(r) || (r === turned && n > from);
      if (all.some(r => { const h = heart(r); return h !== '' && (h === 'cold') !== isCold(r, end.get(r)!); })) continue;
      if (y.offers.some(o => !c.includes(o.by))) continue;
      if (turned && !c.some(r => end.get(r)! > from)) continue;
      let w = turned ? 0.35 : 1; const alive = (r: string, n: number) => end.get(r)! >= n;
      for (const n of nights) {
        w *= Math.pow(nightFits(v, n, cold.filter(r => alive(r, n.n) && isCold(r, n.n)), me) * 30, keen); if (turned && n.n === from) w *= 1.4;
        n.claims.forEach(q => { if (q.kind === 'offer' && q.by !== me) w *= isCold(q.by, 99) ? 0.12 : c.includes(q.about) ? 0.8 : 0.02; });
      }
      // a day's job comes before that night, so somebody turned that night was still warm
      jobs.forEach(j => { w *= Math.pow(jobFits(j.t, j.w, cold.filter(r => isCold(r, j.t.day) && end.get(r)! >= j.t.day), me, y.drops) * 10, keen); });
      v.bans.forEach((b, i) => b.votes.forEach(x => { if (x.by === 'snow' || x.by === me || !b.heart) return; const k = isCold(x.by, i + 1.5), hit = x.to === b.who; if (b.heart === 'cold') w *= Math.pow(k ? (hit ? 0.45 : 0.55) : (hit ? 0.62 : 0.38), keen); else if (hit) w *= Math.pow(k ? 1.18 : 1, keen); }));
      v.chat.forEach(q => { if (q.by === me) return; const a = isCold(q.by, 99), b = isCold(q.about, 99); if (q.k === 'accuse' || q.k === 'answer') w *= Math.pow(a ? (b ? 0.75 : 1.05) : b ? 1.1 : 1, keen); else if (q.k === 'trust' && a && b) w *= Math.pow(1.15, keen); });
      out.push({ cold: cold.slice(), turned, from, w });
    }
  }
  const sum = out.reduce((n, t) => n + t.w, 0) || 1; out.forEach(t => { t.w /= sum; }); return out;
}
const KEEN = [0.45, 0.8, 1], /** everybody has a feeling about everybody, and it colours what they make of the facts. The sharper ones trust it less */ GUT = [1.7, 1.1, 0.5];
/** how much each living guest is suspected, 0 to 1 */
export function suspicion(v: View, me: string, level: number, fog = false): Record<string, number> {
  const out: Record<string, number> = {}; living(v).forEach(r => { if (r !== me) out[r] = 0; }); theories(v, me, KEEN[level]).forEach(t => t.cold.forEach(r => { if (r in out) out[r] += t.w; })); if (fog) Object.keys(out).forEach(r => { out[r] *= 1 + (dice(me, r, v.nights.length) - 0.5) * GUT[level]; }); return out;
}
const best = (o: Record<string, number>, l = Object.keys(o)) => l.slice().sort((a, b) => (o[b] || 0) - (o[a] || 0))[0] || '';
/** the case a player would make. A Cold Heart thinks like a warm one, except that it looks a little past its friends */
function facing(v: View, me: string, level: number, fog = true) { const o = suspicion(v, me, level, fog); if (v.you!.cold) v.you!.mates.forEach(m => { if (m in o) o[m] *= 0.35; }); return o; }

export const suspect = (v: View, me: string, level: number) => best(facing(v, me, level));
export function vote(v: View, me: string, level: number, can: string[]) {
  const y = v.you!; if (!y.cold) return best(facing(v, me, level), can);
  // the cold vote together without a word: for whoever looks worst to an outsider, and it had better not be one of them. A friend past saving is worth a vote for show
  const o = outsider(v), foes = can.filter(r => !y.mates.includes(r)), lost = can.find(r => y.mates.includes(r) && o[r] > 0.8 && !v.final && living(v).length > 5); if (lost && Math.random() < 0.5) return lost; return best(o, foes.length ? foes : can);
}
/** how things look to somebody who knows nothing of their own */
const outsider = (v: View) => suspicion({ ...v, you: { ...v.you!, cold: false, mates: [], saw: [], beams: [], offers: [], drops: [] } }, '', 1);
/** at the fire: happy to stop? */
export function endIt(v: View, me: string, level: number) { if (v.you!.cold) return true; const o = suspicion(v, me, level, true); return Math.max(0, ...Object.keys(o).map(r => o[r])) < 0.34; }
/** which door the snowmen listen at. A Cold Heart in the snow would rather they heard nothing */
export function listen(v: View, me: string): number {
  const n = v.nights[v.nights.length - 1], y = v.you!; if (y.cold) { const l = n.rooms.filter(x => !x.who.some(r => y.mates.includes(r))); return pick(l.length ? l : n.rooms).room; }
  const o = suspicion(v, me, 1, true), score = (l: string[]) => Math.max(...l.map(r => o[r] || 0)); return n.rooms.slice().sort((a, b) => score(b.who) - score(a.who))[0].room;
}
/** the Cold Hearts' plan: who goes, and whom they freeze */
export function plan(v: View, me: string, level: number): { r: string; by: string; offer: boolean } {
  const y = v.you!, n = v.nights[v.nights.length - 1], cold = [me, ...y.mates].filter(r => living(v).includes(r)), warm = living(v).filter(r => !cold.includes(r));
  const seen = outsider(v), human = (r: string) => !v.players.find(p => p.rid === r)!.bot; let top = -99, out = { r: warm[0], by: me, offer: false };
  for (const by of cold) for (const r of warm) {
    const room = roomOf(n, by).who, near = room.includes(r), watching = n.dark ? 0 : room.filter(x => !cold.includes(x)).length;
    // being missed from your own room is the worst of it. Freezing the next bed looks bad too, more so for somebody already in trouble
    const risk = near ? 1.05 + (seen[by] || 0) * 1.1 : watching * 1.7, frame = !near && roomOf(n, r).who.length > 1 && !roomOf(n, r).who.some(x => cold.includes(x)) ? 0.45 : 0, worth = frame + (1 - (seen[r] || 0)) * 0.9 + (v.nights.length > 1 && v.chat.some(c => c.by === r && c.k === 'accuse' && cold.includes(c.about)) ? 0.25 : 0);
    const s = worth - risk * [0.5, 0.85, 1][level] - (human(r) ? (v.nights.length < 2 ? 0.9 : 0.25) : 0) + Math.random() * [1.4, 0.9, 0.6][level]; if (s > top) { top = s; out = { r, by, offer: false }; }
  }
  // alone, and not suspected by the one they'd ask: worth a try more often than not
  if (y.tempt && Math.random() < 0.55) out.offer = true; return out;
}
/** what to say about somebody who shares the room. True, unless there is a reason to lie. empty? */
export function story(v: View, me: string, r: string): boolean {
  const y = v.you!, n = v.nights[v.nights.length - 1], saw = y.saw.find(x => x.n === n.n && x.r === r), truth = !!saw && saw.empty; if (!y.cold) return truth; if (y.mates.includes(r)) return false;
  // I was the one out of bed, and they know it. Better to say it was them
  const heard = n.heard && n.heard.creak && n.heard.room === roomOf(n, me).room; return truth || Math.random() < (sneaked(v, me) ? 0.62 : heard ? 0.35 : 0.07);
}
/** a Cold Heart with somebody warm in the room, who may have been out. It can't be sure what they noticed, so it goes by how the night went */
const sneaked = (v: View, me: string) => { const n = v.nights[v.nights.length - 1]; return !!n.frozen && !roomOf(n, me).who.includes(n.frozen) && v.you!.mates.every(m => !roomOf(n, m) || !living(v).includes(m)); };

// ---------- the vault and the ice ----------
/** which clue to pass on: 0 is the one they were given. Two false ones from the same side stand out, so a Cold Heart with a friend about lies less */
export function post(v: View, _me: string, level: number): number { const y = v.you!, pals = y.mates.filter(r => living(v).includes(r)).length; if (!y.cold || Math.random() > [0.4, 0.55, 0.6][level] * (pals ? 0.75 : 1)) return 0; return Math.random() < 0.6 ? 1 : 2; }
/** every order of the dials that is still possible, best first: the one that makes the fewest trusted people wrong */
function orders(v: View, me: string, level: number): { code: number[]; bad: string[]; s: number }[] {
  const j = v.job!, o = suspicion(v, me, level, true), can = possible(j.tried); return (can.length ? can : CODES).map(code => { const bad = j.posts.filter(x => !holds(x.c, code)).map(x => x.by); return { code, bad, s: bad.reduce((n, r) => n + (r === me ? 1.2 : 1 - 0.7 * (o[r] || 0)), 0) }; }).sort((a, b) => a.s - b.s);
}
/** the order to try with the key. The same answer every time it is asked, so that the dials get there */
export function crack(v: View, me: string, level: number): number[] {
  const l = orders(v, me, level), n = v.job!.tried.length, luck = dice(me, v.day, n, 'key'); if (l.length < 2) return l[0].code;
  // a Cold Heart with the key gets it wrong in a way that anybody might
  return (v.you!.cold ? luck < 0.6 : luck < [0.3, 0.12, 0][level]) ? l[1].code : l[0].code;
}
/** whose clue looks wrong */
export function doubt(v: View, me: string, level: number): string {
  const y = v.you!, l = orders(v, me, level); if (!l.length) return ''; const bad = l[0].bad.filter(r => r !== me && !y.mates.includes(r)); if (!y.cold) return bad.length ? pick(bad) : '';
  const warm = v.job!.posts.map(x => x.by).filter(r => r !== me && !y.mates.includes(r) && living(v).includes(r)); return pick(bad.length && Math.random() < 0.5 ? bad : warm) || '';
}
/** one more name for the ice. The warm send whoever they trust, and themselves. The cold would like to be asked */
export function nominate(v: View, me: string, level: number): string {
  const y = v.you!, j = v.job!, had = j.noms[me] || [], o = facing(v, me, level), left = living(v).filter(r => !had.includes(r)); if (!left.length) return ''; if (left.includes(me) && dice(me, v.day, 'self') < 0.75) return me;
  const heard = (r: string) => Object.keys(j.noms).filter(q => j.noms[q].includes(r)).length * 0.03, score = (r: string) => (r === me ? 0.2 : (o[r] || 0) - heard(r) - (y.cold && y.mates.includes(r) && dice(me, v.day, 'pal') < 0.4 ? 0.5 : 0)); return left.sort((a, b) => score(a) - score(b))[0];
}
/** get the sack across? */
export function carry(v: View, me: string, level: number): boolean { const y = v.you!, pal = v.job!.crew.some(r => y.mates.includes(r)); return Math.random() > (y.cold ? [0.5, 0.65, 0.7][level] * (pal ? 0.7 : 1) * (v.job!.last ? 0.6 : 1) : 0.06); }

// ---------- talking ----------
/** the best true-looking things to say against somebody, strongest first. People's phones offer the same ones */
export function reasons(v: View, me: string, r: string): string[] {
  const N = nameOf(v, r), out: [number, string][] = [], y = v.you!, days = ['', 'the first', 'the second', 'the third', 'the fourth', 'the fifth', 'the sixth'], on = (n: number) => (n === v.nights.length ? 'last night' : `on ${days[n] || 'that'} night`), known = (q: string) => v.players.find(p => p.rid === q)!;
  told(v).forEach(n => {
    const fresh = n.n === v.nights.length ? 1 : 0, room = roomOf(n, r); if (!room) return;
    n.says.forEach(x => { if (x.about !== r || !x.empty) return; if (x.by === me) out.push([9 + fresh, `I woke up ${on(n.n)} and ${N}'s bed was empty.`]); else out.push([(known(x.by).heart === 'cold' ? 0 : 7) + fresh, known(x.by).heart === 'warm' ? `${nameOf(v, x.by)} said ${N}'s bed was empty, and ${nameOf(v, x.by)} was warm.` : `${nameOf(v, x.by)} says ${N}'s bed was empty ${on(n.n)}.`]); });
    n.claims.forEach(q => { if (q.about === r && (q.out || q.kind === 'offer') && q.by !== me) out.push([7 + fresh, q.kind === 'offer' ? `${nameOf(v, q.by)} says ${N} came knocking ${on(n.n)}.` : `${nameOf(v, q.by)} saw ${N} out of bed with the lantern.`]); });
    if (n.heard && n.heard.creak && n.heard.room === room.room) out.push([5 + fresh, `The snowmen heard the ${ROOMS[room.room]} door ${on(n.n)}, and ${N} was in there.`]);
    if (n.frozen && room.who.includes(n.frozen)) { const o = room.who.filter(q => q !== n.frozen && q !== r); out.push([o.length ? 3.5 : 5 + fresh, o.length ? `${nameOf(v, n.frozen)} froze in the ${ROOMS[room.room]}, two beds from ${N}.` : `${nameOf(v, n.frozen)} froze in the ${ROOMS[room.room]}. Only ${N} was in there.`]); }
    if (n.frozen && room.who.length === 1) out.push([3 + fresh, `${N} slept alone ${on(n.n)}. Nobody can vouch for that.`]);
    n.says.forEach(x => { if (x.by === r && x.empty && known(x.about).heart === 'warm') out.push([8, `${N} said ${nameOf(v, x.about)}'s bed was empty. ${nameOf(v, x.about)} was warm!`]); if (x.by === r && !x.empty && known(x.about).heart === 'cold') out.push([4, `${N} vouched for ${nameOf(v, x.about)}, and look how that turned out.`]); });
  });
  v.bans.forEach(b => { if (b.heart === 'warm' && b.votes.some(x => x.by === r && x.to === b.who)) out.push([2.5, `${N} voted ${b.who === me ? 'me' : nameOf(v, b.who)} out into the snow, for nothing.`]); if (b.heart === 'cold' && !b.votes.some(x => x.by === r && x.to === b.who)) out.push([2.7, `${N} didn't vote for ${nameOf(v, b.who)}. Why not?`]); });
  v.trials.forEach(t => {
    const fresh = t.day === v.day ? 1 : 0, day = fresh ? 'today' : 'the other day', two = t.wrong.length > 1;
    if (t.wrong.includes(r)) out.push([(two ? 6 : 2.6) + fresh, two ? `${t.wrong.length} clues to the vault were wrong ${day}, and one was ${N}'s.` : `${N}'s clue to the vault was wrong. An accident, was it?`]);
    if (t.k === 'vault' && !t.open && t.key === r) out.push([3 + fresh, `${N} had the key, and the vault stayed shut.`]);
    if (t.lost && t.crew.includes(r)) { const all = t.lost === t.crew.length, know = t.crew.includes(me) && !y.drops.includes(t.day), left = t.crew.length - (know ? 1 : 0); out.push([(all || t.lost === left ? 8.5 : 5.5) + fresh, all ? `Every sack went through the ice, and ${N} had one.` : know ? `I carried my sack across. ${N} was out there too, and ${t.lost > 1 ? `${t.lost} were` : 'one was'} lost.` : `${N} was on the ice when ${t.lost > 1 ? `${t.lost} sacks` : 'a sack'} went missing.`]); }
    if (t.lost && !t.crew.includes(r) && (t.noms[r] || []).filter(q => t.crew.includes(q)).length === t.crew.length) out.push([2 + fresh, `${N} picked everybody who went out on the ice.`]);
  });
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]).filter((t, i, l) => l.indexOf(t) === i).slice(0, 4);
}
const HUNCH = ['{n} knows more than {n} is saying.', 'Who offered to blow the candles out? {n} did.', 'I heard teeth chattering. It came from where {n} was.', "{n} has snow on those slippers. Look!", 'If I vanish tonight, remember I said it was {n}.', '{n} looked at me funny over the porridge.', '{n} has been very quiet.', "I don't like the way {n} said good morning.", '{n} smiled when the lights went out.', "{n}'s hands are freezing. Just saying.", 'Has anybody else noticed {n} never sits by the fire?', "{n} had seconds at breakfast. Who's hungry after that?"];
const SURE = ["I'd trust {n}. So far.", '{n} has been straight with us, I think.', "It isn't {n}. I'd bet my slippers.", "{n} feels warm to me."];
const LOST = ["I haven't a clue, and I'm not ashamed of it.", 'Somebody here is lying. It might even be me.', "I'm sleeping with my slippers on tonight."];
type Speech = { k: ChatKind; about: string; t: string };
const say = (l: string[], n: string) => pick(l).split('{n}').join(n);
/** a line nobody has used lately */
const fresh = (v: View, l: string[], n: string) => { const free = l.filter(t => !v.chat.some(c => c.t.endsWith(t.slice(-14)))); return say(free.length ? free : l, n); };
function accusing(v: View, me: string, r: string): Speech { const l = reasons(v, me, r).filter(t => !v.chat.some(c => c.t === t)); return { k: 'accuse', about: r, t: l.length ? l[Math.min(l.length - 1, Math.random() < 0.75 ? 0 : 1)] : fresh(v, HUNCH, nameOf(v, r)) }; }
/** something to say without being asked */
export function remark(v: View, me: string, level: number): Speech | null {
  const o = facing(v, me, level), l = Object.keys(o).sort((a, b) => o[b] - o[a]), even = v.left / Math.max(1, living(v).length); if (!l.length) return null;
  if (o[l[0]] > even * 1.12 || Math.random() < 0.5) return accusing(v, me, l[0]);
  if (Math.random() < 0.6) { const r = v.you!.cold && Math.random() < 0.4 ? pick(l) : l[l.length - 1]; return { k: 'trust', about: r, t: fresh(v, SURE, nameOf(v, r)) }; } return { k: 'say', about: '', t: fresh(v, LOST, '') };
}
/** a person asked, or accused this computer of being cold */
export function answer(v: View, me: string, c: Chat, level: number): Speech {
  const o = facing(v, me, level), top = best(o), N = nameOf(v, top), n = v.nights[v.nights.length - 1];
  if (c.k === 'ask') { const why = reasons(v, me, top)[0], p = o[top] || 0; return { k: 'answer', about: top, t: p < 0.3 && !why ? `Honestly? I don't know. ${N}, if you pushed me.` : `${p > 0.75 ? `It's ${N}.` : p > 0.45 ? `Probably ${N}.` : `${N}, maybe.`} ${why || 'Call it a feeling.'}` }; }
  const by = nameOf(v, c.by), room = n && roomOf(n, me), pals = n ? mates(n, me) : [], good = pals.find(r => n.says.some(x => x.by === r && x.about === me && !x.empty)), bad = pals.find(r => n.says.some(x => x.by === r && x.about === me && x.empty));
  if (good) return { k: 'say', about: '', t: `Ask ${nameOf(v, good)}, ${by}. I was in bed all night.` }; if (bad) return { k: 'accuse', about: bad, t: `${nameOf(v, bad)} is lying, ${by}, and I'd like to know why!` };
  if (room && room.who.length === 1) return { k: 'say', about: '', t: `So I slept alone, ${by}. That's not a crime!` }; const back = o[c.by] || 0; if (back > 0.4) return { k: 'accuse', about: c.by, t: reasons(v, me, c.by)[0] || `That's just what a Cold Heart would say, ${by}.` };
  return { k: 'say', about: '', t: pick([`Me? You've got it wrong, ${by}. Feel how warm my hands are!`, `Not me, ${by}. Vote me out and you'll be sorry.`, `Careful, ${by}. That's one friend fewer for tomorrow.`]) };
}
/** something this one knows and nobody else does yet: what the lantern showed, or who came knocking. The cold sometimes make it up */
export function news(v: View, me: string): { about: string; kind: 'lantern' | 'offer'; out: boolean } | null {
  const y = v.you!, n = v.nights[v.nights.length - 1], up = living(v); if (!n) return null; const b = y.beams.find(x => x.n === n.n && up.includes(x.r)), o = y.offers.find(x => x.n === n.n && !x.yes && up.includes(x.by));
  if (o && !y.cold) return { about: o.by, kind: 'offer', out: true }; if (b && !y.cold) return { about: b.r, kind: 'lantern', out: b.out };
  // it was found, and nobody has owned up to it: a chance to spoil somebody's good name
  if (y.cold && up.includes(me) && !n.claims.length && dice(me, n.n, v.phase.k, 'fib') < 0.04) { const l = up.filter(r => r !== me && !y.mates.includes(r) && !roomOf(n, me).who.includes(r)), r = l[Math.floor(dice(n.n, me) * l.length)]; if (r) return { about: r, kind: 'lantern', out: true }; } return null;
}
