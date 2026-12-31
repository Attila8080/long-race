# Snow Mercy (`/mercy/`)

A target shooting game. The range is on the TV and each phone is a snowball blaster. 1 to 8 players, computers can fill in.

**Worlds** (`worlds.ts`): the fairground, Zombie Christmas, Alien Invasion, the Wild North, Frozen Pirates, and the Toy Factory with a giant robot Santa.
**Ways to play**: everybody for themselves, two teams, or all together with shared hearts and up to three stars a world.
**Snowballs**: endless, reload (a clip that refills), or every one counts (a fixed number for each world, and what is left over pays).
**Blasters**: Popper, Blizzard (wide), Flurry (hold to keep firing), Icicle (slow, bullseyes pay triple). Four hits in a row pays double, up to five times.
**Red presents**: rapid fire, giant snowballs, double points, freeze. Robins and the sheriff are friends: hitting one costs points.

It is a children's site: snowballs only, nothing looks like a real gun, no blood, no people as targets. "Kids playing" picks the gentle pace and endless snowballs.

## How it works
- `engine.ts` has no drawing. A target's place is worked out from the clock (`where()`), so nothing is sent while it moves and the TV, the phones and the host agree.
- A shot is judged at the moment the trigger was pulled, up to 0.6 seconds back, so a slow line doesn't cost a hit.
- Phones: slide a thumb and tap, or **Point** (the phone's motion sensors; iPhones ask first). With no TV the whole range is on the phone and a tap fires there.
- Next to a TV a phone is told only about its own blaster. With no TV it asks for everything (`see`).
- `scene.ts` paints each backdrop once at the screen's size and puts it down as it is.

## Pictures and sound
- `art.py` renders the targets and blasters with Blender (`pip install bpy`): `python3 src/mercy/art.py duck full`. The start picture is put together from the same models.
- A world's backdrop is `art/S1_mercy_<world>.webp`. Until there is one, it borrows a backdrop from another game (`old` in `worlds.ts`). After adding one, line up the spots things stand on at the top of `worlds.ts`.
- `compose.mjs` makes the music.

Tests: `npm run gametest -- mercy` and `npm run gamee2e -- mercy`.
