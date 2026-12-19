// The Long Race: words, teams, companions, cards and the two themes. Everything a family might want to change lives here.
// Two themes share one game: Christmas Eve (sleighs, presents, the North Pole) and a year-round World race
// (planes, parcels, Base Camp). "Auto" picks Christmas from Dec 1 to Dec 26 and World the rest of the year.

export type Theme = 'xmas' | 'world';
export type ThemeChoice = 'auto' | Theme;
export const THEME_CHOICES: { v: ThemeChoice; name: string }[] = [{ v: 'auto', name: 'Auto' }, { v: 'xmas', name: 'Xmas' }, { v: 'world', name: 'World' }];
export function themeFor(c: ThemeChoice, d = new Date()): Theme {
  if (c !== 'auto') return c;
  return d.getMonth() === 11 && d.getDate() <= 26 ? 'xmas' : 'world';
}

export interface Words {
  title: string; tagline: string; home: string; homeShort: string; craft: string; crafts: string; parcel: string; parcels: string;
  deliver: string; snowy: boolean; shield: string; quiz: string;
}
export const WORDS: Record<Theme, Words> = {
  xmas: {
    title: 'The Long Race', tagline: 'Christmas Eve · a race around the world', home: 'the North Pole', homeShort: 'North Pole',
    craft: 'sleigh', crafts: 'sleighs', parcel: 'present', parcels: 'presents', deliver: 'deliver', snowy: true, shield: 'Snow Shield', quiz: 'Christmas Quiz',
  },
  world: {
    title: 'The Long Race', tagline: 'A race around the world', home: 'Base Camp', homeShort: 'Base Camp',
    craft: 'plane', crafts: 'planes', parcel: 'parcel', parcels: 'parcels', deliver: 'deliver', snowy: false, shield: 'Storm Shield', quiz: 'Quiz Burst',
  },
};

export interface TeamDef { name: string; color: string; dark: string; companion: string; trait: string }
export const TEAMS: TeamDef[] = [
  { name: 'Holly', color: '#D7263D', dark: '#7a1020', companion: 'SPRIG', trait: 'eager' },
  { name: 'Spruce', color: '#3FA34D', dark: '#1d5a27', companion: 'BEACON', trait: 'careful' },
  { name: 'Tangerine', color: '#F28C28', dark: '#8a4a0c', companion: 'RIVET', trait: 'blunt' },
  { name: 'Plum', color: '#8E5BD9', dark: '#4a2a80', companion: 'NOOK', trait: 'gentle' },
  { name: 'Bluebell', color: '#2F8FEF', dark: '#123f78', companion: 'GLINT', trait: 'show-off' },
  { name: 'Rosehip', color: '#F2559E', dark: '#7a1f4c', companion: 'PIP', trait: 'nervous' },
  { name: 'Juniper', color: '#1FC2B0', dark: '#0c5a52', companion: 'ECHO', trait: 'dreamy' },
  { name: 'Snowdrop', color: '#E8E4DA', dark: '#6b675e', companion: 'TALLY', trait: 'number-mad' },
];

// The 12 moments every companion has a line for.
export type Moment = 'greeting' | 'adviseGo' | 'adviseWait' | 'goodOdds' | 'badOdds' | 'powerUsed' | 'relianceHigh' | 'goesRogue' | 'comesBack' | 'delivered' | 'fallingBehind' | 'teamWins';

