# Thin Ice

A party game for 2 to 8 in the spirit of the TV quiz where you cross a bridge of truths and lies. Page `/thinice/`, on `src/party/`.

**A crossing.** A subject is shown, such as "Animals that lay eggs", and the side votes in secret for who crosses. Each floe has something written
on it: if it's true of the subject the ice holds (+100 to the pot), if not it cracks (the pot halves and a life goes; the third is a bath and no pot).
At every step everyone else secretly calls "holds" or "cracks", for 20 points. Once a crossing, the crosser can ask the shore and see
everybody's calls before stepping. Once a game, a side can send its sleigh to bring the crosser home with half the pot (whistle for it yourself if
nobody is on your shore). Everyone crosses once, and the smaller side goes again to keep it even.

**The last crossing.** Everybody at once: six rows of three statements, one true. Those who got home dry have two lives, the rest one. Each
right answer pays, more in every row. One side wins, and so does one star.

**Scores add up.** A side's score is exactly what its people earned between them. When sides are uneven, calls and the last crossing pay more a head
on the smaller side (in 2 v 3, a call is 30 instead of 20), and it already crosses as often, so a bigger side has no head start.

| File | What |
|---|---|
| `content.ts` | 34 subjects (at least 20 true and 12 false each; `lv` 1 is easier) and 40 sets for the end |
| `lake.ts` | which floes touch, and where the thin ice goes: a way across is guaranteed, and nobody can be cut off |
| `engine.ts` | the rules, the computer players, and what each screen may see |
| `tv.ts`, `phone.ts`, `scene.ts`, `sound.ts` | what people see and hear |

**Art:** `art/S5_thinice` (start), `_shore` (between crossings) and `_last` (the end) are Attila's Leonardo pictures. The lake in play is drawn in code.

**Music:** `audio/U1_ice_theme`, `U2_ice_cross` and `U3_ice_last` were composed in code by Claude, and loop.

**Sounds:** `U4_creak` to `U7_steps` are Creative Commons 0 recordings from freesound.org, trimmed and levelled from the previews: creak 838106,
crack 342546, splash 470164, steps 732880. The wind, bells and crowd are the ones already in `audio/`.

Tests: `npm run gametest -- thinice`, `npm run gamee2e -- thinice`. For a quick look with computer players, open `/thinice/?tv&bots=6`.
