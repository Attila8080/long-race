# Window Shoppers

A game of guessing prices for up to eight people, at `/shoppers/`. The TV is the shop window and each phone is a private till. Inspired by the long-running pricing game shows, with its own name, look, games and music.

## How it plays

1. **Secret bids.** A prize appears and everyone bids on their phone. The closest bid that isn't over wins 100 points, second 50, third 25, and a spot-on bid earns more. If everybody is over, everybody bids again, lower than the lowest bid.
2. **The winner picks one of two games.** Everyone plays it at once and the winner of the bid scores double. The five games are Up the Ladder, Higher Lower, Line Them Up, Snowball Drop and Fill the Stocking.
3. **The big wheel**, after two, three or five rounds. One spin or two, as near £1 as you can. The best spin earns a secret tip: the price of one thing in the final.
4. **The grand windows.** Three prizes, one price for the lot. Bid on the first window, or pass and take the second without seeing it.

Prices count in whole pounds, so £89.99 counts as £90. Sides (girls v boys, adults v kids, picked or random) score everything their players earn. When sides are uneven, every prize pays more a head on the smaller side, so a big side has no head start. Team-mates can see each other's bids. In the lobby, anyone can choose "Give me choices" to tap one of four prices instead of typing.

## The prices

They are in `items.ts`. Every item names a source from `SOURCES`, which holds the shop or list, the date and the web address, and the TV shows it with the answer. They are real UK prices, but they were true on the day they were read and will drift.

To add one, copy a line: `name|description|emoji|price in pence|source`. Prizes for Higher, Lower must cost between £100 and £1,000. The rules test checks the lists.

## Picture and sound

- `art/S7_shoppers.jpg` is Attila's Leonardo picture, cropped, with stray marks painted out of the bicycle's tag and the glass. `tile.jpg` is cut from it.
- `audio/W1_shop_theme`, `W2_shop_play` and `W3_shop_final` were composed in code for this game by Claude. `node src/shoppers/compose.mjs` writes them again.
- Tills, bells and the wheel are made in `sound.ts`. The cheers, sleigh bells and snowball are the Creative Commons 0 recordings listed in `audio/README.md`.

## Files and tests

`engine.ts` holds the rules and computer players, `tv.ts` and `scene.ts` draw the TV, `phone.ts` and `style.css` make the phone screens.

- `npm run gametest -- shoppers` plays whole games between computer players and checks the rules.
- `npm run gamee2e -- shoppers` plays full games in a browser with a TV and several phones. Pictures land in `test/shots/ws-*.png`.
