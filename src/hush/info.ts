// The seven rounds in words, for the TV's cards and the phones' alike.
import type { Game } from './engine';
export interface Info { icon: string; name: string; /** what the team is doing */ what: string; /** how, in three short steps: [picture, words] */ how: [string, string][]; /** the one thing to know, on the phone */ tip: string }
export const INFO: Record<Game, Info> = {
  fly: { icon: '🦌', name: 'Fly the sleigh', what: 'Every player is a reindeer. The sleigh goes where you all go.', how: [['👆', 'Slide up and down on your phone to fly'], ['⛪', 'Over the steeples, under the storms'], ['🎁', 'Fly the sleigh through the lost presents']], tip: 'Slide your thumb up and down to fly' },
  roof: { icon: '🏠', name: 'Cross the roof', what: 'An icy ridge, a gusty wind, and a chimney at the far end.', how: [['📱', 'Tilt your phone to keep your balance'], ['🦶', 'Tap to step while you are steady'], ['🪢', 'Get across to hold a rope for the others']], tip: 'Tilt to balance. Step only when you\'re in the green' },
  elf: { icon: '🧝', name: 'The Elf on the Shelf', what: 'He sees everything. Answer his questions or he tells.', how: [['❓', 'Three questions, one at a time'], ['🤫', 'Talk it over, quietly'], ['✋', 'Half of you must be right to pass']], tip: 'Talk it over, then pick' },
  sort: { icon: '🧩', name: 'Whose is it?', what: 'The labels have come off. Each phone has different clues.', how: [['📱', 'Read your clues out to the others'], ['💡', 'Work out what goes where, together'], ['✅', 'Put it in on your phone and send it']], tip: 'Read your clues out loud' },
  creep: { icon: '🎁', name: 'Tiptoe to the tree', what: 'Somebody is asleep in the armchair.', how: [['✋', 'Hold the button to tiptoe'], ['🛑', 'Let go the moment they stir'], ['🎄', 'Carry as many presents as you can']], tip: 'Hold to tiptoe. Let go when they stir!' },
  shush: { icon: '🤫', name: 'Shush!', what: 'Somebody small has woken up. Don\'t let them cry.', how: [['👂', 'Listen to what they want'], ['🧸', 'Only one phone has it: give it quickly'], ['🤫', 'When it says Shush, everybody hold']], tip: 'Have you got what they want?' },
  climb: { icon: '🧱', name: 'Up the chimney', what: 'You are all on one rope, so nobody gets left behind.', how: [['🧱', 'Tap the side where the brick sticks out'], ['⚡', 'Be quick, but a wrong side slips'], ['🪢', 'Get ahead and you haul the others up']], tip: 'Tap the side with the brick' },
};
/** the second puzzle is a different one */
export const FUSES: Info = { icon: '💡', name: 'Fix the tree lights', what: 'The tree lights have gone out, and the plugs are in a muddle.', how: [['📱', 'Read your clues out to the others'], ['🔌', 'Work out which plug goes where'], ['✅', 'Put them in on your phone and send it']], tip: 'Read your clues out loud' };
export const infoOf = (g: Game, house: number): Info => (g === 'sort' && house % 2 ? FUSES : INFO[g]);
/** the players' own colours, by their place in the team */
export const COL = ['#ff7f73', '#7fd4ff', '#ffd05e', '#7de0a0', '#ff9fd6', '#c3a6ff', '#ffb070', '#c5ec6a'];
