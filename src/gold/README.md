# Fool's Gold (`/gold/`)

Two people, one pot of gold, one secret choice each: share it, or snatch it all. For 1 to 8 people; computers fill the table up to four, or nobody does (from two people). The spark is the end of the show Golden Balls. The name, the baubles, the rules around the choice, the words and the looks are our own.

**A pot.** The show has one share-or-steal at the very end, after everybody else has been sent home. Here it comes round every couple of minutes, nobody is ever out, and what you did last time follows you.

1. **Win the pick.** A quick test on the phones: a question, a sum, a grab, a memory, a search or a sorting, never the same kind twice running. The quickest right answer picks. Nobody picks twice in a row, and once there are only as many pots left as people who haven't picked, only they can win it, so everybody picks at least once. Anybody who can't win the pick plays for 50 gold, and so do both when only two are playing, who take turns at the table. If nobody gets it, whoever has picked least does. Settings: *Who picks* (Earn it or Take turns) and *Tests* (Easy or Normal).
1. **Hang.** Everybody gets two baubles: one the whole room sees, one only their own phone shows. They say what the hidden one holds, truly or not.
1. **Pick.** They pick a partner, going by the gold, the stories and everybody's record.
1. **Open.** The four baubles break on the TV and add up. Every lump of coal halves the pot. Lies are stamped.
1. **Talk.** Out loud, with three buttons for the record: Promise, Trust me, Warn. Everybody else calls what each of the two will do (50 for each one right) and may whisper one true or false tip into one ear.
1. **Choose.** In secret, and it can be changed until the clock stops. Once a game you may look at what the other has chosen so far. They are told.
1. **Show.** Both share: half each. One snatches: they take it all, and hang coal in the open next time. Both snatch: the gold stays on the table for the next pot.

**The last bauble** is for everybody at once. All share: split it. One snatcher takes it all. Two or more get nothing, and whoever shared splits it.

**How it differs from Cold Hearts.** Nobody has a secret role and nobody is voted out. Everybody can be good or bad, every time, and the whole room sees which.

**Fair timing.** Each phone times itself from the moment its own screen showed the test, so a slow connection costs nothing. The host believes it only within a second and a half.

**What is secret.** `viewFor` in `engine.ts` never sends a test's answer, a hidden bauble, a plan, a choice, a call or who whispered before it is shown, and `test/gold.ts` checks by changing them all. A choice nobody makes is Share.

**The computers** (`brain.ts`) have a nature each and judge others only by what everybody has seen: who shared, who snatched, who lied, who robbed *them*, and what is being said now. A plain promise means more than "Trust me", from them as well. The end screen says how that went for everybody. (The idea is from research on the show: "Malleable Lies", Management Science 2019, https://pubsonline.informs.org/doi/10.1287/mnsc.2018.3159.)

| File | What |
|---|---|
| `engine.ts`, `brain.ts` | the rules, the scoring and what each screen may see; the computer players |
| `race.ts` | the quick tests: the questions, the right answers and how computers do |
| `lines.ts` | what the computers and Madame Magpie say |
| `scene.ts`, `sound.ts`, `tv.ts`, `phone.ts` | the pictures, the sounds and the screens |
| `art.py` | makes the pictures as 3D models: `python src/gold/art.py` (Blender, several minutes). A picture of the same name in `art/` replaces any of them. The start screen, the stage, the menu tile and the magpie are already Attila's Leonardo pictures, so don't make `start`, `table` or the magpie again |
| `compose.mjs`, `voices.mjs` | write the three tunes; record Madame Magpie (a computer voice) |

Tests: `npm run gametest -- gold` (`SHOW=1` prints how the computers behave) and `npm run gamee2e -- gold`.
