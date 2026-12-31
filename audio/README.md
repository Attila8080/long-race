# Audio drop folder

Put music and voice here, named as in the asset plan (`M1_title.m4a`, `M2_calm.m4a`, `M2_tense.m4a`, `M3_victory.m4a`, `M4_tap.m4a`, `M4_trivia.m4a`).
.m4a (AAC) is best for size; .mp3, .ogg and .wav also work. Until a file is here, the TV plays a soft music-box
placeholder and reads the AI lines with the browser's own voice.

Xmas Quiz (plays on the TV or watch screen): `Q1_lobby` (Jingle Bells), `Q2_think` (Silent Night), `Q3_results` (Deck the Halls) and `Q4_victory` (We Wish You a Merry Christmas). Old carols nobody owns, arranged in code by Claude: `src/quiz/compose.mjs`. If one is missing, a music box plays the same carol.

1000 to 1 (`/1000/`): `T6_house` (lobby and the end), `T7_think` (the questions) and `T8_final` (the last ten rungs). Composed in code by Claude: `src/thousand/compose.mjs`.

The TV's games menu: `G1_menu`. Composed in code by Claude: `src/menu/compose.mjs`.

Phones: jingles `J1_musicbox`, `J2_lofi`, `J3_jazz`, `J4_folk`, `J5_brass`, `J6_harp`, `J7_bells`, `J8_swing` (each phone plays one by colour) and Dad's voice lines `H1_hello_1` ... `H8_rest_3` (one file per line, numbered as in src/quiz/dad.ts).

Mistletoe Manor (`/mystery/`, optional, instrumental, looping): `V1_manor_theme` (start screen, lobby and ending) and `V2_manor_play` (quieter, during play). Attila's Suno tracks "The Ticking Santa" and "Winter Night Curiosity". Use AAC, because Suno's own .m4a files hold Opus, which older TVs and iPhones may not play. If either is missing, `J3_jazz` plays.

Mistletoe Manor's scares, `X1_thunder` to `Y4_wind`, are recordings from freesound.org, all marked Creative Commons 0 (free to use, no credit needed). Trimmed and levelled from the site's previews:
thunder 399656 bajko, scream 169811 missozzy, wolf 398430 NaturesTemper, owl 465697 Breviceps, creak 219492 JarredGibb, footsteps 85687 tmkappelt, heartbeat 22416 Lunardrive, laugh 478934 kintana24, witch 237984 ZyryTSounds, whisper 234044 RaspberryTickle, strings 405612 DeVern, organ 175077 tomwilkinson, wind 22331 sleepCircle.
The sound's page is `https://freesound.org/s/<number>/`.

Each weapon has a sound (`W1_turkey` to `W8_bell`, in the order of WEAPONS in `src/mystery/board.ts`) and so do some rooms (`Z1_fire` to `Z9_door`). Also Creative Commons 0 from freesound.org:
turkey 346694 deleted_user_2104797, lights 881277 Qvantor, knife 320521 deleted_user_2906614, ice 719973 InMotionAudio, punch 817350 Frontmusic, cane 682877 drewsimko, globe 346181 VSokorelos, bell 332518 achinverma, fire 512685 WavJunction.com, clock 790019 Nox_Sound, drips 696438 Patrick_Corra, pot 456382 monsterthing, pages 431871 stumpbutt, gasp 763875 ShangusBurger, glass 848312 dwswords, drone 553236 NachtmahrTV, door 872998 SignatureSoundsOrg.
The organ is not a recording: `organ()` in `src/party/audio.ts` plays it.

Champions (`/champions/`): `V3_champions_theme` (start screen, lobby, opening), `V4_champions_duel` (head to head) and `V5_champions_win` (the end). Attila's Suno tracks "Saturday Night Blitz", "The Final Question" and "Confetti Victory", converted to AAC. If one is missing, `J2_lofi` plays.

Champions' effects, `Z1_sleighbells` to `Z7_partyhorn`, are also Creative Commons 0 recordings from freesound.org, trimmed and levelled from the previews: bells 453202, ho ho ho 110641, cheer 400590, big cheer 360620, snowball 378059, aww 124996, party horn 170583.

Mince Words (`/mince/`): `V6_mince_theme` (start screen, lobby and ending) and `V7_mince_play` (while people think) are Attila's Suno tracks "Cookie Crisp Carol" and "Soft Marimba Christmas", converted to AAC. `V8_mince_final` (the final, against the clock) was composed in code by Claude: 32 bars at 135 bpm in D minor that build every eight bars and loop without a join.

Round Robin (`/robin/`): `F1_robin_theme` (start screen, lobby and ending; a tune that is itself a round), `F2_robin_play` and `F3_robin_final` were composed in code by Claude. `F4_meow`, `F5_hiss` and `F6_robin` are Creative Commons 0 recordings from freesound.org, levelled from the previews: meow 110011, hiss 146963, robin 683399.

