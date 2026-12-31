# Ticked Off!

A quiz against one giant stopwatch, Tock, who is always on the left of the TV. Up to 8 players, solo or in two sides, `/ticked/`.

**A round.** First "Dead on": a watch hides itself after a few seconds and everybody stops it on the given second. The nearest wins a
free five seconds. Then questions for as long as the clock lasts: 30, 45 or 60 seconds. The clock only runs while a question can be answered.

**Points.** Right is 100, and up to 100 more for being quick (all gone after eight seconds), and 25 more from three in a row. Wrong costs 50, or 100
with only two answers, so guessing doesn't pay. The last round is worth double. On uneven sides, everybody's points are scaled so that the sides are
fair. A side's score is always the sum of its players' points.

**The last ten seconds.** Tock turns red, and there are three ways to put time back:
- *Win it*: right answers add 5 seconds, then 3, 2 and 1 (`BACK`).
- *Wind it*: once a round everybody taps as fast as they can, for up to 6 seconds (`WIND`).
- *Buy it*: 5 seconds for 100 points, one each and three a round (`BUY`). If it reaches nought there are five seconds in which somebody can still pay.

More time helps whoever is behind, so whether to pay is part of the game.

**Fair to slow phones.** Each phone times itself, from its own buttons lighting up to the press, and sends that. The host accepts it within
limits (`LAG`, `GRACE`), so a slow connection costs nothing.

**Easier** (each player's own choice, on for everybody with Kids playing): two answers instead of four, half as fast to lose the speed points, no penalty.

- `engine.ts` the rules, `questions.ts` the questions (sums and puzzles are made up as it goes), `lines.ts` what Tock says
- `scene.ts` the watch and the clockworks, `tv.ts`, `phone.ts`, `sound.ts`
- `compose.mjs` writes the three tunes, `voices.mjs` records Tock (Gemini, computer voice)
- Pictures are Attila's (Leonardo): `art/I1_ticked` (start, menu), `art/I1_ticked_room`, `art/I1_ticked_red`. Without them the painted ones show
- Tests: `npm run gametest -- ticked`, `npm run gamee2e -- ticked`
