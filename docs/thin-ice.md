# Thin Ice: design notes (not built yet)

Party version of the "cross a bridge of truths and lies" quiz. Paused 25 Dec 2026: queued fifth, after Mistletoe Manor,
Champions, Lingo and Picture Slam. Working name and rules are Claude's proposal; Attila has not seen or approved them.

**The TV show, for reference** ([Wikipedia](https://en.wikipedia.org/wiki/Bridge_of_Lies_(game_show))): 32 stones, 22 truths and 10 lies,
all about one category. The team picks who crosses. A truth adds money, a lie halves it, three lies or time up and you're out. One panic
button per show banks the crosser's money. Final crossing: six sets of statements, one true in each; a wrong step puts you out.

**Our look:** a frozen lake at night. True floes hold, lies crack. Page `/thinice/`, on `src/party/`.

## Rules
- Sides as in Champions (girls v boys, adults v kids, pick, random, solo). Everyone crosses once; the smaller side sends people twice to even it up.
- The subject is shown, then the side (solo: the room) secretly votes for who crosses, from those still to go.
- The lake runs left to right on the TV: 4 lanes, 5 columns (short) or 7 (long), staggered, so each floe has up to 6 neighbours. Each column
  has 1 or 2 lies. All the truths must connect from shore to shore, so nobody is ever trapped.
- Floes next to the crosser show their words, with a letter on the TV that matches the button on the phone. Going sideways or back is
  allowed, to earn more. About 90 to 120 seconds of thinking time, stopped while others are calling.
- When a floe is picked, everyone else secretly calls "Holds" or "Cracks" (about 10 s, ends early once all are in). Right calls earn personal points.
- Truth: +100 to the pot. Lie: pot halved and a life lost. Third lie, or out of time: into the water, pot lost. Far shore: pot banked.
- Ask the shore, once per crossing: the crosser sees everyone's calls, by name, before stepping or backing away. Rivals may bluff, but it costs them points.
- Rescue sleigh, once per side: teammates (or the crosser if alone) bring the crosser back with half the pot.
- Last crossing: everybody at once. Six rows of three statements, one true. Those who made it across have two lives, the rest one.
  Rows are worth 100 to 600; a side scores a row if any of its people is still standing and right, so bigger sides get no head start.
- One side wins (banked pots plus final), and so does one star (personal points).

## To build
- `src/thinice/`: `content.ts` (about 32 subjects with 20 truths and 12 lies each, half of them easy; about 36 final sets), `engine.ts`, `tv.ts`,
  `phone.ts`, `sound.ts`, `scene.ts`, `style.css`, `main.ts`. Champions is the closest model: sides, votes, bots, asked-question memory, tests.
- Truth or lie must never leave the host before the step is revealed. Test this for every view, as `test/champions.ts` does.
- Menu wiring: `build.mjs` (page and 404 list), `src/main.ts`, `src/handoff.ts`, `src/tvlock.ts`, `src/quiz/phone.ts`, `src/quiz/watch.ts`, and the menu, links and switch tests.
- Sounds: ice creak, crack, splash, wind. Prompts for Attila: Leonardo start picture (16:9, dark quiet left third), Suno start, crossing and final tracks.
