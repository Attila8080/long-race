# Tinsel Town

A property-trading board game in the spirit of the classics, with our own town, prices, cards and look. Page `/tinsel/`.

- `town.ts`: the 32 squares, the six colours with their rents, and the crackers. **Change prices or add crackers here.**
- `engine.ts`: the rules, the computer players, and what each screen may see. `rent()`, `cap()` and `share()` need only the deeds, so phones and the TV work out the same sums.
- `tv.ts`, `phone.ts`, `scene.ts` (pictures), `places.ts` (which painting belongs to which square), `sound.ts`, `compose.mjs` (the music: `node src/tinsel/compose.mjs`).

How it plays: throw, then buy the street, or pass and everybody bids once in secret (level bids go to whoever has less). Two streets of a colour allow a tree on each, all three allow up to
three trees and a star. Trades go through at any time except during the bidding. Coins, bids, offers and each player's secret wish (150 for every street in that colour at the end) stay on the phones.
On a team, the side's streets count together, teammates pay each other no rent, and the smaller side starts with more a head. A side's total is exactly the sum of its people's.

How it ends: when the time is up there is one last round, then coins, deeds, trees (at what they cost) and wishes are counted. Going broke gets you 300 coins and no rent until Home; only in "To the end" is the
second time final. Twenty-minute games deal two deeds each at the start, forty-minute games one.

Art, by Attila in Leonardo: `S8_tinsel` (start screen, phone header, behind the lobby, and cut up for the streets) and `S8_tinsel_square` (the middle of the board).
A street quarter gets its own painting by adding `art/S8_tinsel_g0.webp` to `g5` (Dinner, Woolly, Spice, Carol, Reindeer, Starlight), and the other squares by `_stop`, `_fire` and `_snow`, each with a smaller `_phone` copy.
Everything that stands still on the TV is painted once into one picture and only the parts that change are painted again: keep it that way, it is what keeps the TV light.
Music: `R1_tinsel_theme`, `R2_tinsel_play`, `R3_tinsel_final`. Tests: `npm run gametest -- tinsel`, `npm run gamee2e -- tinsel`.
