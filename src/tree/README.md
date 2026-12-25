# Top of the Tree (`/tree/`)

Top ten lists for up to 8, in two teams or solo. "Top of the Tree" is a working title.

- `engine.ts` rules, `content.ts` the lists, `match.ts` how typed answers are matched, `tv.ts`, `phone.ts`, `scene.ts` pictures, `sound.ts`.
- **A climb:** a side secretly votes for its climber (alone, you choose from two lists). Everyone else secretly predicts how many they will get
  (spot on 20, one out 10). Five right scores 30, then 40, 55, 75, 100 and 150 for all ten. One slip is forgiven; a second loses the lot; stop any time from five.
- **Help, up to the fifth answer:** ask a teammate (three a side per game, 10 points to the helper if it is right), and one overrule per climb. Alone, one clue.
- **Poaching:** the others each get one go at an answer that was missed, 10 points.
- **The final:** one list, everyone in turn, 20 an answer. A miss puts you out; reaching five in a climb earns a spare life. 30 for those left standing.
- **Scores add up:** a side's score is exactly what its people earned. When sides are uneven, predicting, poaching and staying in pay more a head on the smaller side.
- Whether an answer is right is in the view as soon as the light sets off up the tree; screens must not show it before `land(hit)`.

## The lists

53 lists, checked on 25 December 2026 against the source each one names. The TV shows the source and date under the question.
These move, so check them again now and then: populations, box office, consoles, prime ministers, US presidents, football titles, Premier League
goals, stadiums, visitors, languages, airports, Tube stations, supermarkets, dogs, baby names, carols, streamed songs.
To add one, copy the layout at the top of `content.ts`; `npm run gametest -- tree` checks it.

## Pictures and music

`art/T1_tree` (start screen and phone), `T1_tree_square` (between lists) and `T1_tree_town` (behind the board) are Attila's Leonardo pictures.
`audio/T1_tree_theme`, `T2_tree_climb` and `T3_tree_final` were composed in code by Claude for this game, each 32 bars and looping without a join.
The crowd, bells, Santa and party horn are the Creative Commons 0 recordings Champions uses (`audio/README.md`).

Tests: `npm run gametest -- tree`, `npm run gamee2e -- tree`.
