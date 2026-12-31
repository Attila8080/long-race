# The Long Race

**Quiz Race (the default, Dec 2026):** up to 8 players race sleighs to the North Pole on the TV. Every round,
everyone answers on their own phone at the same time: Quiz, Closest Guess, In Order, Crowd Pleaser and Lucky Presents.
Built to be fair from 17 to 80: speed never scores, each player picks their own answer time (20, 30 or 45 seconds),
questions take turns between "then", "now" and timeless, last place gets a +1 tailwind, the final round is double
points, and the TV reads every question aloud. Code in `src/quiz/` (rules in `engine.ts`, questions in `content.ts`).
Add computer players from the TV lobby, or open the TV with `?bots=3`.

**Mistletoe Manor (a whodunnit, its own page `/mystery/`):** the classic who, what with and where deduction game for up
to 8, with our own house, cast and weapons. The TV is the board; each phone holds that player's secret cards, notebook and
moves. Computer detectives play from the same view a phone gets. Rules in `src/mystery/engine.ts`, how the computers think in
`brain.ts`. Tests: `npm run mysterytest`, `npm run mysterye2e`.

**Champions (a team quiz, its own page `/champions/`):** girls v boys, adults v kids, picked or random teams, or solo. Each side
secretly votes for a champion, everyone else secretly bets on the head to head, the winner's side plays the board, and three
strikes let the others steal. Players also score for themselves, so one side and one star win. Rules in `src/champions/engine.ts`,
the boards in `content.ts` (our own top answers, not a real poll), and how typed answers are matched in `match.ts`. Its music goes in
`audio/` as `V3_champions_theme`, `V4_champions_duel` and `V5_champions_win`. The
players' characters (`src/party/cast.ts`, shared with the other games), the sleigh, presents and snowballs (`props.ts`) are painted in code. Tests: `npm run championstest`, `npm run championse2e`.

**Mince Words (a word-guessing game, its own page `/mince/`):** teams or solo, first letter given, five goes. Teammates take turns and
whisper ideas by phone, and five misses let the other side steal. Solo, everyone works on the same word at once and the TV shows only colours.
Each round ends with a clue and a long word to buzz in on; the final is private, with a secret double or nothing. Rules in
`src/mince/engine.ts`, the words and clues in `words.ts` (add your own there), marking in `mark.ts`, and the dictionary of allowed guesses in
`dict.ts` (open word lists, credited in the file). Art `S3_mince`; music `V6_mince_theme`, `V7_mince_play`, `V8_mince_final`.
Tests: `npm run mincetest`, `npm run mincee2e`.

**Round Robin (a wheel-and-letters game, its own page `/robin/`):** teams or solo. Spin a giant wreath, call letters, buy vowels, solve the phrase and
dodge the cat. Each round opens with a quick phrase to buzz in on. Whoever is waiting can lay an egg, one secret answer that pays more the earlier
it is laid. Slow rounds get dark and finish themselves. More about it, and how to add phrases, in `src/robin/README.md`.

**Tinsel Town (a property-trading board game, its own page `/tinsel/`):** solo or teams. Buy the streets of a snowy town, plant trees on them, bid in
secret and make deals by phone at any time. The town runs round the edge of the TV. It ends on the clock, and nobody is knocked out of a timed game.
Prices, streets and crackers are in `src/tinsel/town.ts`; more in `src/tinsel/README.md`.

**Buzz the Table (a drone race, its own page `/buzz/`):** tiny drones race through rings round a 3D dining room full of cartoon giants. Each phone shows
the view from its own drone and flies it with one thumb; the TV shows the race with one moving camera, the order and a map. An autopilot helps as much as
each pilot wants. How the room is made and changed is in `src/buzz/README.md`.

**Ho Ho Hush! (a Santa delivery game for one team, its own page `/hush/`):** everybody works together. Fly the sleigh, balance across the roof by tilting
the phone, get past the Elf on the Shelf, share clues, tiptoe to the tree, settle the child who wakes and climb back up the chimney, then on to the next
house. Stars for the team, points for each player. More in `src/hush/README.md`.

**Wrap Stars (a rap-along rhythm game, its own page `/wrap/`):** solo or teams. Six paper rappers rap over the project's own tunes and everyone taps along on their phone:
two rounds are shown first and tapped back, the other four are live. Every level starts slow and easy and climbs. A sound check first makes the timing fair wherever people sit.
How it works, and how to change the words or the music, is in `src/wrap/README.md`.

**Bauble Beats (a beat making game, its own page `/beats/`):** solo or teams. Record a silly sound, then build beats by switching lights on and off on your phone while the TV plays what
everybody makes together. No tapping in time. Recordings stay in the room and go when the game does. More in `src/beats/README.md`.

**Over the Moon (a number quiz up a ladder with no top, its own page `/moon/`):** solo or teams. Every answer is a number, and your guess is how many rungs you climb: too low
costs lives, too high and you fall. Step off when you like with the last lamp you passed. Cass, Panda and Logi present it, give clues, and are the bonuses; once a climb
Panda puts on a panda suit. More in `src/moon/README.md`.