export const LINES: Record<string, Record<Moment, string>> = {
  SPRIG: {
    greeting: "Hi hi hi! I'm SPRIG! We're going to win. Probably. Definitely!",
    adviseGo: 'This way! Trust me, it is the best way. The very best!',
    adviseWait: 'Ooh, maybe not that one. Maybe.',
    goodOdds: 'Easy-peasy! Go go go!',
    badOdds: "Hmm. That's a lot of storm. But we're brave, right?",
    powerUsed: 'Zap! I did a thing!',
    relianceHigh: "You really like my ideas! I've got SO many more.",
    goesRogue: "Ooh, shiny! I'm taking us THIS way instead!",
    comesBack: 'Sorry, sorry! I got excited. Back on track!',
    delivered: 'Delivered! Best team ever!',
    fallingBehind: "We're not losing. We're... saving our energy!",
    teamWins: 'WE DID IT! I knew it! I totally knew it!',
  },
  BEACON: {
    greeting: "Good evening. I'm BEACON. I'll keep the light on and the odds honest.",
    adviseGo: 'This route is the safest bet. I recommend it.',
    adviseWait: "I'd hold back here. The numbers aren't kind.",
    goodOdds: 'The odds are with us. Steady on.',
    badOdds: "Honestly? I wouldn't. But it's your call.",
    powerUsed: 'Lantern lit. Power used.',
    relianceHigh: "You lean on me a lot. I'll try to deserve it.",
    goesRogue: "I've done the sums, and I'm taking another way. Sorry.",
    comesBack: "That wasn't my finest hour. I'm with you again.",
    delivered: 'Delivered, safe and sound.',
    fallingBehind: "We're behind, but there's a long way to go.",
    teamWins: 'A careful voyage, and a winning one. Well done.',
  },
  RIVET: {
    greeting: "RIVET here. I fix things and I don't do small talk. Let's go.",
    adviseGo: 'Shortest way is this way. Move.',
    adviseWait: "Nope. That's a dent waiting to happen.",
    goodOdds: 'Tight bolts, clear skies. Push it.',
    badOdds: "That storm will rattle every rivet we've got.",
    powerUsed: 'Spanner out. Done.',
    relianceHigh: "You keep asking me. Fine. I'm good at this.",
    goesRogue: "I know a shortcut. Don't argue.",
    comesBack: 'Right. That shortcut was not a shortcut.',
    delivered: 'Dropped off. Next.',
    fallingBehind: "We're behind. I'll squeeze more out of the engine.",
    teamWins: "Told you. Engines don't lie.",
  },
  NOOK: {
    greeting: "Hello, little crew. I'm NOOK. I'll keep you warm on the way.",
    adviseGo: 'This way feels right. Shall we?',
    adviseWait: "Let's not rush. There's a softer path.",
    goodOdds: 'The sky is kind tonight.',
    badOdds: "I'm a little worried about that storm.",
    powerUsed: 'A little magic, just for you.',
    relianceHigh: 'You trust me so much. That means a lot.',
    goesRogue: 'I have a secret place I want to show you. Hold on.',
    comesBack: "I'm sorry I wandered. I'm here now.",
    delivered: 'Someone down there is going to be very happy.',
    fallingBehind: "It's all right. Slow travellers see the most stars.",
    teamWins: 'We made it home. What a journey.',
  },
  GLINT: {
    greeting: "GLINT, at your service. Fastest wings in the sky. Ask anyone. Ask me.",
    adviseGo: 'This way. Obviously. I worked it out ages ago.',
    adviseWait: "I wouldn't. And I'm brilliant, so.",
    goodOdds: "Child's play. Watch this.",
    badOdds: "Even I can't make that look good. Nearly, though.",
    powerUsed: 'Ta-da! You may applaud.',
    relianceHigh: "You can't do without me, can you? Understandable.",
    goesRogue: 'I fancy the scenic route. More people can see me.',
    comesBack: "Fine. FINE. That was a tiny bit my fault.",
    delivered: "Delivered with style. Mostly mine.",
    fallingBehind: "We're letting them think they're winning. Tactics.",
    teamWins: 'Champions! I would like to thank... me.',
  },
  PIP: {
    greeting: "Oh! Hello! I'm PIP. I'm a bit nervous. Is it always this high up?",
    adviseGo: 'I think, um, this way? Yes. Probably this way.',
    adviseWait: "Please don't. Please, please don't.",
    goodOdds: 'Oh good. Oh, that looks fine. I can breathe.',
    badOdds: "I'm going to close my eyes for this bit.",
    powerUsed: 'Eek! It worked! It actually worked!',
    relianceHigh: "You keep asking me! Nobody ever asks me!",
    goesRogue: "I panicked and pressed something. We're going this way now.",
    comesBack: "Sorry! So sorry! I'm calm now. Mostly.",
    delivered: 'We did a delivery! I want to do another one!',
    fallingBehind: "It's fine. It's fine. Is it fine?",
    teamWins: 'We WON? Me? Us? I need a sit down.',
  },
  ECHO: {
    greeting: "I am ECHO. I listen to the wind, and the wind listens back.",
    adviseGo: 'The stars lean this way. Follow them.',
    adviseWait: 'That road sings a sad song. Let us not.',
    goodOdds: 'The sky is open like a book.',
    badOdds: 'Clouds gather. They are thinking about us.',
    powerUsed: 'A whisper, and the world shifts.',
    relianceHigh: 'You hear me now. That is rare.',
    goesRogue: 'I hear a far-off song. We must follow it.',
    comesBack: 'The song was a seagull. Forgive me.',
    delivered: 'A door opens. A smile begins.',
    fallingBehind: 'The last leaf still falls. It falls beautifully.',
    teamWins: 'Home. The circle closes.',
  },
  TALLY: {
    greeting: "TALLY online. I count everything. You have blinked four times already.",
    adviseGo: 'This way is 23 percent better. I checked twice.',
    adviseWait: 'Odds of regret: high. Very high. I have a chart.',
    goodOdds: 'Five in six. I like those numbers.',
    badOdds: 'The numbers are frowning at us.',
    powerUsed: 'Recalculated. You are welcome.',
    relianceHigh: "You've asked me 9 times. I'm counting. Obviously.",
    goesRogue: 'I found a route with prettier numbers. Going there.',
    comesBack: 'Error noted. Error filed. Error forgiven.',
    delivered: 'Delivery logged. One more tick in the box.',
    fallingBehind: "We're behind by a number I won't say out loud.",
    teamWins: 'Victory probability: 100 percent. As predicted.',
  },
};

