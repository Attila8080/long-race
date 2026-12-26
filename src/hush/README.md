# Ho Ho Hush!

One team of 1 to 8 helps Santa round one, two or three houses on Christmas Eve. Page `/hush/`, on `src/party/`. Nobody plays against anybody: each round
wins the team up to three stars, and everyone has up to 100 points a round of their own, with a medal each at the end.

**Seven rounds a house** (`ROUNDS` in `engine.ts`):

| Round | On the phone | Stars |
|---|---|---|
| Fly the sleigh | Every player is a reindeer: slide up and down | clearing steeples and storms, and catching lost presents |
| Cross the roof | Tilt to balance, tap to step while steady | how many get across, and how few slip |
| The Elf on the Shelf | Three questions | one for each that half the team gets right |
| Whose is it? / Fix the tree lights | Everyone has different clues, and they only make sense together | all four right, and quickly: a bar burns down past a star, and after that the most is two |
| Tiptoe to the tree | Hold to creep, let go when the sleeper stirs | presents placed |
| Shush! | One phone holds what the child wants; now and then all hold together | asleep, and how soon |
| Up the chimney | Tap the side with the brick; get ahead and you haul the others | everyone up, and how soon |

**Noise.** Bumps, slips, wrong answers and being caught fill the noise meter, and a noisy house makes the child harder to settle. Each house is a level harder.

**Grades.** Everybody scores up to 100 a round for their own play, how well and how fast, and that is their grade, `E-` to `S+` (`GRADES` in `src/party/grade.ts`). The grade for
the night is the average of the rounds they played themselves, so whoever takes over a computer's seat isn't marked on its work. `stamp.ts` slams it down, lettered in Bangers.

**Listening.** In the two quiet rounds the phones hear how noisy the real room is. Tiptoeing, a noise that goes on for about a second disturbs the sleeper; settling the child,
raised voices upset them, though talking doesn't. Each phone asks its owner first, and the round plays the same without. Only a loudness from 0 to 1 leaves `mic.ts`: no sound
is kept or sent. `ear.ts` learns how loud the room is with the TV on and counts what is well above that; the host takes the middle one of all the phones; the TV plays more quietly
while anyone is listening; and phones take no notice while they buzz, are tapped, or the TV is making a noise (`loudTv` in `sound.ts`). "Quiet rounds" in the settings turns it off.

**Icons.** Older TVs and phones lack the newer emoji (the green and yellow plugs, the skateboard), so the game has its own sheet of them. After adding one to `icons.ts`, run
`node src/hush/icons.mjs`; the rules test says if one is missing.

**Fair on a slow line.** What moves under a thumb is worked out on that phone (`phone.ts`): the balancing, and which brick is next. The flight, the wind, the
sleeper and the bricks come from a seed (`night.ts`), so every screen works out the same without being sent it. Letting go in time is judged by the phone's own clock.

**Tilting.** An iPhone asks its owner first, when they press Ready for the roof. If they refuse, or the phone can't tell, a slider appears instead; "Use my thumb" chooses it.

| File | What |
|---|---|
| `night.ts` | the flight, wind, sleeper and bricks, from a seed |
| `engine.ts` | the rules, the computer players, scoring, and what each screen may see |
| `puzzle.ts`, `questions.ts`, `wishes.ts` | clues made up on the spot, the elf's questions, what the child asks for |
| `ear.ts`, `mic.ts` | how loud the room is |
| `icons.ts`, `stamp.ts` | the icons, and the grades |
| `info.ts` | each round in words |
| `tv.ts`, `phone.ts`, `scene.ts`, `sound.ts` | what people see and hear |
| `compose.mjs` | writes the music |

The skies, living rooms and bedrooms are `art/S1_hush_sky1` to `3`, `_room1` to `3` and `_bed1` to `3`, one of each per house. A new room needs its tree's place in `TREE` in `scene.ts`.

Tests: `npm run gametest -- hush`, `npm run gamee2e -- hush`. For a quick look with computer players, open `/hush/?tv&bots=4`.
