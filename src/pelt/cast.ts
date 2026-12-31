import type { Trick } from './sim';
/** the eight who run. trick: what Roll does in the air */
export interface Animal { name: string; kind: string; trick: Trick; fur: string; belly: string; dark: string; ear: 'plates' | 'tuft' | 'long' | 'round' | 'small'; tail: 'scales' | 'bush' | 'ring' | 'bob' | 'thick' | 'thin' }
export const WHO: Animal[] = [
  { name: 'Scamp', kind: 'the pangolin', trick: 'dart', fur: '#c98a4b', belly: '#ffe3bd', dark: '#7c4a22', ear: 'plates', tail: 'scales' },
  { name: 'Nutmeg', kind: 'the red squirrel', trick: 'glide', fur: '#e2622a', belly: '#fff0dc', dark: '#8f3212', ear: 'tuft', tail: 'bush' },
  { name: 'Biscuit', kind: 'the armadillo', trick: 'bounce', fur: '#a99bb8', belly: '#f7dcd2', dark: '#63557a', ear: 'plates', tail: 'thin' },
  { name: 'Bramble', kind: 'the hare', trick: 'twirl', fur: '#9c8466', belly: '#fff3e0', dark: '#5a4630', ear: 'long', tail: 'bob' },
  { name: 'Ripple', kind: 'the otter', trick: 'dart', fur: '#7b5540', belly: '#ecd2b4', dark: '#432a1e', ear: 'small', tail: 'thick' },
  { name: 'Ember', kind: 'the red panda', trick: 'glide', fur: '#c9472c', belly: '#4a231c', dark: '#6d1f16', ear: 'round', tail: 'ring' },
  { name: 'Brock', kind: 'the badger', trick: 'bounce', fur: '#6d7683', belly: '#22262e', dark: '#2b3039', ear: 'small', tail: 'bob' },
  { name: 'Pickle', kind: 'the ferret', trick: 'twirl', fur: '#efdcb8', belly: '#fffaf0', dark: '#6b4a34', ear: 'small', tail: 'thick' },
];
export const TRICKS: Record<Trick, [string, string]> = { dart: ['Dart', 'Roll in the air: shoot forwards'], glide: ['Glide', 'Hold Roll in the air: float'], bounce: ['Bounce', 'Roll in the air: slam down and bounce'], twirl: ['Twirl', 'Jump again in the air'] };
