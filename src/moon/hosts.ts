// The three presenters, Cass, Panda and Logi: what they say, when, and the clues they give. Cass and Panda are Tyneside through and through; Logi speaks plain English. No DOM.
// Every line is spoken too: audio/M<4, 5 or 6>_moon_<who>_<number>.m4a, made by voices.mjs. Change a line here and run that again.
export type Host = 'cass' | 'panda' | 'logi';
export const HOSTS: Host[] = ['cass', 'panda', 'logi'];
export const NAME: Record<Host, string> = { cass: 'Cass', panda: 'Panda', logi: 'Logi' };
/** each one's bonus, found on the ladder */
export const BONUS: Record<Host, { name: string; line: string; short: string }> = {
  cass: { name: "Cass's Telescope", line: 'Put a number in, and Cass looks up and tells you if the answer is higher.', short: 'Is it higher than my number?' },
  panda: { name: "Panda's Ten", line: 'Panda tells you which ten numbers the answer is hiding in.', short: 'Narrow it down to ten' },
  logi: { name: "Logi's Go", line: 'Logi has a guess as well, and never goes too high. The better of the two counts, so you can be brave.', short: 'Have a second go for me' },
};
export type When = 'hello' | 'dash' | 'dashed' | 'ask' | 'clue' | 'last' | 'exact' | 'near' | 'far' | 'fell' | 'spent' | 'off' | 'moon' | 'found' | 'used' | 'end' | 'double' | 'over' | 'suit' | 'paws' | 'saved';
export interface Line { who: Host; on: When; t: string }
export const LINES: Line[] = ([
  ['cass', 'hello', "Welcome to Over the Moon! Howay, let's get up that ladder."], ['panda', 'hello', "Howay, let's get up that ladder! Last one to the moon buys the stotties."], ['logi', 'hello', "I've been halfway up this ladder. My mum made me come down for my tea."],
  ['cass', 'dash', "Quick as you like! Every one you get right is more lives for the ladder."], ['panda', 'dash', "Fingers ready, bairns. Divvent think, just tap!"], ['logi', 'dash', "Come on, get tapping! Fast as your little thumbs can go!"],
  ['cass', 'dashed', "Not bad that. I've seen faster snails, mind."], ['panda', 'dashed', "That's your lives. Look after them, they're not cheap."], ['logi', 'dashed', "Is that it? My nan's got more lives than that, and she's a cat."],
  ['cass', 'ask', "Gan low and you're safe. Gan high and you're in the snow."], ['panda', 'ask', "Take your time, pet. Well, not all of it."], ['logi', 'ask', "Easy, this one. I haven't got a clue, but it looks easy."], ['cass', 'ask', "Trust your gut. Unless it's full of mince pies."], ['panda', 'ask', "Be brave, but divvent be daft."], ['logi', 'ask', "Come on, a chimpanzee could get this. A clever one."],
  ['cass', 'clue', "Psst! I'm not meant to tell yous this."], ['panda', 'clue', "Gan on then, here's a little clue."], ['logi', 'clue', "Clue time! Don't say I never give you anything."],
  ['cass', 'last', "Tick tock, man! Get a number in!"], ['panda', 'last', "Hurry up, me tea's gannin cold!"], ['logi', 'last', "Any day now, ladies and gentlemen!"],
  ['cass', 'exact', "Yes! Get in! That was absolutely spot on!"], ['panda', 'exact', "Get in! Spot on! You absolute legend!"], ['logi', 'exact', "Yes! Right on the button! I'm buzzing!"],
  ['cass', 'near', "Ooh, canny close, that. Proper job."], ['panda', 'near', "Champion! Just a whisker off."], ['logi', 'near', "That was nearly clever."],
  ['cass', 'far', "Well, you're still on the ladder. Just about."], ['panda', 'far', "You were a bit shy there, pet. Get stuck in!"], ['logi', 'far', "My grandad guesses better than that, and he's asleep."],
  ['cass', 'fell', "Oh no! You've gone too high, you daft thing. Down you come!"], ['panda', 'fell', "Oh no! Way too high, man! Mind your head on the way down!"], ['logi', 'fell', "Haha! That's a long way to fall on your bum!"],
  ['cass', 'spent', "Oh pet, you've run clean out of lives."], ['panda', 'spent', "That's all your lives gone. Come and have a cuddle."],
  ['cass', 'off', "Smart move, that. Take the money and run!"], ['panda', 'off', "Safe on the ground. Get yourself a hot chocolate."], ['logi', 'off', "Booo! Only joking. That was very sensible. Booo."],
  ['cass', 'moon', "We're over the moon! Actually over it! Look doon there!"], ['panda', 'moon', "I can see our house from here! I can see everybody's house!"], ['logi', 'moon', "Is the moon made of cheese? Go on, lick it."],
  ['cass', 'found', "You've found me telescope! Now you can use us whenever you're stuck."], ['panda', 'found', "That's my bonus, that! I'll narrow it doon for you."], ['logi', 'found', "You've won me! Best prize on the whole ladder."],
  ['cass', 'used', "Hang on, let us have a look through me telescope."], ['panda', 'used', "Lean in, I'll whisper it to you."], ['logi', 'used', "Stand back, let the expert have a go."],
  ['cass', 'end', "That's that climb done! Get your breath back."], ['panda', 'end', "Everybody doon! Who's done well, then?"], ['logi', 'end', "Is it over? I was just getting comfy up there."],
  ['cass', 'double', "Last climb, and everything counts double. Double, man!"], ['panda', 'double', "This is it. Double points, so nee pressure."],
  ['cass', 'over', "What a night! I'm over the moon for you!"], ['panda', 'over', "Give yourselves a clap. You've been purely champion!"], ['logi', 'over', "I'd have won that easily. Same time tomorrow?"],
  // new lines go at the end, because the recordings are numbered
  ['panda', 'suit', "It's Panda-monium!"], ['panda', 'suit', "Panda by name, panda by nature! Watch what I'm chucking!"],
  ['panda', 'paws', "I lost count meself. I was busy being a panda."], ['cass', 'paws', "Lovely throwing, that. Shame about the counting."], ['logi', 'paws', "It's boiling in that suit, you know. That's a very warm panda."],
  ['panda', 'saved', "Gotcha! That's your extra life. You've only got the one, mind."], ['logi', 'saved', "Extra life! Up you get. We'll say nothing about it."],
] as [Host, When, string][]).map(([who, on, t]) => ({ who, on, t }));
/** the recording of a line */
export const clipOf = (i: number) => { const l = LINES[i], n = LINES.slice(0, i + 1).filter(x => x.who === l.who).length; return `M${4 + HOSTS.indexOf(l.who)}_moon_${l.who}_${n}`; };

/** numbers everybody knows, to hang a clue on */
const MARKS: [number, string][] = [[4, 'legs on a cow'], [7, 'days in a week'], [11, 'players in a football team'], [16, 'candles on a sixteenth birthday cake'], [20, 'fingers and toes on a baby'], [26, 'letters in the alphabet'], [31, 'days in December'], [40, 'winks in a little nap'], [52, 'cards in a pack'], [60, 'minutes in an hour']];
/** a true but cheeky clue: what the answer is more or fewer than. r: 0 to 1, which way to go */
export function clue(answer: number, r: number): string {
  const under = MARKS.filter(m => m[0] < answer).pop(), over = MARKS.filter(m => m[0] > answer)[0], more = `It's more than the ${under ? under[1] : ''}.`, fewer = `It's fewer than the ${over ? over[1] : ''}.`;
  return !under ? fewer : !over ? more : r < 0.5 ? more : fewer;
}
