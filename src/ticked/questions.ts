// Ticked Off's questions. Short, so they can be read at a glance: 70 characters at most, answers 26.
// PICK, one a line: level | question | right | wrong | wrong | wrong. TRUE_FALSE: level | statement | T or F | a few words to show with the answer.
// THIS_THAT and the brain burst are made up on the spot from the lists below, so there are thousands of them. test/ticked.ts checks the shape.
/** a question ready to ask. right: which of a. why: shown with the answer */
export interface Q { id: string; q: string; a: string[]; right: number; why: string }
export type Kind = 'pick' | 'tf' | 'duel' | 'brain' | 'mix';
const rows = (t: string) => t.trim().split('\n').map(l => l.split('|').map(x => x.trim()));

export const PICK = rows(`
1|What colour is an emerald?|Green|Red|Blue|Yellow
1|How many minutes are in half an hour?|30|15|45|60
1|Which animal is known as man's best friend?|Dog|Cat|Horse|Goldfish
1|What do you call a baby frog?|Tadpole|Cub|Foal|Gosling
1|Which planet do we live on?|Earth|Mars|Venus|Saturn
1|What does a thermometer measure?|Temperature|Weight|Speed|Time
1|Which of these is a citrus fruit?|Lemon|Plum|Grape|Pear
1|How many strings does a violin have?|4|5|6|8
1|What is the main ingredient of an omelette?|Eggs|Flour|Rice|Beans
1|Which bird can swim but not fly?|Penguin|Robin|Eagle|Pigeon
1|What colour do red and white make?|Pink|Orange|Purple|Brown
1|Which toy bear lives in the Hundred Acre Wood?|Winnie the Pooh|Paddington|Baloo|Rupert
1|How many sides has a hexagon?|6|5|7|8
1|What is the capital of France?|Paris|Rome|Madrid|Berlin
1|Which season has the longest days?|Summer|Winter|Spring|Autumn
1|What do pandas mostly eat?|Bamboo|Fish|Bananas|Ants
2|What sort of animal is Beatrix Potter's Mr Tod?|Fox|Badger|Cat|Owl
1|Which sport has a shuttlecock?|Badminton|Tennis|Squash|Golf
1|What is the hardest natural substance?|Diamond|Gold|Iron|Oak
1|Which boy wizard has a scar like lightning?|Harry Potter|Ron Weasley|Peter Pan|Percy Jackson
1|How many zeros are in one thousand?|3|2|4|6
1|What do you call frozen rain that falls in lumps?|Hail|Fog|Dew|Mist
1|Which country is shaped like a boot?|Italy|Spain|Greece|Norway
1|Where does the King live in London?|Buckingham Palace|The Shard|Big Ben|Tower Bridge
1|Which instrument has 88 keys?|Piano|Flute|Trumpet|Guitar
1|What sort of creature is Shrek?|An ogre|A troll|A giant|A goblin
1|What does a vet look after?|Animals|Teeth|Gardens|Cars
1|Which shape has no corners?|Circle|Square|Triangle|Star
1|What is sushi usually wrapped in?|Seaweed|Lettuce|Pastry|Bacon
1|How many players are in a football team on the pitch?|11|9|10|15
1|Which vegetable makes you cry when you chop it?|Onion|Carrot|Potato|Pea
1|What is a female lion called?|Lioness|Vixen|Mare|Doe
1|Which continent is Egypt in?|Africa|Asia|Europe|South America
1|What do you use an umbrella for?|Keeping dry|Cooking|Digging|Sleeping
1|What is ten times ten?|100|20|110|1,000
1|Which fairy tale girl lost a glass slipper?|Cinderella|Rapunzel|Snow White|Goldilocks
1|Which fast food comes in a cone in Belgium?|Chips|Pizza|Soup|Kebab
1|What colour are most London buses?|Red|Green|Blue|White
1|Who lives in a pineapple under the sea?|SpongeBob|Nemo|Ariel|Moana
1|What does a caterpillar make before it changes?|A cocoon|A web|A nest|A hive
2|What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth
2|How many hearts does an octopus have?|3|1|2|8
2|Which metal is liquid at room temperature?|Mercury|Lead|Tin|Zinc
2|Who painted the Mona Lisa?|Leonardo da Vinci|Van Gogh|Picasso|Monet
2|What is the largest ocean?|Pacific|Atlantic|Indian|Arctic
2|Which gas do plants take in to make food?|Carbon dioxide|Oxygen|Helium|Hydrogen
2|What is the currency of Japan?|Yen|Won|Yuan|Rupee
2|Which composer went deaf but kept composing?|Beethoven|Mozart|Bach|Vivaldi
2|What is the longest bone in the body?|Thigh bone|Shin bone|Rib|Upper arm
2|Which country gave America the Statue of Liberty?|France|Britain|Spain|Italy
2|How many squares are on a chessboard?|64|48|72|100
2|Which planet is famous for its rings?|Saturn|Mars|Venus|Mercury
2|Who wrote Romeo and Juliet?|Shakespeare|Dickens|Chaucer|Austen
2|What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
2|Which nut is used to make marzipan?|Almond|Walnut|Cashew|Peanut
2|How many degrees are in a right angle?|90|45|180|360
2|Which band had a hit with Bohemian Rhapsody?|Queen|Abba|The Beatles|Oasis
2|What is a group of crows called?|A murder|A gaggle|A pride|A swarm
2|Which country is home to the kiwi?|New Zealand|Australia|South Africa|Chile
2|What is the chemical symbol for gold?|Au|Go|Gd|Ag
2|Which language has the most native speakers?|Mandarin Chinese|English|Spanish|Hindi
2|Who was the first person on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|Tim Peake
2|What is the smallest prime number?|2|1|3|0
2|Which city has a famous leaning tower?|Pisa|Rome|Venice|Milan
2|What is hummus made from?|Chickpeas|Lentils|Potatoes|Kidney beans
2|In which city are the Crown Jewels kept?|London|Edinburgh|Windsor|York
2|What does a sommelier know all about?|Wine|Cheese|Bread|Chocolate
2|Which sea creature has a horn like a unicorn's?|Narwhal|Dolphin|Seal|Manatee
2|What is the capital of Scotland?|Edinburgh|Glasgow|Aberdeen|Dundee
2|Which British coin has seven sides and is worth more?|50p|20p|10p|5p
2|Which detective lives at 221B Baker Street?|Sherlock Holmes|Hercule Poirot|Miss Marple|Inspector Morse
2|What do you call a word that reads the same backwards?|Palindrome|Anagram|Synonym|Acronym
2|Which country eats the food called paella?|Spain|Italy|Greece|Portugal
2|How many bones has a shark got?|None|12|206|Over 1,000
2|What is the fastest land animal?|Cheetah|Lion|Horse|Ostrich
2|Which organ pumps blood round the body?|Heart|Liver|Lung|Kidney
2|What is the boiling point of water at sea level?|100°C|90°C|120°C|212°C
2|Who created Mickey Mouse?|Walt Disney|Dr Seuss|Roald Dahl|Jim Henson
2|Which ship hit an iceberg in 1912?|Titanic|Mary Rose|Cutty Sark|Lusitania
2|What is the tallest animal?|Giraffe|Elephant|Camel|Moose
2|Which country has a red maple leaf on its flag?|Canada|Japan|Switzerland|Austria
2|What is the capital of Spain?|Madrid|Barcelona|Seville|Valencia
2|Which singer is known as Ziggy Stardust?|David Bowie|Elton John|Mick Jagger|Prince
2|What does the Roman numeral X stand for?|10|5|50|100
2|What is the biggest planet in our solar system?|Jupiter|Saturn|Neptune|Earth
2|Which game has the property Mayfair?|Monopoly|Cluedo|Scrabble|Risk
2|Which animal's stripes are different on every one?|Zebra|Badger|Skunk|Wasp
2|What was the name of Aladdin's monkey?|Abu|Rafiki|Louie|Iago
2|How many players does a netball team have on court?|7|5|6|9
2|Which spice comes from a crocus flower?|Saffron|Cinnamon|Turmeric|Paprika
3|What is the capital of Turkey?|Ankara|Istanbul|Izmir|Antalya
3|Which element has the symbol K?|Potassium|Krypton|Calcium|Phosphorus
3|How many time zones does China use?|1|3|5|11
3|Who wrote Frankenstein?|Mary Shelley|Bram Stoker|Edgar Allan Poe|H. G. Wells
3|In what year did the Berlin Wall fall?|1989|1979|1985|1991
3|What is the capital of Brazil?|Brasília|Rio de Janeiro|São Paulo|Salvador
3|Which king lost his head in 1649?|Charles I|Charles II|James I|Richard III
3|What is a baby hare called?|Leveret|Kit|Joey|Fawn
3|Which country has the most islands?|Sweden|Greece|Indonesia|The Philippines
3|What is the study of insects called?|Entomology|Etymology|Ornithology|Ecology
3|Who composed The Four Seasons?|Vivaldi|Bach|Handel|Haydn
3|What is the largest desert that is hot?|Sahara|Gobi|Kalahari|Mojave
3|Which planet spins on its side?|Uranus|Neptune|Mars|Venus
3|What is the smallest country in the world?|Vatican City|Monaco|Malta|San Marino
3|Which artist cut off part of his own ear?|Van Gogh|Monet|Dalí|Gauguin
3|What is the only mammal that can truly fly?|Bat|Flying squirrel|Sugar glider|Colugo
3|Which river runs through Vienna?|Danube|Rhine|Seine|Elbe
3|How many black keys are on a standard piano?|36|32|40|52
3|What is the main ingredient of tahini?|Sesame seeds|Chickpeas|Almonds|Yoghurt
3|What does an anemometer measure?|Wind speed|Rainfall|Air pressure|Earthquakes
3|Which country was once called Siam?|Thailand|Vietnam|Cambodia|Myanmar
3|Who discovered penicillin?|Alexander Fleming|Marie Curie|Louis Pasteur|Isaac Newton
3|What is the hottest planet in the solar system?|Venus|Mercury|Mars|Jupiter
3|How many wives did Henry VIII have?|6|5|7|8
3|Which Greek hero had a weak heel?|Achilles|Hercules|Perseus|Jason
3|What is the longest river in France?|Loire|Seine|Rhône|Garonne
3|Which blood cells fight infection?|White|Red|Blue|Platelets
3|Which bird lays the largest egg?|Ostrich|Emu|Albatross|Swan
3|What is a cooper's job?|Making barrels|Shoeing horses|Making hats|Thatching roofs
3|Which country gave us the word "robot"?|Czech lands|Germany|Japan|Russia
3|What is the capital of New Zealand?|Wellington|Auckland|Christchurch|Dunedin
3|Which gas makes up most of the air?|Nitrogen|Oxygen|Argon|Carbon dioxide
3|What was the first toy advertised on TV?|Mr Potato Head|Barbie|Lego|Slinky
3|How many sides does a dodecagon have?|12|10|11|20
3|Which element is a pencil "lead" made of?|Carbon|Lead|Tin|Iron
3|Which queen has a sponge cake named after her?|Victoria|Anne|Elizabeth I|Mary
3|What is the Fibonacci number after 5 and 8?|13|11|12|15
3|Who was the first woman to win a Nobel Prize?|Marie Curie|Florence Nightingale|Rosalind Franklin|Amelia Earhart
3|Which country invented the sauna?|Finland|Russia|Turkey|Iceland
`);

