// Knock It Off!: its own page, /knock/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { KnockTv } from './tv';
import { KnockPhone } from './phone';
startParty(RULES, new KnockTv(), new KnockPhone());
