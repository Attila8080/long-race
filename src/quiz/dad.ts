// Dad: the host character. After every question each phone shows Dad's face and a speech bubble
// reacting to that player's answer, and plays Dad saying it.
// Pictures: art/D1_neutral ... D8_sadpout. Voice: audio/H1_hello_1 ... (one file per line, numbered from 1).
// Anything missing falls back: an emoji face, and the bubble without sound.

import { State, Racer, standings } from './engine';
import { artFile } from './art';

export type Mood = 'hello' | 'surprise' | 'elation' | 'sarcasm' | 'despair' | 'meltdown' | 'winner' | 'rest';

/** the lines, in the order they were recorded (file H<n>_<mood>_<line number>) */
export const LINES: Record<Mood, { h: string; lines: string[] }> = {
  hello: { h: 'H1_hello', lines: ["Right then. Phones out, brains on. Let's race.", "Welcome to the Long Race. I've seen your general knowledge. Good luck.", "Remember, it's the taking part that counts. Unless you lose."] },
  surprise: { h: 'H2_surprise', lines: ["Wait... that's right? Who told you?", 'Well I never. Have you been revising?', "Correct! I'm as shocked as you are.", 'Hang on, you got one! Somebody write this down.', 'Ooh! Look at you, all clever.', "Right answer. Did you cheat? I'm not saying you cheated."] },
  elation: { h: 'H3_elation', lines: ['Yes! Get in!', 'Brilliant! Absolutely brilliant!', "That's my favourite player. Don't tell the others.", 'Genius. Pure genius.', 'Champion! Full speed to the North Pole!', "Oh, you're good. You're really good."] },
  sarcasm: { h: 'H4_sarcasm', lines: ['Oh, well done. Wrong, but well done.', 'Interesting choice. Not the right one, but interesting.', 'Close. Well, no. Not close at all.', "I'll just pretend I didn't see that.", 'And that, everyone, is how not to do it.', 'Bold. Very bold. Completely wrong, but bold.', 'Are you playing the same game as the rest of us?', "Never mind. There's always next Christmas."] },
  despair: { h: 'H5_despair', lines: ['Oh no. Oh no no no.', 'Why? Just... why?', "I can't watch. Tell me when it's over.", 'I had such high hopes for you.', "That's it. I'm going for a lie down.", 'Where did I go wrong?'] },
  meltdown: { h: 'H6_meltdown', lines: ['WHAT? Are you having a laugh?', 'No. NO. Absolutely not. Out of my house.', 'I need a minute. I need several minutes.', 'Of all the answers you could pick... THAT one?', "I'm calling Santa. You're on the naughty list. For life.", "That's the worst answer in the history of answers.", "I'm not angry. I'm just disappointed. No, I'm angry.", 'Someone take this phone off them. Now.'] },
  winner: { h: 'H7_winner', lines: ['Champion of the world! Merry Christmas!', 'You won! I always believed in you. Mostly.', 'Winner winner, turkey dinner!'] },
  rest: { h: 'H8_rest', lines: ["Never mind. Mince pie? You've earned one.", "Well, you finished. That's something.", 'Same time next year? Practise first.'] },
};
const FACE: Record<Mood, [string, string]> = { // picture id, emoji fallback
  hello: ['D1_neutral', '🙂'], surprise: ['D2_surprise', '😲'], sarcasm: ['D3_sarcasm', '😏'], despair: ['D4_despair', '😩'],
  elation: ['D5_elation', '🤩'], meltdown: ['D6_meltdown', '😱'], winner: ['D7_winner', '😂'], rest: ['D8_sadpout', '🥺'],
};
export const allVoiceIds = () => Object.values(LINES).flatMap(m => m.lines.map((_, i) => `${m.h}_${i + 1}`));

export interface Reaction { mood: Mood; text: string; voice: string; face: string | null; emoji: string }

function hash(t: string) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }
/** one line for this mood, chosen steadily for this player and moment, preferring lines Dad has recorded */
export function lineFor(mood: Mood, seed: string, recorded: (id: string) => boolean): Reaction {
  const m = LINES[mood], ids = m.lines.map((_, i) => `${m.h}_${i + 1}`);
  const have = ids.map((id, i) => i).filter(i => recorded(ids[i]));
  const pool = have.length ? have : ids.map((_, i) => i);
  const i = pool[hash(seed) % pool.length];
  return { mood, text: m.lines[i], voice: ids[i], face: artFile(FACE[mood][0]), emoji: FACE[mood][1] };
}

/** how did this player do in the round just revealed? */
export function verdict(s: State, p: Racer): 'joke' | 'none' | 'good' | 'bad' {
  const r = s.cur!; if (!(p.rid in r.answers)) return 'none';
  const v = r.answers[p.rid];
  switch (r.kind) {
    case 'quiz': return r.joke !== undefined && v === r.joke ? 'joke' : v === r.item.ok ? 'good' : 'bad';
    case 'crowd': return r.counts[v] === Math.max(...r.counts) ? 'good' : 'bad';
    case 'guess': return r.exact.includes(p.rid) || Math.abs(v - r.item.ans) <= Math.max(1, Math.abs(r.item.ans) * 0.1) ? 'good' : 'bad';
    case 'order': return (v as number[]).filter((x, i) => x === i).length >= 3 ? 'good' : 'bad';
    case 'lucky': return r.lucky[v] >= 3 ? 'good' : 'bad';
  }
}

/** the mood after a reveal. lastBad: this player's previous round also went badly */
export function revealMood(s: State, p: Racer, lastBad: boolean): Mood {
  const v = verdict(s, p);
  if (v === 'joke') return 'meltdown';
  // where they stood before this round
  const before = standings(s).slice().sort((a, b) => b.prev - a.prev);
  const rank = before.findIndex(x => x.rid === p.rid), n = before.length;
  const behind = n > 1 && rank >= Math.ceil(n / 2);
  if (v === 'good') return behind || lastBad ? 'surprise' : 'elation';
  const last = n > 2 && standings(s)[n - 1]?.rid === p.rid;
  return lastBad || last ? 'despair' : 'sarcasm';
}