**Cold Hearts (a game of hidden traitors, its own page `/cold/`):** a snowed-in castle, a pot of gold, and two or three guests with hearts of ice. By day everybody earns gold; at
night a Cold Heart creeps out and freezes somebody, and whoever shared their room knows the bed was empty; then the round table votes one guest out into the snow. The frozen
become snowmen who still listen and vote. Works from 2 people, with computers in the other chairs, up to 10 with none. More in `src/cold/README.md`.

**Fool's Gold (share it or snatch it, its own page `/gold/`):** everybody hangs two baubles and may lie about one. Two people open theirs, talk, and secretly share or snatch the pot while
the rest bet on them and whisper. Snatchers get coal. Works from 1 person with computers, or 2 without. More in `src/gold/README.md`.

**Woolly Jumpers (a sideways scroller, its own page `/woolly/`):** run and jump through up to six knitted worlds on the TV with your phone as the gamepad, or on phones alone.
Collect wool, bop socks and moths, and mind the giant moth in the wardrobe. Notes: [src/woolly/README.md](src/woolly/README.md).

**Full Pelt! (a race at top speed, its own page `/pelt/`):** loops, springs, cannons and rolling down hills, with a window for each player on the TV and your phone as the gamepad, or on phones alone.
Four zones, eight animals with a trick each, and the Baroness von Stole, who wants your fur. Notes: [src/pelt/README.md](src/pelt/README.md).

**Snow Mercy (target shooting, its own page `/mercy/`):** the range is on the TV and each phone is a snowball blaster. Six worlds (fairground, zombies, aliens, the Wild North, pirates, robots),
endless, reloading or counted snowballs, solo, in teams or all together. Works from 1 person. More in `src/mercy/README.md`.

**Last One Out (greed and fear in a dark house, its own page `/lastout/`):** solo or teams, 1 to 8 people. Each phone is a torch and the TV shows the room. Fill your pockets, get out before
the door slams, then frighten whoever is still inside. Five rooms and a vault. More in `src/lastout/README.md`.

**Hide Till Dawn (hide and seek in a snowy town, its own page `/dawn/`):** 1 to 8 people. Pick your hiding place in secret on your phone and hold your thumb down to hold your breath when a hunter's
torch stops on you. Whoever is found joins the hunt. More in `src/dawn/README.md`.

**Knock It Off! (a platform brawl, its own page `/knock/`):** solo or teams, 2 to 8. Ornaments fight along the shelves at night: every hit adds wobble, and the more you wobble the further you fly.
The phone is a gamepad. Eight fighters, four places. More in `src/knock/README.md`.

**Tournament Night (its own page `/cup/`):** 2 to 12 people. Votes for one of the real arcade or quiz games, sends everybody there and brings them back with points. Points or knockout, alone or in
teams, with swaps between games and a bench that always has something to do. A game joins with one `"cup"` line in its `game.json`. More in `src/cup/README.md`.

**Settings are the same everywhere:** big even boxes, a word or two each, the chosen one green with a light outline. `src/panel.ts` and `panel.css` make the boxes,
`src/tvui.ts` the TV's buttons and panels, `src/sheet.ts` the phone's, `src/soundprefs.ts` remembers sound, music and voices for every game at once. A party game gets all of it
free and only lists its own choices in `settings`; no panel may scroll on a TV. Test: `npm run settingse2e`.

