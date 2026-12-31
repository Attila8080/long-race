// The phone between the games. There is always something to press: a vote, a star, a call, a swap.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { TEAMS, playOf, table, type PubPlayer, type View } from './engine';
import { SCENE, SIDE } from './scene';
import { hue, nth } from './tv';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`, buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } };
export class CupPhone implements PhoneGame<View> {
  start = SCENE;
  rules = `<p><b>One night, all the games.</b> Vote for the next game. Everyone plays it on its own page, and your phone follows by itself.</p><p><b>Points.</b> Everyone plays everyone: 2 for each person you beat, 1 for a draw, 1 more if they were above you, 3 for beating the leader. The last game counts double.</p><p><b>Knockout.</b> Lose your match and lose a life. If you are out you still play, and the best of those can come back in.</p><p><b>Star.</b> Once a night, double your points for a game. In a knockout it is a shield instead.</p><p><b>Call it.</b> Say who will win each game for 2 points.</p><p><b>Bench.</b> With more than eight, some sit out: back a player, warm up for points, cheer on the TV, or swap in for a team-mate.</p>`;
  me(v: View, c: PhoneCtx) { return v.players.filter(p => p.rid === c.rid)[0]; }
  lobby(v: View, c: PhoneCtx) {
    const m = this.me(v, c); if (!m) return ''; const col = hue(v, m);
    return `<div class="card upick" style="--c:${col}">${btn('icon', '‹', 'uarrow', 'data-d="-1" aria-label="The one before"')}<div>${faceImg(m.icon, col, true)}</div>${btn('icon', '›', 'uarrow', 'data-d="1" aria-label="The next one"')}<b>${esc(m.name)}</b></div>
      ${v.sides ? `<div class="card"><label class="fld">Your team</label><div class="uteams">${TEAMS.slice(0, v.sides).map((t, i) => btn('side', `${t}<small>${v.players.filter(p => p.side === i).map(p => esc(p.name)).join(', ') || 'Nobody yet'}</small>`, m.side === i ? 'uteam on' : 'uteam', `data-v="${i}" style="--c:${SIDE[i]}"`)).join('')}</div></div>` : ''}`;
  }
  private bar(v: View, m: PubPlayer) { const l = table(v.players, v.knock && !v.sides), at = v.knock && !v.sides ? l.indexOf(m) + 1 : l.filter(p => p.pts > m.pts).length + 1, t = v.sides && !v.shuffle ? v.teams[m.side] : null; return `<div class="ubar" style="--c:${hue(v, m)}"><i>${faceImg(m.icon, hue(v, m))}</i><div><b>${esc(m.name)}</b><small>${v.sides ? TEAMS[m.side] + (t ? (v.knock ? ' ' + '♥'.repeat(Math.max(0, t.lives)) : `, ${t.pts}`) : '') : v.knock ? (m.ghost ? 'Out, playing for a way back' : '♥'.repeat(Math.max(0, m.lives))) : nth(at)}</small></div><span><b>${m.pts}</b><small>points</small></span></div>`; }
  private folk(v: View, l: PubPlayer[], a: string, on: string) { return `<div class="ufolk">${l.map(p => btn(a, `${faceImg(p.icon, hue(v, p))}<span>${esc(p.name)}</span>`, p.rid === on ? 'on' : '', `data-v="${esc(p.rid)}"`)).join('')}</div>`; }
  private left(v: View, words: string) { return `<p class="sub center" data-until="${v.until}" data-fmt="${words}"></p>`; }

  screen(v: View, c: PhoneCtx) {
    const m = this.me(v, c), y = v.you; if (!m || !y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' }; const ph = v.phase, k = ph.k, bar = this.bar(v, m), at = 'at' in ph ? ph.at : 0;
    if (k === 'vote') { const mine = v.votes[m.rid]; return { key: 'vote' + at + mine, body: `${bar}<p class="prompt">${v.boss === m.rid ? 'You are last, so your vote counts three times!' : 'What shall we play next?'}</p>${v.offer.map((o, i) => { const p = playOf(o); return p ? btn('vote', `<b>${esc(p.name)}</b><small>${esc(p.sub)}</small>`, 'ugame' + (mine === i ? ' on' : ''), `data-v="${i}" style="background-image:linear-gradient(90deg,rgba(8,10,40,.92) 30%,rgba(8,10,40,.25)),url('../${p.pic}')"`) : ''; }).join('')}${this.left(v, 'Voting closes in {s}')}` }; }
    if (k === 'ready') {
      const p = playOf(v.pick), plays = v.line.indexOf(m.rid) >= 0, duel = v.duels.filter(d => d.indexOf(m.rid) >= 0)[0], foe = duel ? v.players.filter(q => q.rid === duel[duel[0] === m.rid ? 1 : 0])[0] : null, l = v.players.filter(q => v.line.indexOf(q.rid) >= 0 && q.rid !== m.rid);
      const star = v.knock ? ['Use your shield', v.sides ? 'One for the whole team, all night: lose no life this game' : 'Once a night: lose no life this game', 'Shield up'] : ['Play your star', `Once a night: ${v.gold ? 'four times the points, as this is the golden game' : 'double points in this game'}`, 'Star played'];
      return { key: 'ready' + at + JSON.stringify(y) + m.ready, body: `${bar}<p class="prompt">${esc(p ? p.name : '')}</p>${foe ? `<p class="sub lg center">Your match: <b>${esc(foe.name)}</b>. ${m.ghost ? 'Best of those out may come back.' : 'Beat their score.'}</p>` : plays ? '' : '<p class="sub lg center">You are on the bench. Back somebody: you get half of what they get.</p>'}
        ${plays && y.canStar && !m.ready ? btn('star', y.star ? `${star[2]} ✓<small>Press to take it back</small>` : `${star[0]}<small>${star[1]}</small>`, 'big' + (y.star ? '' : ' alt'), `data-v="${y.star ? 0 : 1}"`) : ''}
        <div class="card"><label class="fld">${plays ? 'Who will win? Not you: 2 points if you are right' : 'Who do you back?'}</label>${this.folk(v, l, 'call', y.call)}</div>
        ${m.ready ? '<p class="prompt center">Ready!</p>' : btn('ready', "I'm ready")}${this.left(v, 'Starts in {s}')}` };
    }
    if (k === 'away') return { key: 'away', body: `${bar}<div class="prompt huge">Here we go!</div><p class="sub lg center">Stay on this page. Your phone comes along by itself.</p>` };
    if (k === 'result' || k === 'table') {
      const a = m.last, n = v.news.filter(q => q.rid === m.rid || (q.team >= 0 && q.team === m.side))[0], rows: [string, number | string][] = a ? [...(a.sat ? [['Who you backed', a.back] as [string, number]] : [[!a.beat && a.duel ? `Drew with ${a.duel}` : a.duel > 2 * a.beat ? `Beat ${a.beat}, drew with ${a.duel - 2 * a.beat}` : `Beat ${a.beat}`, a.duel] as [string, number]]), ...(a.giant ? [['Giants beaten', a.giant] as [string, number]] : []), ...(a.crown ? [[m.rid === v.leader ? 'Still on top' : 'Beat the leader', a.crown] as [string, number]] : []), ...(a.x > 1 ? [[!v.gold ? 'Your star' : a.x > 2 ? 'Star and golden game' : 'Golden game', '×' + a.x] as [string, string]] : []), ...(a.call ? [['Called the winner', a.call] as [string, number]] : []), ...(a.warm ? [['Warm-up', a.warm] as [string, number]] : [])] : [];
      return { key: 'res' + at, body: `${bar}<div class="prompt huge">${!a ? 'On to the next one' : a.sat ? `+${a.total}` : `${nth(a.place)}: +${a.total}`}</div>${n && k === 'table' ? `<p class="prompt">${n.k === 'out' ? (v.sides ? 'Your old team is out. See your new one above.' : 'You are knocked out, but you still play every game.') : n.k === 'life' ? 'That cost a life.' : n.k === 'back' ? 'You are back in it!' : 'The shield held. No life lost.'}</p>` : ''}<div class="card">${rows.map(r => `<p class="urow"><b>${r[0]}</b><span>${typeof r[1] === 'number' ? '+' + r[1] : r[1]}</span></p>`).join('')}</div>` };
    }
    if (k === 'swap') {
      const grab = m.side === v.to, guard = m.side === v.from, l = v.players.filter(p => p.side === v.from); if (!grab && !guard) return { key: 'swapx' + at, body: `${bar}<p class="prompt">The ${TEAMS[v.to]} may grab one of the ${TEAMS[v.from]}</p><p class="sub lg center">Watch the board.</p>` };
      return { key: 'swap' + at + y.grab + y.keep, body: `${bar}<p class="prompt">${grab ? `Grab one of the ${TEAMS[v.from]}!` : `The ${TEAMS[v.to]} are after one of you. Who will you guard?`}</p><p class="sub center">${grab ? 'Most votes wins. If they guarded that player, you get nobody.' : "Guard the right one and they can't be taken. Don't say it out loud."}</p>${this.folk(v, l, 'grab', grab ? y.grab : y.keep)}${this.left(v, '{s} seconds')}` };
    }
    if (k === 'swapped') { const d = v.deal, mine = d && !d.saved && (d.take === m.rid || d.give === m.rid); return { key: 'swapped' + at, body: `${bar}<div class="prompt huge">${mine ? `You are with the ${TEAMS[m.side]} now!` : d && d.saved ? 'Guarded!' : 'Swapped!'}</div>` }; }
    if (k === 'over') { const win = v.champTeam >= 0 ? m.side === v.champTeam : v.champ === m.rid, l = table(v.players, v.knock && !v.sides); return { key: 'over', body: `${bar}<div class="prompt huge">${win ? 'You won the night!' : v.champTeam >= 0 ? `The ${TEAMS[v.champTeam]} win` : v.champ ? `${esc((l.filter(p => p.rid === v.champ)[0] || l[0]).name)} wins` : 'A shared win!'}</div><div class="card">${l.map((p, i) => `<p class="urow"><i>${i + 1}</i><b>${esc(p.name)}</b><span>${p.pts}</span></p>`).join('')}</div>` }; }
    return { key: 'x' + k, body: `${bar}<div class="prompt huge">${v.knock ? 'Knockout!' : 'Everyone plays everyone!'}</div><p class="sub lg center">The first vote is coming up.</p>` };
  }
  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx) {
    const x = b.dataset.v || ''; switch (a) {
      case 'g-icon': c.send({ k: 'icon', d: +b.dataset.d! }); break; case 'g-side': c.send({ k: 'side', to: +x }); break; case 'g-vote': c.send({ k: 'vote', i: +x }); break; case 'g-star': c.send({ k: 'star', on: x === '1' }); break;
      case 'g-call': c.send({ k: 'call', id: x }); break; case 'g-ready': c.send({ k: 'ready' }); break; case 'g-grab': c.send({ k: 'grab', id: x }); break;
    } return false;
  }
  changed(v: View, was: View | null) { if (was && was.phase.k !== v.phase.k && /^(vote|ready|swap)$/.test(v.phase.k)) buzz([40, 40, 40]); }
}
