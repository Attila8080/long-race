# Mince Words: plan (work paused 2026-12-25, nothing built yet)

A Christmas word-guessing game in the spirit of the TV show Lingo, with our own name and look because the site is public.
Page `/mince/`, code in `src/mince/`, on the party layer (`src/party/`), modelled on `src/champions/`. Queued after Mistletoe Manor and Champions.

## The show it borrows from (ITV version, Wikipedia, checked 2026-12-25)
Two teams, first letter given, five guesses, partners alternate. Out of guesses or time: the other team gets a bonus letter and a steal.
Four-letter words, then five-letter words, each part ending in a long "puzzleword" with a clue whose letters appear one by one
(worth less as they do). The final is 90 seconds for a 4, a 5 and a 6-letter word, then an optional all-or-nothing 7-letter word.

## Our rules
- Sides as in Champions: girls v boys, adults v kids, pick, random, or solo. 2 to 8 players, computer players allowed. Points are mince pies.
- **Team words:** sides alternate; the trailing side starts each round. Teammates take turns to guess on their phones; the others can
  whisper an idea that only the guesser sees. Five goes, then the other side gets a bonus letter and one steal. A timeout uses up a go.
  A word that isn't in the dictionary, was tried already, or has the wrong first letter is handed back, not punished. 40/50/60 pies for 4/5/6 letters.
- **Solo words:** everyone solves the same word at once on their own phone. The TV shows only colours, never letters. Fewer guesses, more pies; speed never scores.
- **Puzzle word (all modes):** a clue and a long word, one letter every 3 seconds, 100 pies minus 10 per letter. Buzz to stop the clock and answer; wrong puts your side out.
- **The final (everyone, privately, same words):** four times the guess time to solve a 4, 5 and 6-letter word (30/40/50 pies), any number of guesses, passes allowed.
  Then a secret choice: stop, or risk the final's pies on a 7-letter word, double or nothing. The TV gives no hint who gambled until the reveal. A side scores its players' average.
- Personal tallies too: 10 per letter newly placed, 20 for solving. One side wins and so does one star.
- Settings: sides; length (short 2+2 words, normal 4+4, long 4+4+2 six-letter; solo 2+2, 3+3, 3+3+2); time per guess 20/30/45s. "Give me choices" for little ones.
- Secrets: the hidden word, whispers, other people's letters and the gamble never leave the host except through `viewFor()`; test for it.
- Computer players pick from common words that fit the marks on show, and never look at the hidden word.

## Look and sound
A Christmas bakery: cranberry, pastry cream, holly green, gold; Lilita One lettering. Letters are biscuits. Right place = green square with holly,
wrong place = gold round, absent = dark, so shape carries the meaning as well as colour. Slots: `S3_mince`, `V6_mince_theme`, `V7_mince_play`, `V8_mince_final`; must work without them.

## Word lists
`docs/mince-wordlist.cjs` counts what the npm package `wordlist-english` (SCOWL; ship its copyright notice) offers with British spellings.
Accept guesses up to level 70, computer players use up to level 35, hidden words are hand-picked everyday ones, spelled the same in the UK and US where possible.
On-screen phone keyboard with keys coloured by what is known; players type the whole word, with known letters ghosted in the slots.

## Still to do
Everything: word lists, about 50 puzzle words with clues, engine, TV, phone, start screen, sounds, menu entry (the same places Champions touched), tests, Leonardo and Suno prompts.
