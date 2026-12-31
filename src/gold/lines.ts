// The words. SAY: what people can put on the TV with one press, and what the computers say. LINES: Madame Magpie, who runs the table; voices.mjs records them.
import type { View } from './engine';
/** promise: a plain one. trust: sounds like a promise and isn't one. warn: a threat. chat: anything else, which only computers need to have written for them */
export type SayKind = 'promise' | 'trust' | 'warn' | 'chat';
export const SAY: Record<'promise' | 'trust' | 'warn', [string, string]> = { promise: ['I promise: I will share.', '🤝 Promise'], trust: ['Trust me.', '😇 Trust me'], warn: ['Snatch, and I will remember.', '👀 Warn'] };

/** what a computer says, by what it is up to. {o}: the other one's name */
export const BOT: Record<string, string[]> = {
  promise: ['I promise you, {o}: I will share.', 'I will share. You have my word.', 'Half each. I promise.', 'I am going to share, {o}. Promise.'],
  trust: ['We both want to go home happy, don\'t we?', 'You know me, {o}.', 'I would hate for this to end badly.', 'Look at this face. Trust me.', 'Why would I snatch? Think about it.', 'Let\'s just say I like you, {o}.'],
  warn: ['Snatch this, {o}, and everybody will see it.', 'Snatchers get coal. Just saying.', 'I have a long memory, {o}.', 'Do it to me once and I will do it to you.'],
  robbed: ['Last time you left me with nothing, {o}.', 'I have not forgotten what you did, {o}.', 'You robbed me. Why should I trust you now?'],
  friend: ['We shared before, {o}. Let\'s do it again.', 'You were good to me last time.', 'You and me, {o}. It worked before.'],
  thief: ['You have snatched {n} already, {o}.', 'The whole room knows about you, {o}.', 'Your record is not pretty, {o}.'],
  liar: ['You said {c}. It was {h}. And now I should trust you?', 'You lied about your bauble, {o}. What else is a lie?'],
  sorry: ['All right, the bauble was a fib. This isn\'t.', 'I had to say something. But now I mean it: I will share.'],
  clean: ['I have never snatched. Look it up.', 'My record is clean, {o}.'],
  big: ['That is a lot of gold, {o}. Don\'t get ideas.', '{p}. Half of that is plenty.'],
  answer: ['Is that a promise, {o}?', 'I want to believe you.', 'Say it again, slower.', 'Hmm.', 'You blinked, {o}.'],
  back: ['Good. Then I will share too.', 'Then we have a deal, {o}.', 'I promise too.'],
  threat: ['No need for that, {o}.', 'Is that a threat?', 'Same to you, {o}.'],
  last: ['Nobody be silly. We share, all of us.', 'If two of you snatch, the rest of us get rich.', 'I promise: I will share.', 'Everybody share. Please.', 'One of you is going to do it. I can feel it.', 'Trust me, everybody.', 'I\'m watching you all.'],
};

export const LINES: Record<string, string[]> = {
  intro: ['Welcome, my little magpies. I have gold, and you have secrets. Shall we begin?'],
  race: ['Quick now, my darlings. Fastest fingers.', 'Let us see who is awake.', 'A little test. Do try to keep up.'],
  raced: ['Quick fingers. I do admire that.', 'Well, somebody was paying attention.'],
  missed: ['Nobody? Oh, my poor darlings.'],
  claim: ['Tell us what you are hiding. The truth, if you must.', 'One bauble we can see. What about the other?', 'Go on. Tell us something we would like to believe.'],
  pick: ['And who do you trust?', 'Choose carefully. Charming is not the same as honest.', 'Pick a friend. Or somebody who can act like one.'],
  open: ['Let us see what is really inside.', 'Now, who has been telling stories?'],
  liar: ['Oh dear. Somebody has been telling fibs.', 'That is not what you said it was.'],
  coal: ['Coal. How lovely.', 'Ooh. That will cost you both.'],
  talk: ['Look each other in the eye.', 'You have a little time. Say something convincing.', 'Make your promises. We are all listening.'],
  choose: ['Share, or snatch?', 'Now choose. In secret.', 'Share. Or snatch. Nobody will know, until everybody does.'],
  both: ['They shared. How sweet. I feel quite unwell.', 'Two honest hearts. How very rare.'],
  one: ['Snatched! Every last crumb.', 'Oh, that was cruel. I loved it.', 'Trust is such an expensive thing.'],
  none: ['Both of you? Then nobody gets a thing.', 'Greedy, greedy. The gold stays with me.'],
  lastintro: ['One bauble left. The big one. And this time, everybody plays.'],
  lasttalk: ['Snatch it alone and it is all yours. But if two of you try, you get nothing.'],
  lastchoose: ['Everybody. Share, or snatch?'],
  lastreveal: ['Let us see who you really are.'],
  over: ['And that, my darlings, is what friends are for.'],
};
export const clipOf = (k: string, i: number) => `G5_gold_${k}_${i + 1}`;
/** the line for this moment. The same on every screen, whenever it is asked */
export function cue(v: View, late = false): { clip: string; t: string } | null {
  const ph = v.phase, r = v.round; let k = ph.k as string; if (!r && !v.race && k !== 'intro') return null; if (k === 'raced' && v.race!.best < 0) k = 'missed';
  if (k === 'settle' && r) { const a = r.move[r.chair], b = r.move[r.mate]; k = a === 'share' && b === 'share' ? 'both' : a === b ? 'none' : 'one'; }
  if (k === 'open' && late && r) { const two = [r.chair, r.mate]; k = two.some(i => r.claim[i] >= 0 && r.claim[i] !== r.hid[i]) ? 'liar' : two.some(i => !r.hid[i]) ? 'coal' : ''; if (!k) return null; }
  const l = LINES[k]; if (!l) return null; const i = v.n % l.length; return { clip: clipOf(k, i), t: l[i] };
}
