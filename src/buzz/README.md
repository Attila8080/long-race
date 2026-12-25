# Buzz the Table

A drone race round a dining room full of giants, for 1 to 8. Page `/buzz/`, on `src/party/`.

**Flying.** The phone is the cockpit: it shows the view from behind your own drone. The drone goes forward by itself; slide a thumb anywhere to turn,
climb and dive. Go through the rings in order (the gold one is next). Miss one for nine seconds and you are put back in front of it. Everybody chooses
their own autopilot help: off, a nudge, or lots, which gets round with no hands at all.

**Presents.** A turbo, a snowball for the drone in front, or a bubble against snowballs. The further back you are, the more often it is a turbo. Only you
see what you are holding.

**Racing.** One course, or all three with 10, 8, 6, 5, 4, 3, 2, 1 points a race and the fewest points in front on the next grid. After the first is home
the rest have thirty seconds. If a phone goes away, an elf flies its drone until it is back.

**Who works out what.** Each phone flies its own drone, so steering answers at once however slow the line is, and tells the host where it is eight times a
second. The host refuses rings that could not have been reached yet, keeps the order, and flies the computers. The giants move by the race's clock, so they
are in the same place on every screen. The TV shows one camera, as television would, because one view is what a TV's chip can draw.

**The room.** Everything in it is a list of shapes in `model.ts`, life size, in metres; the drones are 9 cm across. The giants are cartoons, described in
`looks.ts`. The same shapes are used twice: `bake.ts` makes the picture out of them, with the light worked out beforehand, and `solid.ts` measures how near
a drone is to anything, so what you see is what you bump into. After changing `model.ts` or `looks.ts`, bake again:

    npx esbuild src/buzz/bake.ts --bundle --platform=node --outfile=/tmp/bake.cjs && node /tmp/bake.cjs

It writes `public/room.bin` (about 5 MB, fetched when someone joins). Add a name such as `room.glb` to get the scene for any 3D program as well.

| File | What |
|---|---|
| `model.ts`, `looks.ts`, `bake.ts`, `solid.ts` | the room, as above |
| `draw.ts` | draws it, with plain WebGL |
| `course.ts` | the three courses: a line and its rings |
| `fly.ts` | how a drone flies, bumps and gets through rings |
| `engine.ts` | the rules, the computer pilots, and what each screen may see |
| `show.ts`, `phone.ts`, `tv.ts`, `scene.ts`, `sound.ts` | what people see and hear |
| `compose.mjs` | writes the music and the hum of the drones |

Tests: `npm run gametest -- buzz`, `npm run gamee2e -- buzz`. For a quick look with computer players, open `/buzz/?tv&bots=4`.
