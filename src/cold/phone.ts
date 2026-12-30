// Cold Hearts on a player's phone: a secret heart, jobs, the night's business, what you saw, the table and the vote.
// At night every phone shows the same kind of page, so a glance across the sofa gives nothing away.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { figureUrl, faceUrl } from '../party/cast';
import { FULL, OPENS, PULLS, ROOMS, type Night, type PubPlayer, type View } from './engine';
import { reasons } from './brain';
import { pull, sounds } from './sound';
import { SCENE, colour, heartUrl } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
/** where the needle is, from -1 to 1, so many milliseconds after the bell was handed over. Each pull swings a little faster */
export const swing = (ms: number, n: number) => Math.sin((ms / 1000) * (2.3 + n * 0.55) + n);
/** how good a pull is, 0 to 10, by how close the needle is to the middle */
export const score = (x: number) => { const d = Math.abs(x); return d < 0.12 ? 10 : Math.max(0, Math.round(10 - (d - 0.12) * 14)); };
const THING: Record<string, string> = { '': 'Empty', coal: 'Coal', bottle: 'Hot water bottle', lantern: 'Lantern' };

export class ColdPhone implements PhoneGame<View> {
  start = SCENE; private at = ''; private seen = false; private peek = false; private sel = ''; private menu = ''; private by = ''; private offer = false; private choice = -1; private t0 = 0; private hit = -1; private asked = 0; private loop = 0;
  rules = `<p><b>Your heart.</b> Most guests are warm. Two or three are cold, and they know each other. Your phone tells you which you are.</p><p><b>By day</b> everybody does a job that fills the pot with gold.</p>
    <p><b>At night</b> everybody sees who sleeps where. One Cold Heart creeps out and freezes somebody. If you shared a room with them, your phone tells you their bed was empty. You can say so, or lie.</p><p><b>The round table.</b> Talk, point, and vote. One guest goes out in the snow and shows their heart.</p>
    <p><b>Frozen or voted out?</b> You're a snowman. You listen at doors at night and share a vote.</p><p><b>The fire.</b> With four left, hearts stay hidden. Vote people out until everybody is content. If a Cold Heart is still there, the cold take all the gold. If not, the warm share it.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; const n = Math.max(+v.settings.guests, v.players.length), more = n - v.players.length;
    return `<div class="cme"><button data-a="g-icon" aria-label="Change your character"><img src="${figureUrl(me.icon, colour(me), 'happy')}" alt=""></button><div><b>${esc(me.name)}</b><small>Tap to change</small></div></div>
      <div class="card"><label class="fld">At the castle, ${v.players.length} of ${FULL}</label><div class="cwho">${v.players.map(p => this.chip(p)).join('')}</div>${more > 0 ? `<p class="sub">Computers will take the other ${more} ${more > 1 ? 'chairs' : 'chair'}.</p>` : ''}</div><p class="sub lg">${v.colds} of the guests will have a cold heart. You'll find out here if you're one.</p>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    if (was) sounds(v, was, c.rid); const p = v.phase, at = p.k + ('at' in p ? p.at : 0); if (at === this.at) { if (v.you && v.you.job && was && was.you && was.you.job && v.you.job.n !== was.you.job.n) { this.choice = -1; } return; }
    this.at = at; this.sel = this.menu = this.by = ''; this.offer = false; this.choice = this.hit = -1; this.asked = 0; this.t0 = performance.now(); if (p.k === 'heart' || p.k === 'intro') this.seen = false; scrollTo(0, 0);
    // the same buzz for everybody, whatever they have to do
    if (['heart', 'job', 'night', 'say', 'vote', 'fire'].includes(p.k)) try { navigator.vibrate?.(110); } catch { /* */ }
  }

  // ---------- pieces ----------
  private p(v: View, r: string): PubPlayer { return v.players.find(q => q.rid === r) || v.players[0]; }
  private nm(v: View, r: string) { return r === 'snow' ? 'The snowmen' : esc(this.p(v, r).name); }
  private img(p: PubPlayer) { return `<img src="${faceUrl(p.icon, colour(p))}" alt="">`; }
  private chip(p: PubPlayer) { return `<span style="--c:${colour(p)}">${this.img(p)}${esc(p.name)}</span>`; }
  private timer(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  private wait(v: View, t = 'Done.') { return `<p class="sub">${t} ${v.waiting ? `Waiting for ${v.waiting}. You can still change it.` : ''}</p>`; }
  private people(v: View, l: string[], act: string, mine = '') { return `<div class="cpick n${l.length > 6 ? 3 : 2}">${l.map(r => { const p = this.p(v, r); return btn(act, `${this.img(p)}<b>${esc(p.name)}</b>`, r === mine ? 'on' : '', `data-r="${r}"`); }).join('')}</div>`; }
  private heartPic(h: 'warm' | 'cold', big = false) { const u = heartUrl(h); return u ? `<img class="cheart${big ? ' huge' : ''}" src="${u}" alt="">` : `<div class="cheart${big ? ' huge' : ''}">${h === 'warm' ? '🔥' : '🧊'}</div>`; }
  private room(n: Night, r: string) { return n.rooms.find(x => x.who.includes(r)); }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me || (!v.you && v.phase.k !== 'intro')) return { key: 'none', body: '<div class="watch"><p>Finding your place…</p></div>' }; const y = v.you;
    const bar = `<div class="cbar" style="--c:${colour(me)}">${this.img(me)}<div><b>${esc(me.name)}</b><small>${me.out === 'frozen' ? 'Frozen. A snowman now' : me.out ? 'Out in the snow' : `${v.pot} gold in the pot`}</small></div>${y && v.phase.k !== 'heart' && v.phase.k !== 'over' ? btn('peek', this.peek ? `${y.cold ? 'Cold' : 'Warm'}` : 'Peek', 'cpeek' + (this.peek ? (y.cold ? ' ice' : ' fire') : '')) : ''}</div>${this.peek && y ? `<div class="cnote">${this.secret(v)}</div>` : ''}`;
    const k = v.phase.k, live = k === 'talk' ? [v.chat.length ? v.chat[v.chat.length - 1].id : 0, v.nights[v.nights.length - 1] && v.nights[v.nights.length - 1].claims.length] : 0;
    return { key: JSON.stringify([v.phase, y, me.out, this.seen, this.peek, this.sel, this.menu, this.by, this.offer, this.choice, this.hit, y && (y.pick || y.vote || y.ok || y.reply || y.fire || y.plan) ? v.waiting : 0, k === 'votes' ? v.cards.length : 0, live, k === 'job' && v.job ? v.job.opened : 0]), body: bar + this.main(v, me, c) };
  }
  /** what you know, for whoever is holding the phone */
  private secret(v: View) { const y = v.you!, m = y.mates; return y.cold ? `Your heart is cold${y.turned ? `, since night ${y.turned}` : ''}. ${m.length ? `So ${m.length > 1 ? 'are' : 'is'} ${m.map(r => this.nm(v, r)).join(' and ')}.` : 'There is nobody else.'}` : `Your heart is warm.${y.lantern ? ' You have the lantern.' : ''}${y.bottle ? ' You have the hot water bottle.' : ''}${y.pocket ? ` You've kept ${y.pocket} gold.` : ''}`; }
  private main(v: View, me: PubPlayer, c: PhoneCtx): string {
    const y = v.you!, n = v.nights[v.nights.length - 1], out = !!me.out;
    switch (v.phase.k) {
      case 'intro': return `<div class="prompt huge">Welcome to the castle</div><p class="sub lg">In a moment your heart will be on this screen. Don't let anybody see it.</p>`;
      case 'heart': {
        if (!this.seen) return `<div class="prompt huge">Is anybody looking?</div>${btn('see', 'Show my heart', 'big tall')}<p class="sub">Hold your phone close.</p>`; const m = y.mates.map(r => this.nm(v, r));
        return `<div class="prompt huge">${y.cold ? 'Your heart is cold' : 'Your heart is warm'}</div>${this.heartPic(y.cold ? 'cold' : 'warm', true)}<p class="sub lg">${y.cold ? `${m.length ? `So ${m.length > 1 ? 'are' : 'is'} <b>${m.join(' and ')}</b>. ` : ''}Freeze somebody every night. Don't get caught.` : `Find the ${v.colds} Cold Hearts before they freeze you.`}</p>${y.ok ? `<p class="sub">Waiting for ${v.waiting || 'the others'}…</p>` : btn('ok', 'Hide it')}`;
      }
      case 'jobintro': { const j = v.job!; return `<div class="prompt huge">${j.k === 'hunt' ? 'Treasure hunt' : j.k === 'quiz' ? 'Fireside quiz' : 'Ring the bells'}</div><p class="sub lg">${out ? 'Snowmen sit this one out. You choose a door tonight.' : j.k === 'hunt' ? `Open ${OPENS} boxes. Gold, coal, or something useful at night.` : j.k === 'quiz' ? 'Six quick questions. Right answers fill the pot.' : 'Press Pull when the needle is in the gold.'}</p>`; }
      case 'job': return this.job(v, out);
      case 'share': { const f = y.job ? y.job.found : 0; if (!f) return `<div class="prompt huge">They're sharing it out</div><p class="sub lg">${out ? 'Watch their faces.' : 'You found no gold this time.'}</p>`; const s = y.job!.share; return `<div class="prompt">You found ${f} gold.<br>How much goes in the pot?</div>${[['All of it', 'Good for everybody'], ['Half', `Keep ${f / 2} for yourself`], ['None', `Keep all ${f}`]].map(([a, b], i) => btn('share', `${a}<small>${b}</small>`, 'cway' + (s === i ? ' on' : ''), `data-n="${i}"`)).join('')}<p class="sub">Everybody will see how much went missing, but not whose pocket it's in.</p>`; }
      case 'jobshow': { const j = v.job!; return `<div class="prompt huge">${j.pot} gold</div><p class="sub lg">went in the pot.${j.kept ? ` ${j.kept} didn't.` : ''}</p>${y.lantern ? '<div class="cfind">You have the <b>lantern</b>. Tonight you can shine it on one guest, and see if they leave their bed.</div>' : ''}${y.bottle ? '<div class="cfind">You have the <b>hot water bottle</b>. Nobody can freeze you tonight.</div>' : ''}`; }
      case 'bed': { if (out) return '<div class="prompt huge">Goodnight, snowman</div><p class="sub lg">Soon you can listen at a door.</p>'; const r = this.room(n, me.rid)!, o = r.who.filter(q => q !== me.rid); return `<div class="prompt huge">${ROOMS[r.room]}</div><p class="sub lg">${o.length ? `You're sharing with <b>${o.map(q => this.nm(v, q)).join(' and ')}</b>.` : "You're sleeping alone. Nobody can vouch for you."}</p>`; }
      case 'night': return this.night(v, me);
      case 'whisper': { const a = y.asked, h = a ? `<b>${this.nm(v, a)}</b> is at your door, and has a cold heart. They want you to turn cold too.` : 'A Cold Heart has asked somebody to join them. Was it you? No. But press something, so that nobody can tell.'; return `<div class="prompt">${a ? 'Will you turn cold?' : 'A whisper in the dark'}</div><p class="sub lg">${h}</p>${btn('reply', 'Yes', 'cway' + (y.reply === 'yes' ? ' on' : ''), 'data-y="yes"')}${btn('reply', 'No', 'cway' + (y.reply === 'no' ? ' on' : ''), 'data-y="no"')}${a ? '<p class="sub">Say yes, and you win only if the cold win. Say no, and you can tell the others.</p>' : ''}`; }
      case 'dawn': case 'say': return this.morning(v, me);
      case 'told': return `<div class="prompt huge">Listen to them</div><p class="sub lg">Does it all fit?</p>${this.book(v, 1)}`;
      case 'fireintro': return `<div class="prompt huge">The fire</div><p class="sub lg">${out ? 'You can still talk, but only the four can vote.' : 'You made it. From now on, nobody is told whose heart was cold.'}</p>`;
      case 'talk': return this.talk(v, me, c);
      case 'vote': return y.can.length ? `<div class="prompt">${v.tied.length ? 'Vote again' : 'Who goes out in the snow?'}</div>${out ? '<p class="sub">You snowmen share one vote between you.</p>' : ''}${y.hunch && y.can.includes(y.hunch) ? `<p class="sub">Last night, in secret, you suspected <b>${this.nm(v, y.hunch)}</b>.</p>` : ''}${this.people(v, y.can, 'vote', y.vote)}${y.vote ? this.wait(v, 'Voted.') : this.timer(v)}` : `<div class="prompt huge">They're voting</div><p class="sub lg">${out ? 'Only the four at the fire can vote now.' : `It's between ${v.tied.map(r => this.nm(v, r)).join(' and ')}, and you're one of them.`}</p>`;
      case 'votes': { const m = v.cards.filter(x => x.to === me.rid).length; return `<div class="prompt huge">${out ? 'The votes' : m ? `${m} for you` : 'None for you yet'}</div><div class="crows">${v.cards.map(x => `<div><span>${this.nm(v, x.by)}</span><b>${this.nm(v, x.to)}</b></div>`).join('')}</div>`; }
      case 'tie': return `<div class="prompt huge">${v.spin ? 'The snow globe decides' : "It's a tie"}</div><p class="sub lg">${v.tied.map(r => this.nm(v, r)).join(' and ')}</p>`;
      case 'out': { const b = v.bans[v.bans.length - 1], mine = b.who === me.rid; return `<div class="prompt huge">${mine ? 'Out you go' : `${this.nm(v, b.who)} goes out`}</div><p class="sub lg">${mine ? (v.final ? 'Your heart stays a secret until the end.' : "Show us your heart. You're a snowman now, but not out of it. You can listen at doors and vote.") : 'Watch the heart.'}</p>`; }
      case 'fire': return out ? '<div class="prompt huge">Is it over?</div><p class="sub lg">The ones by the fire are deciding.</p>' : `<div class="prompt">Is every Cold Heart gone?</div>${btn('fire', 'End it<small>I trust everybody here</small>', 'cway gold' + (y.fire === 'end' ? ' on' : ''), 'data-e="1"')}${btn('fire', "Vote again<small>Somebody here is cold</small>", 'cway red' + (y.fire === 'again' ? ' on' : ''), 'data-e="0"')}${y.fire ? this.wait(v) : this.timer(v)}<p class="sub">It only ends if everybody says so.</p>`;
      case 'fireshow': return `<div class="prompt huge">${v.fires!.again ? 'Not over yet' : 'It ends here'}</div><p class="sub lg">${v.fires!.again ? 'Somebody wants another vote.' : 'Now for the hearts.'}</p>`;
      case 'over': return this.over(v, me);
    } return '';
  }
  private job(v: View, out: boolean): string {
    const j = v.job!, m = v.you!.job; if (out || !m) return '<div class="prompt huge">They\'re working</div><p class="sub lg">Watch who looks pleased.</p>'; const head = (t: string) => `<div class="srow"><p>${t}</p>${this.timer(v)}</div>`;
    if (j.k === 'hunt') { const left = m.opens; return head(left ? `${left} ${left > 1 ? 'boxes' : 'box'} left` : 'All done') + `<div class="cboxes">${j.opened.map((by, i) => { const mine = m.box[i]; return `<button data-a="g-open" data-n="${i}" class="b${i % 4}${by ? (mine !== undefined ? ' mine' : ' gone') : ''}" ${by || !left ? 'disabled' : ''} aria-label="Box ${i + 1}">${mine !== undefined ? (+mine ? `<b>${mine}</b>gold` : `<i>${THING[mine]}</i>`) : ''}</button>`; }).join('')}</div><p class="sub lg">${m.found ? `You've found <b>${m.found} gold</b>.` : ''} ${Object.keys(m.box).some(i => m.box[+i] === 'lantern') ? 'And the lantern!' : Object.keys(m.box).some(i => m.box[+i] === 'bottle') ? 'And the hot water bottle!' : ''}</p>`; }
    if (j.k === 'quiz') { if (!m.q) return `<div class="prompt huge">${m.score} right</div><p class="sub lg">Waiting for the others.</p>`; return head(`Question ${m.q.n + 1} of ${j.of}`) + `<div class="cq">${esc(m.q.t)}</div>${m.q.opts.map((o, i) => btn('answer', esc(o), 'cway' + (this.choice === i ? ' on' : ''), `data-n="${i}" data-t="${esc(m.q!.t)}" ${this.choice >= 0 ? 'disabled' : ''}`)).join('')}`; }
    if (m.n >= PULLS) return `<div class="prompt huge">${m.score} out of ${PULLS * 10}</div><p class="sub lg">The bells have stopped. Nearly.</p>`; return head(`Pull ${m.n + 1} of ${PULLS}`) + `<div class="cgauge"><i class="mid"></i><i class="needle"></i></div>${btn('pull', 'Pull', 'big tall', this.hit === m.n ? 'disabled' : '')}<p class="sub lg">${m.n ? `Last one: ${this.last >= 9 ? 'perfect!' : this.last >= 6 ? 'good' : this.last >= 3 ? 'a bit off' : 'clonk'}` : 'Pull when the needle is in the gold.'}</p>`;
  }
  private last = 0;
  private night(v: View, me: PubPlayer): string {
    const y = v.you!, n = v.nights[v.nights.length - 1]; if (me.out) return `<div class="prompt">Listen at a door</div><p class="sub">You'll all hear if it opens tonight.</p><div class="cpick n2">${n.rooms.map(r => btn('listen', `<b>${ROOMS[r.room]}</b><small>${r.who.map(q => this.nm(v, q)).join(', ')}</small>`, y.pick === 'room' + r.room ? 'on' : '', `data-n="${r.room}"`)).join('')}</div>${y.pick ? this.wait(v) : this.timer(v)}`;
    if (!y.cold) return `<div class="prompt">${y.lantern ? 'Who will you watch?' : 'Who do you suspect?'}</div><p class="sub">${y.lantern ? "The lantern shows if they leave their bed." : 'A right guess is worth 10 gold. Nobody sees it.'}</p>${this.people(v, y.can, 'pick', y.pick)}${y.pick ? this.wait(v) : this.timer(v)}`;
    const cold = [me.rid, ...y.mates].filter(r => !this.p(v, r).out), p = y.plan, by = this.by || (p ? p.by : cold[0]), pick = this.sel || (p ? p.r : ''), r = this.room(n, by)!, see = r.who.filter(q => !cold.includes(q)), near = !!pick && r.who.includes(pick), who = by === me.rid ? 'You' : this.nm(v, by), offer = this.offer || (!!p && p.offer && !this.sel);
    const risk = !pick ? '' : near ? `${who} won't have to leave the room. It will look bad in there.` : see.length ? `${see.map(q => this.nm(v, q)).join(' and ')} will see ${by === me.rid ? 'your' : 'the'} empty bed.` : `${who} sleep${by === me.rid ? '' : 's'} with nobody watching.`, same = p && p.r === pick && p.by === by && !!p.offer === offer, agreed = same && p!.ok.includes(me.rid);
    return `<div class="prompt">${offer ? 'Who will you tempt?' : 'Who will you freeze?'}</div>${y.tempt ? `<div class="cseg">${btn('offer', 'Freeze', offer ? '' : 'on', 'data-o="0"')}${btn('offer', 'Tempt', offer ? 'on' : '', 'data-o="1"')}</div>` : ''}${this.people(v, y.can, 'target', pick)}${cold.length > 1 ? `<p class="sub">Who creeps out?</p><div class="cseg">${cold.map(q => btn('by', q === me.rid ? 'Me' : this.nm(v, q), q === by ? 'on' : '', `data-r="${q}"`)).join('')}</div>` : ''}
      ${pick ? `<p class="sub">${risk}</p>${agreed ? this.wait(v, cold.length > 1 && p!.ok.length < cold.length ? 'Agreed. Waiting for your friend.' : 'Agreed.') : btn('plan', same ? 'Agree' : cold.length > 1 ? 'Suggest it' : 'Do it', 'big', `data-r="${pick}" data-by="${by}" data-o="${offer ? 1 : 0}" ${same ? 'data-same="1"' : ''}`)}` : this.timer(v)}`;
  }
  private morning(v: View, me: PubPlayer): string {
    const y = v.you!, n = v.nights[v.nights.length - 1], say = v.phase.k === 'say', beam = y.beams.find(b => b.n === n.n), extra = (beam ? `<div class="cfind">Your lantern showed <b>${this.nm(v, beam.r)}</b> ${beam.out ? '<b>getting out of bed!</b>' : 'asleep all night.'}</div>` : '') + (y.saved.includes(n.n) ? '<div class="cfind">Something cold touched you in the night. The hot water bottle saved you!</div>' : '');
    if (n.frozen === me.rid) return `<div class="prompt huge">You've been frozen</div>${this.heartPic('cold')}<p class="sub lg">You're a snowman now, but not out of it. Listen at doors, vote with the other snowmen, and win if your side wins.</p>`; const l = say ? y.can : [];
    if (!say) return `<div class="prompt huge">${n.frozen ? `${this.nm(v, n.frozen)} froze` : 'Nobody froze'}</div>${extra}`; if (!l.length) return `<div class="prompt huge">${me.out ? 'Listen to their stories' : 'Nobody to vouch for'}</div>${extra}<p class="sub lg">${me.out ? 'They all shared a room with somebody.' : 'You had the room to yourself. The others are telling their stories.'}</p>`;
    return `<div class="prompt">What will you say?</div>${extra}${l.map(r => { const s = y.saw.find(x => x.n === n.n && x.r === r), g = y.says.find(x => x.about === r), e = !!s && s.empty; return `<div class="csay"><p>${this.img(this.p(v, r))}<span>${e ? `You woke, and <b>${this.nm(v, r)}'s bed was empty!</b>` : `You woke, and <b>${this.nm(v, r)}</b> was in bed.`}</span></p><div class="cseg">${btn('say', 'In bed', g && !g.empty ? 'on' : '', `data-r="${r}" data-e="0"`)}${btn('say', 'Bed was empty', g && g.empty ? 'on' : '', `data-r="${r}" data-e="1"`)}</div></div>`; }).join('')}${y.says.length >= l.length ? this.wait(v, 'Told.') : `${this.timer(v)}<p class="sub">Everybody will hear it. It doesn't have to be true.</p>`}`;
  }
  private talk(v: View, me: PubPlayer, c: PhoneCtx): string {
    const y = v.you!, n = v.nights[v.nights.length - 1], up = v.players.filter(p => !p.out && p.rid !== me.rid).map(p => p.rid), claimed = !n || n.claims.some(q => q.by === me.rid), s = this.sel;
    if (this.menu) { const lan = this.menu === 'lantern'; if (!s) return `<div class="prompt">${lan ? 'I had the lantern. I saw…' : 'Who came to tempt you?'}</div>${this.people(v, up, 'sel')}${btn('back', 'Back', 'big alt')}`; if (lan) return `<div class="prompt">I saw ${this.nm(v, s)}…</div>${btn('claim', 'Out of bed', 'cway red', `data-r="${s}" data-o="1"`)}${btn('claim', 'In bed all night', 'cway', `data-r="${s}" data-o="0"`)}${btn('back', 'Back', 'big alt')}`; }
    if (s) { const w = reasons(v, me.rid, s); return `<div class="chead">${this.img(this.p(v, s))}<b>${this.nm(v, s)}</b></div>${w.map((t, i) => btn('accuse', esc(t), 'cwhy', `data-r="${s}" data-w="${i}"`)).join('')}${btn('accuse', `I think ${this.nm(v, s)} is cold`, 'cwhy', `data-r="${s}" data-w="9"`)}<div class="cseg">${btn('trust', 'I trust them', '', `data-r="${s}"`)}${this.p(v, s).bot ? btn('ask', 'Who do you think?', '', `data-r="${s}"`) : ''}</div>${btn('back', 'Back', 'big alt')}`; }
    const beam = n && y.beams.find(b => b.n === n.n), off = y.offers.find(o => n && o.n === n.n && !o.yes), chat = v.chat.filter(q => q.night === v.nights.length).slice(-4);
    return `<div class="srow"><p>Tap somebody to point or ask</p>${this.timer(v)}</div>${beam && !claimed ? `<div class="cfind">Only you know: the lantern showed <b>${this.nm(v, beam.r)}</b> ${beam.out ? 'out of bed' : 'asleep all night'}.${btn('claim', 'Tell everybody', 'csmall', `data-r="${beam.r}" data-o="${beam.out ? 1 : 0}" data-l="1"`)}</div>` : ''}${off && !claimed ? `<div class="cfind">Only you know: <b>${this.nm(v, off.by)}</b> asked you to turn cold.${btn('claim', 'Tell everybody', 'csmall', `data-r="${off.by}" data-o="1"`)}</div>` : ''}
      ${this.people(v, up, 'sel')}${y.ok ? `<p class="sub">Ready. Waiting for ${v.waiting || 'the others'}…</p>` : btn('ready', "I'm ready to vote")}${c.alone && chat.length ? `<div class="cchat">${chat.map(q => `<p><b style="color:${colour(this.p(v, q.by))}">${this.nm(v, q.by)}</b> ${esc(q.t)}</p>`).join('')}</div>` : ''}${claimed || !n || beam || off ? '' : `<div class="cseg">${btn('menu', 'I had the lantern', '', 'data-m="lantern"')}${btn('menu', 'I was tempted', '', 'data-m="offer"')}</div>`}${this.book(v, 9)}`;
  }
  /** everything that has been said about each night, newest first */
  private book(v: View, most: number): string {
    const ns = v.nights.slice(-most).reverse(); if (!ns.length) return ''; const y = v.you!; return `<div class="card cbook">${ns.map(n => `<h3>Night ${n.n}</h3>${n.rooms.map(r => `<p><b>${ROOMS[r.room]}</b> ${r.who.map(q => { const bad = n.says.filter(s => s.about === q && s.empty), true1 = y.saw.find(s => s.n === n.n && s.r === q && s.empty); return `${this.nm(v, q)}${n.frozen === q ? ' <i class="ice">frozen</i>' : ''}${bad.length ? ` <i>out, says ${bad.map(s => this.nm(v, s.by)).join(', ')}</i>` : ''}${true1 && !bad.some(s => s.by === y.rid) ? ' <i>out. You saw it</i>' : ''}`; }).join(' · ')}${n.heard && n.heard.room === r.room ? ` <i class="gold">${n.heard.creak ? 'door opened' : 'door stayed shut'}</i>` : ''}</p>`).join('')}${n.claims.map(q => `<p>${this.nm(v, q.by)} ${q.kind === 'offer' ? `says ${this.nm(v, q.about)} came to tempt them` : `says the lantern showed ${this.nm(v, q.about)} ${q.out ? 'out of bed' : 'asleep'}`}</p>`).join('')}`).join('')}${v.bans.length ? `<h3>Out in the snow</h3>${v.bans.map(b => `<p><b>${this.nm(v, b.who)}</b> ${b.heart === 'cold' ? '<i class="ice">was cold</i>' : b.heart ? 'was warm' : 'nobody knows'}. Votes: ${b.votes.filter(x => x.to === b.who).map(x => this.nm(v, x.by)).join(', ') || 'none'}</p>`).join('')}` : ''}</div>`;
  }
  private over(v: View, me: PubPlayer): string {
    const y = v.you!, won = y.cold === (v.winner === 'cold'), g = v.gains[me.rid] || { share: 0, pocket: 0, hunch: 0 }, sum = g.share + g.pocket + g.hunch, cold = v.players.filter(p => v.hearts[p.rid] === 'cold');
    return `<div class="prompt huge">${won ? 'You win!' : v.winner === 'cold' ? 'The cold win' : 'The warm win'}</div>${this.heartPic(y.cold ? 'cold' : 'warm')}<div class="cnum">${sum} gold</div><div class="crows"><div><span>${won ? (me.out ? 'Half share of the pot' : 'Your share of the pot') : 'From the pot'}</span><b>${g.share}</b></div><div><span>Kept back</span><b>${g.pocket}</b></div><div><span>Right hunches</span><b>${g.hunch}</b></div>${me.purse !== sum ? `<div><span>All games tonight</span><b>${me.purse}</b></div>` : ''}</div><p class="sub lg">Cold: <b>${cold.map(p => esc(p.name)).join(', ')}</b></p>${v.facts.length ? `<div class="card cbook">${v.facts.map(f => `<h3>${f.h}</h3><p>${esc(f.t)}</p>`).join('')}</div>` : ''}`;
  }

  // ---------- presses ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-peek': this.peek = !this.peek; if (this.peek) setTimeout(() => { if (this.peek) { this.peek = false; c.render(); } }, 4000); return true;
      case 'g-see': this.seen = true; return true;
      case 'g-ok': this.seen = false; c.send({ k: 'ok' }); return true;
      case 'g-ready': c.send({ k: 'ok' }); return false;
      case 'g-open': c.send({ k: 'open', n: +d.n! }); return false;
      case 'g-share': c.send({ k: 'share', n: +d.n! }); return false;
      case 'g-answer': this.choice = +d.n!; c.send({ k: 'answer', n: +d.n!, t: d.t }); this.retry(c); return true;
      case 'g-pull': { const m = v.you!.job!, n = score(swing(performance.now() - this.t0, m.n)); this.last = n; this.hit = m.n; pull(n, m.n); c.send({ k: 'pull', i: m.n, n }); this.retry(c); return true; }
      case 'g-pick': case 'g-vote': c.send({ k: a.slice(2), r: d.r }); return false;
      case 'g-listen': c.send({ k: 'listen', n: +d.n! }); return false;
      case 'g-target': case 'g-sel': if (v.you!.plan && !this.sel) { this.by = this.by || v.you!.plan.by; this.offer = this.offer || v.you!.plan.offer; } this.sel = d.r!; if (a === 'g-sel') scrollTo(0, 0); return true;
      case 'g-by': this.keep(v); this.by = d.r!; return true;
      case 'g-offer': this.keep(v); this.offer = d.o === '1'; if (!this.sel) this.sel = ''; return true;
      case 'g-plan': if (!d.same) c.send({ k: 'plan', r: d.r, by: d.by, offer: d.o === '1' }); c.send({ k: 'agree' }); this.sel = this.by = ''; this.offer = false; return false;
      case 'g-reply': c.send({ k: 'reply', y: d.y }); return false;
      case 'g-say': c.send({ k: 'say', r: d.r, empty: d.e === '1' }); return false;
      case 'g-menu': this.menu = d.m!; this.sel = ''; return true;
      case 'g-back': if (this.menu && this.sel) this.sel = ''; else this.sel = this.menu = ''; return true;
      case 'g-accuse': case 'g-trust': case 'g-ask': c.send({ k: a.slice(2), r: d.r, why: d.w === undefined ? undefined : +d.w }); this.sel = ''; return true;
      case 'g-claim': c.send({ k: 'claim', kind: d.l || this.menu === 'lantern' ? 'lantern' : 'offer', r: d.r, out: d.o === '1' }); this.sel = this.menu = ''; return true;
      case 'g-fire': c.send({ k: 'fire', end: d.e === '1' }); return false;
    } return false;
  }
  /** start changing the plan that is on the table, rather than an empty one */
  private keep(v: View) { const p = v.you!.plan; if (p && !this.sel) { this.sel = p.r; this.by = this.by || p.by; this.offer = p.offer; } }
  /** give the buttons back if the message got lost */
  private retry(c: PhoneCtx) { const at = this.at, n = ++this.asked; setTimeout(() => { if (this.at === at && this.asked === n && (this.choice >= 0 || this.hit >= 0)) { this.choice = this.hit = -1; c.render(); } }, 2200); }
  /** the needle, moved by the phone itself so that it is smooth */
  drawn(el: HTMLElement) {
    cancelAnimationFrame(this.loop); const g = el.querySelector('.cgauge') as HTMLElement | null; if (!g) return; const i = g.querySelector('.needle') as HTMLElement, t = el.querySelector('.srow p'), n = Math.max(0, parseInt((t && t.textContent || '').replace(/\D+/, ''), 10) - 1 || 0);
    const go = () => { if (!document.body.contains(i)) return; i.style.left = 50 + swing(performance.now() - this.t0, n) * 47 + '%'; this.loop = requestAnimationFrame(go); }; go();
  }
}