export const TRUE_FALSE = rows(`
1|A spider is an insect|F|It is an arachnid
1|Bananas grow on plants, not real trees|T|A giant herb
1|Penguins live at the North Pole|F|Southern birds
1|A tomato is a fruit|T|It has seeds inside
1|Fish can breathe with gills|T|
1|The Sun is a star|T|
1|Cows lay eggs|F|
1|A year has 365 or 366 days|T|
1|The Moon is bigger than the Earth|F|About a quarter as wide
1|Spiders have eight legs|T|
1|Snakes have eyelids|F|Just a clear scale
1|A square has four equal sides|T|
1|Whales are fish|F|They are mammals
1|Chocolate is made from beans|T|Cocoa beans
1|Polar bears eat penguins in the wild|F|They live at opposite poles
1|There are 100 pence in a pound|T|
1|Rome is the capital of Italy|T|
1|Bats are blind|F|They can all see
1|Raisins are dried grapes|T|
1|A triangle can have four sides|F|
1|An ostrich can fly|F|But it can run
1|Honey is made by bees|T|
1|London is north of Edinburgh|F|
1|Ice floats on water|T|
2|Goldfish have a three-second memory|F|It lasts for months
2|The Eiffel Tower is in Paris|T|
2|Sharks are older than dinosaurs|T|By over 100 million years
2|Bulls are angered by the colour red|F|It is the movement
2|Venus is hotter than Mercury|T|Thanks to its thick air
2|A group of flamingos is a flamboyance|T|
2|Mount Everest is in Africa|F|Nepal and China
2|Humans have four lungs|F|Two
2|Peanuts are not really nuts|T|They are legumes
2|The Great Wall of China is easy to see from the Moon|F|Not even close
2|Koalas are bears|F|They are marsupials
2|Sound travels faster in water than in air|T|About four times
2|Lightning is hotter than the surface of the Sun|T|About five times
2|Strawberries wear their seeds on the outside|T|
2|Napoleon was unusually short|F|About average for the time
2|Camels store water in their humps|F|Fat
2|Scotland's national animal is the unicorn|T|
2|An octopus has blue blood|T|
2|Shakespeare wrote Oliver Twist|F|Dickens did
2|Australia is wider than the Moon|T|Just about
2|Wales has a dragon on its flag|T|
2|There are 12 pairs of ribs in most people|T|
2|A jellyfish has a brain|F|Not even a small one
2|Bamboo is a kind of grass|T|
2|Spain has a coast on the Atlantic|T|
2|Vikings wore horned helmets into battle|F|No proof of it
2|Mars has two moons|T|Phobos and Deimos
2|The capital of the USA is New York|F|Washington, D.C.
3|A day on Venus is longer than its year|T|243 days against 225
3|Cleopatra lived nearer to the iPhone than to the Great Pyramid|T|By about 500 years
3|Oxford University is older than the Aztec Empire|T|
3|Wombats do cube-shaped poos|T|
3|The Hundred Years' War lasted exactly 100 years|F|116
3|Russia is wider than Pluto|T|
3|Bananas are berries, but strawberries are not|T|To a botanist
3|Istanbul is in two continents|T|Europe and Asia
3|Sydney is the capital of Australia|F|Canberra
3|Hippos are closely related to whales|T|
3|Copper is a mixture of two metals|F|It is an element
3|Edison made the very first electric light|F|Others were earlier
3|Antarctica is a desert|T|Very little snow falls
3|The Nile flows into the Red Sea|F|The Mediterranean
3|Some turtles can breathe through their bottoms|T|
3|Alaska is the largest US state|T|
3|Beethoven wrote ten finished symphonies|F|Nine
3|Hawaii has its own official fish|T|It has a very long name
3|Glass is a slow-flowing liquid|F|It is a solid
3|The Shetland Islands are nearer Norway than London|T|
3|Pluto was discovered in the 1800s|F|1930
3|Woolly mammoths were alive when the pyramids were built|T|A few, on an island
3|Tennis was once played at the court of Henry VIII|T|
3|There are more trees on Earth than stars in our galaxy|T|About three trillion
3|Iceland has no wild snakes|T|
`);

