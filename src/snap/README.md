# Snap Crackers

A picture quiz for 1 to 8, solo or in two sides, on its own page `/snap/`. Pictures come up on the TV and everyone names them on their own
phone, all at once. The game's own name, rounds and look; it uses nobody's likeness.

| Round | What happens | Points |
|---|---|---|
| Say cheese | four pictures, then five | 50 each, 100 for the full set |
| Quick snaps | one at a time | 50 each, 100 for four in a row |
| Pick a cracker | choose a theme, six pictures of your own | 100 each, 200 for the set; others take what you miss |
| On ice | a picture that slowly thaws | 100 down to 20 |
| The Twelve Pics of Christmas | twelve pictures, two clues | 100 each; 200, 400 or 1000 more for 8, 10 or 12 |

In teams everyone who names a picture scores for their side, and in the final each picture goes to the first side to name it. A side's bonus is shared
out between its people, so its score is exactly what they earned. When sides are uneven, pictures pay more a head on the smaller side.

- **Phones.** The host can put the pictures on phones as well. That is switched on by itself when a phone hosts. "Give me choices" is for little ones.
- **Rules** are in `engine.ts`. Answers leave the host only through `viewFor()`.
- **Pictures** are in `public/pics/`, listed in `pics.ts`, which says how to add one. Photos are Creative Commons BY from Open Images and Flickr, credited in
  `credits.json` and on `public/credits.html`. Emoji art is Microsoft's Fluent Emoji (MIT), flags are flag-icons (MIT), country shapes are world-atlas (ISC).
- **Art.** `art/S4_snap` is one of Attila's Leonardo pictures. Without it `paintScene()` in `art.ts` draws one. `tile.webp` is the menu picture.
- **Music.** `K1_snap_theme`, `K2_snap_play` and `K3_snap_final` in `audio/` are original tunes made by `compose.py` (needs numpy; turn its raw output into AAC with
  ffmpeg: `-f s16le -ar 44100 -ac 2`).
- **Effects** are CC0 recordings from freesound.org: `L1_shutter` 538142, `L2_popper` 26349, `L3_ice` 262635, `L4_rip` 102422. The crowd and bells are Champions'.
- **Tests.** `test/snap.ts` runs with `npm test`; `npm run gamee2e -- snap` plays whole games in a browser.
