# Arcade Cabinet

A room of machines in the style of the great 80s arcade games, for 1 to 8. Page `/arcade/`, on `src/party/`. Every machine plays like a classic, but the names, characters, pictures,
levels and tunes are this project's own. Twenty are planned; the ones without rules yet stand under dust sheets.

**An evening.** Pick one machine or, once there are several, Arcade night. Places on each machine are worth tickets (10, 7, 5, 4, 3, 2, 1, 1), so machines that score in thousands count no more than others.
Each machine's best score is kept on the device that hosts. Three speeds.

**Crumbs!** Mice clear a kitchen floor of crumbs, and cheese makes a mouse brave enough to catch cats. Up to three people, everybody is a mouse and computers are the four cats. From four, everybody is a cat for
one of the two or three turns. Being caught costs three seconds. The floors are made up from a number: no dead ends, and the right half mirrors the left.

**Prickle Dash.** Hedgehogs hop over five lanes of road and five of canal to the garden gates, all at once. Each gate takes one hedgehog; when all five are taken everybody starts on a faster street. One button curls you up, and
the traffic rolls over you. Where the traffic and the boats are is worked out from the time and the street's number, so a snapshot holds only the hedgehogs and phones draw the traffic perfectly smoothly.

**Night Swarm.** Lantern boats on a lake send sparks up at moths, beetles and queens, which fly in, settle in rows and swoop. On the wing they are worth double. A queen can beam up somebody's lantern; whoever sparks her
gets 300 more and the owner comes back with two. Every third swarm is a parade that does no harm. The more boats, the more it takes to send the big ones home. Moths in their rows sway by the clock, so a snapshot has one letter for each.

**Lighthouse Lark.** Puffins climb six sloping floors to light the lamp while a gull rolls barrels down them. Clearing a barrel is worth 100, a new floor 50, the lamp 800; a bump drops you two floors. A boathook smashes barrels
for eight seconds. The ladders come from the seed.

**Pearl Diver.** Submarines through sea caves that drift by on one shared screen. They shoot by themselves; Charge held and let go sends a wave. A clam gives a pearl, which shoots, stops bubbles, and can be sent ahead and called
back; a second makes it bigger. Twice a go the old anglerfish blocks the way: only its lure and its open mouth can be hurt. The rock comes from the seed and the distance.

**Tin Wings.** Clockwork birds over a city of clocks, with one button to shoot left and one to shoot right. Parcels hold toys (fan, lightning, chicks); Swap changes between them, and a knock costs the one in use. A gold key joins two birds into one big one for twelve seconds, steered by both. The cuckoo clock comes twice and can only be hurt through its cuckoo, which pops out on one side at a time.

**Lettuce Alone.** Gardeners with pea shooters under a bed of lettuces. The caterpillar crosses, turns down at every lettuce and splits where it is hit; the part that was hit becomes a lettuce. A slug sours the lettuces it crosses, and a caterpillar that touches one dives. Ladybirds plant more, grasshoppers eat them. When no caterpillar is left a golden butterfly crosses, and whoever hits it shoots three peas at once for twelve seconds.

**Hop Till You Drop.** Frogs on a hill of blocks, a bigger one for more frogs. A block takes the colour of the last frog to land on it. A gong goes every nineteen seconds, five times, and pays 50 for each block held; then the hill is bare again. Coconuts bounce down, and an egg that reaches the bottom hatches into a snake that gives chase. A lily pad at the edge carries a frog back to the top, and a snake close behind falls off, worth 500. A snail washes colours away (catch it for 300) and a firefly freezes everything for four seconds.

**Mole Patrol.** Moles dig their own tunnels. Pump blows up the first beetle down the tunnel, four puffs to a pop, worth more the deeper it is; a mole that helped gets 100. A boulder with nothing under it wobbles, then falls on whoever is below, beetles (500, 1,000, 1,500) and moles alike. Beetles left alone walk through the earth as a pair of eyes, and newts breathe fire along a tunnel. An empty patch is followed by another.

