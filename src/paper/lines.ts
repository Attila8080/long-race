// What Madam Snip says. {n} is a player's name. Add your own: she is stern, never cruel.
export const HOST = 'Madam Snip';
export const LINES = {
  intro: ['Hold hands and stand up straight. I have scissors and I am not afraid to use them.', 'A chain is only as strong as its floppiest link. Let us find out who that is.', 'Good evening. I am Madam Snip. Do not touch the glitter.'],
  nothing: ['Nothing. Not one metre. I have seen longer chains on a bathroom plug.', 'You banked nothing at all. Were you waiting for a letter?', 'Zero metres. The mice in the loft made more than that, and they ate theirs.'],
  poor: ['That would not go round a mince pie.', 'A short chain, and most of it was glue.', 'I have trimmed longer fringes.', 'Is that a decoration, or did somebody sneeze?'],
  fair: ['Passable. It might go round a small tree, if the tree breathes in.', 'Not dreadful. I shall put my scissors down for a moment. Only a moment.', 'Adequate. I am trying to hide my excitement.'],
  good: ['Well. Somebody ate their sprouts.', 'That is a proper chain. I am almost impressed. It will pass.', 'Splendid folding. Do not let it go to your heads.'],
  full: ['The whole chain! I may have to sit down.', 'Fifty metres! Somebody open a window, I feel proud.'],
  snip: ['{n}, you have come unstuck. Snip, snip.', '{n}, more flap than paper. Snip, snip.', '{n}, you were lovely at the holding hands part. Snip, snip.', '{n}, off to the scraps box with you. Snip, snip.', '{n}, I have seen better folding on a deckchair. Snip, snip.', '{n}, it is not you, it is my scissors. Snip, snip.', '{n}, you will make a delightful bookmark. Snip, snip.', '{n}, mind the glue on your way out. Snip, snip.'],
  back: ['{n}, back in the chain. Try to stay flat this time.', '{n}, patched up and good as new. Nearly.'],
  noback: ['Nobody got a single one right. The tape goes back in the drawer.'],
  final: ['Two ends, one pair of scissors. Five questions each.', 'Only one of you is going home with this chain.'],
  finalteams: ['Every right answer adds more chain. Longest chain wins.'],
  win: ['Well folded, {n}. You may keep the chain. I am keeping the scissors.', '{n}, you held it together. I shall deny I ever said so.'],
};
export type Moment = keyof typeof LINES;
