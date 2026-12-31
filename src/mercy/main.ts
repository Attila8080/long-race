// The Snow Mercy page. Everything about rooms and phones is src/party/; this only names the game.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { MercyTv } from './tv';
import { MercyPhone } from './phone';

startParty(RULES, new MercyTv(), new MercyPhone());
