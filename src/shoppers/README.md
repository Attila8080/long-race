# Window Shoppers

A game of guessing prices for up to eight people, at `/shoppers/`. The TV is the shop window and each phone is a private till. Inspired by the long-running pricing game shows, with its own name, look, games and music.

## How it plays

1. **Secret bids.** A prize appears and everyone bids on their phone. The closest bid that isn't over wins 100 points, second 50, third 25, and a spot-on bid earns more. If everybody is over, everybody bids again, lower than the lowest bid.
2. **The winner picks one of two games.** Everyone plays it at once and the winner of the bid scores double. The five games are Up the Ladder, Higher Lower, Line Them Up, Snowball Drop and Fill the Stocking.
3. **The big wheel**, after two, three or five rounds. One spin or two, as near £1 as you can. The best spin earns a secret tip: the price of one thing in the final.
4. **The grand windows.** Three prizes, one price for the lot. Bid on the first window, or pass and take the second without seeing it.

Prices count in whole pounds, so £89.99 counts as £90. Sides (girls v boys, adults v kids, picked or random) score everything their players earn. When sides are uneven, every prize pays more a head on the smaller side, so a big side has no head start. Team-mates can see each other's bids. In the lobby, anyone can choose "Give me choices" to tap one of four prices instead of typing.

## The prices

There are 1,000 prizes, each with its own photo. They are in `stock.ts`, and the grand windows are at the end of `items.ts`. Every item names a source from `SOURCES` in `items.ts`, which holds the shop or list, the date and the web address, and the TV shows it with the answer. They are real UK prices, but they were true on the day they were read and will drift. The two Office for National Statistics sources (Crown copyright, Open Government Licence) are the middle price of everything its shoppers found that month, so they are the usual price and not one shop's.

To add one, copy a line: `name|description|emoji|price in pence|source|photo`. Things under £10 can go in `SMALL_LIST`, where they are guessed to the penny. `THINGS_LIST` starts at £8. Prizes for Higher, Lower are picked from those between £100 and £1,000. The rules test checks the lists.

## The photos

`public/pics/<photo>.jpg` is a square of 480 pixels, about 35 KB. Phones and the TV load only the ones in the round being played, and show the emoji if one can't load. The photos come from Flickr by way of Google's Open Images, all Creative Commons Attribution 2.0. They show the kind of thing, not always the exact make. Who took each one is in `credits.json` and on the public page `/shoppers/credits.html`. A new photo needs a line in both, or the rules test fails.

## Picture and sound

- `art/S7_shoppers.webp` is Attila's Leonardo picture, cropped, with stray marks painted out of the bicycle's tag and the glass. `tile.webp` is cut from it.
- `audio/W1_shop_theme`, `W2_shop_play` and `W3_shop_final` were composed in code for this game by Claude. `node src/shoppers/compose.mjs` writes them again.
- Tills, bells and the wheel are made in `sound.ts`. The cheers, sleigh bells and snowball are the Creative Commons 0 recordings listed in `audio/README.md`.

## Files and tests

`engine.ts` holds the rules and computer players, `tv.ts` and `scene.ts` draw the TV, `phone.ts` and `style.css` make the phone screens.

- `npm run gametest -- shoppers` plays whole games between computer players and checks the rules.
- `npm run gamee2e -- shoppers` plays full games in a browser with a TV and several phones. Pictures land in `test/shots/ws-*.png`.
