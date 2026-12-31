// The twenty machines, in the order they stand in the room. To swap one, change its line; to add its game, put its rules in games.ts and its pictures in shows.ts.
// A machine without rules stands in the room under a dust sheet.
export interface Info { id: string; name: string; icon: string; hue: string; /** a dozen words */ what: string; how: [string, string][] }
export const LIST: Info[] = [
  { id: 'crumbs', name: 'Crumbs!', icon: '🐭', hue: '#ffcf3f', what: 'Mice clear the kitchen floor. Mind the cats', how: [['Eat every crumb', 'The stick steers. Lean early and your mouse takes the next turning.'], ['Cheese makes you brave', 'For a few seconds the cats run from you. Catch them.'], ['Cats and mice swap', 'With four or more, everybody has one turn as a cat.']] },
  { id: 'prickle', name: 'Prickle Dash', icon: '🦔', hue: '#58d66b', what: 'Hedgehogs over the road and the canal', how: [['Lean to hop', 'One lean is one hop. Hold it to keep hopping.'], ['Ride the boats', 'The road squashes and the water is wet. Start again if you slip.'], ['Get to a garden gate', 'Each gate takes one hedgehog. Curl up and a car rolls over you.']] },
  { id: 'swarm', name: 'Night Swarm', icon: '🏮', hue: '#8f7bff', what: 'Lantern boats against swooping moths', how: [['Row and spark', 'Left and right to row. Hold the button to send sparks up.'], ['Mind the swoops', 'A moth on the wing is worth double, but keep out of its way.'], ['Win lanterns back', 'A queen can steal yours. Spark her and it shines twice as bright.']] },
  { id: 'lark', name: 'Lighthouse Lark', icon: '🗼', hue: '#ff5d5d', what: 'Up the lighthouse past a cross gull', how: [['Climb to the lamp', 'Run along, then up at a ladder. Lighting the lamp is worth 800.'], ['Jump the barrels', 'Each one you clear is worth 100. A bump drops you two floors.'], ['Grab the boathook', 'For eight seconds you smash every barrel you touch.']] },
  { id: 'pearl', name: 'Pearl Diver', icon: '🐚', hue: '#4aa8ff', what: 'Submarines, sea caves and an old anglerfish', how: [['Steer and charge', 'You shoot by yourself. Hold Charge, then let go for a great wave.'], ['Send out your pearl', 'It shoots, and it stops bubbles. Press Pearl to send it and to call it back.'], ['Beat the anglerfish', 'Hit the lure, or the mouth when it opens.']] },
  { id: 'wings', name: 'Tin Wings', icon: '🤖', hue: '#ffb84a', what: 'Clockwork birds that shoot both ways', how: [['Two ways to shoot', 'One button shoots left, the other right. Hold them down.'], ['Collect new toys', 'Shoot the parcels. Swap changes what you shoot with.'], ['Find the gold key', 'It joins you to the nearest bird, and you fight as one.']] },
  { id: 'lettuce', name: 'Lettuce Alone', icon: '🥬', hue: '#9be04a', what: 'Gardeners against a giant caterpillar', how: [['Shoot the caterpillar', 'It splits where you hit it. The head is worth the most.'], ['Mind the lettuces', 'It turns down at each one. Shoot them out of your way.'], ['Catch the butterfly', 'It comes when they are all gone, with three peas at once.']] },
  { id: 'hop', name: 'Hop Till You Drop', icon: '🐸', hue: '#ff8f3a', what: 'Steal the blocks of a pyramid', how: [['Hop on every block', 'It turns your colour, even if it was somebody else\'s.'], ['Hold them for the gong', 'It goes five times and pays 50 for each block you hold.'], ['Lose the snake', 'Hop on a lily pad at the edge, and it falls off after you.']] },
  { id: 'moles', name: 'Mole Patrol', icon: '🪨', hue: '#d08a52', what: 'Tunnels, beetles and boulders', how: [['Dig anywhere', 'The stick steers, and your mole digs as it goes.'], ['Pump them up', 'Face a beetle and hold Pump until it pops. Deeper pays more.'], ['Drop a boulder', 'Dig out what is under it, then get out of the way.']] },
  { id: 'coast', name: 'Coast Road', icon: '🚗', hue: '#3fb8ff', what: 'A seaside drive against the clock', how: [['Steer', 'Lean the stick into the bends. Your car goes by itself.'], ['Mind the traffic', 'Bumps slow you down. A close pass pays 50.'], ['Beat the clock', 'Each gate gives more time, and the first one through scores most.']] },
  { id: 'sheep', name: 'Sheep Lift', icon: '🐑', hue: '#ff7ac8', what: 'Save the flock from the saucers', how: [] },
  { id: 'cellar', name: 'Cellar Dwellers', icon: '🗝️', hue: '#45e0d0', what: 'One party of heroes, far too many monsters', how: [] },
  { id: 'froth', name: 'Froth and Bother', icon: '🫧', hue: '#8fd8ff', what: 'Baby seals blow bubbles round grumpy crabs', how: [] },
  { id: 'sports', name: 'Daft Sports Day', icon: '🏅', hue: '#ff6a4a', what: 'Eight lanes, silly races, fast thumbs', how: [] },
  { id: 'goose', name: 'Wild Goose Joust', icon: '🪿', hue: '#e8e4d0', what: 'Knights on geese. Whoever is higher wins', how: [] },
  { id: 'stomp', name: 'Big Stompers', icon: '🦖', hue: '#6fcf5a', what: 'Giants let loose in a toy town', how: [] },
  { id: 'milk', name: 'Milk Round', icon: '🥛', hue: '#7fb8ff', what: 'Deliver the milk. Mind the dog', how: [] },
  { id: 'marbles', name: 'Lost Your Marbles', icon: '🔮', hue: '#c77dff', what: 'Roll down the hill without falling off', how: [] },
  { id: 'bricks', name: 'Wall to Wall', icon: '🧱', hue: '#ff8f6a', what: 'Bats, balls and a wall to knock down', how: [] },
  { id: 'burst', name: 'Cloudburst', icon: '☂️', hue: '#5fd0c0', what: 'Keep a village dry with giant umbrellas', how: [] },
];
export const info = (id: string) => LIST.find(m => m.id === id) || LIST[0];
/** everybody's colour, by their place in the list */
export const HUES = ['#ff5252', '#3f92ff', '#ffd23f', '#46d160', '#ff7ac8', '#ff9330', '#a873ff', '#3fe0dc'];
