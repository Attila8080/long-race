// Words, cards and questions for the Earth era. Everything a family might want to change lives here.

export interface TeamDef { name: string; color: string; dark: string; companion: string; trait: string }
export const TEAMS: TeamDef[] = [
  { name: 'Holly', color: '#D7263D', dark: '#7a1020', companion: 'SPRIG', trait: 'eager' },
  { name: 'Spruce', color: '#3FA34D', dark: '#1d5a27', companion: 'BEACON', trait: 'careful' },
  { name: 'Tangerine', color: '#F28C28', dark: '#8a4a0c', companion: 'RIVET', trait: 'blunt' },
  { name: 'Plum', color: '#8E5BD9', dark: '#4a2a80', companion: 'NOOK', trait: 'gentle' },
];

// The 12 moments every companion has a line for (matches the V2 voice plan, in order).
export type Moment = 'greeting' | 'adviseGo' | 'adviseWait' | 'goodOdds' | 'badOdds' | 'powerUsed' | 'relianceHigh' | 'goesRogue' | 'comesBack' | 'delivered' | 'fallingBehind' | 'teamWins';
export const MOMENTS: Moment[] = ['greeting', 'adviseGo', 'adviseWait', 'goodOdds', 'badOdds', 'powerUsed', 'relianceHigh', 'goesRogue', 'comesBack', 'delivered', 'fallingBehind', 'teamWins'];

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
    delivered: 'Present delivered! Best team ever!',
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
    delivered: 'Parcel dropped. Next.',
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
    goesRogue: "I have a secret place I want to show you. Hold on.",
    comesBack: "I'm sorry I wandered. I'm here now.",
    delivered: 'Someone will wake up very happy.',
    fallingBehind: "It's all right. Slow sleighs see the most stars.",
    teamWins: 'We made it home. What a night.',
  },
};

export type MeridianMoment = 'welcome' | 'round' | 'minigame' | 'storm' | 'win' | 'catchup';
export const MERIDIAN: Record<MeridianMoment, string[]> = {
  welcome: ['Good evening, racers. I am MERIDIAN. Tonight you race around the world. Deliver three presents, then fly home to the Pole.'],
  round: ['Round {n}. The world turns. So do you.', 'Round {n}. Clear skies over most of the map. Most.', 'Round {n}. I have calculated the odds. I will share some of them.'],
  minigame: ['Everybody, phones up. Time for a challenge.', 'Challenge time. Every player counts.'],
  storm: ['Storm ahead. Probability of clear skies: {p}.'],
  win: ['{team} have flown home. The race is won.'],
  catchup: ['A kind wind for the sleigh at the back.'],
};

export interface Gift { id: string; title: string; text: string }
export const GIFTS: Gift[] = [
  { id: 'tailwind', title: 'Tailwind', text: '+3 to your next roll' },
  { id: 'shield', title: 'Snow Shield', text: 'Blocks the next bad card' },
  { id: 'double', title: 'Double Dice', text: 'Roll two dice next time' },
];

export interface EventCard { id: string; title: string; text: string; good: boolean }
export const EVENTS: EventCard[] = [
  { id: 'tailwind', title: 'Tailwind', text: 'A golden wind! Move 3 more spaces.', good: true },
  { id: 'jetstream', title: 'Jet Stream', text: 'Whoosh! Move 5 more spaces.', good: true },
  { id: 'starnav', title: 'Guiding Star', text: 'MERIDIAN flies you 3 spaces along the best route.', good: true },
  { id: 'cocoa', title: 'Cocoa Stop', text: 'Hot cocoa for the crew. +1 AI charge.', good: true },
  { id: 'aurora', title: 'Aurora Gift', text: 'The sky drops a present. Take a gift card.', good: true },
  { id: 'swap', title: 'Loop the Loop', text: 'Swap places with the team just ahead of you.', good: true },
  { id: 'snowman', title: 'Runaway Snowman', text: 'A giant snowman rolls by. Every other team goes back 1.', good: true },
  { id: 'blizzard', title: 'Blizzard', text: 'Snowed in! Miss your next turn.', good: false },
  { id: 'reindeer', title: 'Reindeer Strike', text: 'The reindeer want carrots. Next roll is at most 3.', good: false },
  { id: 'fog', title: 'Thick Fog', text: 'Your next roll is halved.', good: false },
  { id: 'hiccup', title: 'Engine Hiccup', text: 'Puff, puff, pop. Go back 2 spaces.', good: false },
  { id: 'lostpresent', title: 'Lost Gift', text: 'A gift card tumbles out. No gifts? Go back 2.', good: false },
  { id: 'solarflare', title: 'Solar Flare', text: 'A flare washes over the world. Every team loses 1 AI charge.', good: false },
  { id: 'blackout', title: 'Blackout', text: 'Your AI reboots: reliance drops to zero and it is offline next turn.', good: false },
  { id: 'frozen', title: 'Frozen Harbour', text: 'Iced in! You need a 4 or more to move next turn.', good: false },
];