/** THIS_THAT: a list of things with a number each; two far enough apart make a question. gap: how many times bigger one has to be (or, for add, by how much) */
export const TABLES: { level: number; q: string; low?: boolean; gap: number; add?: boolean; unit(n: number): string; l: [string, number][] }[] = [
  { level: 2, q: 'Which came first?', low: true, gap: 4, add: true, unit: n => String(n), l: [['Battle of Hastings', 1066], ['Great Fire of London', 1666], ['The penny post', 1840], ['The London Underground', 1863], ['The telephone', 1876], ['The Eiffel Tower', 1889], ["The Wright brothers' flight", 1903], ['The Titanic sinking', 1912], ['Snow White, the Disney film', 1937], ['Lego bricks as we know them', 1958], ["The Beatles' first single", 1962], ['The first Moon landing', 1969], ["The Rubik's Cube", 1974], ['The first Star Wars film', 1977], ['The Channel Tunnel', 1994], ['Toy Story', 1995], ['The first Harry Potter book', 1997], ['YouTube', 2005], ['The iPad', 2010]] },
  { level: 1, q: 'Which is taller?', gap: 1.25, unit: n => `${n.toLocaleString('en-GB')} m`, l: [['Mount Everest', 8849], ['Kilimanjaro', 5895], ['Mont Blanc', 4806], ['Mount Fuji', 3776], ['Ben Nevis', 1345], ['Snowdon', 1085], ['The Burj Khalifa', 828], ['The Empire State Building', 443], ['The Eiffel Tower', 330], ['Blackpool Tower', 158], ["Big Ben's tower", 96], ["Nelson's Column", 52], ['The Angel of the North', 20], ['A giraffe', 5]] },
  { level: 1, q: 'Which is heavier?', gap: 1.9, unit: n => (n >= 1000 ? `about ${Math.round(n / 1000)} tonnes` : n >= 1 ? `about ${n} kg` : n < 0.001 ? 'under 1 g' : `about ${Math.round(n * 1000)} g`), l: [['A blue whale', 130000], ['An African elephant', 6000], ['A giraffe', 1100], ['A polar bear', 450], ['A lion', 190], ['A wolf', 40], ['A swan', 11], ['A red fox', 6], ['A hedgehog', 0.8], ['A blackbird', 0.1], ['A robin', 0.018], ['A bumblebee', 0.0003]] },
  { level: 2, q: 'Which is faster?', gap: 1.5, unit: n => `about ${n.toLocaleString('en-GB')} mph`, l: [['The Space Station', 17500], ['Concorde', 1350], ['The speed of sound', 767], ['A jumbo jet', 570], ['A diving peregrine falcon', 200], ['A cheetah', 65], ['Usain Bolt', 27], ['A black mamba', 12], ['A hedgehog', 4], ['A giant tortoise', 0.2], ['A garden snail', 0.03]] },
  { level: 2, q: 'Which is further from the Sun?', gap: 1.2, unit: n => `${Math.round(n * 150)} million km`, l: [['Mercury', 0.387], ['Venus', 0.723], ['Earth', 1], ['Mars', 1.52], ['Jupiter', 5.2], ['Saturn', 9.5], ['Uranus', 19.2], ['Neptune', 30]] },
  { level: 3, q: 'Which country is bigger?', gap: 1.3, unit: n => `${(n * 1000).toLocaleString('en-GB')} sq km`, l: [['Russia', 17098], ['Canada', 9985], ['Australia', 7692], ['India', 3287], ['Argentina', 2780], ['Mexico', 1964], ['Egypt', 1002], ['Spain', 506], ['Japan', 378], ['New Zealand', 268], ['The UK', 244], ['Iceland', 103], ['Portugal', 92], ['Ireland', 70], ['Switzerland', 41], ['Belgium', 31]] },
  { level: 1, q: 'Which is more?', gap: 1.05, unit: n => String(n), l: [["An ant's legs", 6], ["A spider's legs", 8], ["A violin's strings", 4], ['Sides on a 50p', 7], ['Players in a football team', 11], ['Days of Christmas', 12], ['Players in a rugby team', 15], ['Holes on a golf course', 18], ['Spots on a dice', 21], ['Hours in a day', 24], ['Letters in the alphabet', 26], ['US states', 50], ['Cards in a pack', 52], ['Minutes in an hour', 60], ['Squares on a chessboard', 64], ['Keys on a piano', 88], ['Pence in a pound', 100], ['Bones in a grown-up', 206]] },
  { level: 3, q: 'Which lasts longer?', gap: 1.4, unit: n => (n < 1 ? `about ${Math.round(n * 24 * 10) / 10} hours` : n < 700 ? `about ${Math.round(n)} days` : `about ${Math.round(n / 365)} years`), l: [['A football match', 0.0656], ['The film Titanic', 0.135], ['A day on Jupiter', 0.413], ['A weekend', 2], ['A fortnight', 14], ['A year on Mercury', 88], ['A human pregnancy', 280], ["An elephant's pregnancy", 650], ['The Second World War', 2190], ['A year on Jupiter', 4333], ["Queen Elizabeth II's reign", 25600], ['A century', 36525]] },
];

