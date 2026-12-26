// Ho Ho Hush!: its own page, /hush/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { HushTv } from './tv';
import { HushPhone } from './phone';
startParty(RULES, new HushTv(), new HushPhone());
