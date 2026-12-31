// Full Pelt!: its own page, /pelt/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { PeltPhone } from './phone';
import { Feed } from './show';
import { PeltTv } from './tv';
const feed = new Feed();
startParty(RULES, new PeltTv(feed), new PeltPhone(feed));
