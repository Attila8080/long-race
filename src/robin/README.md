# Round Robin

A wheel-and-letters game in the spirit of Wheel of Fortune, with our own name, look, wheel and phrases. Page `/robin/`.

- `puzzles.ts`: the phrases. **Add your own here**: a category heading ending in a colon, then one phrase a line. The tests check that they fit the board.
- `wheel.ts`: the slices of the wreath and how it turns. `engine.ts`: the rules, the computer players, and what each screen may see.
- `tv.ts`, `phone.ts`, `scene.ts` (pictures), `sound.ts`.
- Phones show the board and a wreath of their own, so it can be hosted from a phone with no TV.

How it scores: a slice's berries for each letter, plus 10 a round. Vowels cost 25. Solving banks the round's berries, 100 at least. A quick phrase is worth 100,
an egg 5 for each letter still hidden when it was laid. A feather saves one lost go, but not from the cat. In the final, a right answer wins 150, plus 50 for
each of the 4 letters not asked for, and more a head on the smaller side when sides are uneven. A side's score is exactly what its people earned. With four or more playing solo, a go is three good letters at most.

Art: `F1_robin` (start screen), `F2_wreath` and `F3_robinbird` (cut out of the same picture). Music: `F1_robin_theme`, `F2_robin_play`, `F3_robin_final`.
Tests: `npm run gametest -- robin`, `npm run gamee2e -- robin`.
