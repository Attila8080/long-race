# Tournament Night (`/cup/`)

One evening made of the site's real games, for 2 to 12 people. Vote for a game, play it on its own page, come back with the points. Up to eight play each game; the rest are on the bench, and the bench is busy.

**Points.** 3, 5 or 7 games. Two for everybody you beat, one for a draw. One more for each person you beat who was above you. Three for topping the leader, or for staying on top as the leader.
Everybody has one star a night, which doubles a game. The last game counts double. Two for calling the winner. Whoever is last has three votes for the next game.
**Knockout.** 1, 2 or 3 lives. Alone: matches are drawn, and the loser of each loses a life. With teams: the lowest team in each game loses one. Everybody has one shield. Whoever is out keeps playing, and the best of them comes back when
an odd number is left; a team that is out joins the others.
**Teams.** None, two, three or four. A team's score is the sum of its people's points, and team-mates never take points from each other. Between games: *Swaps* (the losing team votes for somebody to grab, the winners vote for whom to guard),
*New teams* every game, or *Stay*.
**The bench.** Back a player and get half of what they get, warm up for up to three points, cheer on the TV, and go in for a team-mate once a game: both get the points. Somebody who arrives half way can take a computer's seat there and then.

## How it works
- `engine.ts` has the rules, with no DOM. The whole tournament is in its state, which the party layer saves while another page has the screen.
- `src/party/leg.ts` is one game of a tournament. The tournament writes a note (`xmas.leg`) and hands TV and phones over in the same room, the way "Switch game" does. The game's page reads it, seats everybody, starts by itself, and takes the result back.
- `src/party/bench.ts` is the bench on a phone. The games themselves know nothing about any of this.
- A game that is left before its end doesn't count, and the tournament votes again. A TV that reloads in the middle carries on.
- While "Kids playing" is on, games with a note such as "Too scary" are not offered, and the others start with their gentle choices.

## To add a game
One line in its `game.json`, a list because a game can have several in it:

    "cup": [{"set": {"teams": "solo", "rounds": 2}, "score": "pts", "mins": 5, "min": 2, "max": 8}]

`set`: its settings for a quick game, everyone for themselves. `score`: the number of each player that ranks them at the end (`all.right` is `player.all.right`). `mins`: about how long. `min`, `max`: players it suits. `name`: if not the game's own.
Not in yet: Xmas Quiz (not on the party layer), Hide Till Dawn (long), Ho Ho Hush! (everybody together) and Bauble Beats (judged by ear).

A picture called `art/S1_cup.webp` replaces the painted arena on the start screen. `compose.mjs` makes the two tunes.
Tests: `npm run gametest -- cup`, `npm run gamee2e -- cup`, and `ONLY=every` before the second for every game in turn.
