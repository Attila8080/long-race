# Gingerbread Getaway (`/getaway/`)

A quiz chase for up to 8 on the party layer (`src/party/`): everyone is a gingerbread runner, one player or the computer is the chaser.

- **The rush:** one minute, everyone at once on their own phone. 1,000 coins for each right answer. A chaser earns "sniffs" instead, which rub out a wrong answer later.
- **The run:** the chaser picks how tempting the offers are, each runner picks a start (2, 3 or 4 steps ahead of the chaser, 8 steps to home). Same question for everyone. Once the chaser has answered, or all the runners have, the rest have 8 seconds. Runners go all together (default) or one at a time; on their own, a runner can shout for help once.
- **The last dash:** those who got home answer in turn for two minutes, with a head start of up to 4. Then the chaser has two minutes. Every slip stops the clock, and everyone, caught runners included, votes on the answer to push the chaser back. If nobody got home, everybody runs, for less.

Files: `engine.ts` rules and computer players, `content.ts` questions, `tv.ts`, `phone.ts`, `scene.ts` everything painted, `sound.ts`.
Test: `npm run gametest -- getaway` and `npm run gamee2e -- getaway`.

Balance (computers playing computers): on Fair each side wins about half, on Gentle the runners nearly always do, on Fierce the chaser does.

Picture: `art/S9_getaway.webp` (start screen) and `tile.webp` (menu) are Attila's, made in Leonardo. Tunes: `W1_getaway_theme` (start, lobby, end), `W2_getaway_run` (the run) and `W3_getaway_dash` (the rush and the last dash) were composed in code by Claude. Effects are made in the browser, plus recordings listed in `audio/README.md`.

## Where the answers were checked

On 25 December 2026 these English Wikipedia pages were read against the questions they cover (roughly half of the 375): List of national capitals, List of animal names, List of circulating currencies, List of chemical elements, The Twelve Days of Christmas, The Nutcracker, Christmas cracker, A Christmas Carol, Trafalgar Square Christmas tree, Silent Night, Good King Wenceslas, The Snowman, Epiphany, Saint Nicholas, Myrrh, Stollen, Christmas Island, The Muppet Christmas Carol, Elf, Last Christmas, Merry Xmas Everybody, I Wish It Could Be Christmas Everyday, Fairytale of New York, Spice Girls, Solar System, Valentina Tereshkova, Human skeleton, Femur, Stapes, Atmosphere of Earth, Octopus, Seahorse, Platypus, Axolotl, Reindeer, Komodo dragon, Emperor penguin, Drey, Snowdon, Ben Nevis, Windermere, Great Lakes, Danube, Wives of Henry VIII, English monarchs, UK prime ministers, Great Fire of London, Trafalgar, Waterloo, Magna Carta, Titanic, Tutankhamun, Alexander Graham Bell, World Cup, Snooker, Darts, Tour de France, Rugby union, Birdie, Shakespearean characters, Dracula, Frankenstein, Wuthering Heights, Around the World in Eighty Days, Paddington Bear, James Bond films, Die Hard, The Sound of Music, Marzipan, Saffron, Vanilla, Borscht, Tzatziki, Wedding anniversary, NATO phonetic alphabet, Vatican City, Mary Poppins, It's a Wonderful Life, The Beatles, Paella, Goulash, Common ostrich, World War I, Berlin Wall, Sagrada Família, Mount Vesuvius, Hercule Poirot, Penicillin, Stonehenge.
The rest are sums and everyday general knowledge, such as how many legs a spider has, read through once more but not looked up. The headings in `content.ts` name pages for them.