// Picture-friendly questions: short, with emoji answers where possible so non-readers can play.
export interface Question { q: string; a: string[]; ok: number }
export const QUESTIONS: Question[] = [
  { q: 'Which animal pulls Santa’s sleigh?', a: ['🐴 Horse', '🦌 Reindeer', '🐕 Dog', '🐄 Cow'], ok: 1 },
  { q: 'What do you put on top of a Christmas tree?', a: ['⭐ Star', '🍌 Banana', '👟 Shoe', '🐟 Fish'], ok: 0 },
  { q: 'What is a snowman’s nose usually made of?', a: ['🍎 Apple', '🥕 Carrot', '🧀 Cheese', '🍌 Banana'], ok: 1 },
  { q: 'Which is the coldest?', a: ['🔥 Fire', '☀️ Sun', '🧊 Ice', '☕ Cocoa'], ok: 2 },
  { q: 'Where does Santa live?', a: ['🏝️ Island', '🌋 Volcano', '🏜️ Desert', '❄️ North Pole'], ok: 3 },
  { q: 'Which city has the Eiffel Tower?', a: ['Paris', 'London', 'Tokyo', 'Cairo'], ok: 0 },
  { q: 'Which city has the pyramids nearby?', a: ['Sydney', 'Cairo', 'Reykjavik', 'New York'], ok: 1 },
  { q: 'Which city has a famous Opera House by the sea?', a: ['Mumbai', 'Beijing', 'Sydney', 'Paris'], ok: 2 },
  { q: 'In which country is Tokyo?', a: ['China', 'Japan', 'India', 'Mexico'], ok: 1 },
  { q: 'Big Ben is a clock tower in…', a: ['Rio', 'Nairobi', 'London', 'Mexico City'], ok: 2 },
  { q: 'Which city has a giant statue of Christ on a mountain?', a: ['Rio de Janeiro', 'Cairo', 'Tokyo', 'London'], ok: 0 },
  { q: 'The Great Wall is near which city?', a: ['Beijing', 'Paris', 'Sydney', 'Reykjavik'], ok: 0 },
  { q: 'Which country is Reykjavik the capital of?', a: ['Ireland', 'Iceland', 'Italy', 'India'], ok: 1 },
  { q: 'How many legs does a spider have?', a: ['6', '8', '10', '4'], ok: 1 },
  { q: 'What colour is Rudolph’s nose?', a: ['🔵 Blue', '🟢 Green', '🔴 Red', '🟡 Yellow'], ok: 2 },
  { q: 'Which of these melts in the sun?', a: ['⛄ Snowman', '🪨 Rock', '🌲 Tree', '🚂 Train'], ok: 0 },
  { q: 'What do penguins NOT do?', a: ['Swim', 'Fly', 'Waddle', 'Slide'], ok: 1 },
  { q: 'Which planet do we live on?', a: ['🔴 Mars', '🌍 Earth', '🪐 Saturn', '🌙 The Moon'], ok: 1 },
  { q: 'What is the biggest ocean?', a: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], ok: 3 },
  { q: 'Which animal lives at the South Pole?', a: ['🐧 Penguin', '🐻‍❄️ Polar bear', '🦒 Giraffe', '🐫 Camel'], ok: 0 },
  { q: 'Which month is Christmas in?', a: ['October', 'November', 'December', 'January'], ok: 2 },
  { q: 'What do you hang by the fireplace for presents?', a: ['🧦 Stocking', '🎩 Hat', '👜 Bag', '🥾 Boot'], ok: 0 },
  { q: 'Which city is the capital of Mexico?', a: ['Mexico City', 'Rio', 'New York', 'Madrid'], ok: 0 },
  { q: 'Which animal is famous in Australia?', a: ['🦘 Kangaroo', '🐘 Elephant', '🐼 Panda', '🦁 Lion'], ok: 0 },
  { q: 'Which animal is famous in China?', a: ['🦘 Kangaroo', '🐼 Panda', '🐧 Penguin', '🦓 Zebra'], ok: 1 },
  { q: 'Nairobi is in which continent?', a: ['Asia', 'Europe', 'Africa', 'South America'], ok: 2 },
  { q: 'How many days are in a week?', a: ['5', '6', '7', '8'], ok: 2 },
  { q: 'What do bees make?', a: ['🍯 Honey', '🧈 Butter', '🧀 Cheese', '🥛 Milk'], ok: 0 },
  { q: 'Which way is the North Pole on a map?', a: ['⬆️ Up', '⬇️ Down', '⬅️ Left', '➡️ Right'], ok: 0 },
  { q: 'Which shape is a snowflake usually drawn with?', a: ['3 points', '4 points', '6 points', '10 points'], ok: 2 },
  { q: 'What does a robot use instead of food?', a: ['🔋 Power', '🍕 Pizza', '🥦 Broccoli', '🍪 Cookies'], ok: 0 },
  { q: 'Which is the tallest?', a: ['🐭 Mouse', '🐈 Cat', '🦒 Giraffe', '🐕 Dog'], ok: 2 },
  { q: 'What do you call a baby reindeer?', a: ['Calf', 'Kitten', 'Puppy', 'Chick'], ok: 0 },
  { q: 'Which language do they mostly speak in Rio?', a: ['Spanish', 'Portuguese', 'French', 'English'], ok: 1 },
  { q: 'Mumbai is a big city in…', a: ['India', 'Egypt', 'Kenya', 'Japan'], ok: 0 },
  { q: 'Where would a sleigh fly fastest?', a: ['🌬️ With a tailwind', '🌪️ Into a storm', '🌫️ In fog', '🧊 Frozen to the ground'], ok: 0 },
];
