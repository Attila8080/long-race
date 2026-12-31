# Hide Till Dawn

A game of hide and seek for 1 to 8 people, on its own page `/dawn/`, on `src/party/`. The idea is from the show Hunted; the name, town, rules and looks are our own.
Some hide in a snowy town, some hunt them, and whoever is found joins the hunt. Computers fill the town up to four.

**A night** is seven hours, 11 PM to dawn, and nobody waits for a turn. In each hour:

1. **Choose.** Everybody at once, in secret, on their own phone. Hiding: one road on foot (or stay), then one of four hiding places there. Hunting: up to two roads by van.
2. **Go.** The vans drive on the TV, and the town talks: a camera on a road, footprints, somebody seen, money gone.
3. **Search**, 15 seconds. A hunter drags a torch round the room and opens one door (two while hunting alone). Somebody hiding holds a thumb down to hold their breath: about seven
   seconds of air. Breathe with the light on you and the hunters see it.
4. **After.** Whoever was found drops their money and hunts from the next hour.

**Getting out.** Three places might be the way out. From 2 AM those hiding are told which. Anybody found takes that secret to the hunters. Be there in the last hour, or just last until dawn.

**Small temptations.** A money bag marks the hiding place the hunters look in first. Once a night each person hiding can ring in a lie, and the TV shows it like any other sighting.
At dawn the TV draws everybody's route and tells them what they missed.

**Fair turns.** One person hunts first, or two from six players, and it goes round. Hunting first and hiding first pay about the same over many nights (`SHOW=1` prints it).

**What is secret.** `viewFor` in `engine.ts` never sends where anybody is hiding, which way out is open, how much breath is left or who rang in a lie, and `test/dawn.ts` checks. A phone
that is hiding never buzzes or makes a sound. The computer players use only the clues on the TV and their own seat.

**Pictures.** The start screen (`S1_dawn`), the snow under the town (`S1_dawn_map`), the six indoor rooms (`S1_dawn_hotel`, `_church`, `_school`,
`_cinema`, `_hospital`, `_toys`) are Attila's, from Leonardo. Everything else is painted in code (`scene.ts`), and a picture put in `art/` as `S1_dawn_<place>` takes over that place (the ids are in `town.ts`). Buildings, roads and hiding places are drawn on top.

| File | What |
|---|---|
| `town.ts` | the places, roads and hiding places |
| `engine.ts`, `brain.ts` | the rules, scoring and what each screen may see; the computer players |
| `info.ts`, `scene.ts`, `sound.ts` | the words, the pictures, the sounds |
| `tv.ts`, `phone.ts` | the screens |
| `compose.mjs` | writes the three tunes |

Tests: `npm run gametest -- dawn` (add `SHOW=1` for the balance table) and `npm run gamee2e -- dawn`.
