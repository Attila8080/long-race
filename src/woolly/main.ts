// Woolly Jumpers: its own page, /woolly/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { WoollyTv } from './tv';
import { WoollyPhone } from './phone';
const tv = new WoollyTv(); startParty(RULES, tv, new WoollyPhone(tv.told));
