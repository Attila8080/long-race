// Pudding Bowl: its own page, /pudding/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { BowlTv } from './tv';
import { BowlPhone } from './phone';
startParty(RULES, new BowlTv(), new BowlPhone());