Background sounds for the party games, `B1_theatre` to `B5_garden`: 26-second loops played very quietly by `bed()` (each game's `air()` in its `sound.ts` says which, when and how loud). Creative Commons 0 recordings from freesound.org, made from the site's previews by evening out the level and melting the end into the start: theatre 850562 Mariayolanda511, party 480724 craigsmith, market 457618 Pfannkuchn, lake 851577 myLoop, garden 263861 darthbaul.

Champions' rounds play `V9_champions_play`, composed in code by Claude: `node src/champions/compose.mjs` writes it again. `J2_lofi` is the fallback. How loud each tune plays is set by `LEVEL` in `src/party/audio.ts`, so that all the games match.

Pudding Bowl (`/pudding/`): `R1_pudding_theme` (start screen, lobby and ending), `R2_pudding_play` and `R3_pudding_last` (the last frame) were composed in code by Claude: `node src/pudding/compose.mjs` writes them again. `R4_roll`, `R5_strike`, `R6_pins` and `R7_knock` are Creative Commons 0 recordings of real bowling from freesound.org, trimmed and levelled from the previews: roll 128969, strike 514385, pins 792203, knock 441856.

Buzz the Table (`/buzz/`): `O1_buzz_theme` (start screen, lobby and ending), `O2_buzz_race` and `O3_buzz_drones` (the hum of the drones) were composed in code by Claude: `node src/buzz/compose.mjs` writes them again.

Ho Ho Hush! (`/hush/`): `S1_hush_theme` (start screen, lobby and ending), `S2_hush_fly`, `S3_hush_tiptoe` and `S4_hush_lullaby` were composed in code by Claude: `node src/hush/compose.mjs` writes them again. `S5_snore`, `S6_dogsnore`, `S7_sob`, `S8_wail` and `S9_shh` are Creative Commons 0 recordings from freesound.org, cut and levelled from the previews: snore 472190, dog 346319, sob and wail 457611, shh 412673.

Wrap Stars (`/wrap/`): everything is mixed by `node src/wrap/mix.mjs` from the other games' tunes in this folder, one signature tune a round, with drums and robot voices made in code: `E0_wrap_check` (the sound check), `E1_wrap_nana` to `E6_wrap_red` (one song a round), `E1_wraphype_…` to `E6_wraphype_…` (the extra layer that comes in when the room does well), `E7_wrap_theme` (start screen, lobby and scores) the four pads, `I1_wrap_bell`, `I2_wrap_ho`, `I3_wrap_clap` and `I4_wrap_pop`, and `I5_wrap_slide` for the record round. No record scratching anywhere: Attila asked for it to go. Tunes that came from Suno, and those with their own licences, are listed above under their own games.

Over the Moon (`/moon/`): `M1_moon_theme`, `M2_moon_climb` and `M3_moon_last` are composed by `node src/moon/compose.mjs`. The presenters' lines, `M4_moon_cass_…`, `M5_moon_panda_…` and `M6_moon_logi_…`, are computer voices recorded by `node src/moon/voices.mjs` from the words in `src/moon/hosts.ts`, except Panda's 1, 8, 11 and 20, Cass's 1, 8 and 11 and all of Logi's, which are real voices, used with permission, as are `M7_panda_bleat` and `M7_panda_growl`: don't record over those.

Cold Hearts (`/cold/`): `C1_cold_theme`, `C2_cold_table` and `C3_cold_night` are composed by `node src/cold/compose.mjs`. Sir Antlers' lines, `C4_cold_…`, are a computer voice recorded by `node src/cold/voices.mjs` from the words in `src/cold/lines.ts`.

Last One Out (`/lastout/`): `Y5_lastout_theme` (start screen, lobby and ending), `Y6_lastout_room` and `Y7_lastout_vault` were composed in code by Claude: `node src/lastout/compose.mjs` writes them again. Its scares are the recordings Mistletoe Manor already uses.

Knock It Off! (`/knock/`): `K4_knock_theme` (start screen, lobby and scores), `K5_knock_fight` and `K6_knock_last` (the last half minute) were composed in code by Claude: `node src/knock/compose.mjs` writes them again.

Arcade Cabinet (`/arcade/`): `A4_arcade_room` (start screen, lobby and scores), `A5_crumbs_play`, `A6_prickle_play`, `A7_swarm_play`, `A8_lark_play`, `A9_pearl_play`, `A9_wings_play`, `A9_lettuce_play`, `A9_hop_play`, `A9_moles_play`, `A9_coast_play`, `A9_sheep_play`, `A9_cellar_play`, `A9_froth_play`, `A9_sports_play`, `A9_goose_play`, `A9_stomp_play`, `A9_milk_play`, `A9_marbles_play`, `A9_bricks_play` and `A9_burst_play` were composed in code by Claude: `node src/arcade/compose.mjs` writes them again.

Tournament Night (`/cup/`): `J5_cup_theme` (start screen, lobby and scores) and `J6_cup_tense` (votes, swaps and the last seconds) were composed in code by Claude: `node src/cup/compose.mjs` writes them again.
