// Last One Out: its own page, /lastout/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { LastOutTv } from './tv';
import { LastOutPhone } from './phone';
startParty(RULES, new LastOutTv(), new LastOutPhone());
