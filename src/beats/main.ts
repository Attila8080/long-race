// Bauble Beats: its own page, /beats/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { BeatsTv } from './tv';
import { BeatsPhone } from './phone';
startParty(RULES, new BeatsTv(), new BeatsPhone());
