# Arcade Cabinet

A room of machines in the style of the great 80s arcade games, for 1 to 8. Page `/arcade/`, on `src/party/`. Every machine plays like a classic, but the names, characters, pictures,
levels and tunes are this project's own. Ten are planned; the ones without rules yet stand under dust sheets.

**An evening.** Pick one machine or, once there are several, Arcade night. Places on each machine are worth tickets (10, 7, 5, 4, 3, 2, 1, 1), so machines that score in thousands count no more than others.
Each machine's best score is kept on the device that hosts. Three speeds.

**Crumbs!** Mice clear a kitchen floor of crumbs, and cheese makes a mouse brave enough to catch cats. Up to three people, everybody is a mouse and computers are the four cats. From four, everybody is a cat for
one of the two or three turns. Being caught costs three seconds. The floors are made up from a number: no dead ends, and the right half mirrors the left.

**Who works out what.** The host alone runs the machine, sixty steps a second, and on a TV it is stepped each time the picture is drawn. Phones send only changes of the stick (`src/party/pad.ts`). With no TV the
hosting phone sends a snapshot eight times a second, and each phone draws its own part of the floor about a sixth of a second late. Counted in a browser with eight phones, each turning about twice a second: about 980
messages a minute with a TV and 1,390 with phones only.

| File | What |
|---|---|
| `list.ts` | the ten machines: names, colours, how to play |
| `machine.ts` | what a machine has to bring: `Rules` (no DOM) and `Show` |
| `games.ts`, `shows.ts` | the machines that are ready |
| `engine.ts` | lobby, tour, tickets, high scores, views |
| `room.ts`, `ui.ts`, `tv.ts`, `phone.ts`, `feed.ts`, `sound.ts` | everything round the machines |
| `crumbs/` | Crumbs!: `rules.ts`, `look.ts`, `show.ts` |
| `compose.mjs` | writes the music |

**To add a machine:** write its `Rules` and `Show` in a folder of its own, add a line each to `games.ts` and `shows.ts`, and its three `how` lines to `list.ts`. The lobby, settings, dust sheet and tests follow by themselves.

A picture called `art/S1_arcade.webp` (and `_phone`) replaces the painted start screen. Tests: `npm run gametest -- arcade`, `npm run gamee2e -- arcade`. For a quick look open `/arcade/?tv&bots=8`.
