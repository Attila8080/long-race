# Art drop folder

Put finished pictures here, named exactly as in the asset plan (`A1_keyart.png`, `B1_board.png`, `C2_sprig.png` ...).
The build ships every file named `<ID>_<name>.png` (or .jpg/.webp), and the game uses the ones it knows about.
Anything missing is drawn in code as a placeholder, so the game always works.

Quiz Race (the main game): Dad's faces `D1_neutral`, `D2_surprise`, `D3_sarcasm`, `D4_despair`, `D5_elation`, `D6_meltdown`, `D7_winner`, `D8_sadpout` (square-ish selfies, cropped to a circle); `Q5_scenery` (TV race scenery, 16:9) and `Q6_phonebg` (phone background, 9:16).

Mistletoe Manor (`/mystery/`): `S1_manor` (start screen and phone header, 16:9, 1920x1080 or bigger, the house on the right and the left third dark and clear for the words). Everything else is painted in code, and a finished square picture takes over from it: suspects `M1_`-`M8_` (Holly, Frost, Ivy, Brandy, Velvet, Carol, Tinsel, Snow), weapons `N1_`-`N8_` (turkey, lights, knife, icicle, punch, candy cane, snow globe, bell) and rooms `U1_`-`U9_` (observatory, music, kitchen, library, dining, trophy, cellar, hall, drawing).

Board game, wired up so far: `A1_keyart` (title background), `B1_board` (board map), `C1_meridian`, `C2_sprig`, `C2_beacon`, `C2_rivet`, `C2_nook` (AI portraits).

Dad's Snakes & Ladders (`/snakes/`, optional): `L1_backdrop` (behind the board on the TV, 16:9), `L2_phonebg` (phone background, 9:16), `L3_logo` (title lettering, transparent PNG). It reuses Dad's faces `D1`-`D8`.

Mince Words (`/mince/`, optional): `S3_mince` (start screen, phone header and, blurred, behind the game; 16:9, 1920x1080 or bigger, the bakery on the right and the left third dark and clear for the words). It is one of Attila's Leonardo pictures, with the wall and table carried on to the left.

Round Robin (`/robin/`): `F1_robin` (start screen, phone header and, blurred, behind the game) is one of Attila's Leonardo pictures, mirrored so that the wreath is on the right. `F2_wreath` (the foliage round the wheel) and `F3_robinbird` (the robin on top) are cut out of it.

`S0_quiz`, `S0_snakes`, `S0_thousand`, `S0_race`: the older games' pictures on the Christmas Games menu, made by Attila in Leonardo. The gold question mark, the gold 1 and the reindeer were painted on afterwards. The last two also stand behind their game's lobby on the TV. A Leonardo picture (16:9) saved under the same name replaces one; its `src/<game>/tile.webp` is the small copy.

Behind the play, also Attila's from Leonardo: `S7_stocking_room` (Stocking Fillers; the code washes the wall with cream, because the words there are dark), `S4_snap_room` (Snap Crackers, dimmed), `S9_getaway_trail` and `S9_getaway_dash` (Gingerbread Getaway; cut so that the snow starts 446 down, where the drawn hill does). Without them the games draw their own.

Pudding Bowl (`/pudding/`): `S8_pudding` (start screen and phone header) and `S8_pudding_lane` (the market behind the lane) are Attila's Leonardo pictures. In the second, the red panels on the posts and two tiny figures were painted out, because they looked like lettering. The pudding, sprout and nutcrackers are made in code (`src/pudding/scene.ts`).

Buzz the Table (`/buzz/`): `S1_buzz` (start screen and phone header) is a view inside the game's own 3D room, drawn by its own code. The giants are cartoons made in code (`src/buzz/looks.ts`).

Ho Ho Hush! (`/hush/`): `S1_hush` (start screen and phone header), `S1_hush_sky1` to `3`, `S1_hush_room1` to `3` and `S1_hush_bed1` to `3` (a different sky, living room and bedroom for each house) are Attila's, from Leonardo. The people, the elf, the bed and everything else that moves are painted in code (`src/hush/scene.ts`).

Wrap Stars (`/wrap/`): all Attila's Leonardo pictures. `S6_wrap` (start screen and phone header), `S6_wrap_stage` (lobby and scores), `C1_wrap_nana` to `C6_wrap_red` (the six rappers, cut from their plain backgrounds, with a white paper edge added; green reflections on Big Red's radio were made grey) and `C1_wrapstage_…` to `C6_wrapstage_…` (each rapper's stage; a missing one is painted by the code).

Over the Moon (`/moon/`): `S6_moon` (start screen and phone header), `S6_moon_quay`, `S6_moon_lights`, `S6_moon_clouds`, `S6_moon_top` and `S6_moon_space` (behind the ladders, from the ground up), with `S6_moon_phone` and `S6_moon_night` as small copies for phones (any start picture can have a `_phone` copy), are Attila's Leonardo pictures; a ladder was painted out of the clouds and a figure off the moon, because the game draws its own climbers and ladders. `C8_moon_…` are the ladder's parts, lanterns, presents, clock and clouds, made and rendered by `src/moon/kit.py`. `C7_moon_…` are the presenters, 3D models made and photographed by `src/moon/figures.py`: one picture for each shape of the mouth, one with the eyes shut and a small face for the phones.

Cold Hearts (`/cold/`): `S9_cold` (start screen, bedrooms and phone header; the menu picture is cut from it), `S9_cold_hall` and `S9_cold_yard` are Attila's Leonardo pictures. The castle's moon was made smaller and moved clear of the title, and `C9_cold_fire` is the hall's own fire, cut out so that it can flicker. The two hearts `C9_cold_ember` and `C9_cold_ice`, and Sir Antlers with his mouth shut, open and blinking (`C9_cold_stag_…`) are 3D models made and photographed by `src/cold/art.py`. A 16:9 picture under the same name replaces a scene.

Last One Out (`/lastout/`): all Attila's Leonardo pictures. `S1_lastout` (start screen and phone header; the menu picture is cut from it), `S1_lastout_hall` (lobby and scores), `S1_lastout_cellar`, `_nursery`, `_pantry`, `_lift`, `_gallery` and `_vault`. The rooms were made a little lighter, because the game darkens them itself, and a line of lettering was cropped off the nursery. The dolls, treasures, guests and the gentleman are painted in code (`src/lastout/scene.ts`), and so is each room if its picture is missing.

Hide Till Dawn (`/dawn/`): Attila's Leonardo pictures. `S1_dawn` (start screen and phone header; the menu picture is cut from it; a scrap of lettering was cropped off), `S1_dawn_map` (the snow under the town, made darker and more even so the roads and names stand out), and the six indoor rooms: `S1_dawn_hotel`, `_church`, `_school`, `_cinema`, `_hospital` and `_toys` (cropped so the furniture stands on the floor, and lighter, because the game darkens them itself). The seven outdoor places, `S1_dawn_woods`, `_graves`, `_fair`, `_harbour`, `_station`, `_bridge` and `_square`, are treated the same way; lettering and tiny figures were painted out of the fair, and small dark posts that looked like people out of the bridge. Any missing picture is painted in code.
