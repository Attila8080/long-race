# Audio drop folder

Put music and voice here, named as in the asset plan (`M1_title.m4a`, `M2_calm.m4a`, `M2_tense.m4a`, `M3_victory.m4a`, `M4_tap.m4a`, `M4_trivia.m4a`).
.m4a (AAC) is best for size; .mp3, .ogg and .wav also work. Until a file is here, the TV plays a soft music-box
placeholder and reads the AI lines with the browser's own voice.

Quiz Race music (plays on the TV or watch screen): `Q1_lobby`, `Q2_think`, `Q3_results`, `Q4_victory` (.mp3 or .m4a). Each replaces one built-in carol.

Phones: jingles `J1_musicbox`, `J2_lofi`, `J3_jazz`, `J4_folk`, `J5_brass`, `J6_harp`, `J7_bells`, `J8_swing` (each phone plays one by colour) and Dad's voice lines `H1_hello_1` ... `H8_rest_3` (one file per line, numbered as in src/quiz/dad.ts).

Mistletoe Manor (`/mystery/`, optional, instrumental, looping): `V1_manor_theme` (start screen, lobby and ending) and `V2_manor_play` (quieter, during play). Attila's Suno tracks "The Ticking Santa" and "Winter Night Curiosity". Use AAC, because Suno's own .m4a files hold Opus, which older TVs and iPhones may not play. If either is missing, `J3_jazz` plays.
