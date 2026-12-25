// Tinsel Town: its own page, /tinsel/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { TinselTv } from './tv';
import { TinselPhone } from './phone';
startParty(RULES, new TinselTv(), new TinselPhone());
