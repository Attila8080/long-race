// Arcade Cabinet: its own page, /arcade/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { ArcadeTv } from './tv';
import { ArcadePhone } from './phone';
let on = false; const go = () => { if (on) return; on = true; startParty(RULES, new ArcadeTv(), new ArcadePhone()); };
// the machines' names are painted, so the letters have to be here first. But nobody waits long for them
try { (document as any).fonts.load("20px 'Press Start 2P'").then(go, go); setTimeout(go, 1500); } catch { go(); }
