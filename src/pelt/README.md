# Full Pelt! (`/pelt/`)

A race at top speed. Run, jump and roll through loops, springs and cannons to the finish, before the Baroness von Stole has your fur. 1 to 8 players, computers can fill in.

**Zones** (`zones.ts`): Conker Downs, Penny Pier, Frostbite Pass (ice) and the Fur Coat Factory, where the Baroness waits at the end. One, two or all four in an evening.
**Sides**: solo, Reds v greens, Girls v boys, Adults v kids. A side's score is the sum of its players' points; uneven sides share the points for places fairly.
**Points**: places 100, 80, 65, 50, 40, 30, 20, 10, a bell 1, a golden acorn 25 (two in each zone), a hit on the Baroness 10. When somebody is home, the rest have 30 seconds.
**Two buttons**: Jump, and Roll, which curls you up while running, winds you up while standing (hold, then let go), and in the air does your animal's trick: dart, glide, bounce or twirl.
**Gifts**: ten bells, a shield, fast shoes, a bell magnet, or a gust of wind that slows the leader (it can be switched off).
**Helping hand**, for each player: it jumps for you when something is in the way, and knocks cost fewer bells. "Kids playing" turns it on for everybody and the gusts off.

## How it works
- `track.ts` is a pen for drawing zones: flat, rise, hill, slide, loop, ramp, gap. The ground is a line that is walked along, so slopes and loops work out by themselves.
- `sim.ts` moves one runner by one sixtieth of a second. Everything about how it feels is in `FEEL`. The TV, a phone with no TV and the computer players (`brain.ts`) all use it.
- Everybody runs in their own copy of the zone: nobody can take your bells or knock you off. The others are drawn see-through.
- Beasts, spikes and the Baroness are worked out from the step count, so nothing is sent while they move.
- **With a TV** the phone is a gamepad (`src/party/pad.ts`) and the TV works everybody out, with a window for each person (`cells` in `tv.ts`). Computers have no window.
- **With no TV** each phone runs its own runner and says where it is when its player presses something, or once a second. The host plays on from there, checks what is claimed (`act`), and sends everybody's place nine times a second (`live`).
- About 1,400 messages a minute with eight people and a TV: `ONLY=eight node test/pelt-e2e.mjs`.

## Pictures and sound
- The rest is painted in code (`look.ts`, `scene.ts`, `show.ts`), once at the screen's size, then put down as it is.
- The start picture and what is behind each zone are Attila's Leonardo pictures: `art/S2_pelt.webp` and `art/S2_pelt_downs.webp`, `_pier`, `_pass`, `_works`, each with a smaller `_phone` copy. A zone's picture is followed by its own reflection, so it can slide by for ever. Without one the painted sky and hills show.
- `compose.mjs` makes the four tunes.

After changing a zone, run `npm run gametest -- pelt`: computer players of all three levels have to get home in every zone.
End to end: `npm run gamee2e -- pelt`.