export type MeridianMoment = 'welcome' | 'round' | 'minigame' | 'storm' | 'win' | 'catchup' | 'final' | 'timeup';
export const MERIDIAN: Record<Theme, Record<MeridianMoment, string[]>> = {
  xmas: {
    welcome: ['Good evening, racers. I am MERIDIAN. Tonight you race around the world. Deliver your presents, then fly home to the Pole.'],
    round: ['Round {n}. The world turns. So do you.', 'Round {n}. Clear skies over most of the map. Most.', 'Round {n}. I have calculated the odds. I will share some of them.'],
    minigame: ['Everybody, phones up. Time for a challenge.', 'Challenge time. Every player counts.'],
    storm: ['Storm ahead. Probability of clear skies: {p}.'],
    win: ['{team} have flown home. The race is won.'],
    catchup: ['A kind wind for the sleigh at the back.'],
    final: ['The night is nearly over. This is the final round.'],
    timeup: ['Dawn is breaking. The race is over. {team} got closest.'],
  },
  world: {
    welcome: ['Good day, racers. I am MERIDIAN. You race around the world. Deliver your parcels, then fly back to Base Camp.'],
    round: ['Round {n}. The world turns. So do you.', 'Round {n}. Clear skies over most of the map. Most.', 'Round {n}. I have calculated the odds. I will share some of them.'],
    minigame: ['Everybody, phones up. Time for a challenge.', 'Challenge time. Every player counts.'],
    storm: ['Storm ahead. Probability of clear skies: {p}.'],
    win: ['{team} are back at Base Camp. The race is won.'],
    catchup: ['A kind wind for the plane at the back.'],
    final: ['The clock is nearly out. This is the final round.'],
    timeup: ['Time is up. The race is over. {team} got closest.'],
  },
};

export type GiftId = 'tailwind' | 'shield' | 'double' | 'pick' | 'newcity' | 'star';
export interface Gift { id: GiftId; title: string; icon: string; text: string; weight: number }
export const GIFTS: Gift[] = [
  { id: 'tailwind', title: 'Tailwind', icon: '🌬️', text: '+3 on your next roll', weight: 3 },
  { id: 'double', title: 'Double Dice', icon: '🎲', text: 'Roll two dice this turn', weight: 3 },
  { id: 'shield', title: 'Shield', icon: '🛡️', text: 'Blocks the next bad card or storm crash', weight: 2 },
  { id: 'pick', title: 'Choose your number', icon: '🎯', text: 'Move exactly 1 to 6 instead of rolling', weight: 2 },
  { id: 'newcity', title: 'New destination', icon: '🗺️', text: 'Swap your furthest city for a new one', weight: 1 },
  { id: 'star', title: 'Shooting Star', icon: '🌠', text: 'Fly 5 spaces along your best route instead of rolling', weight: 1 },
];
export const giftTitle = (id: GiftId, th: Theme) => (id === 'shield' ? WORDS[th].shield : GIFTS.find(g => g.id === id)!.title);

