# Stocking Fillers (`/stocking/`)

A fill-in-the-blank party game for 3 to 8 (computer players count), in the spirit of Blankety Blank and Match Game, with our own name, look and lines.

- **The big chair.** Each player in turn picks a stocking blind and gets a line with a blank. Everyone fills it in secretly. Matching the chair pays both players 5 satsumas. In teams, a match from the other side pays only them ("pinched").
- **Chuckles.** One secret vote each after every line, worth 2 to whoever gets it playing solo. In sides they are only for glory, so nobody has a reason to hold back.
- **The daft round.** Nothing to match. Answers go up without names, everyone votes, 5 satsumas a vote.
- **The final.** The big board: what would most people say? 30, 20 or 10 for our top three, 5 for anything else. Then doubling up: secretly pick one person, and if you both say the same, you double your big board score.
- A side's score is exactly what its players earned. When sides are uneven, everything pays more a head on the smaller side.

`lines.ts` holds every line and its likely and daft answers: add your own there. The top answers are our own guesses, not a poll. `same.ts` decides whether two answers match and hands back rude words. `engine.ts` has the rules, scores and timings.

Tests: `npm run gametest -- stocking`, `npm run gamee2e -- stocking`.

**Art:** `art/S7_stocking.webp` is Attila's Leonardo picture, and `tile.webp` is cut from it. Without it the start screen paints its own fireplace.
**Music:** `N1_stocking_theme`, `N2_stocking_play` and `N3_stocking_final` were composed in code by Claude and loop without a join.
**Laughter:** `N4_laugh` and `N5_biglaugh` are cut from freesound.org sound 383207, Creative Commons 0. The cheers, party horn and "aww" are Champions'.
