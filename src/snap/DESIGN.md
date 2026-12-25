# Where this stands (paused 2026-12-25, unfinished, does not build yet)

Attila paused this game while Mistletoe Manor and Champions are polished. This list is newer than anything below it.

- Written: engine.ts (rules), pics.ts and pics/ (473 pictures, credits in pics/credits.json), art.ts, scene.ts, words.ts, tv.ts, phone.ts, style.css, main.ts.
- None of it has been run or tested. engine.ts passed the typecheck; tv.ts, phone.ts and the rest have not been checked, because they import sound.ts, which is not written.
- In audio/: our own tunes K1_snap_theme, K2_snap_play, K3_snap_final (made by compose.py, raw output turned into AAC with ffmpeg), and CC0 freesound.org effects L1_shutter 538142, L2_popper 26349, L3_ice 262635, L4_rip 102422. Nobody has listened to them. Not yet listed in audio/README.md.

Still to do:
1. sound.ts: export TUNES ({theme: [...]} at least), tune(v), sounds(v, was, me), tick(left). Champions' src/champions/sound.ts is the model. Time it with landAt and bangAt in words.ts; the opening cracker goes off at 1400 ms.
2. credits.html: photos from credits.json, emoji art (Microsoft Fluent Emoji, MIT, (c) Microsoft), flags (flag-icons, MIT, (c) 2013 Panayiotis Lipiridis), country shapes (world-atlas, ISC, (c) Michael Bostock; Natural Earth). Say the photos were cropped and resized.
3. Wiring: build.mjs (page /snap/, copy pics/, 404 list, Titan One font), src/main.ts, src/handoff.ts, src/tvlock.ts, src/quiz/phone.ts, src/quiz/watch.ts, package.json, the READMEs, and the counts in the links, menu and switch tests. Mince Words' pull request, 35, shows every place.
4. Tests: test/snap.ts and test/snap-e2e.mjs, then look at screenshots of every screen.
5. Leonardo prompt for art/S4_snap, and Suno prompts.

# Snap Crackers (working title): design notes

Status, 25 Dec 2026: researched and designed, no code yet. Paused: it is fourth in the queue, after Mistletoe Manor, Champions and Lingo.
A picture quiz party game inspired by the format of a TV picture quiz. Own name, look, pictures and scoring; no use of the show's name or its host.

## The show's format, as checked
Source: https://ukgameshows.com/ukgs/Picture_Slam (that page notes no format changes between series).
1. Four pictures in 30s, then five in 35s: 50 each, 100 bonus for the full set.
2. One picture at a time for a minute: 50 each, 100 for four in a row; passing breaks the chain.
3. Six pictures in 45s from a chosen category, 100 each, 200 for the set; leftovers pass to the other team.
4. Head to head, one at a time: a wrong or slow answer hands over control.
5. Final: twelve pictures in 90s; targets at 8, 10 and 12; two clues, each giving initials.

## Our version (page /snap/, 1 to 8 players, on src/party/)
Pictures on the TV, answers typed privately on phones, everyone playing at once so nobody sits out.
- **Warm-up:** four pictures, then five.
- **Streak:** eight pictures, one at a time; four in a row earns a bonus.
- **Pick a board:** each side or solo player in turn chooses a theme of six. Everyone else answers in secret too, and takes whatever the chooser misses.
- **Frosted window:** each picture starts iced over and thaws; the sooner you name it, the more it is worth.
- **Super Cracker:** twelve pictures, 90 seconds, two clues each (initials), bonuses at 8, 10 and 12.
- A full set pulls a giant cracker on the TV: bang, bonus, confetti.
- Sides: solo (default), girls v boys, adults v kids, pick teams, random, as in Champions. A side scores a picture if anyone on it gets it; everyone also has points of their own.
- Typed answers: as many goes as you like, forgiving spelling (src/champions/match.ts on the Champions branch does this). "Give me choices" for little ones: one go each.
- Settings: length, answer time (relaxed to speedy), sides. When a phone hosts with no TV, pictures show on the phones as well.
- Views must never carry an answer; picture files are numbered, not named.

## Pictures that are free to publish (addresses checked and reachable, nothing downloaded or viewed yet)
- Open Images photos of food, animals and objects: CC BY 2.0, so each needs a credit. Author details: storage.googleapis.com/openimages/2018_04/{validation,test}/*-images-with-rotation.csv. Human labels: storage.googleapis.com/openimages/v7/.
- Google Landmarks v2: famous places, licence and author per picture in s3.amazonaws.com/google-landmark/metadata/train_attribution.csv (1 GB); pictures in 1 GB tars, so stream them and keep only the chosen files.
- Emoji puzzles for films, songs and sayings: microsoft/fluentui-emoji (MIT licence, by its LICENSE file; still to be read).
- Flags (flag-icons) and country shapes (world-atlas): licences still to be confirmed.
- Look at every photo before using it. Avoid recognisable people and brand logos. Include a credits page.
- Keep them in their own folder, not art/: build.mjs puts every art/ name into every game's page.
