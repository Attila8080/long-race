# Over the Moon (`/moon/`)

A number quiz for 2 to 8, solo or on two sides, in the spirit of the TV show with the endless money ladder, with our own name, presenters, questions, looks and rules.

1. **The dash.** Thirty seconds of quick questions, everybody at once on their phones. Everyone starts with 10 lives, and each right answer is two more. A side gets its people's average, so numbers are no advantage.
2. **The climb.** Every answer is a number from 1 to 60, and a guess is how many rungs to climb. Each rung short of the answer costs a life. Over the answer is a fall.
3. **Lamps.** Every tenth rung is worth more than the last, for ever. Step off at any time with the last lamp passed. A spot-on guess makes that lamp safe even after a fall, and wins five lives.
4. **Extra life.** Anyone with under 1,000 points, counting the lamp they have reached, has one fall in each climb caught: back to the same rung, with at least five lives. A gold +1 beside the lives shows who has it.
5. **Panda-monium.** After the second question of each climb Panda puts on a panda suit and throws bamboo, snowballs and stotties about. Everybody counts one of the three. Spot on is five lives and 150 points, one out three lives and 50, two out one life.
6. **The last climb** counts double.

- **Cass, Panda and Logi** say something at every turn, give a clue when the time is running down (made from the answer, always true), and each hides a present on the ladder. Cass's Telescope says if the answer is higher than your number; Panda's Ten names ten numbers it is among; Logi's Go is a second guess that never goes too high.
- **Sides** share a ladder. Everyone sends in a number, and the caller, a different person each question, decides. What the ladder earns is shared to the last point, so a side's score is what its people have.
- **Off the ladder** you keep guessing: the nearest guess earns 50, or 150 spot on, so nobody sits out.
- **Grades**, `E-` to `S+`, go by points for the length of the game, so a higher score never gets a worse letter.

`questions.ts` has the questions (level, question, answer, and a line to show with it) and the dash. `hosts.ts` has every spoken line; put new ones at the end, because the recordings are numbered, then run `node src/moon/voices.mjs`, which records whatever is missing. `kit.py` makes the ladder, presents, clock, lanterns and clouds in Blender (`pip install bpy`), and the game draws in code whatever picture is missing. `figures.py` makes the presenters: change one there, run it, and the pictures in `art/` are replaced. `engine.ts` has the rules, `scene.ts` the ladders and sky, `compose.mjs` the music.

Tests: `npm run gametest -- moon` and `npm run gamee2e -- moon`.
