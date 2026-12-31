// What Sir Antlers says. He is a stag's head over the fireplace, and has seen a great many guests come and go. Recorded by voices.mjs as
// audio/C4_cold_<name>_<n>.m4a, so there are no players' names in them. Change a line and record it again: node src/cold/voices.mjs name_n
import type { View } from './engine';
import { SAID } from './said';
export const HOST = 'Sir Antlers';
export const LINES = {
  intro: ["Good evening, and welcome to my castle. The snow has closed the road. Do make yourselves comfortable. You're not going anywhere.", 'Ah, guests! How lovely. I am Sir Antlers. I would shake your hands, but as you can see, I am mostly wall.'],
  heart: ['Look at your phone, and show nobody. Is your heart warm? Or is it as cold as mine?', 'Your heart is on your phone. Keep your face quite still, please. Somebody is watching it.'],
  hunt: ['There is gold hidden all over this hall. Find it. And do try to be honest about how much you found.', 'Off you go, then. Rummage. The gold is yours, if you can bring yourselves to share it.'],
  quiz: ['A few questions, to warm you up. Every right answer puts gold in the pot.'],
  bells: ['Ring the castle bells, on the beat, if you can. They have not been in tune since seventeen forty.'],
  bed: ['Bedtime. Do look carefully at who is sleeping where.', "Candles out, everybody. Remember your room, and who you're sharing it with."],
  night: ['Somebody is not asleep.', 'Hush. Did you hear a door?', 'Sleep well. Most of you will.'],
  whisper: ['A whisper in the dark. Somebody has been made an offer.'],
  frozen: ['Good morning. One of you is rather stiff.', 'Oh dear. Breakfast for one fewer, I think.', 'Good morning. I have bad news, and it needs a hot water bottle.'],
  safe: ['Good morning. Everybody is still here! How very suspicious.', 'Nobody froze last night. I should ask yourselves why.'],
  say: ['You woke in the night. Was everybody in bed? Think before you answer. I am listening.', 'What did you see last night? The truth, please. Or something that sounds like it.'],
  told: ['Well now. Those stories do not all agree, do they?', "Listen carefully. One of these isn't true. Probably."],
  talk: ['Take your seats at the table. Somebody here has a heart of ice. Who is it?', 'The table is yours. Point politely, please.', 'Talk it over. And do watch the quiet ones.'],
  vote: ['The time for talking is over. Vote.', 'Choose. One of you is going out in the snow.'],
  tie: ['A tie! How awkward. Vote again, between these.'],
  spin: ['Still a tie? Then the snow globe shall decide.'],
  out: ["It's very cold out there. Before you go, show us your heart.", 'Mind the step. Now then. Show us your heart.'],
  warm: ['Warm. Quite warm. Oh, you have made a terrible mistake.', 'Warm as toast. Well, that was unkind of you all.'],
  cold: ['Ice! Solid ice. Well done, everybody.', 'Cold as a crypt! I knew it all along, of course.'],
  finalout: ['Gone, and nobody will tell you whether you were right. Sleep on that.'],
  fireintro: ['Four of you left. This is the fire, and from now on, hearts stay hidden.'],
  fire: ['Is it over? If everybody trusts everybody, end it. If not, somebody else goes out in the snow.'],
  gold: ['Gold! You are all content. I do hope you are right.'],
  red: ['Red. Somebody here is not happy. Back to the table.'],
  winwarm: ['The warm hearts have it! The ice is gone, and the gold is yours. I may even shed a tear.'],
  wincold: ['Oh, how delicious. There was ice among you all along, and it has taken every last coin.'],
};
export type Moment = keyof typeof LINES;
export const clipOf = (k: Moment, n: number) => `C4_cold_${k}_${n + 1}`;
/** which line belongs to this moment, the same on every screen. The one that names the heart comes later, so the TV asks for it (late) */
type Now = Pick<View, 'phase' | 'spin' | 'winner' | 'final'> & { job: { k: string } | null; nights: { frozen: string; says: { empty: boolean }[] }[]; bans: { heart: string }[]; fires: { again: number } | null };
const which = (k: Moment, turn: number) => turn % LINES[k].length;
export function cue(v: Now, late = false): { t: string; clip: string } | null {
  const p = v.phase, last = v.nights[v.nights.length - 1], ban = v.bans[v.bans.length - 1]; let k: Moment | '' = '';
  if (p.k === 'jobintro') k = v.job ? (v.job.k as Moment) : ''; else if (p.k === 'dawn') k = last && last.frozen ? 'frozen' : 'safe'; else if (p.k === 'tie') k = v.spin ? 'spin' : 'tie';
  else if (p.k === 'told') k = last.says.some(s => s.empty) ? 'told' : ''; else if (p.k === 'out') k = !late ? 'out' : ban.heart === 'warm' ? 'warm' : ban.heart === 'cold' ? 'cold' : 'finalout';
  else if (p.k === 'fireshow') k = v.fires && v.fires.again ? 'red' : 'gold'; else if (p.k === 'over') k = late ? (v.winner === 'cold' ? 'wincold' : 'winwarm') : ''; else if (p.k === 'talk' && v.final) k = ''; else if (p.k in LINES) k = p.k as Moment;
  if (!k) return null; const n = which(k, Math.max(v.nights.length, v.bans.length)); return { t: LINES[k][n], clip: clipOf(k, n) };
}
/** how long he takes over it, in thousandths of a second, or 0 if he has nothing to say */
export const lasts = (v: Now, late = false) => { const c = cue(v, late); return c ? SAID[c.clip.slice(8)] || 0 : 0; };
/** how far into a moment he starts: he doesn't give away what is about to be shown */
export const LEAD: Record<string, number> = { dawn: 1200, fireshow: 1400 };
const NEXT: Record<string, string> = { lobby: 'intro', intro: 'heart', heart: 'hunt', job: 'bed+ talk fireintro', share: 'bed+ talk fireintro', jobshow: 'bed+ talk fireintro', bed: 'night frozen safe', night: 'frozen safe whisper', whisper: 'safe', dawn: 'say talk fireintro', say: 'told talk', told: 'talk fireintro', talk: 'vote', vote: 'out tie spin', votes: 'out tie spin', tie: 'vote out', out: 'hunt quiz bells fire', fireintro: 'vote', fire: 'gold red', fireshow: 'winwarm wincold vote' };
/** the recordings that could be wanted next, to be fetched before they are */
export const ahead = (v: Now) => (NEXT[v.phase.k] || '').split(' ').filter(Boolean).map(x => { const k = x.replace('+', '') as Moment; return clipOf(k, which(k, Math.max(v.nights.length + (x === k ? 0 : 1), v.bans.length + (k === 'out' ? 1 : 0)))); });
