// Mistletoe Manor: its own page, /mystery/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { ManorTv } from './tv';
import { ManorPhone } from './phone';
startParty(RULES, new ManorTv(), new ManorPhone());
