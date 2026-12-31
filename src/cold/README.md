# Cold Hearts (`/cold/`)

A game of hidden traitors for 1 to 10 people, in the spirit of The Traitors, with our own story, name, host and words. Computers fill the chairs up to 6, 8 or 10 guests, or nobody does (six people or more). The host is Sir Antlers, a stag's head over the fireplace.

- **Hearts.** Two guests are cold (three of ten), know each other, and win together. Everybody else is warm. With two people either, both or neither may be cold.
- **The day.** A job fills the pot: a treasure hunt (what you find you can share, halve or pocket), a quiz, or bells to ring on the beat. The first can turn up a lantern or a hot water bottle; after the others the best worker gets one.
- **The night.** The TV shows who sleeps where. The Cold Hearts agree who creeps out and who freezes. Whoever shared a room with them wakes to an empty bed, and says so in the morning, or lies. Freezing somebody in the next bed leaves no empty bed. Warm guests make a hunch, worth 10 gold if right; the lantern shows if one guest left their bed; the bottle saves its owner.
- **The round table.** Talk, point with a reason from the evidence, ask a computer, claim to have seen something, then vote. A tie is voted on again, and then the snow globe decides. The banished show their heart.
- **Nobody is out.** The frozen and the banished are snowmen: they choose a door to listen at, hear if it opened, and share one vote.
- **Temptation.** The last Cold Heart may, once, ask somebody to turn cold instead of freezing them. It can be switched off.
- **The fire.** With four left hearts are no longer shown. After each vote everybody says End it or Vote again, until all agree or two are left. If a Cold Heart is still there, or there are ever as many cold as warm, the cold take the pot. Fallen winners get half a share. Pocketed gold and hunches are kept whoever wins.
- **What nobody noticed.** Hunches are made alone at night and votes in front of everybody, so at the end the game can say who had it right and then followed the crowd, who saw most, who lied, and how often the table's votes were right (people spot lies little better than chance). The idea comes from the Open University's material on the psychology of The Traitors.

`engine.ts` has the rules, timings, beds and what each screen may see. `brain.ts` is the computer players: they weigh up every possible set of Cold Hearts against what their own phone has been sent, and nothing else. `lines.ts` is what Sir Antlers says. The quiz questions are Paper Chain's.

Tests: `npm run gametest -- cold`, `npm run gamee2e -- cold` (`ONLY=two` or `ONLY=six` for half of it).

**Art:** the castle, the hall and the yard are Attila's Leonardo pictures, and the fire is cut out of the hall. The hearts and Sir Antlers are 3D models made and photographed by `python src/cold/art.py` (Blender; its castle, hall and yard are the first versions, so don't run those over the pictures). A picture of the same name in `art/` replaces any of them. Beds, snowmen and ice are drawn in `scene.ts`.
**Music:** `node src/cold/compose.mjs`. **Sir Antlers' voice:** a computer voice, recorded by `node src/cold/voices.mjs`. It also writes `said.ts`, how long each recording lasts: every moment waits for him to finish, his words are on the TV while he says them, and what he may say next is fetched beforehand (`ahead()` in `lines.ts`). **Sounds:** made in `sound.ts`, with the site's own wind, fire, door and crowd.
