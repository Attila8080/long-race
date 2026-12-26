// What a child who has just woken up says, and what would settle them. Two people's phones never hold the same thing. The words never name the thing itself.
export interface Wish { icon: string; name: string; says: string[] }
export const WISHES: Wish[] = [
  { icon: '🐻', name: 'Teddy', says: ['Where\'s Mr Snuffles?', 'I dropped somebody furry'] },
  { icon: '💧', name: 'Water', says: ['My mouth is all dry', 'I\'m thirsty'] },
  { icon: '🔦', name: 'Torch', says: ['It\'s too dark', 'I can\'t see anything'] },
  { icon: '📖', name: 'Story', says: ['Once upon a what?', 'What happened to the dragon?'] },
  { icon: '🍪', name: 'Biscuit', says: ['My tummy is rumbling', 'I\'m hungry'] },
  { icon: '🧦', name: 'Socks', says: ['My toes are freezing', 'My feet are cold'] },
  { icon: '🎵', name: 'Lullaby', says: ['Sing to me', 'It\'s too quiet'] },
  { icon: '🚽', name: 'Potty', says: ['I need to go!', 'I drank too much squash'] },
  { icon: '👻', name: 'Ghost trap', says: ['There\'s something under the bed', 'What was that spooky noise?'] },
  { icon: '⏰', name: 'Clock', says: ['Is it morning yet?', 'How long till Christmas?'] },
  { icon: '🚪', name: 'Shut the door', says: ['There\'s a draught', 'Somebody left it open'] },
  { icon: '🎈', name: 'Balloon', says: ['I\'m bored', 'I want something floaty'] },
  { icon: '👃', name: 'Hankie', says: ['My nose is running', 'A… a… atchoo!'] },
  { icon: '❤️', name: 'Cuddle', says: ['I feel a bit sad', 'I want a squeeze'] },
  { icon: '💇', name: 'Hairbrush', says: ['My hair is all knots', 'Something is tangled'] },
  { icon: '🌡️', name: 'Open window', says: ['I\'m boiling', 'It\'s too hot in here'] },
];