**Quitting is the same everywhere too** (`src/quit.ts`): a Quit button beside Settings on every phone and on the TV, which always asks first. A player leaves alone (the others play on, and "Back to the
game" on the phone's front page leads back to the seat) or, after a second question, ends the game for everyone: to the lobby, or with a TV to its main menu. A party game gets it free. One that covers the
phone's screen during play needs a ☰ that shows the ordinary screen (`menu` in `src/party/pad.ts`), and the class `fullpad` on whatever does the covering. Test, for all the games: `npm run quite2e`.

**Kids playing** is one switch, on the games menu and in every set-up it changes. It is kept on the TV or hosting phone, and starts each lobby on that game's gentle and easy choices, which
its `game.json` lists under `kids` (see `games.mjs`). Everyone who joins gets the easier questions where a game has them, and can turn that off. Any choice can still be changed after. Games that no
choice makes right for children get a note on the menu instead. The code is `src/kids.ts`. Test: `npm run kidse2e`.

**`src/party/` is the reusable part:** rooms, joining, reconnecting, saving, settings, computer seats, hosting from a phone,
watching on a TV, and a separate private view for every phone. **No TV is needed:** when a phone hosts and no TV is watching, the TV's picture
appears at the top of every phone (`src/party/board.ts`) and the hosting phone makes the sounds. A `TvGame` can say which part of the stage
matters at each moment (`frame`); without that the whole stage is shown. For a game played in real time there is a gamepad
for the phone (`src/party/pad.ts`), a small public snapshot for everyone when there is no TV (`GameRules.live`, `TvGame.live`), and `TvGame.rate` for more pictures a second. A new game brings `GameRules`, a `TvGame` and a `PhoneGame`
(see `src/party/types.ts`), plus a `StartScene` for its start screen (`src/party/start.ts`) and a five-line `main.ts` like `src/mystery/main.ts`.

**Getting in and staying in** works the same in every game. A phone that lost its place gets its seat back by typing the same name, and a
latecomer can take over a computer player or an empty seat in the middle of a game (`src/seat.ts`; the player's key is changed throughout the
saved game, so a game must keep everything it knows about its players in its state). Names are typed once for all games, the front page offers
"Back to the game", and phones wait for a TV that is off (`src/handoff.ts`, `src/net/relay.ts`, `src/linknote.ts`). Test, for all the games: `npm run joine2e`.

**On a TV the older games run light** (`src/light.ts`: Xmas Quiz, Snakes & Ladders, The Long Race, 1000 to 1): small tunes unpacked one at a time, no echo, 30 pictures
a second, glows painted once, and a softer picture if the TV still can't keep up. Phones alone keep the full version. Add `&light=0` to a TV's address to compare.
Test: `npm run lighte2e`.

**The games menu** opens on groups (Action, Arcade, Quiz, Board, Puzzles, Tournament); picking one shows its games, which can wear any number of badges (Spooky, Xmas). Groups and badges are listed
in `src/menu/groups.json`, and each game picks its own in its `game.json`. On a TV every group fits without scrolling, and Back on the remote returns to the groups. A game can have several tiles, each opening its page
with one setting already chosen (`tiles` in its `game.json`): that is how every machine in the Arcade Cabinet is in Arcade by itself.

**Adding a game** takes one folder and no shared file: `src/<game>/` with `game.json` (its group, badges and place on the menu, name, icon and one line; the
fields are at the top of `games.mjs`), an optional `tile.webp` for its menu picture, `main.ts` and `style.css`. The build makes its page, puts it on
the Christmas Games menu and in Switch game, and `npm test` runs `test/<game>.ts`. `npm run gamee2e -- <game>` runs `test/<game>-e2e.mjs`.
Keep notes about a game in `src/<game>/README.md`.

**The original board game** below is still here: open the TV with `?game=board`.

**Dad's Snakes & Ladders (third game, its own page `/snakes/`):** classic 100-square snakes and ladders for up to
8 players, with phones as the dice. `?` squares ask everyone a question (the lander goes forward or back 3, everyone
else who is right earns a brain; 3 brains buy a joker), `★` squares give a joker, `!` squares are one of Dad's surprises.
Jokers change a throw: choose your number, two dice, nudge ±1, throw again, snake shield, swap places. Dad's 8-bit
head zooms in and talks (art/D*, audio/H*). Code in `src/snakes/`. Tests: `npm run snakestest`, `npm run snakese2e`.


A family board-game race around the world on Christmas Eve. The TV shows the board; everyone plays on
their own phone (no app, just the camera and Safari). Mixed-age teams fly brass sky-sleighs to their three
secret destination cities and home to the North Pole, with dice, route forks, event cards, storms to push
through, and a quick everyone-plays challenge between rounds. Each team has an AI companion that helps,
and sometimes goes its own way.

- **Play:** https://attila8080.github.io/long-race/ (after the one-time [SETUP.md](SETUP.md))
- **Stack:** TypeScript and Canvas 2D, built into one HTML file by esbuild, deployed to GitHub Pages.
  Phones talk to the TV through a small Cloudflare Worker relay. Build, deploy, relay and shell are adapted from Brinkline.

## Layout

| Path | What |
|---|---|
| `src/game/` | The game: board data pack (`board.ts`), words, cards and questions (`content.ts`), turn engine (`engine.ts`, no DOM, tested in Node) |
| `src/host/` | The TV: networking and saving (`main.ts`), drawing (`render.ts`), music, effects and voices (`audio.ts`) |
| `src/play/` | The phone controller |
| `server/` | The relay: Cloudflare Worker + Durable Objects (rooms, and the friends hub copied from Brinkline), plus a Node copy for tests |
| `art/`, `audio/` | Drop folders for the Leonardo and Suno assets, named by the asset plan's IDs |

## Develop

```
npm install
npm test            # type check, board and quiz games with bots, relay checks
npm run quize2e     # a TV, four phones and two computer players race a Short Quiz Race in headless Chromium
npm run relay       # local relay on ws://localhost:8787
npm run build       # dist/index.html, as published (made small)
npm run phonese2e   # every game with phones alone, a TV coming and going (add game names to run just those)
npm run e2e         # a TV and three phones in headless Chromium play a few rounds (screenshots in test/shots/)
npm run friendstest # three phones add each other, ask to join and invite into a race
```

Open `dist/index.html?relay=ws://localhost:8787` (served from any local web server) for the TV; the QR code then points phones at the same relay.
