# Knock It Off!

A platform brawl between ornaments, along the shelves of a house at night, for 2 to 8 (computers fill in). Page `/knock/`, on `src/party/`. The name, fighters, moves,
places, pictures and tunes are this project's own.

**The fight.** Every hit adds wobble, and the more you wobble the further the next one sends you. Over the edge of the picture costs a life. Last one on the shelf wins;
if time runs out it is whoever has most lives, and a tie is sudden death. Out of lives, you are a robin who drops snowballs. A tap of Hit is quick, holding it is a wallop, and
the stick aims it. Trick is different for everybody; with the stick up it is a leap home. Guard blocks, and rolls with the stick. "A helping hand" does the leap by itself and
softens knocks, for whoever wants it.

**Points.** One for each knock-off, and 5, 3 and 1 for the last three standing. In teams a side's score is what its people earned, the smaller side gets the missing lives, and
a win pays each head by `src/party/fair.ts`.

**Who works out what.** The host alone works out the fight (`world.ts`, sixty steps a second). On a TV it is stepped each time the picture is drawn and each time a button
arrives, so nothing waits for the host's clock. Phones send only changes of the gamepad (`src/party/pad.ts`, about ten messages a second while mashing). With no TV, the hosting phone sends everyone a
snapshot 14 times a second (`live` in `engine.ts`) and each phone draws it about a tenth of a second late, smoothly. The hosting phone sees it first, a small advantage.

| File | What |
|---|---|
| `cast.ts` | the eight fighters and what every move does: change the balance here |
| `arena.ts` | the four places and how their ground moves |
| `world.ts` | the fight; `brain.ts` the computers |
| `engine.ts` | lobby, rounds, points, views and snapshots |
| `look.ts`, `scene.ts` | fighters, rooms and ground, painted in code |
| `show.ts`, `tv.ts`, `phone.ts`, `sound.ts` | what people see and hear |
| `compose.mjs` | writes the music |

The rooms are Attila's Leonardo pictures, `art/S1_knock_<mantel|train|tree|scales>.webp`, 1920x1080, softened and dimmed a little so the fighters stand out. The mantelpiece picture is cropped so its fire burns right under the shelf in `arena.ts`. The painted room shows until the picture has loaded. The ground is always painted by the game, because it moves.

Tests: `npm run gametest -- knock`, `npm run gamee2e -- knock`. For a quick look open `/knock/?tv&bots=8`.
