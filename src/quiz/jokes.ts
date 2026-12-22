// The silly wrong answers, one list for each regional pack.
import { JOKES } from './content';
import { packOf, type Pack } from '../pack';
const US = [
  'Ask your mother', 'Fruitcake', 'A small goat', 'Whatever Grandpa said', 'All of the above, probably', 'The dog ate it', 'A banana',
  'Is this a trick question?', 'Pass the gravy', 'Somewhere in Ohio', 'A raccoon in a hat', 'Me, obviously', "Sorry, I wasn't listening",
  'Cheese', 'Elvis', 'Seven corn dogs', "Nobody knows, and that's the beauty of it", "Dad's dancing",
];
const GL = [
  'Ask your grandmother', 'More rice, please', 'A small goat', 'Whatever Grandad said', 'All of the above, probably', 'The dog ate it', 'A mango',
  'Is this a trick question?', 'Pass the chutney', 'Somewhere near the airport', 'A llama in a hat', 'Me, obviously', "Sorry, I wasn't listening",
  'Cheese', 'My cousin knows', 'Seven samosas', "Nobody knows, and that's the beauty of it", "Dad's dancing",
];
const LISTS: Record<Pack, string[]> = { uk: JOKES, us: US, gl: GL };
export const jokesFor = (p?: Pack) => LISTS[packOf(p)];
