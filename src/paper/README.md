# Paper Chain (`/paper/`)

A quiz for 3 to 8 (computer players count) in the spirit of The Weakest Link, with our own name, host, look, lines and questions.
The players are a chain of paper dolls and the host is Madam Snip, a folded-paper goose with scissors.

- **The chain.** Links answer in turn against the clock, which stops while an answer is marked. Right answers in a row are worth 1, 2, 5, 9, 15, 24, 36, 50 m. A wrong one tears it. Before a question, the next link can bank. 50 m is the most a round can make.
- **Snip.** After each round the chain votes in secret. A tie goes to the round's strongest link. A short game snips two at a time while more than four are left.
- **The scraps** (snipped players) answer along privately, share one vote, and once a game race through five questions for the sticky tape that puts one of them back (solo with five or more players: when three are left; in sides: before the last round, one a side). They also back a finalist in secret.
- **Solo.** The last two play a double round, then five questions each, then sudden death. The winner keeps the whole chain. The screen remembers its longest.
- **Sides.** Each side has its own chain and a turn on the clock. The side that banks less snips one of its own. If a side tears its chain and more of the other side knew the answer than didn't, they pinch it. In the last stretch each right answer is worth 10 m, or a third of the gap if that is more, so nobody is out of it.
- Anyone can ask for easier questions on their own phone in the lobby.

`questions.ts` holds the questions (add your own, one a line) and borrows short ones from Xmas Quiz once a screen has used ours up. `lines.ts` is what Madam Snip says. `engine.ts` has the rules, amounts and timings.

Tests: `npm run gametest -- paper`, `npm run gamee2e -- paper` (`ONLY=solo` or `ONLY=team` for half of it).

**Art:** `art/S9_paper.webp` is Attila's Leonardo picture. The human hand holding the scissors was replaced with a paper wing, and a stray spike and some loose threads were painted out. `tile.webp` is the same picture. Without it the start screen paints its own. Everything else is drawn in `scene.ts`.
**Music:** `P1_paper_theme`, `P2_paper_play` and `P3_paper_final` were composed in code by Claude and loop.
**Sounds:** `P4_snip`, `P5_tear`, `P6_honk` and `P7_honks` are cut from freesound.org sounds 397609, 489968, 805297 and 740196, all Creative Commons 0. The cheers and "aww" are Champions'.