export interface EventCard { id: string; title: string; text: string; good: boolean; icon: string; world?: { title: string; text: string; icon?: string } }
export const EVENTS: EventCard[] = [
  { id: 'tailwind', title: 'Tailwind', icon: '🌬️', text: 'A golden wind! Move 3 more spaces.', good: true },
  { id: 'jetstream', title: 'Jet Stream', icon: '💨', text: 'Whoosh! Move 5 more spaces.', good: true },
  { id: 'starnav', title: 'Guiding Star', icon: '⭐', text: 'MERIDIAN flies you 3 spaces along the best route.', good: true },
  { id: 'cocoa', title: 'Cocoa Stop', icon: '☕', text: 'Hot cocoa for the crew. +1 AI charge.', good: true, world: { title: 'Coffee Stop', text: 'Coffee for the crew. +1 AI charge.' } },
  { id: 'aurora', title: 'Aurora Gift', icon: '🎁', text: 'The sky drops a present. Take a gift card.', good: true, world: { title: 'Lucky Find', text: 'Something shiny on the runway. Take a gift card.', icon: '🍀' } },
  { id: 'swap', title: 'Loop the Loop', icon: '🔄', text: 'Swap places with the team just ahead of you.', good: true },
  { id: 'snowman', title: 'Runaway Snowman', icon: '⛄', text: 'A giant snowman rolls by. Every other team goes back 1.', good: true, world: { title: 'Giant Wave', text: 'A huge wave rolls by. Every other team goes back 1.', icon: '🌊' } },
  { id: 'blizzard', title: 'Blizzard', icon: '❄️', text: 'Snowed in! Miss your next turn.', good: false, world: { title: 'Grounded', text: 'Fog at the airport! Miss your next turn.', icon: '🛑' } },
  { id: 'reindeer', title: 'Reindeer Strike', icon: '🦌', text: 'The reindeer want carrots. Next roll is at most 3.', good: false, world: { title: 'Engine Trouble', text: 'One engine is sulking. Next roll is at most 3.', icon: '🔧' } },
  { id: 'fog', title: 'Thick Fog', icon: '🌫️', text: 'Your next roll is halved.', good: false },
  { id: 'hiccup', title: 'Engine Hiccup', icon: '💨', text: 'Puff, puff, pop. Go back 2 spaces.', good: false },
  { id: 'lostpresent', title: 'Lost Gift', icon: '📦', text: 'A gift card tumbles out. No gifts? Go back 2.', good: false, world: { title: 'Lost Luggage', text: 'A gift card goes missing. No gifts? Go back 2.', icon: '🧳' } },
  { id: 'solarflare', title: 'Solar Flare', icon: '☀️', text: 'A flare washes over the world. Every team loses 1 AI charge.', good: false },
  { id: 'blackout', title: 'Blackout', icon: '🌑', text: 'Your AI reboots: reliance drops to zero and it is offline next turn.', good: false },
  { id: 'frozen', title: 'Frozen Harbour', icon: '🧊', text: 'Iced in! You need a 4 or more to move next turn.', good: false, world: { title: 'Stuck in Traffic', text: 'Runway queue! You need a 4 or more to move next turn.', icon: '🚦' } },
];
export function card(id: string, th: Theme) {
  const e = EVENTS.find(x => x.id === id)!;
  return th === 'world' && e.world ? { ...e, title: e.world.title, text: e.world.text, icon: e.world.icon || e.icon } : e;
}

/** game lengths: the clock (minutes) after which the current round is the last. Cities per team follow from it (engine citiesFor) */
export const LENGTHS = [
  { name: 'Short', mins: 15 },
  { name: 'Normal', mins: 30 },
  { name: 'Long', mins: 45 },
];
export const TIMES = [{ name: 'Quick', s: 10 }, { name: 'Normal', s: 15 }, { name: 'Leisurely', s: 20 }];
export const LEVELS = ['Easy', 'Normal', 'Hard'];
export const SKILLS = [{ name: 'Easy', p: 0.45 }, { name: 'Normal', p: 0.65 }, { name: 'Hard', p: 0.82 }, { name: 'Insane', p: 0.97 }];
