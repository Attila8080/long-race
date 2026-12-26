# Wrap Stars (`/wrap/`)

A rhythm game for 1 to 8 (computer players count), in the spirit of the old call-and-answer rap games, with our own name, rappers, words, looks and rules.
A paper rapper says a line in time with the music, each word on one of four pads, and everybody taps it back on their phone.

| Round | Rapper | The twist |
|---|---|---|
| Knit It Back | Nana Needles | Copy it |
| Pass the Mic | Captain Cracker | Everyone owns one sound, and it moves on each line |
| Scratch | DJ Drift | The phone is a record: swipe the way the arrow points |
| Lights Out | The Sprout Sisters | The notes vanish; tap from memory |
| Backwards | Rewind Reindeer | Last word first. The strip helps for three lines |
| Freestyle | Big Red | Copy one, make up the next. Double points |

- **Difficulty.** Easy is slower, a tap a beat at most, with looser timing. Medium is the songs as they were mixed. Hard is faster and stricter, and from the fourth line the strip stops showing which pad is next. Insane is faster still, hides the pads from the second line, and moves the four pads about before every line. It is locked until a person has finished all six rounds on Hard; then it stays open on that screen, and on any screen those people's phones join. The numbers are `HOW` in `rounds.ts`.
- **Points.** Each line is worth up to 1,000. On Medium, within 60 ms of the beat is great and within 125 ms good, and a stray tap costs half a note. A line with nothing wrong folds into a paper bird for 200. "Any pad", chosen on a player's own phone, only judges the timing and earns four fifths.
- **Fair timing.** People hear a TV late, and every phone's clock is a little out. So a game starts with a sound check: everyone taps along with sixteen claps, and each player is judged by their own delay from then on. The delay follows them a little after each line, so it comes right even for someone who missed the check. It is kept while people stay for another game. Nothing waits for the network: taps carry the time they were made.
- **The room.** The better everyone does, the more of a second layer of music comes in, and the wider the paper fan behind the rapper opens.
- **Sides** are scored like the other games': a side with fewer people gets more for each point.

`rounds.ts` has the words, pads and beats. `judge.ts` says what is in time. `engine.ts` has the rules. `deck.ts` keeps the song in step with the game's clock, whatever the TV's sound does. `scene.ts` has the folding: stages fold up and open out, cards open in pleats, notes unfold, things pop up like a card. It is all slanting and stretching of ready pictures, so a TV can keep up.

**Music.** Mixed by `mix.mjs` from the jingles and tunes of the project's other games, cut to the beat, moved to one key and one speed a round, with new drums, bass and vocoder-style robot voices saying the words. After a change to a round's words or beats run `node src/wrap/mix.mjs nana` (or `captain`, `drift`, `sprouts`, `rewind`, `red`, `check`, `theme`, `pads`); with no name it mixes everything. It needs an `ffmpeg` with rubberband and flite.

**Art.** All Attila's, from Leonardo: `S6_wrap` (start screen), `S6_wrap_stage` (lobby and scores), `C1_wrap_nana` to `C6_wrap_red` (the rappers, cut out and given a white paper edge) and the stages `C1_wrapstage_nana` to `C6_wrapstage_red`. A missing stage is painted by the code in the round's colour. `jaws` in `scene.ts` says which piece of each picture drops to make it talk.

Tests: `npm run gametest -- wrap`, `npm run gamee2e -- wrap` (`ONLY=team`, `real`, `alone` or `hard` for a part of it).
