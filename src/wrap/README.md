# Wrap Stars (`/wrap/`)

A rhythm game for 1 to 8 (computer players count), in the spirit of the old call-and-answer rap games, with our own name, rappers, words, looks and rules.
A paper rapper raps in time with the music, each word on one of four pads, and everybody taps along on their phone.

| Round | Rapper | The twist |
|---|---|---|
| Knit It Back | Nana Needles | Shown first: listen, then tap it back |
| Pass the Mic | Captain Cracker | Live. Everyone owns one sound, and it moves on every three lines |
| Scratch | DJ Drift | Live. The phone is a record: swipe the way the arrow points |
| Lights Out | The Sprout Sisters | Shown first, then tapped back in the dark |
| Backwards | Rewind Reindeer | Live. The strip runs from right to left |
| Freestyle | Big Red | Live. Two lines with him, then one of your own |

- **Live rounds.** Attila, after the first real play: only some rounds should be shown first, and most played live, once, and depend less on reactions. So a live round is twelve lines with no gap between them, and two lines are always on show: while one is played the next is already there, and nothing scrolls.
- **3, 2, 1.** Attila: show the demo, then count down from 3 before the real test. So a line that is shown is followed by "Ready? 3, 2, 1", said, drummed and shown, then the answer, then a moment to see how it went: four lines a round. A live round is counted in at the start and after the dance (`counts` in `rounds.ts`).
- **Getting harder.** Every level starts slow and easy, and climbs through the whole game; a higher level only climbs sooner and further. `depth` in `rounds.ts` says how hard a line is, and `HOW` how far each level goes. From it come the taps of a line (every other beat, then every beat, then every word, then double taps as well), the speed of the song, how tight the timing is, and what a tap is worth. Every round begins with a line or two that are a little easier. On Insane the pads also change places, but only between songs and in the dance break.
- **Insane** is locked until a person has finished all six rounds on Hard; then it stays open on that screen, and on any screen those people's phones join.
- **Points.** Near the beat is 5 and perfect is 10 on the easiest lines, up to 20 and 40 on the hardest, so a harder level has more to win. A line where every tap was perfect, with none to spare, counts double and folds a paper bird. A stray tap takes back what a near one earns, but a line never goes below nothing. Making it up scores any eight half beats of a line, but not the same pad three times running. "Any pad" on the phone makes only the timing count, and lines don't double. The points fly up from each player's doll in their own colour.
- **In words too.** The TV says "Perfect!", "Near miss" or "Miss" over each player's doll at every tap, and so does their phone.
- **Grades.** Everybody gets `E-` to `S+` after each round, and for the whole game at the end, drawn as in Ho Ho Hush! (`src/party/grade.ts` and `stamp.ts`). It is how well their lines went, near counting 0.7 of a perfect, whatever the level.
- **The same sounds.** The TV plays the very files the phones play, on every tap the rapper shows, over a quieter song, and four pads on the TV light up as they sound. While a line is being tapped back the phones have them to themselves.
- **Fair timing.** People hear a TV late, and every phone's clock is a little out. So a game starts with a sound check: everyone taps along with sixteen claps, and each player is judged by their own delay from then on. The delay follows them a little after each line, so it comes right even for someone who missed the check. It is kept while people stay for another game. Nothing waits for the network: taps carry the time they were made.
- **The room.** The better everyone does, the more of a second layer of music comes in, and the wider the paper fan behind the rapper opens.
- **Sides** are scored like the other games': a side with fewer people gets more for each point.

`rounds.ts` has the words, pads and beats. `judge.ts` says what is in time. `engine.ts` has the rules. `deck.ts` keeps the song in step with the game's clock, whatever the TV's sound does. `scene.ts` has the folding: stages fold up and open out, cards open in pleats, notes unfold, things pop up like a card. It is all slanting and stretching of ready pictures, so a TV can keep up.

**Music.** Mixed by `mix.mjs`. Each round is one signature tune of the project, cut up on the bar and kept in its own key and close to its own speed, over a new beat, with vocoder-style robot voices saying the words. `BARS` holds where the bars of Attila's Suno tracks really fall, measured. `PLANS` has three choices of tune and beat for each round, and `PICK` says which is in the game. After a change to a round's words, beats or pick run `node src/wrap/mix.mjs nana` (or `captain`, `drift`, `sprouts`, `rewind`, `red`, `check`, `theme`, `pads`); with no name it mixes everything. It needs an `ffmpeg` with rubberband and flite.

**Art.** All Attila's, from Leonardo: `S6_wrap` (start screen), `S6_wrap_stage` (lobby and scores), `C1_wrap_nana` to `C6_wrap_red` (the rappers, cut out and given a white paper edge) and the stages `C1_wrapstage_nana` to `C6_wrapstage_red`. A missing stage is painted by the code in the round's colour. `jaws` in `scene.ts` says which piece of each picture drops to make it talk.

Tests: `npm run gametest -- wrap`, `npm run gamee2e -- wrap` (`ONLY=team`, `real`, `alone` or `hard` for a part of it).
