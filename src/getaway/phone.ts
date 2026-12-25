// Gingerbread Getaway on a player's phone: three big buttons, most of the time. Everything a player needs is here as well as
// on the TV (the question, how far ahead they are, how long is left), so a game without a TV works too.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { DEALS, FACES, HOME, ICONS, STARTS, ASK_ID, type PubPlayer, type Runner, type View } from './engine';
import { COLOURS, SCENE, mug } from './scene';
import { sounds, BEAT } from './sound';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const money = (n: number) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-GB'), ABC = ['A', 'B', 'C'];
const mugs: string[] = [];
/** a chaser's portrait, painted once */
function portrait(f: number) { if (!mugs[f]) { const c = document.createElement('canvas'); c.width = c.height = 160; mug(c.getContext('2d')!, f, FACES[f].colour, 80, 80, 80); mugs[f] = c.toDataURL(); } return `<img class="gmug" src="${mugs[f]}" alt="">`; }

export class GetawayPhone implements PhoneGame<View> {
  start = SCENE; tapped = ''; at = '';
  rules = `<p><b>Fill your pockets.</b> A minute of quick questions, everyone at once. Each right answer is worth 1,000 coins.</p><p><b>Run for it.</b> Start close to the chaser for more coins, or further away for fewer. Each right answer moves you a step. The chaser is answering too.</p>
    <p><b>Caught?</b> You go in the tin and lose your coins, but you can still help.</p><p><b>The last dash.</b> Whoever got home takes turns for two minutes. Then the chaser has two minutes to catch you all.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; const f = this.myFace;
    return `<div class="gme"><button class="gbadge" style="--c:${COLOURS[me.icon % 8]}" data-a="g-icon" aria-label="Change what you wear">${ICONS[me.icon]}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change what you wear</small></div></div>
      ${v.settings.chaser === 'player' ? `<div class="card"><label class="fld">Do you want to be the chaser?</label><div class="seg"><button class="${me.keen ? '' : 'on'}" data-a="g-keen" data-on="0">I'd rather run</button><button class="${me.keen ? 'on' : ''}" data-a="g-keen" data-on="1">I'll chase</button></div>
        ${me.keen ? `<label class="fld">Who will you be?</label><div class="gfaces">${FACES.map((x, i) => btn('face', `${portrait(i)}<b>${x.name}</b>`, 'gface' + (f === i ? ' on' : ''), `data-f="${i}"`)).join('')}</div>` : '<p class="hint">If nobody offers, one of you is picked.</p>'}</div>` : ''}
      <div class="card"><label class="fld">Questions</label><div class="seg"><button class="${me.easy ? '' : 'on'}" data-a="g-easy" data-on="0">Three choices</button><button class="${me.easy ? 'on' : ''}" data-a="g-easy" data-on="1">Two choices<small>Good for little ones</small></button></div></div>
      <div class="card"><label class="fld">Here so far</label><div class="gwho">${v.players.map(p => `<span style="--c:${COLOURS[p.icon % 8]}">${ICONS[p.icon]} ${esc(p.name)}</span>`).join('')}</div></div>`;
  }
  myFace = -1;
  changed(v: View, was: View | null, c: PhoneCtx) {
    if (was) sounds(v, was, c.rid); const k = v.phase.k + ('at' in v.phase ? v.phase.at : 0) + (v.ask ? v.ask.q : '') + (v.you && v.you.rush ? v.you.rush.n : ''); if (k !== this.at) { this.at = k; this.tapped = ''; }
    const turn = (x: View | null) => !!x && !!x.you && ((x.phase.k === 'offer' && x.group.includes(c.rid)) || (x.phase.k === 'deal' && x.you.chasing) || (x.phase.k === 'ready' && x.group.includes(c.rid)) || (x.phase.k === 'relay' && x.fin!.holder === c.rid) || (x.phase.k === 'push' && !x.you.chasing) || (x.phase.k === 'hunt' && x.you.chasing));
    if (turn(v) && !turn(was)) { scrollTo(0, 0); try { navigator.vibrate?.(120); } catch { /* */ } }
  }

  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid), y = v.you; if (!me || !y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const t = 'at' in v.phase ? c.now() - v.phase.at : 0, beat = v.phase.k === 'show' ? (t > BEAT.chaser + 500 ? 2 : t > BEAT.right ? 1 : 0) : 0, x = v.runners.find(r => r.rid === c.rid), F = FACES[v.chaser.face];
    const bar = y.chasing ? `<div class="gbar" style="--c:${F.colour}">${portrait(v.chaser.face)}<div><b>${esc(me.name)}</b><small>You are ${F.name}</small></div><span><b>${y.sniffs}</b><small>sniffs</small></span></div>`
      : `<div class="gbar" style="--c:${COLOURS[me.icon % 8]}"><i>${ICONS[me.icon]}</i><div><b>${esc(me.name)}</b><small>${x && x.st === 'home' ? 'Home safe' : x && x.st === 'caught' && !(v.phase.k === 'show' && beat < 2) ? 'In the tin' : 'Runner'}</small></div><span><b>${money(v.phase.k === 'over' ? me.coins : v.phase.k === 'rush' ? (v.rush[c.rid] || 0) * 1000 : x && x.st === 'caught' && !(v.phase.k === 'show' && beat < 2) ? 0 : x && (x.pick || x.st !== 'wait') ? x.coins : x ? x.base : 0)}</b><small>coins</small></span></div>`;
    return { key: [v.v, beat, this.tapped].join('|'), body: bar + this.main(v, me, x, beat) };
  }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : ''; }
  clock(until: number, fmt = '{s}s') { return `<p class="timer" data-until="${until}" data-fmt="${fmt}">&nbsp;</p>`; }
  /** the question and its buttons. mode: 'go' to answer, 'look' to read along */
  ask(v: View, o: { q: string; opts: string[]; go: boolean; picked?: number; cut?: number; ok?: number; n?: number; help?: number[] | null }) {
    const picked = o.picked ?? -1, ok = o.ok ?? -1, sent = this.tapped ? +this.tapped.slice(-1) : -1, mine = picked >= 0 ? picked : sent;
    return `<div class="gq">${esc(o.q)}</div><div class="gopts">${o.opts.map((t, i) => { const off = !o.go || i === o.cut || mine >= 0 || ok >= 0; return btn('pick', `<i>${ABC[i]}</i><b>${esc(t)}</b>${o.help ? `<em>${o.help[i] ? '👍'.repeat(Math.min(4, o.help[i])) : ''}</em>` : ''}`, `gopt${ok === i ? ' good' : ok >= 0 && mine === i ? ' bad' : ''}${ok < 0 && mine === i ? ' on' : ''}${i === o.cut ? ' cut' : ''}`, `data-i="${i}" ${o.n !== undefined ? `data-n="${o.n}"` : ''} ${off ? 'disabled' : ''}`); }).join('')}</div>`;
  }
  /** a little trail: the chaser, you, the door */
  steps(v: View, x: Runner) { return `<div class="gtrail">${Array.from({ length: HOME + 1 }, (_, i) => `<i class="${i <= v.chaser.pos && i > 0 ? 'ate' : ''}">${i === x.pos && x.st !== 'caught' ? '🏃' : i === v.chaser.pos ? '😈' : i === HOME ? '🏠' : ''}</i>`).join('')}</div>`; }

  main(v: View, me: PubPlayer, x: Runner | undefined, beat: number): string {
    const y = v.you!, ph = v.phase, F = FACES[v.chaser.face], f = v.fin, a = v.ask, go = v.group.includes(me.rid), chaserIs = v.chaser.rid ? `${esc(v.chaser.name)} (${F.name})` : F.name;
    switch (ph.k) {
      case 'intro': return `<div class="gcentre">${portrait(v.chaser.face)}</div><div class="prompt huge">${y.chasing ? `You are ${F.name}` : `${F.name} is after you`}</div><p class="sub lg">${y.chasing ? 'Catch them all. First, a minute of questions: every two you get right (up to twelve) earn a sniff, which rubs out a wrong answer later.' : `Played by ${v.chaser.rid ? esc(v.chaser.name) : 'the computer'}. First, a minute of quick questions to fill your pockets.`}</p>`;
      case 'rush': { const r = y.rush!; return `<div class="ghead"><span>${y.chasing ? 'Earn your sniffs' : 'Fill your pockets'}</span>${this.clock(v.until)}</div>${this.ask(v, { q: r.q, opts: r.opts, go: true, picked: r.res ? r.res.pick : -1, cut: y.cut, ok: r.res ? r.res.right : -1, n: r.n })}`; }
      case 'rushed': return y.chasing ? `<div class="prompt huge">${y.sniffs} ${y.sniffs === 1 ? 'sniff' : 'sniffs'}</div><p class="sub lg">Each one rubs out a wrong answer. Use them when it matters.</p>` : `<div class="prompt huge">${money(x!.base)} coins</div><p class="sub lg">Now you have to get them home.</p>`;
      case 'deal':
        if (y.chasing) return `<div class="prompt">What will you offer?</div><p class="sub">Bigger prizes tempt them closer to you.</p>${DEALS.map((d, i) => btn('deal', `${d.name}<small>${v.group.length === 1 && y.deals[0] ? `Brave ${money(y.deals[0][i].high)}, safe ${money(y.deals[0][i].low)}` : ['Brave: double. Safe: half', 'Brave: three times. Safe: a fifth', 'Brave: six times. Safe: they lose coins'][i]}</small>`, 'big alt', `data-i="${i}"`)).join('')}${this.clock(v.until)}`;
        return `<div class="prompt huge">${go ? "You're about to run" : `${this.nm(v, v.group[0])} runs next`}</div><p class="sub lg">${chaserIs} is deciding what to offer.</p>`;
      case 'offer': {
        if (!go || !x) return `<div class="prompt huge">${y.chasing ? 'Will they bite?' : `${this.nm(v, v.group[0])} is choosing`}</div><p class="sub lg">${y.chasing ? 'They are choosing where to start.' : 'Shout some advice.'}</p>`;
        const o = (k: 'high' | 'mid' | 'low', n: number, name: string) => btn('offer', `<b>${money(n)}</b><span>${name}<small>${STARTS[k]} steps ahead, ${HOME - STARTS[k]} to home</small></span>`, `goffer ${k}${x.pick === k ? ' on' : ''}`, `data-o="${k}"`);
        return `<div class="prompt">Where will you start?</div>${o('high', x.high, 'Brave')}${o('mid', x.base, 'As earned')}${o('low', x.low, 'Safe')}<p class="sub">${x.pick ? 'Chosen. You can still change your mind.' : 'You only keep the coins if you get home.'}</p>${this.clock(v.until)}`;
      }
      case 'ready': return `<div class="prompt huge">${go || y.chasing ? 'Get ready…' : 'Here they go'}</div>${x && go ? this.steps(v, x) + `<p class="sub lg">${HOME - x.pos} right answers and you're home.</p>` : ''}`;
      case 'ask': {
        const run = go && !!x && x.st === 'run', can = y.chasing || run || !!x, head = `<div class="ghead"><span>${run ? `${x!.pos - v.chaser.pos} ahead, ${HOME - x!.pos} to home` : y.chasing ? `${v.runners.filter(r => r.st === 'run').length} still running` : 'Play along'}</span>${this.clock(a!.until)}</div>`;
        return `${head}${this.ask(v, { q: a!.q, opts: a!.opts, go: can, picked: y.picked, cut: y.cut, help: y.help })}${run ? this.steps(v, x!) : ''}${y.chasing && y.picked < 0 && y.cut < 0 && y.sniffs > 0 && !me.easy ? btn('sniff', `Sniff out a wrong answer<small>${y.sniffs} left</small>`, 'big alt') : ''}
          ${y.canShout && !this.tapped ? btn('shout', 'Shout for help<small>Once per run: see what your team thinks</small>', 'big alt') : ''}${!run && !y.chasing && v.group.length === 1 ? `<p class="sub">${this.nm(v, v.group[0])} can shout for your answer.</p>` : ''}${a!.locked.includes('*') && !y.chasing ? `<p class="sub gwarn">${F.name} has locked in. Hurry!</p>` : ''}`;
      }
      case 'show': {
        const ok = beat ? a!.ok : -1, was = this.ask(v, { q: a!.q, opts: a!.opts, go: false, picked: y.picked, ok }), hit = y.picked === a!.ok; let say = '&nbsp;';
        if (beat) say = y.picked < 0 ? 'No answer from you' : hit ? (y.chasing ? 'One step closer' : go ? 'One step on!' : 'You knew that') : 'Not this time'; if (beat > 1 && x && go && x.st === 'caught') say = 'Snap! Into the tin.'; if (beat && x && go && x.st === 'home') say = "You're home!";
        return `<div class="ghead"><span>${say}</span></div>${was}${x && go && beat > 1 && x.st !== 'caught' ? this.steps(v, x) : ''}`;
      }
      case 'ran': return y.chasing ? `<div class="prompt huge">${v.runners.filter(r => go || (v.group.includes(r.rid) && r.st === 'caught')).length} caught</div><p class="sub lg">The rest got home.</p>` : go ? (x!.st === 'home' ? `<div class="prompt huge">Home!</div><div class="gpay">${money(x!.coins)}<small>coins for the team</small></div>` : '<div class="prompt huge">In the tin</div><p class="sub lg">Your coins are gone, but you can still push the chaser back in the last dash.</p>') : `<div class="prompt huge">${v.group.map(r => v.runners.find(q => q.rid === r)!).some(r => r.st === 'home') ? `${this.nm(v, v.group[0])} is home` : `${this.nm(v, v.group[0])} is in the tin`}</div>`;
      case 'finalintro': { const run = f!.crumbs || (x && x.st === 'home'); return `<div class="prompt huge">The last dash</div><p class="sub lg">${y.chasing ? `They run first, for two minutes, with a head start of ${f!.start}. Then it's your turn.` : run ? "You're running. When the baton comes to you, answer on your phone. Pass if you don't know." : "You're in the tin, but shout answers now, and push the chaser back later."}</p><div class="gpay">${money(f!.pot)}<small>coins to play for</small></div>`; }
      case 'relay': {
        const mine = f!.holder === me.rid, r = f!.res; return `<div class="ghead ${mine ? 'gmine' : ''}"><span>${mine ? 'Your go!' : `${this.nm(v, f!.holder)} has the baton`}</span>${this.clock(v.until)}</div>${this.ask(v, { q: a!.q, opts: a!.opts, go: mine, picked: r ? r.pick : -1, cut: mine ? y.cut : -1, ok: r ? a!.ok : -1 })}${mine && !r ? btn('pass', 'Pass', 'big alt') : ''}<p class="sub">${f!.goal} ${f!.goal === 1 ? 'step' : 'steps'} so far${mine ? '' : y.chasing ? '' : '. Shout if you know it!'}</p>`;
      }
      case 'swap': return `<div class="prompt huge">${y.chasing ? `Catch up ${f!.goal} steps` : `${f!.goal} steps ahead`}</div><p class="sub lg">${y.chasing ? 'Two minutes. If you slip, the clock stops and they can push you back.' : `${chaserIs} has two minutes. After every slip, you all get a chance to push back.`}</p>`;
      case 'hunt': {
        const r = f!.res, gap = f!.goal - f!.pos; return `<div class="ghead ${y.chasing ? 'gmine' : ''}"><span>${gap} to go</span>${this.clock(v.until)}</div>${this.ask(v, { q: a!.q, opts: a!.opts, go: y.chasing, picked: r ? r.pick : -1, cut: y.cut, ok: r ? a!.ok : -1 })}${y.chasing && !r ? `<div class="row2">${btn('pass', 'Pass', 'big alt')}${y.cut < 0 && y.sniffs > 0 && !me.easy ? btn('sniff', `Sniff (${y.sniffs})`, 'big alt') : ''}</div>` : !y.chasing ? `<p class="sub">${chaserIs} is answering. Get ready to push back.</p>` : ''}`;
      }
      case 'push':
        if (y.chasing) return `<div class="prompt huge">You slipped</div><p class="sub lg">The clock has stopped. They are trying to push you back.</p>`;
        return `<div class="ghead gmine"><span>Push back! What is it?</span>${this.clock(v.until)}</div>${this.ask(v, { q: a!.q, opts: a!.opts, go: true, picked: y.vote, cut: f!.passed })}<p class="sub">The answer most of you pick is the one that counts.</p>`;
      case 'pushed': return `<div class="ghead"><span>${f!.pushed ? (y.chasing ? 'Pushed back!' : 'You pushed them back!') : 'No push this time'}</span></div>${this.ask(v, { q: a!.q, opts: a!.opts, go: false, picked: y.vote, ok: a!.ok })}`;
      case 'over': {
        const win = y.chasing ? !ph.won : ph.won; return `<div class="gcentre">${portrait(v.chaser.face)}</div><div class="prompt huge">${y.chasing ? (win ? 'You caught them!' : 'They got away') : win ? 'You got away!' : `${F.name} got you`}</div>${me.coins ? `<div class="gpay">${money(me.coins)}<small>coins for you</small></div>` : ''}<p class="sub lg">You got ${me.right} of ${me.asked} right.</p>`;
      }
    }
    return '';
  }

  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset, i = +d.i!;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-easy': c.send({ k: 'easy', on: d.on === '1' }); return false;
      case 'g-keen': c.send({ k: 'keen', on: d.on === '1' }); return false;
      case 'g-face': this.myFace = +d.f!; c.send({ k: 'face', f: this.myFace }); return true;
      case 'g-deal': c.send({ k: 'deal', i }); return false;
      case 'g-offer': c.send({ k: 'offer', o: d.o }); return false;
      case 'g-pick': {
        const tag = (this.tapped = Date.now() + '/' + i); setTimeout(() => { if (this.tapped === tag) { this.tapped = ''; c.render(); } }, 2500); // a lost message gives the buttons back
        c.send(d.n !== undefined ? { k: 'pick', i, n: +d.n } : { k: 'pick', i, q: ASK_ID(v) }); return true;
      }
      case 'g-pass': case 'g-sniff': case 'g-shout': c.send({ k: a.slice(2), q: ASK_ID(v) }); return false;
    }
    return false;
  }
}
