# Bauble Beats (`/beats/`)

A beat making game for 1 to 8 (computer players count), solo or in teams, with a TV or on phones alone. Nobody has to tap in time: players switch lights on and off on strings of 16, and each light plays a sound when its turn comes round.

| Round | What happens | Points |
|---|---|---|
| Sound Lab | Record a silly noise, or pick a toy one, and twist it. It is your own drum for the whole game | Votes for the best noise |
| By Ear | A beat plays with its lights hidden. Rebuild it by listening | Every right light, less any wrong one |
| The Band | Everyone plays one instrument at once. The crowd shouts six wishes, such as "Everybody on light number one!" | Each wish met in time, a bonus if everybody meets it, and votes for the star |
| Beat Battle | Build a beat in secret, then the TV plays them all without names | Half from the crowd (the game's own marks), half from the room |

- **Getting harder.** Three, four or six rounds. Hidden beats grow and wishes get harder as a game goes on. On Easy a string has 8 lights and the band has longer for each wish.
- **The crowd's marks.** `groove()` in `music.ts` looks for what makes a beat work (a Boom on one, a Snap on the clap, a steady Tick, gaps, your own sound) and says which it liked and what it wanted. A wall of lights marks low.
- **It always fits.** Every instrument plays notes of the song's own chords, so any lights sound right together.
- **Grades** are the shared `E-` to `S+`. A side with fewer people gets more for each point.
- **At the end** the TV plays one song made of everybody's beats.

**Recordings are private.** A recording goes from the phone to the TV through the relay as one short message and is kept only in the memory of the page. It is never in the saved game, never in storage and never uploaded anywhere, and it goes when a new game starts. A TV that is reloaded asks the phones for their sounds again. A phone with no microphone, or one that says no, picks a toy sound. There is a setting for toy sounds only. `test/beats.ts` checks that no recording gets into the saved game.

`music.ts` has the styles, instruments, hidden beats and wishes. `engine.ts` has the rules. `songs.ts` says what plays when. `mixer.ts` plays it, in step with the game's clock (`Clock` from Wrap Stars). `voice.ts` records, twists and packs a sound. `scene.ts` paints the places.

**Sounds.** `kit.mjs` cuts, tunes and levels the recordings into one file, `audio/N5_beats_kit.m4a`, writes `kit.ts`, and mixes the lobby tune `audio/N6_beats_theme.m4a`. The recordings are all CC0 (public domain), from the npm packages `supersonic-scsynth-samples` (Sonic Pi's samples) and `@minicut/music-samples-1` and `-2` (VSCO 2 Community Edition). To build them again, unpack the three and run
`SONIC=<folder> VSCO1=<folder> VSCO2=<folder> node src/beats/kit.mjs`

**Art.** The places are painted by the code until pictures come: `S3_beats` (start), `S3_beats_lab`, `S3_beats_band`, `S3_beats_stage`, in `art/` as WebP.

Tests: `npm run gametest -- beats`, `npm run gamee2e -- beats` (`ONLY=team`, `real`, `alone` or `eight` for a part of it).
