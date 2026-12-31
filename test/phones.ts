// Phones alone: with no TV, each phone draws the TV's picture from its own view with `you` taken out. That only works, and only stays
// secret, if every game's view for a player is exactly the TV's view plus `you`. Checked all the way through a computers' game of each.
import type { GameRules } from '../src/party/types';
import { addBot } from '../src/party/seats';
import { RULES as mystery } from '../src/mystery/engine';
import { RULES as champions } from '../src/champions/engine';
import { RULES as mince } from '../src/mince/engine';
import { RULES as snap } from '../src/snap/engine';
import { RULES as thinice } from '../src/thinice/engine';
import { RULES as tree } from '../src/tree/engine';
import { RULES as shoppers } from '../src/shoppers/engine';
import { RULES as stocking } from '../src/stocking/engine';
import { RULES as getaway } from '../src/getaway/engine';
import { RULES as paper } from '../src/paper/engine';
import { RULES as robin } from '../src/robin/engine';
import { RULES as tinsel } from '../src/tinsel/engine';
import { RULES as buzz } from '../src/buzz/engine';
import { RULES as hush } from '../src/hush/engine';
import { RULES as wrap } from '../src/wrap/engine';
import { RULES as knock } from '../src/knock/engine';
import { RULES as arcade } from '../src/arcade/engine';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };
const all: Record<string, GameRules> = { mystery, champions, mince, snap, thinice, tree, shoppers, stocking, getaway, paper, robin, tinsel, buzz, hush, wrap, knock, arcade };
for (const id in all) {
  const G = all[id], s = G.newGame(); let now = 1e6, looks = 0, seen = -1; const phases = new Set<string>(), wrong = new Set<string>();
  for (let i = 0; i < 5; i++) addBot(G, s); if (id === 'arcade') s.settings.rounds = 5; /* it tells phones little on purpose, so play a long night */ ok(!G.canStart(s), `${id} can start: ${G.canStart(s)}`); G.start(s, now);
  for (let i = 0; i < 200000 && s.phase.k !== 'over'; i++) {
    now += 100; G.advance(s, now); if (s.v === seen) continue; seen = s.v; phases.add(s.phase.k); const tv = JSON.stringify(G.viewFor(s, null));
    for (const rid in s.players) { const v: any = { ...G.viewFor(s, rid) }; delete v.you; looks++; if (JSON.stringify(v) !== tv) wrong.add(s.phase.k); }
  }
  ok(s.phase.k === 'over', `${id} was played to the end (${s.phase.k})`); ok(looks >= (id === 'arcade' ? 60 : 100), `${id}: enough looks`); ok(!wrong.size, `${id}: a phone's view differs from the TV's in more than "you": ${[...wrong].join(', ')}`);
  console.log(`${id}: ${phases.size} moments, ${looks} views compared`);
}
console.log(fails ? `${fails} failures` : 'phones ok'); process.exit(fails ? 1 : 0);
