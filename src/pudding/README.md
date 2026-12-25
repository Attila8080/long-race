# Pudding Bowl

Ten-pin bowling with a Christmas pudding and ten nutcrackers, for 1 to 8, free for all or in teams. Page `/pudding/`, on `src/party/`.

**A throw.** On the phone: slide the pudding across the lane, drag the target to point it, set the spin, then hold the button and let go as the power
meter climbs. The red line is at 80%: past it the pudding slips, jumps and veers off. Just short of it, it goes exactly where it was pointed; softer
throws wander a little. Spin that carries it into the side of the pack takes more down than a straight roll.

**Rails.** Chosen before the start: each player for themselves (on their phone), everyone, or nobody.

**Tricks.** Everyone starts with three to lay secretly on a rival's next go: a gust, black ice, and a sprout instead of a pudding. One a go at most.

**The bar.** Shut until someone types the password (`PASSWORD` in `engine.ts`) on their phone in the lobby; the TV never mentions it. Whoever typed it is served
everything, everyone else soft drinks, and the kids' side always soft drinks. Strong ones make the lane blur and sway and the meter run faster, and bring extra
tricks. A soft one sobers you by one and slows the meter for the next go. It wears off by one a go. One order a go.

**Scoring.** Ordinary ten-pin rules over 3, 5 or 10 frames. With uneven teams each pin counts for more on the smaller side, so a side's score is
always the sum of its players' points.

| File | What |
|---|---|
| `lane.ts` | the physics. Every screen works out the same roll from the same throw, so it uses only sums that are exact everywhere (no `Math.sin`) |
| `score.ts` | the scorecard |
| `engine.ts` | the rules, the computer players, and what each screen may see |
| `tv.ts`, `phone.ts`, `scene.ts`, `sound.ts` | what people see and hear. The tipsy blur is the lane painted small and stretched, which costs a TV less, not more |
| `compose.mjs` | writes the music |

Tests: `npm run gametest -- pudding`, `npm run gamee2e -- pudding`. For a quick look with computer players, open `/pudding/?tv&bots=4`.