export const SPELL = rows(`
1|friend|freind|frend|freand
1|because|becuase|becose|beacause
1|beautiful|beautifull|beutiful|beautyful
1|Wednesday|Wensday|Wednsday|Wendesday
1|February|Febuary|Febrary|Feburary
1|tomorrow|tommorow|tommorrow|tomorow
2|necessary|neccessary|necesary|neccesary
2|separate|seperate|seprate|separete
2|definitely|definately|definatly|definitly
2|embarrass|embarass|embarras|embaras
2|rhythm|rythm|rhythym|rythym
2|receive|recieve|receeve|reiceve
2|surprise|suprise|surprize|supprise
2|restaurant|restaraunt|resturant|restraunt
2|broccoli|brocolli|brocoli|broccolli
3|accommodate|accomodate|acommodate|accommadate
3|millennium|millenium|milennium|millenniem
3|mischievous|mischievious|mischeivous|mischevous
3|conscience|concience|consience|conscince
3|questionnaire|questionaire|questionnare|questionairre
3|liaison|liason|liaision|laiaison
3|occurrence|occurence|ocurrence|occurrance
`);
export const ODD = rows(`
1|Carrot|Apple|Pear|Banana|the rest are fruit
1|Table|Lion|Tiger|Cat|the rest are cats
1|Spoon|Red|Blue|Green|the rest are colours
1|Shark|Robin|Eagle|Owl|the rest are birds
1|Monday|June|July|May|the rest are months
1|Sock|Car|Bus|Train|the rest take you places
2|Paris|France|Spain|Italy|the rest are countries
2|Trumpet|Violin|Cello|Harp|the rest have strings
2|Dolphin|Salmon|Cod|Trout|the rest are fish
2|Moon|Mars|Venus|Saturn|the rest are planets
2|Mushroom|Oak|Ash|Elm|the rest are trees
2|Cube|Circle|Square|Triangle|the rest are flat
2|Rugby|Chess|Draughts|Ludo|the rest are board games
2|Emu|Swan|Duck|Goose|the rest can fly
3|9|7|11|13|the rest are prime
3|Bronze|Iron|Copper|Tin|the rest are elements
3|Seville|Lisbon|Oslo|Vienna|the rest are capitals
3|Dickens|Monet|Turner|Constable|the rest are painters
3|Tuba|Oboe|Flute|Clarinet|the rest are woodwind
3|Spider|Ant|Bee|Beetle|the rest are insects
3|Hamlet|Oliver Twist|Bleak House|Hard Times|the rest are by Dickens
`);
export const WORDS: Record<number, string[]> = { 1: ['SNOW', 'FROG', 'STAR', 'CAKE', 'SHIP', 'LION', 'MOON', 'FISH', 'BIRD', 'TREE', 'DRUM', 'KITE'], 2: ['PARTY', 'CLOCK', 'TIGER', 'MUSIC', 'BREAD', 'GHOST', 'ROBOT', 'PIANO', 'TRAIN', 'CLOUD', 'QUEEN', 'MOUSE'], 3: ['MINUTE', 'SECOND', 'ROCKET', 'CASTLE', 'PENCIL', 'DRAGON', 'JUNGLE', 'WIZARD', 'GUITAR', 'ISLAND', 'TROPHY', 'MARKET'] };

