# Last One Out

A game of greed and fear for 1 to 8 people, on its own page `/lastout/`, on `src/party/`. The idea is from the 2008 show Estate of Panic; the name, rooms, rules and looks are our own.
Everybody searches the same dark room at once. The longer you stay the more you carry, and the door slams without warning.

**A room.** Drag the torch on your phone, rest it on something and keep still to take it. Three treasures are the same for everybody: they glint on the TV, and the first to hold on
long enough has them. Leave when you like. Anyone still inside when the door slams loses what they found there. Of those who got out, whoever has the least loses half. Each person who
leaves makes the danger run faster, so the last one in has the least time. Someone who was trapped is warned by their phone in the next room.

**Nobody sits out.** Whoever has left can make up to three of the house's own noises, and is paid £40 for each person who runs within four seconds. Nobody knows which noises were real
until the room is over.

| Room | What is different |
|---|---|
| The Cellar | the torch's battery runs down while it is lit |
| The Nursery | when the music box stops, lift your thumb: the dolls look round, and keep some of your money if they see a light |
| The Pantry | money grows for as long as your hand is in the jar, until something bites. It hisses first |
| The Lift | the walls close in, and the door comes sooner, with everything anybody takes |
| The Gallery | private whispers, one in three a lie |

**The vault.** Bet nothing, half or everything on ten boxes, two of them traps. Each safe box pays half the bet; a trap takes all of it. After each box, stay in or walk away.

**What is secret.** Only the host knows when the door will slam (`c` and `slam` in `engine.ts`), what people carry, who made a noise, and where the traps are. `viewFor` never sends them,
and `test/lastout.ts` checks. The guests played by the computer use only what a person in the room could see and hear.

**Fair on a slow line.** What is hidden comes from a seed (`house.ts`), so a phone works out at once what its light has found and tells the host which thing it was; a message lost or
sent twice does no harm. Leaving is judged by the phone's own clock, up to half a second late.

**How frightening.** Scares in the settings: gentle (nobody is standing in the dark), spooky, or terrifying (one face a room may jump out of a phone).

**Pictures.** The house and its rooms are Attila's, from Leonardo: `S1_lastout` (start screen), `S1_lastout_hall`, `_cellar`, `_nursery`, `_pantry`, `_lift`, `_gallery` and `_vault` in
`art/`. `scene.ts` paints a simpler room if one is missing or still loading, and draws everything that moves on top. A new nursery picture needs new seats for the dolls (`DOLLS`).

| File | What |
|---|---|
| `house.ts` | what is hidden where, the dolls, the jars and the walls, from a seed |
| `engine.ts` | the rules, the computer guests, scoring, and what each screen may see |
| `info.ts`, `scene.ts`, `sound.ts` | the words, the pictures, the sounds |
| `tv.ts`, `phone.ts` | the screens |
| `compose.mjs` | writes the three tunes |

Tests: `npm run gametest -- lastout` (add `SHOW=1` for the balance table) and `npm run gamee2e -- lastout`.
