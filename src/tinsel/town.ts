// Tinsel Town: the board, the prices and the crackers. Our own town, streets and jokes. No DOM.
// Thirty-two squares run clockwise round the edge of the TV, 11 along the top and bottom and 7 down the sides, starting top left.
export type Kind = 'home' | 'street' | 'stop' | 'cracker' | 'bill' | 'snow' | 'fire' | 'slide';
export interface Square { k: Kind; name: string; /** which colour, for a street */ g: number; /** what it costs, or what the bill is */ price: number }
export interface Quarter { name: string; c: string; /** lettering on that colour */ ink: string; tree: number; /** rent with 0, 1, 2 and 3 trees, then the star */ rent: number[]; squares: number[] }

const st = (g: number, name: string, price: number): Square => ({ k: 'street', name, g, price });
const at = (k: Kind, name: string, price = 0): Square => ({ k, name, g: -1, price });
export const STOP = 150;
export const SQUARES: Square[] = [
  at('home', 'Home'), st(0, 'Sprout Street', 60), at('cracker', 'Cracker'), st(0, 'Parsnip Passage', 60), st(0, 'Gravy Lane', 80), at('stop', 'Pudding Halt', STOP),
  st(1, 'Mitten Row', 100), st(1, 'Scarf Street', 100), at('bill', 'Wrapping Paper', 100), st(1, 'Bobble Hat Hill', 120),
  at('snow', 'Snowed In'), st(2, 'Clementine Close', 140), st(2, 'Cinnamon Corner', 140), at('stop', 'Snowdrop Halt', STOP), at('cracker', 'Cracker'), st(2, 'Nutmeg Nook', 160),
  at('fire', 'The Fireside'), st(3, 'Carol Court', 180), st(3, 'Handbell Walk', 180), at('cracker', 'Cracker'), st(3, 'Choir Crescent', 200), at('stop', 'Mistletoe Junction', STOP),
  st(4, 'Antler Avenue', 220), st(4, 'Sleighbell Square', 220), st(4, 'Reindeer Rise', 240), at('cracker', 'Cracker'),
  at('slide', 'Snowslide!'), st(5, 'Angel Arcade', 280), at('stop', 'Tinsel Central', STOP), at('bill', 'Fairy Lights', 150), st(5, 'Starlight Terrace', 280), st(5, 'Grotto Gardens', 320),
];
export const N = SQUARES.length, SNOW = 10, WAGE = 200, STAR = 4;
const q = (name: string, c: string, ink: string, tree: number, rent: number[], g: number): Quarter => ({ name, c, ink, tree, rent, squares: SQUARES.map((s, i) => (s.g === g ? i : -1)).filter(i => i >= 0) });
export const QUARTERS: Quarter[] = [
  q('Dinner', '#5fae3b', '#0f2a08', 50, [10, 40, 90, 180, 280], 0), q('Woolly', '#38b6d9', '#06293a', 50, [15, 55, 130, 260, 390], 1),
  q('Spice', '#f08a24', '#3a1a02', 100, [20, 80, 190, 370, 540], 2), q('Carol', '#a45ad6', '#ffffff', 100, [25, 110, 250, 470, 660], 3),
  q('Reindeer', '#e0383f', '#ffffff', 150, [30, 130, 310, 570, 780], 4), q('Starlight', '#f6cb3c', '#3a2800', 150, [40, 160, 380, 690, 940], 5),
];
/** rent at a sleigh stop, by how many of the four its owner has */
export const FARES = [0, 25, 50, 100, 200];
export const STOPS = SQUARES.map((s, i) => (s.k === 'stop' ? i : -1)).filter(i => i >= 0);
export const DEEDS = SQUARES.map((s, i) => (s.k === 'street' || s.k === 'stop' ? i : -1)).filter(i => i >= 0);
/** column and row of a square, 11 by 7 */
export function cell(i: number): [number, number] { return i <= 10 ? [i, 0] : i <= 16 ? [10, i - 10] : i <= 26 ? [26 - i, 6] : [0, 32 - i]; }

// ---------- the crackers ----------
export type Act =
  | { k: 'coins'; n: number }            // from the bank, or a payment into the fireside pot
  | { k: 'each'; n: number }             // from every other player, or to them
  | { k: 'go'; to: number }              // forward to a square, past Home if it's in the way
  | { k: 'step'; n: number }             // so many squares from here
  | { k: 'stop' }                        // on to the next sleigh stop
  | { k: 'snow' } | { k: 'shovel' }
  | { k: 'tree' }                        // a tree planted for nothing
  | { k: 'upkeep'; tree: number; star: number };
export interface Card { t: string; s: string; a: Act }
const c = (t: string, s: string, a: Act): Card => ({ t, s, a });
export const CRACKERS: Card[] = [
  c('Socks again', 'Aunt Mabel sends socks with 50 coins hidden in the toe.', { k: 'coins', n: 50 }),
  c('Best jumper in town', 'Your Christmas jumper wins first prize. Collect 100.', { k: 'coins', n: 100 }),
  c('Down the sofa', 'You find 40 coins under the cushions, and half a mince pie.', { k: 'coins', n: 40 }),
  c('Carol singing', 'You sing so badly that everyone pays you 20 to stop.', { k: 'each', n: 20 }),
  c('Your round', 'You offered to buy the hot chocolate. Give everyone 20.', { k: 'each', n: -20 }),
  c('The cat and the tree', 'The cat brought the whole thing down. Pay 60 for new baubles.', { k: 'coins', n: -60 }),
  c('Batteries not included', 'Pay 30 for a very late trip to the shop.', { k: 'coins', n: -30 }),
  c('Burnt the pudding', 'A little too much brandy. Pay 80 for new curtains.', { k: 'coins', n: -80 }),
  c('Bought a present twice', 'You take one back and get 70.', { k: 'coins', n: 70 }),
  c('Santa on the line', 'He needs help with the list. Collect 120 for the overtime.', { k: 'coins', n: 120 }),
  c('Homesick', "It's cold out. Go straight Home and collect your 200.", { k: 'go', to: 0 }),
  c('A warm welcome', 'The kettle is on. Go to The Fireside.', { k: 'go', to: 16 }),
  c('Front row seats', 'The choir saved you a place. Go to Choir Crescent.', { k: 'go', to: 20 }),
  c('Follow the star', 'Go to Starlight Terrace.', { k: 'go', to: 30 }),
  c('Orange in your stocking', 'Go to Clementine Close and say thank you.', { k: 'go', to: 11 }),
  c('Catch the sleigh', 'Hurry to the next sleigh stop.', { k: 'stop' }),
  c('Forgot your hat', 'Go back 3 squares to fetch it.', { k: 'step', n: -3 }),
  c('Icy pavement', 'Whoops! Slide forward 2 squares.', { k: 'step', n: 2 }),
  c('Eyes on the road', 'You were looking at the lights. You are snowed in.', { k: 'snow' }),
  c('A very good shovel', 'Keep it. It digs you out next time you are snowed in.', { k: 'shovel' }),
  c('Another good shovel', 'Keep it. It digs you out next time you are snowed in.', { k: 'shovel' }),
  c('The tree van', 'One tree fell off the back. Plant it on one of your streets for nothing.', { k: 'tree' }),
  c('Needles everywhere', 'Sweeping up costs 20 for every tree you own, and 60 for every star.', { k: 'upkeep', tree: 20, star: 60 }),
  c('Raffle winner', "It's another bottle of bubble bath. You sell it for 60.", { k: 'coins', n: 60 }),
];