type R = () => number;
const pick = <X>(l: X[], r: R) => l[Math.floor(r() * l.length)];
export function shuffled<X>(l: X[], r: R) { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** put the right answer somewhere among the wrong ones */
function deal(id: string, q: string, right: string, wrong: string[], why: string, r: R): Q { const a = shuffled([right, ...wrong], r); return { id, q, a, right: a.indexOf(right), why }; }
/** three wrong numbers near the right one, none of them the same */
function near(n: number, step: number, r: R) { const out: number[] = []; for (let i = 0; out.length < 3 && i < 200; i++) { const w = n + step * (Math.floor(r() * 9) - 4); if (w >= 0 && w !== n && !out.includes(w)) out.push(w); } while (out.length < 3) out.push(n + step * (5 + out.length)); return out.map(String); }
/** one not asked lately: used is added to, and forgets the oldest of this kind when they have all been asked */
function fresh<X>(l: X[], key: (x: X) => string, used: string[], r: R): X { let left = l.filter(x => !used.includes(key(x))); if (!left.length) { const all = l.map(key); for (let i = used.length - 1; i >= 0; i--) if (all.includes(used[i])) used.splice(i, 1); left = l; } const x = pick(left, r); used.push(key(x)); return x; }
const time = (m: number) => `${Math.floor(((m / 60 + 11) % 12) + 1)}:${String(m % 60).padStart(2, '0')}`;

const BRAIN: ((lvl: number, r: R, used: string[]) => Q)[] = [
  (lvl, r) => { const k = Math.floor(r() * 4), n = (a: number, b: number) => a + Math.floor(r() * (b - a + 1)); let q = '', v = 0, step = 1;
    if (k === 0) { const a = n(4, [9, 40, 80][lvl - 1]), b = n(3, [9, 30, 80][lvl - 1]); q = `${a} + ${b}`; v = a + b; step = lvl > 1 ? pick([1, 2, 5], r) : 1; } else if (k === 1) { const b = n(2, [6, 19, 48][lvl - 1]), a = b + n(2, [9, 40, 70][lvl - 1]); q = `${a} − ${b}`; v = a - b; step = 1; } else if (k === 2) { const a = n(2, [5, 9, 12][lvl - 1]), b = n(2, [5, 9, 12][lvl - 1]); q = `${a} × ${b}`; v = a * b; step = lvl > 1 ? a : 1; } else { v = n(3, [10, 40, 99][lvl - 1]); q = `Half of ${v * 2}`; step = lvl > 1 ? pick([1, 2], r) : 1; }
    return deal('', q + ' = ?', String(v), near(v, step, r), '', r); },
  (lvl, r) => { const s = 2 + Math.floor(r() * [2, 6, 11][lvl - 1]), a = 1 + Math.floor(r() * 9), dbl = lvl > 1 && r() < 0.35, l = dbl ? [1, 2, 4, 8].map(k => k * Math.min(a, 6)) : [0, 1, 2, 3].map(k => a + k * s), v = dbl ? l[3] * 2 : a + 4 * s; return deal('', `${l.join(', ')}, what's next?`, String(v), near(v, lvl > 1 ? 2 : 1, r), '', r); },
  (lvl, r, used) => { const w = fresh(WORDS[lvl], x => x, used, r), wrong = shuffled(WORDS[lvl].filter(x => x !== w), r).slice(0, 3); return deal('', `What is ${w.split('').reverse().join('')} backwards?`, w, wrong, '', r); },
  (lvl, r) => { const from = Math.floor(r() * 44) * 15 + 60, add = lvl === 1 ? pick([30, 60], r) : lvl === 2 ? pick([20, 40, 45, 90], r) : pick([35, 50, 75, 110], r), v = from + add; const wrong = shuffled([-30, -15, -10, 10, 15, 30, 60], r).slice(0, 3).map(d => time(v + d)); return deal('', `It is ${time(from)}. What time is it in ${add} minutes?`, time(v), wrong, '', r); },
  (lvl, r, used) => { const s = fresh(SPELL.filter(x => +x[0] === lvl), x => 's:' + x[1], used, r); return deal('', 'Which is spelt right?', s[1], s.slice(2), '', r); },
  (lvl, r, used) => { const s = fresh(ODD.filter(x => +x[0] === lvl), x => 'o:' + x[1] + x[2], used, r); return deal('', 'Which is the odd one out?', s[1], s.slice(2, 5), s[5][0].toUpperCase() + s[5].slice(1), r); },
];
/** the next question of this kind. used: what has been asked before, which this adds to. n: how many this round has had, so that kinds take turns */
export function make(kind: Kind, lvl: number, n: number, used: string[], r: R = Math.random): Q {
  const k: Kind = kind === 'mix' ? (['pick', 'duel', 'tf', 'pick', 'brain'] as Kind[])[n % 5] : kind; let q: Q;
  if (k === 'pick') { const x = fresh(PICK.filter(p => +p[0] === lvl), p => p[1], used, r); q = deal('', x[1], x[2], x.slice(3), '', r); }
  else if (k === 'tf') { const x = fresh(TRUE_FALSE.filter(p => +p[0] === lvl), p => p[1], used, r); q = { id: '', q: x[1], a: ['True', 'False'], right: x[2] === 'T' ? 0 : 1, why: x[3] || '' }; }
  else if (k === 'duel') {
    const T = TABLES.filter(t => (lvl === 1 ? t.level === 1 : lvl === 2 ? t.level < 3 : t.level > 1)), t = pick(T, r); let a = t.l[0], b = t.l[1];
    for (let i = 0; i < 300; i++) { const x = pick(t.l, r), y = pick(t.l, r), hi = Math.max(x[1], y[1]), lo = Math.min(x[1], y[1]); if (x === y || (t.add ? hi - lo < t.gap : hi / lo < t.gap)) continue; const key = 'd:' + [x[0], y[0]].sort().join('/'); a = x; b = y; if (!used.includes(key)) { used.push(key); break; } }
    const right = (a[1] > b[1]) !== !!t.low ? 0 : 1; q = { id: '', q: t.q, a: [a[0], b[0]], right, why: `${t.unit([a, b][right][1])} against ${t.unit([b, a][right][1])}` };
  } else q = BRAIN[Math.floor(r() * BRAIN.length)](lvl, r, used);
  q.id = q.q + '|' + q.a.slice().sort().join('|'); return q;
}