**Coast Road.** Dogs in open cars on one road, in one picture on the TV; without a TV, each phone rides behind its own car. The road is made from the seed (`road`), slice by slice: how much it bends and how high it is. Cars go by themselves; a car close behind another gets a little pull, and whoever is 38 slices behind the leader is flown up to the others by balloon. Traffic bumps (once, then a moment's peace), close passes pay 50, ice creams pay 50 and fill the turbo. Five gates: the first through brings more time for everybody, and places pay 800, 600, 450 and so on. `show.ts` draws the slices from far to near, each with whatever stands on it, so that a hill hides what is behind it.

**Sheep Lift.** Flying tractors over a valley that goes round (`wrap`, `way`: always measure the short way). The TV shows all of it; without a TV, each phone keeps its own tractor in the middle, with arrows to sheep in trouble. A saucer picks a sheep, beams it up and carries it to the top; there the two become a woolly saucer that chases tractors. Shoot it first and the sheep falls: catching it pays 300, landing it 200. Everybody gets 50 a sheep at the end of each wave. Mowers drop thistles, pods burst into four. From three players up saucers come in squads and take two or three shots, or nobody would ever have a sheep to rescue.

**Cellar Dwellers.** A floor is made from the seed and its number (`cellar`): walls that stand two squares apart, so nowhere is ever cut off, and a locked larder. Burrows send out monsters until they are broken. Gnomes come in four trades by their place in the list (`TRADES`): axe, boots, hat and bow. Health runs down slowly, food puts it back; a gnome who is down gets up alone after seven seconds, or at once when touched (200 for the friend). The first through the trapdoor gives the others nine seconds. After 26 seconds on a floor a cold draught comes through the walls to hurry everybody up. Monsters follow `steps`, the distance from every square to the nearest gnome.

**Froth and Bother.** A pool is rows of ice three squares apart, the same left and right, made from the seed and its number (`pool`); ice can be jumped up through, and whoever falls out at the bottom comes in at the top. A bubble flies, then floats up and gathers near the top. A pest caught in one gets out again, crosser, unless somebody pops it. Popping takes everything within 74 of each other along: 250, 500, 1,000 and so on up to 4,000 (`POP`), with 100 for whoever caught it. Each pop throws up a treat. Holding Jump while landing on an empty bubble bounces.

**Daft Sports Day.** Five events (`EVENTS`), every lane at once. Speed comes from the time between a left and a right tap (`stride`), smoothed, with up to 16% more for an even beat; about four taps a second is full speed, and more than seven is slower again. Results are worth up to about 1,000 (`worth`), and places pay 500 down to 40. Its pad is `taps: true`: no stick, a thumb button on each side, and only presses are sent, which halves the messages: eight people running at once send about 2,300 a minute with a TV and 2,600 without, and next to nothing between events.

**Wild Goose Joust.** The sky goes round at the sides (`way` is the short way between two places). When two meet, more than 7 pixels higher wins (16 between players, who may unseat each other for 300); closer than that is a bump. A beaten crow leaves an egg worth 250 to 1,000, and 500 more in the air; after ten seconds it hatches a kind worse. Holding Flap beats the wings about five times a second, so nobody has to send a message for each beat. From the third wave the two bridges are gone and a pike watches the open water.

**Big Stompers.** A building (`House`) is rows of four blocks, four bits a row. `punch` takes the block the giant is on, or the next one the way it leans. With 60% gone (`FALLS`) the building shakes for 1.1 seconds and falls; everybody who worked on it gets 25 a block, whoever did most 300 more. A giant out of strength is tiny for 2.6 seconds and then big again. The show paints each building on its own canvas and only again when a block goes.

**Milk Round.** The street goes by at one pace (`speed`), a little quicker each of the three days, and riders move about on the screen, so nobody is left behind. `house` works out each house from the seed: two in three want milk. A bottle always comes down `LEAD` ahead of where it was thrown, which is where the arrow on the pavement is: 250 on the step, 350 in the middle of it, 100 for the window of a grey house. A step takes one bottle for every two players.

**Lost Your Marbles.** A hill is built out of legs, strips of square cells that may slope (`PLANS`), seen cornerwise: `put` in the look turns a place on the hill into one on the screen. Half of the hills come out the other way round. Flat cells have a kerb; with the pace on gentle they all do. Getting home is 500 and ten more for every second under thirty, and it starts again from the top, so nobody waits. Falling puts you back at the last corner. `way` is where the corners are, which is what the computer players steer by.

**Wall to Wall.** A ball belongs to whoever touched it last. Everybody has one ball that comes back to them when it is dropped (`home`), and the extra ones from a treat are gone for good. `wall` is rows of numbers, which is also what goes to the phones; the walls themselves are half drawings in `PLANS`, mirrored, and the more dogs there are, the more rows and the more stone. A ball may never fly nearly flat, or it would not come down.

**Cloudburst.** Umbrellas take a moment to get there (`FLY`), so aim ahead. A drop that bursts makes a splash that bursts others, all counted to the first umbrella (`root`): 25 more for each. At the end of a storm every house still dry pays everybody, so nobody gains from letting one get wet. There is more rain the more frogs there are (`crew`). A storm with every house wet ends there and then.

**Alone.** `?host&solo` or `?tv&solo` (src/party/host.ts, `solo` in the rules): one go of the picked machine, no lobby, a short explanation (shorter still the second time), then straight to the score, with no tickets. On a phone both ends of the link are inside the page (src/party/loop.ts), so nothing goes to the relay. Test: `npm run soloe2e`.

**Who works out what.** The host alone runs the machine, sixty steps a second, and on a TV it is stepped each time the picture is drawn. Phones send only changes of the stick (`src/party/pad.ts`). With no TV the
hosting phone sends a snapshot eight times a second, and each phone draws its own part of the floor about a sixth of a second late. Counted in a browser with eight phones, each turning about twice a second: about 980
messages a minute with a TV and 1,390 with phones only.

**Xbox controllers.** Paired to the TV, each is a player with no phone and no delay (`src/party/couch.ts`); paired to a phone, it works that phone's gamepad. Both need only the machine's `buttons`: A is the first, X the second, a button whose id is `left` or `right` is on that side, and `xbox` on a button says otherwise (`keysFor` in `src/party/pad.ts`). A game outside the arcade joins in with `pad` in its rules, and `padPick` for choosing a character. Tournaments are for phones. Tests: `npm run xboxe2e`, with pretended controllers.

| File | What |
|---|---|
| `list.ts` | the ten machines: names, colours, how to play |
| `machine.ts` | what a machine has to bring: `Rules` (no DOM) and `Show` |
| `games.ts`, `shows.ts` | the machines that are ready |
| `engine.ts` | lobby, tour, tickets, high scores, views |
| `room.ts`, `ui.ts`, `tv.ts`, `phone.ts`, `feed.ts`, `sound.ts` | everything round the machines |
| `crumbs/` | Crumbs!: `rules.ts`, `look.ts`, `show.ts` |
| `prickle/`, `swarm/`, `lark/`, `pearl/`, `wings/`, `lettuce/`, `hop/`, `moles/`, `coast/`, `sheep/`, `cellar/`, `froth/`, `sports/`, `goose/`, `stomp/`, `milk/`, `marbles/`, `bricks/`, `burst/` | the other machines, the same three |
| `compose.mjs` | writes the music |

**To add a machine:** write its `Rules` and `Show` in a folder of its own, add a line each to `games.ts` and `shows.ts`, and its three `how` lines to `list.ts`. For its place on the menu, one entry under `tiles` in `game.json` and a picture, `tiles/<id>.webp` (640x360, no lettering). Its tune goes in `compose.mjs` and the words for a phone in `DO` in `phone.ts`. The lobby, settings, dust sheet and tests follow by themselves; for pictures of it, `ONLY=others MACHINE=<id> npm run gamee2e -- arcade`.

A picture called `art/S1_arcade.webp` (and `_phone`) replaces the painted start screen. Tests: `npm run gametest -- arcade`, `npm run gamee2e -- arcade`. For a quick look open `/arcade/?tv&bots=8`.
