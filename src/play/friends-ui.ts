// Friends on the phone, the same system as Brinkline: a 6-letter friend code, friend requests, who is
// online, invites into your race, and asking to join a friend's race. Screens are plain HTML strings;
// the phone's main click handler passes friend actions here.

import { FriendsClient, FriendEntry, Incoming, fmtFc, validFc, cleanFc, FC_LEN } from '../net/friends';
import { CODE_ALPHABET, cleanName } from '../net/relay';

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
const STATUS_TEXT: Record<string, string> = { menu: 'online', lobby: 'in a race lobby', match: 'racing', off: 'offline' };

export interface FriendsHost {
  name(): string;
  room(): string;            // our room code, '' if not in one
  inLobby(): boolean;        // in a room that has not started yet (we can invite)
  join(room: string): void;  // go into a friend's room
  redraw(): void;
}

export class PhoneFriends {
  fc: FriendsClient;
  view: '' | 'list' | 'add' = '';
  addCode = '';
  notes: { text: string; until: number }[] = [];
  invited = new Set<string>();
  armed = ''; armedAt = 0;
  pendingAdd = '';
  popup: Incoming | null = null;

  constructor(url: string, public host: FriendsHost) {
    this.fc = new FriendsClient(url, store, () => host.name() || 'Player');
    this.fc.onChange = () => { if (this.pendingAdd && this.fc.connected) { this.fc.add(this.pendingAdd); this.pendingAdd = ''; } host.redraw(); };
    this.fc.onNote = t => this.note(t);
    this.fc.onIncoming = i => this.incoming(i);
    // a shared link like ...?friend=ABCDEF sends that player a friend request once we are connected
    const q = new URLSearchParams(location.search), f = cleanFc(q.get('friend') || '');
    if (validFc(f)) {
      this.pendingAdd = f;
      q.delete('friend'); try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); } catch { /* */ }
    }
    this.fc.start();
    setInterval(() => { const before = this.key(); this.fc.pending(); this.notes = this.notes.filter(n => n.until > Date.now()); if (this.popup && this.popup.exp < Date.now()) this.popup = null; if (this.key() !== before) host.redraw(); }, 1000);
  }

  note(text: string) { this.notes.push({ text, until: Date.now() + 4000 }); this.host.redraw(); }
  key() { return JSON.stringify([this.view, this.addCode, this.fc.me, this.fc.friends, this.notes.map(n => n.text), this.popup?.from, this.popup?.k, [...this.invited], this.armed]); }
  setStatus(st: 'menu' | 'lobby' | 'match', open: boolean) { this.fc.setStatus(st, open); }
  // friends see the name typed on the join screen (sent once it settles, as Brinkline does on save)
  private sentName = ''; private nameAt = 0; private nameWant = '';
  syncName(raw: string) {
    const n = cleanName(raw); if (!n || !this.fc.me) return;
    if (n !== this.nameWant) { this.nameWant = n; this.nameAt = Date.now(); return; }
    if (n !== this.fc.me.name && n !== this.sentName && Date.now() - this.nameAt > 800) { this.sentName = n; this.fc.rename(n); }
  }

  incoming(i: Incoming) {
    // we asked to join them: their invite is the answer, so go straight in
    if (i.k === 'inv' && this.fc.asked.has(i.from) && Date.now() - this.fc.asked.get(i.from)! < 120000) {
      this.fc.asked.delete(i.from); this.fc.drop(i); this.note(`Joining ${i.name}'s race`); this.view = ''; this.host.join(i.room!); return;
    }
    this.popup = i; this.host.redraw();
  }

  // ---------- screens ----------
  popupHtml() {
    const i = this.popup; if (!i) return '';
    return i.k === 'inv'
      ? `<div class="card pop"><b>${esc(i.name)} invites you to race!</b><p class="sub">${esc(i.info || 'Room ' + (i.room || ''))}</p>
          <div class="row2"><button class="big" data-a="fr-yes">Join</button><button class="big alt" data-a="fr-no">No thanks</button></div></div>`
      : `<div class="card pop"><b>${esc(i.name)} wants to join your race</b>
          <div class="row2"><button class="big" data-a="fr-yes">Let them in</button><button class="big alt" data-a="fr-no">Not now</button></div></div>`;
  }
  notesHtml() { return this.notes.map(n => `<p class="note">${esc(n.text)}</p>`).join(''); }

  screen(): string {
    if (this.view === 'add') {
      return `<div class="title"><h1>Add a friend</h1><p>Type or tap their 6-letter friend code. They accept, then you see when they are online.</p></div>
        <div class="card"><div class="codebox long">${Array.from({ length: FC_LEN }, (_, i) => `<i class="${i === this.addCode.length ? 'cur' : ''}">${this.addCode[i] || ''}</i>`).join('')}</div>
        <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="fr-letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="fr-del">⌫</button></div></div>
        ${this.notesHtml()}
        <button class="big" data-a="fr-send" ${this.addCode.length === FC_LEN ? '' : 'disabled'}>Send friend request</button>
        <button class="big alt" data-a="fr-back">Back</button>`;
    }
    const me = this.fc.me;
    const room = this.host.room(), canInvite = this.host.inLobby();
    const rows = this.fc.friends.map(f => this.row(f, canInvite, !!room)).join('');
    return `<div class="title"><h1>Friends</h1></div>
      <div class="card"><label class="fld">Your friend code</label>
        <div class="fc">${me ? fmtFc(me.code) : this.fc.url ? 'Connecting…' : 'Not available'}</div>
        <div class="row2"><button class="big alt toggle" data-a="fr-share" ${me ? '' : 'disabled'}>Share my code</button><button class="big alt toggle" data-a="fr-add">Add a friend</button></div></div>
      ${this.notesHtml()}
      <div class="flist">${rows || '<p class="sub">No friends yet. Share your code, or add theirs.</p>'}</div>
      <button class="big alt" data-a="fr-back">Back</button>
      <p class="foot">Friends keep only your name, your friend code and your friends list.</p>`;
  }

  row(f: FriendEntry, canInvite: boolean, inRoom: boolean) {
    const btn = (a: string, label: string, cls = '') => `<button class="fbtn ${cls}" data-a="${a}" data-c="${f.code}">${label}</button>`;
    let status = '', actions = '';
    if (f.rel === 'in') { status = 'wants to be friends'; actions = btn('fr-accept', 'Accept', 'go') + btn('fr-remove', 'No'); }
    else if (f.rel === 'out') { status = 'request sent'; actions = btn('fr-remove', 'Cancel'); }
    else if (f.rel === 'x') { status = 'blocked'; actions = btn('fr-remove', 'Unblock'); }
    else {
      status = STATUS_TEXT[f.st || 'off'] + (f.st === 'lobby' && f.open ? ' (open)' : '');
      const online = f.st && f.st !== 'off';
      if (canInvite && online) actions += this.invited.has(f.code) ? '<em>invited</em>' : btn('fr-invite', 'Invite', 'go');
      else if (!inRoom && f.st === 'lobby' && f.open) actions += btn('fr-ask', 'Ask to join', 'go');
      actions += btn('fr-unfriend', this.armed === 'rm' + f.code ? 'Sure?' : 'Remove');
    }
    const dot = f.rel === 'f' && f.st && f.st !== 'off' ? 'on' : '';
    return `<div class="frow"><span class="dot ${dot}"></span><div class="fn"><b>${esc(f.name)}</b><small>${esc(status)}</small></div><div class="fa">${actions}</div></div>`;
  }

  // ---------- actions: returns true when it handled the button ----------
  click(a: string, b: HTMLElement): boolean {
    const code = b.dataset.c || '';
    switch (a) {
      case 'friends': this.view = 'list'; break;
      case 'fr-back': this.view = this.view === 'add' ? 'list' : ''; break;
      case 'fr-add': this.view = 'add'; this.addCode = ''; break;
      case 'fr-letter': if (this.addCode.length < FC_LEN) this.addCode += b.dataset.l; break;
      case 'fr-del': this.addCode = this.addCode.slice(0, -1); break;
      case 'fr-send': if (this.fc.add(this.addCode)) { this.view = 'list'; this.addCode = ''; } else this.note('Not connected to friends right now: try again in a moment'); break;
      case 'fr-share': this.share(); break;
      case 'fr-accept': this.fc.accept(code); break;
      case 'fr-remove': this.fc.remove(code); break;
      case 'fr-unfriend': if (this.confirm('rm' + code)) this.fc.remove(code); break;
      case 'fr-invite': { const r = this.host.room(); if (r) { this.fc.invite(code, r, 'The Long Race · room ' + r); this.invited.add(code); } break; }
      case 'fr-ask': this.fc.ask(code); break;
      case 'fr-yes': {
        const i = this.popup; this.popup = null; if (!i) break; this.fc.drop(i);
        if (i.k === 'inv' && i.room) { this.view = ''; this.host.join(i.room); }
        else if (i.k === 'ask') { const r = this.host.room(); if (r) this.fc.invite(i.from, r, 'The Long Race · room ' + r); }
        break;
      }
      case 'fr-no': { const i = this.popup; this.popup = null; if (i) this.fc.decline(i); break; }
      default: return false;
    }
    this.host.redraw();
    return true;
  }
  confirm(what: string) { const now = Date.now(); if (this.armed === what && now - this.armedAt < 4000) { this.armed = ''; return true; } this.armed = what; this.armedAt = now; return false; }

  share() {
    const me = this.fc.me; if (!me) return;
    const u = new URL(location.href); u.search = ''; u.searchParams.set('friend', me.code);
    const r = new URLSearchParams(location.search).get('relay'); if (r) u.searchParams.set('relay', r);
    const text = `Add me in The Long Race: my friend code is ${fmtFc(me.code)}`;
    if ((navigator as any).share) { (navigator as any).share({ title: 'The Long Race', text, url: u.toString() }).catch(() => {}); return; }
    navigator.clipboard?.writeText(u.toString()).then(() => this.note('Link copied')).catch(() => this.note(text));
  }
}

function esc(s: string) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }
