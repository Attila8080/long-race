// The words to find. Everyday ones that a ten-year-old and a grandparent both know, spelled the same in Britain and America, no plurals.
// Christmas words are mixed in, not marked, so they are a nice surprise rather than a give-away.
const split = (t: string) => t.trim().split(/\s+/);
export const WORDS: Record<number, string[]> = {
  4: split(`
    aunt baby ball band barn bath bean bear beef bell bike bird boat book boot bowl busy cafe cake calm card cave chin clay coal coat code cold comb
    cook corn crab crow dark deer desk dish dive door drum duck face farm fire fish fork frog game gate gift goal goat gold golf hail hair hand harp
    hero hill hood horn huge hush iron joke jump kind king kite kiwi knee knot lake lamb lamp lazy leaf leek lily lime lion list loud meal menu milk
    mint moon moss nose note oven page palm path pear pine plum poem pond pony pork quiz race rain reef rice road robe roof rose salt sand seal seed
    ship silk sing sink skip sled snow soap sock sofa soft song soup star stew swan swim team tiny toad tree tune twin wall warm wild wind wish wolf
    wool wrap yawn`),
  5: split(`
    angel apple apron attic bacon baker beach berry brain brave bread brush bunny camel candy carol chair chalk chess clock cloud coast cocoa cream
    crisp crown dance dream dress dwarf eagle early earth eight elbow fairy field floor flute fresh frost funny ghost giant globe glove goose grape
    grass gravy happy heart holly honey horse house judge juice knife koala laugh lemon light lucky magic mango match medal melon merry motor mouse
    music niece night north nurse ocean olive onion organ otter paint panda paper party pasta peach phone piano pilot pizza plane plant plate porch
    prize proud puppy queen quiet radio river roast robin round ruler salad scarf score seven shark sharp sheep shell shirt shore silly skirt sleep
    sleet smile snail spicy spoon stair steak stone storm story sugar sweet table thumb tiger toast tooth train truck uncle watch water whale wheel
    witch world zebra`),
  6: split(`
    almond artist autumn badger banana basket beaver beetle bottle bridge butter button candle carpet carrot castle cheeky cheese cherry church clever
    cookie cousin dancer desert doctor donkey driver family farmer father flower forest fridge friend frozen galaxy garden garlic gentle ginger golden
    guitar hungry island jacket kettle kitten knight lesson letter lizard mirror mitten monkey mother muffin number orange palace parcel parrot pastry
    pencil pepper pigeon pillow pirate planet pocket potato prince purple puzzle rabbit ribbon riddle rocket salmon school silver singer sister sleepy
    sleigh spider spring summer teapot temple tinsel tomato turkey turtle valley violin wallet walnut walrus window winter wizard wreath yellow`),
  7: split(`
    amazing avocado balloon bedroom bicycle biscuit blanket brother captain chicken chimney compass cracker curtain cushion custard diamond dolphin
    dungeon emerald evening firefly freezer giraffe gorilla hamster holiday journey kitchen lantern library lobster magical mermaid morning mustard
    octopus ostrich pancake panther penguin picture popcorn present pudding quarter rainbow sausage scooter snowman sparkle spinach station sweater
    teacher thunder trumpet unicorn vampire village volcano weather whisker whistle`),
};
/** the long ones, each with its clue. One word, 9 to 12 letters */
export interface Puzzle { w: string; clue: string }
export const PUZZLES: Puzzle[] = `
gingerbread|The only house you're allowed to eat
mistletoe|Stand under this and pucker up
snowflake|No two are the same, and none of them last
nutcracker|A ballet dancer with a very strong jaw
chocolate|It was gone before breakfast on the 25th
fireplace|Santa's front door
decoration|It comes down from the loft once a year
cranberry|It gets saucy with a turkey
marshmallow|It goes for a swim in hot cocoa
wonderland|Alice went there, and so do people out walking in winter
candlelight|Romantic, or a power cut
hibernation|A bear's answer to January
avalanche|Snow in a terrible hurry
celebration|Any excuse for a party
stockings|Hung up by people hoping for more than feet
pineapple|Spiky outside, sweet inside, and trouble on a pizza
strawberry|Wimbledon's favourite fruit
spaghetti|Dinner that needs twirling
cauliflower|A vegetable that looks like a brain
blackberry|A free snack from the hedge, with thorns
breakfast|The meal most likely to happen in pyjamas
milkshake|What a nervous cow might make
toothbrush|It gets up your nose if you miss
hairdresser|This person wants to know about your holidays
wheelbarrow|One wheel, two handles, no brakes
lawnmower|It gives the garden a haircut
screwdriver|A tool, a cocktail, or a twisty chauffeur
greenhouse|Tomatoes live here, and nobody throws stones
dishwasher|Everyone loads it wrong except you
microwave|It goes round, it goes ping
television|You may be looking at one right now
headphones|Worn by people who can't hear you calling dinner
photograph|Say cheese!
newspaper|Black and white and read all over
crossword|A puzzle with a temper
dictionary|All the best books are in here, just in the wrong order
paperback|A book that bends
bookshelf|It holds up a lot of stories
submarine|A boat that goes down well
helicopter|It can fly backwards, and it's always in a spin
motorcycle|Two wheels and a lot of leather
lighthouse|Tall, bright, and good with ships
skyscraper|A very long way up for a window cleaner
earthquake|The ground gets the shivers
waterfall|A river that didn't see the edge
crocodile|Snappy, and good for handbags
butterfly|A caterpillar's big makeover
chimpanzee|A relative who throws things
woodpecker|A bird that knocks but never comes in
grasshopper|A green insect with a spring in its step
jellyfish|No bones, no brain, and still ruins a swim
caterpillar|Always hungry, later has wings
trampoline|A sport with its ups and downs
basketball|A game for tall people and squeaky shoes
goalkeeper|The only one on the team who's allowed to use their hands
orchestra|Seventy people following one stick
saxophone|A bendy instrument that's all jazz
accordion|A musical squeeze
detective|Always asks one more question
astronaut|This person's office has no gravity
electrician|Someone you'd be shocked to be
grandmother|She thinks you need feeding
babysitter|Paid to eat your biscuits and watch your telly
imagination|You can go anywhere with it, and never leave the sofa
adventure|What every good story sends its hero on
sunflower|A very tall plant that follows the light
scarecrow|Outstanding in his field
treadmill|A long walk to nowhere
invisible|You won't see this one coming
fingerprint|A clue you leave with one touch`.trim().split('\n').map(l => { const [w, clue] = l.split('|'); return { w, clue }; });
