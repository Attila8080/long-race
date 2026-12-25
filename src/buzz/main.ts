// Buzz the Table: its own page, /buzz/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { BuzzTv } from './tv';
import { BuzzPhone } from './phone';
startParty(RULES, new BuzzTv(), new BuzzPhone());
