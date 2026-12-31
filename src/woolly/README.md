# Woolly Jumpers (`/woolly/`)

A sideways scroller. Run and jump through knitted worlds, collect wool and get home first. 1 to 8 players, computers can fill in.

**Worlds** (`world.ts`): Washing Line Street, the woods, the factory, the clouds, the caves, and the wardrobe, where the moth lives. Two, four or all six in an evening.
**Sides**: solo, Reds v greens, Girls v boys, Adults v kids (a side's score is the sum of its players' points), or all together for up to three stars a world.
**Points**: wool 10, golden button 100 (three in each world), beast 20, a hit on the moth 100, letting a friend out of a bubble 30, and 150 down to 30 for getting home.
**Presents** hold jumpers: antlers jump twice, robin glides, snowman throws, pudding thumps. A jumper also takes one knock for you.
**Bubbles**: fall, get knocked, or get left behind by the picture, and you float. Jump pops it. **Gentle** makes beasts only bump you.

## How it works
- `sim.ts` moves one jumper by one sixtieth of a second. The TV, a phone with no TV and the computer players' heads (`brain.ts`, which tries things out before doing them) all use it.
- Beasts, lifts and the moth are worked out from the clock, so nothing is sent while they move.
- **With a TV** the phone is a gamepad (`src/party/pad.ts`) and says only what changed. The TV works everybody out, and draws from the game itself (`here()`), so a press shows on the next picture. One camera follows the front.
- **With no TV** each phone runs its own jumper and says where it is when its player presses something, or once a second. The host plays on from there by the same rules, checks what is claimed (`act`), and sends everybody a small picture eight times a second (`live`).
- Messages to the relay with eight people playing, counted by `ONLY=eight,eight2 node test/woolly-e2e.mjs`: about 1,400 a minute with a TV, 2,100 without.

## Pictures and sound
- The game is painted in code (`art.ts`), once at the screen's size, then put down as it is. The start picture and menu tile are Leonardo art, turned round to run to the right, with the moth moved clear of the title.
- `compose.mjs` makes the four tunes.

A world is drawn from left to right in `world.ts`. After changing one, run `npm run gametest -- woolly`: computer players of all three levels have to get home in every world.
End to end: `npm run gamee2e -- woolly`.
