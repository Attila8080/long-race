// Which of the first 706 questions belong to which regional pack. Anything not listed works everywhere.
// The numbers are places in the pools of content.ts + content-more.ts, which only ever grow at the end.
import { QUIZ, GUESS, QUIZ_HARD, GUESS_HARD, QUIZ_EXPERT, GUESS_EXPERT, TF, EMOJI, ODD, ORDER, CROWD } from './content';
import './content-more';
import { tag, swap, type Pack } from '../pack';

const mark = (pool: object[], packs: Pack[], ids: number[]) => ids.forEach(i => tag(pool[i], ...packs));
const UK: Pack[] = ['uk'], WEST: Pack[] = ['uk', 'us'], NOT_US: Pack[] = ['uk', 'gl'];

mark(QUIZ, UK, [4, 12, 15, 16, 20, 40, 43, 47, 71, 74, 91, 94, 95, 96, 102, 108, 117, 118, 122, 130, 135, 151, 158, 159, 160, 162, 163, 164, 166, 167, 170, 171, 172, 174, 175, 188, 197, 200]);
mark(QUIZ, WEST, [11, 41, 90, 92, 93, 99, 101, 104, 109, 123, 176, 178]);
mark(QUIZ, NOT_US, [24, 73, 153, 165]);
mark(GUESS, UK, [10, 22, 23, 29, 30, 35, 37]);
mark(GUESS, WEST, [13]);
mark(GUESS, NOT_US, [26, 46]);
mark(QUIZ_HARD, UK, [1, 4, 20, 21, 30, 31, 32, 37, 45, 48, 49, 60, 61, 62, 63, 64, 66, 77, 79, 82, 84, 90, 94, 97]);
mark(QUIZ_HARD, WEST, [11, 29, 47, 50, 51, 56, 73, 75, 103]);
mark(QUIZ_HARD, NOT_US, [83]);
mark(GUESS_HARD, UK, [0, 1, 2, 5, 6, 7, 9, 10, 16, 17, 21, 23]);
mark(GUESS_HARD, WEST, [14]);
mark(GUESS_HARD, NOT_US, [19]);
mark(QUIZ_EXPERT, UK, [2, 4, 14, 26, 27, 28, 29, 30, 32, 33, 35, 42, 46, 47, 56, 57, 66, 75, 78, 81]);
mark(QUIZ_EXPERT, WEST, [3, 10, 43, 70, 71, 83, 101, 104]);
mark(QUIZ_EXPERT, NOT_US, [25, 77, 87]);
mark(GUESS_EXPERT, UK, [0, 1, 5, 6, 7, 10, 11, 12, 14, 15, 18, 23]);
mark(GUESS_EXPERT, WEST, [2, 3, 4]);
mark(GUESS_EXPERT, NOT_US, [17, 21]);
mark(TF, UK, [4, 8, 15, 16, 17, 18, 20, 23, 35, 37]);
mark(EMOJI, WEST, [14, 19, 23]);
mark(ODD, UK, [3, 13, 15, 18, 19, 29]);
mark(ORDER, UK, [15, 18, 25, 30, 34, 38, 40, 41, 43, 44]);
mark(ORDER, NOT_US, [22, 23]);
mark(CROWD, UK, [0, 3, 4, 17, 18, 19, 20, 21, 22, 24, 27, 30, 33, 35]);
mark(CROWD, WEST, [34]);
mark(CROWD, NOT_US, [26]);

// feet and Fahrenheit for the US, kilometres for everyone else
swap(QUIZ[146], 'us', { q: 'At what temperature does water freeze, in Fahrenheit?', a: ['32', '0', '100', '212'] });
swap(TF[30], 'us', { q: 'At sea level, water boils at 212°F.' });
swap(GUESS[0], 'us', { q: 'How tall is the Eiffel Tower, in feet?', ans: 1083, unit: 'feet' });
swap(GUESS[4], 'us', { q: 'How tall is Mount Everest, in feet?', ans: 29032, unit: 'feet' });
swap(GUESS[11], 'us', { q: 'How far is the Moon from Earth, in thousands of miles?', ans: 239, unit: 'thousand miles' });
swap(GUESS[9], 'gl', { q: 'How long is a marathon, to the nearest kilometre?', ans: 42, unit: 'km' });
swap(GUESS_EXPERT[8], 'us', { q: 'How deep is the deepest point of the ocean, in feet?', ans: 35876, unit: 'feet' });
swap(GUESS_EXPERT[16], 'us', { q: 'How tall is the Statue of Liberty from the ground to the tip of the torch, in feet?', ans: 305, unit: 'feet' });
swap(QUIZ_HARD[12], 'us', { a: ['1,860 miles a second', '18,600 miles a second', '186,000 miles a second', '1.86 million miles a second'] });
// words and customs
swap(QUIZ[202], 'us', { q: 'In which board game do you buy properties and build hotels?' });
swap(ORDER[13], 'us', { items: ['Sorcerer\'s Stone', 'Chamber of Secrets', 'Prisoner of Azkaban', 'Goblet of Fire'] });
swap(ORDER[24], 'us', { items: ['Everest', 'Denali', 'Mount Whitney', 'Mount Mitchell'] });
swap(ORDER[24], 'gl', { items: ['Everest', 'Aconcagua', 'Kilimanjaro', 'Mount Fuji'] });
swap(CROWD[15], 'us', { q: 'Best vacation?' });
swap(CROWD[29], 'us', { a: ['Neat corners', 'Lots of tape', 'Gift bags', 'Last-minute newspaper'] });
swap(CROWD[29], 'gl', { a: ['Neat corners', 'Lots of sticky tape', 'Gift bags', 'Last-minute newspaper'] });
