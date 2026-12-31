// Castle's Gammon Salmon: online games between friends, played live or a move at a time.
//
// Three kinds of Durable Object share the CastleRoom class, told apart by their name:
//   <CODE> (6 letters)   one game. It rolls the dice and checks every move with the same rules
//                        engine the page uses, so nobody can cheat by editing the page.
//   P:<player key>       one player: the games they're in and their devices' push subscriptions.
//   __vapid              the server's push identity (a key pair it makes for itself on first use).
// Pages talk to a game over a WebSocket at /castle/ws/<CODE>, and to the rest at /castle/api/….
import { DurableObject } from 'cloudflare:workers';
// The game's own rules engine (plain JS, shared with the page). Loading it sets globalThis.Gammon.
import '../../public/castle/engine.js';
import { makeVapidKeys, sendPush, validSub, type PushSub, type VapidKeys } from './webpush';

interface GState { b: number[]; bar: number[]; off: number[] }
interface Step { f: number; t: number; d: number; hit: boolean }
interface Play { moves: Step[]; s: GState }
const Gammon = (globalThis as unknown as { Gammon: unknown }).Gammon as {
  initial(): GState;
  flip(s: GState): GState;
  legalPlays(s: GState, d1: number, d2: number, dedupe: boolean): Play[];
  winner(s: GState): number;
  winKind(s: GState, loserIsMover: boolean): number;
};

type Seat = 0 | 1;
interface Last { seat: Seat; dice: number[]; moves: { f: number; t: number; d: number; hit: boolean }[] }
interface Chat { seat: Seat; text: string; at: number }
interface Game {
  tokens: (string | null)[];        // each player's private key (also names their player object)
  names: string[];
  phase: 'waiting' | 'play' | 'over';
  board: GState;                    // always from seat 0's side (seat 0's checkers positive)
  turn: Seat;
  dice: number[] | null;            // the current roll, once the player on turn has rolled
  opening: number[] | null;         // first roll of the game: [seat 0's die, seat 1's die]
  last: Last | null;                // the most recent finished turn, for the other player to replay
  seq: number;                      // goes up with every change, so pages can tell what's new
  game: number;                     // game number in this room (rematches)
  winner: Seat | null;
  kind: number;                     // 1 single, 2 gammon, 3 backgammon
  resigned: boolean;
  score: number[];
  rematch: boolean[];
  doubles: number[];
  chat?: Chat[];                    // the trash talk (last 40 lines)
  updated?: number;
  pushedChat?: number[];            // when each seat was last sent a chat notification
}
interface Player { games: Record<string, number>; subs: PushSub[] }

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const KEY_RE = /^[a-zA-Z0-9]{16,64}$/;
const IDLE_MS = 30 * 24 * 3600 * 1000; // games tidy themselves away after 30 days with no moves
const PUSH_SUBJECT = 'https://dpiyf.com/castle/';
const GAME_URL = (code: string) => `/castle/?g=${code}`;

function rollDie(): number {
  const a = new Uint8Array(1);
  do crypto.getRandomValues(a); while (a[0] >= 252);
  return 1 + (a[0] % 6);
}
function cleanText(v: unknown, max: number): string {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
const cleanName = (v: unknown) => cleanText(v, 16) || 'Friend';
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const mv = (m: { f: number; t: number }) => `${m.f === 25 ? 'bar' : m.f}→${m.t === 0 ? 'off' : m.t}`;

interface Env { CASTLE: DurableObjectNamespace }

export class CastleRoom extends DurableObject<Env> {
  private g: Game | null = null;
  private p: Player | null = null;
  private vapid: VapidKeys | null = null;
  private code: string | null = null; // this game's invite code (the worker tells us)
  private async myCode(): Promise<string> {
    if (!this.code) this.code = (await this.ctx.storage.get<string>('code')) ?? '';
    return this.code;
  }

  // ---------------- one game ----------------
  private async load(): Promise<Game | null> {
    if (!this.g) this.g = (await this.ctx.storage.get<Game>('g')) ?? null;
    return this.g;
  }
  private async save(): Promise<void> {
    if (!this.g) return;
    this.g.seq++;
    this.g.updated = Date.now();
    await this.ctx.storage.put('g', this.g);
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
  }
  async alarm(): Promise<void> {
    this.g = null; this.p = null;
    await this.ctx.storage.deleteAll();
  }

  private stub(name: string) { return this.env.CASTLE.get(this.env.CASTLE.idFromName(name)); }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const code = req.headers.get('X-Castle-Code');
    if (code && CODE_RE.test(code) && code !== await this.myCode()) { this.code = code; await this.ctx.storage.put('code', code); }
    if (req.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    switch (url.pathname) {
      case '/summary': return this.summary(url.searchParams.get('p') ?? '');
      case '/vapid': return json(await this.ownVapid());
      case '/p/join': return this.playerJoin(await req.json());
      case '/p/sub': return this.playerSub(await req.json());
      case '/p/notify': return this.playerNotify(await req.json());
      case '/p/games': return this.playerGames(url.searchParams.get('p') ?? '');
    }
    return new Response('Not found', { status: 404 });
  }

  private seatOf(ws: WebSocket): Seat | null {
    const a = ws.deserializeAttachment() as { seat?: Seat } | null;
    return a && (a.seat === 0 || a.seat === 1) ? a.seat : null;
  }
  /** Which players have the game open and on screen right now. */
  private present(): boolean[] {
    const on = [false, false];
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as { seat?: Seat; hidden?: boolean } | null;
      if (a && (a.seat === 0 || a.seat === 1) && !a.hidden) on[a.seat] = true;
    }
    return on;
  }
  private online(): boolean[] {
    const on = [false, false];
    for (const ws of this.ctx.getWebSockets()) { const s = this.seatOf(ws); if (s !== null) on[s] = true; }
    return on;
  }

  private view(g: Game, seat: Seat) {
    return {
      t: 'state', you: seat, names: g.names, online: this.online(), phase: g.phase, board: g.board, turn: g.turn,
      dice: g.dice, opening: g.opening, last: g.last, seq: g.seq, game: g.game, winner: g.winner, kind: g.kind,
      resigned: g.resigned, score: g.score, rematch: g.rematch, doubles: g.doubles, chat: g.chat ?? [],
    };
  }
  private broadcast(): void {
    const g = this.g; if (!g) return;
    for (const ws of this.ctx.getWebSockets()) {
      const s = this.seatOf(ws);
      if (s === null) continue;
      try { ws.send(JSON.stringify(this.view(g, s))); } catch { /* closed */ }
    }
  }
  private send(ws: WebSocket, msg: unknown): void { try { ws.send(JSON.stringify(msg)); } catch { /* closed */ } }

  /** Tell a player something on their phone, unless they're looking at the game right now. */
  private notify(seat: Seat, title: string, body: string, kind: string): void {
    const g = this.g; if (!g) return;
    const token = g.tokens[seat];
    if (!token || this.present()[seat]) return;
    const code = this.code ?? '';
    const msg = { title, body, url: GAME_URL(code), tag: `castle-${code}`, kind };
    this.ctx.waitUntil(this.stub('P:' + token).fetch('https://castle/p/notify', { method: 'POST', body: JSON.stringify(msg) }).catch(() => undefined));
  }
  /** "Your turn" (or the end of the game) for whoever has to act next. */
  private notifyTurn(g: Game, before: { phase: string; turn: Seat }): void {
    const n = g.names;
    if (g.phase === 'over' && before.phase !== 'over' && g.winner !== null) {
      const loser = (1 - g.winner) as Seat, how = ['', '', ' with a gammon', ' with a BACKGAMMON'][g.kind] ?? '';
      if (g.resigned) this.notify(g.winner, `🏳 ${n[loser]} resigned!`, `You win. Score: ${g.score[g.winner]}–${g.score[loser]}`, 'over');
      else this.notify(loser, `${n[g.winner]} won${how} 🐟`, `Score: ${g.score[loser]}–${g.score[g.winner]}. Rematch?`, 'over');
      return;
    }
    if (g.phase !== 'play' || g.turn === before.turn && before.phase === 'play') return;
    const them = (1 - g.turn) as Seat, L = g.last;
    let body = 'Your move!';
    if (L && L.seat === them) {
      const hit = L.moves.some(m => m.hit);
      body = !L.moves.length ? `${n[them]} rolled ${L.dice.join('-')} and couldn't move. Your turn!`
        : hit ? `💥 ${n[them]} hit you! (${L.moves.map(mv).join(', ')}) Your turn.`
        : `${n[them]} played ${L.dice.join('-')}: ${L.moves.map(mv).join(', ')}. Your turn.`;
    } else if (before.phase !== 'play') body = `New game vs ${n[them]}. You go first!`;
    this.notify(g.turn, `🎲 Your turn vs ${n[them]}`, body, 'turn');
  }

  // Start a game: roll one die each (no ties); the higher roller plays both dice first.
  private newGame(g: Game): void {
    let a: number, c: number;
    do { a = rollDie(); c = rollDie(); } while (a === c);
    g.board = Gammon.initial();
    g.phase = 'play';
    g.opening = [a, c];
    g.turn = a > c ? 0 : 1;
    g.dice = a > c ? [a, c] : [c, a];
    g.last = null; g.winner = null; g.kind = 0; g.resigned = false; g.rematch = [false, false]; g.doubles = [0, 0];
    g.game++;
    this.autoPass(g);
  }
  private moverBoard(g: Game): GState { return g.turn === 0 ? g.board : Gammon.flip(g.board); }
  private setFromMover(g: Game, s: GState): void { g.board = g.turn === 0 ? s : Gammon.flip(s); }
  // If the player on turn has rolled but has no legal move, their turn passes by itself.
  private autoPass(g: Game): void {
    if (!g.dice) return;
    const plays = Gammon.legalPlays(this.moverBoard(g), g.dice[0], g.dice[1], true);
    if (plays.length && plays[0].moves.length) return;
    g.last = { seat: g.turn, dice: g.dice, moves: [] };
    g.turn = (1 - g.turn) as Seat;
    g.dice = null;
  }
  private finish(g: Game, winner: Seat, kind: number, resigned: boolean): void {
    g.phase = 'over'; g.winner = winner; g.kind = kind; g.resigned = resigned; g.dice = null;
    g.score[winner] += kind;
  }

  private async summary(token: string): Promise<Response> {
    const g = await this.load();
    if (!g || !token) return json({ gone: true }, 404);
    const seat = g.tokens.indexOf(token);
    if (seat < 0) return json({ gone: true }, 404);
    const me = seat as Seat, them = (1 - me) as Seat;
    const yourTurn = g.phase === 'play' ? g.turn === me : g.phase === 'over' ? g.rematch[them] && !g.rematch[me] : false;
    return json({
      code: await this.myCode(), opp: g.names[them] || null, phase: g.phase, yourTurn, score: [g.score[me], g.score[them]],
      updated: g.updated ?? 0, won: g.phase === 'over' ? g.winner === me : null,
    });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string' || raw.length > 2000) return;
    let msg: Record<string, unknown>;
    try { msg = JSON.parse(raw); } catch { return; }
    let g = await this.load();

    if (msg.t === 'hello') {
      const token = String(msg.token ?? '');
      if (!KEY_RE.test(token)) return this.send(ws, { t: 'error', msg: 'Bad player key.' });
      const fresh = !g;
      if (!g) {
        g = this.g = {
          tokens: [token, null], names: [cleanName(msg.name), ''], phase: 'waiting', board: Gammon.initial(), turn: 0,
          dice: null, opening: null, last: null, seq: 0, game: 0, winner: null, kind: 0, resigned: false,
          score: [0, 0], rematch: [false, false], doubles: [0, 0], chat: [],
        };
      }
      let seat = g.tokens.indexOf(token) as Seat | -1;
      const joining = seat === -1 && g.tokens[1] === null;
      if (joining) { g.tokens[1] = token; seat = 1; }
      if (seat === -1) return this.send(ws, { t: 'error', msg: 'This game already has two players. Ask your friend for a new invite.' });
      g.names[seat] = cleanName(msg.name);
      ws.serializeAttachment({ seat, hidden: !!msg.hidden });
      const before = { phase: g.phase, turn: g.turn };
      if (g.phase === 'waiting' && g.tokens[0] && g.tokens[1]) this.newGame(g);
      await this.save();
      if (fresh || joining) {
        // add the game to the player's list ("Your games")
        const code = await this.myCode();
        this.ctx.waitUntil(this.stub('P:' + token).fetch('https://castle/p/join', { method: 'POST', body: JSON.stringify({ code }) }).catch(() => undefined));
      }
      if (joining && before.phase === 'waiting') {
        const first = g.turn === 0 ? 'You go first: your move!' : `${g.names[1]} goes first.`;
        this.notify(0, `🎉 ${g.names[1]} accepted your challenge!`, `The game is on. ${first}`, 'joined');
      }
      return this.broadcast();
    }

    const seat = this.seatOf(ws);
    if (seat === null || !g) return;

    if (msg.t === 'vis') {  // the page went to the background, or came back
      ws.serializeAttachment({ seat, hidden: !!msg.hidden });
      return;
    }
    if (msg.t === 'emote') {
      const e = String(msg.e ?? '').slice(0, 8);
      if (!['👏', '😂', '😱', '🐟', '🔥', '😤', '🙏', '👋'].includes(e)) return;
      for (const o of this.ctx.getWebSockets()) if (this.seatOf(o) !== null) this.send(o, { t: 'emote', seat, e });
      return;
    }
    if (msg.t === 'chat') {
      const text = cleanText(msg.text, 140);
      if (!text) return;
      g.chat = (g.chat ?? []).concat({ seat, text, at: Date.now() }).slice(-40);
      const other = (1 - seat) as Seat;
      // at most one trash-talk notification a minute
      g.pushedChat = g.pushedChat ?? [0, 0];
      const pushIt = Date.now() - g.pushedChat[other] > 60_000 && !this.present()[other];
      if (pushIt) g.pushedChat[other] = Date.now();
      await this.save();
      for (const o of this.ctx.getWebSockets()) if (this.seatOf(o) !== null) this.send(o, { t: 'chat', seat, text });
      if (pushIt) this.notify(other, `💬 ${g.names[seat]}`, text, 'chat');
      return this.broadcast();
    }
    if (msg.t === 'rematch' && g.phase === 'over') {
      if (g.rematch[seat]) return;
      g.rematch[seat] = true;
      const other = (1 - seat) as Seat;
      const before = { phase: g.phase, turn: g.turn };
      if (g.rematch[0] && g.rematch[1]) this.newGame(g);
      await this.save();
      if ((g.phase as string) === 'play') this.notifyTurn(g, before);
      else this.notify(other, `🔁 ${g.names[seat]} wants a rematch`, `Score: ${g.score[other]}–${g.score[seat]}. Tap to accept.`, 'rematch');
      return this.broadcast();
    }
    if (g.phase !== 'play') return;
    if (msg.t === 'resign') {
      const before = { phase: g.phase, turn: g.turn };
      this.finish(g, (1 - seat) as Seat, 1, true);
      await this.save();
      this.notifyTurn(g, before);
      return this.broadcast();
    }
    if (seat !== g.turn) return this.send(ws, { t: 'error', msg: "It's not your turn." });

    if (msg.t === 'roll' && !g.dice) {
      const before = { phase: g.phase, turn: g.turn };
      g.dice = [rollDie(), rollDie()];
      if (g.dice[0] === g.dice[1]) g.doubles[seat]++;
      g.last = null;
      this.autoPass(g);
      await this.save();
      this.notifyTurn(g, before);
      return this.broadcast();
    }

    if (msg.t === 'move' && g.dice && Array.isArray(msg.moves)) {
      const sent = (msg.moves as unknown[]).slice(0, 4).map(m => Array.isArray(m) ? [Number(m[0]), Number(m[1])] : [NaN, NaN]);
      const plays = Gammon.legalPlays(this.moverBoard(g), g.dice[0], g.dice[1], false);
      const play = plays.find(p => p.moves.length === sent.length && p.moves.every((m, i) => m.f === sent[i][0] && m.t === sent[i][1]));
      if (!play) return this.send(ws, { t: 'error', msg: "That move isn't allowed.", resync: true });
      const before = { phase: g.phase, turn: g.turn };
      g.last = { seat, dice: g.dice, moves: play.moves.map(m => ({ f: m.f, t: m.t, d: m.d, hit: m.hit })) };
      this.setFromMover(g, play.s);
      if (Gammon.winner(play.s) === 0) {
        this.finish(g, seat, Gammon.winKind(play.s, false), false);
      } else {
        g.turn = (1 - seat) as Seat;
        g.dice = null;
      }
      await this.save();
      this.notifyTurn(g, before);
      return this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try { ws.close(); } catch { /* already closed */ }
    await this.load();
    this.broadcast(); // tell the other player their friend dropped off
  }

  // ---------------- one player ----------------
  private async loadP(): Promise<Player> {
    if (!this.p) this.p = (await this.ctx.storage.get<Player>('p')) ?? { games: {}, subs: [] };
    return this.p;
  }
  private async saveP(): Promise<void> {
    if (!this.p) return;
    await this.ctx.storage.put('p', this.p);
    await this.ctx.storage.setAlarm(Date.now() + 120 * 24 * 3600 * 1000); // forgotten after 4 months unused
  }
  private async playerJoin(body: { code?: string }): Promise<Response> {
    if (!body.code || !CODE_RE.test(body.code)) return json({ ok: false }, 400);
    const p = await this.loadP();
    p.games[body.code] = Date.now();
    const codes = Object.keys(p.games).sort((a, b) => p.games[b] - p.games[a]);
    for (const c of codes.slice(30)) delete p.games[c];
    await this.saveP();
    return json({ ok: true });
  }
  private async playerSub(body: { sub?: unknown; off?: boolean }): Promise<Response> {
    const sub = validSub(body.sub);
    if (!sub) return json({ ok: false }, 400);
    const p = await this.loadP();
    p.subs = p.subs.filter(s => s.endpoint !== sub.endpoint);
    if (!body.off) p.subs.unshift(sub);
    p.subs = p.subs.slice(0, 6); // a few devices each
    await this.saveP();
    return json({ ok: true });
  }
  private async playerNotify(msg: { title: string; body: string; url: string; tag: string; kind: string }): Promise<Response> {
    const p = await this.loadP();
    if (!p.subs.length) return json({ sent: 0 });
    const keys = await this.getVapid();
    let sent = 0, dropped = false;
    for (const sub of p.subs.slice()) {
      try {
        const status = await sendPush(sub, msg, keys, PUSH_SUBJECT, msg.kind === 'chat' ? undefined : msg.tag);
        console.log(`castle push ${msg.kind} -> ${new URL(sub.endpoint).hostname} ${status}`);
        if (status === 404 || status === 410) { p.subs = p.subs.filter(s => s !== sub); dropped = true; }
        else if (status < 300) sent++;
      } catch { /* the push service didn't answer: try again next time */ }
    }
    if (dropped) await this.saveP();
    return json({ sent });
  }
  private async playerGames(token: string): Promise<Response> {
    const p = await this.loadP();
    const codes = Object.keys(p.games).sort((a, b) => p.games[b] - p.games[a]).slice(0, 20);
    const out = await Promise.all(codes.map(async code => {
      try {
        const r = await this.stub(code).fetch(`https://castle/summary?p=${encodeURIComponent(token)}`, { headers: { 'X-Castle-Code': code } });
        if (r.status === 404) return { code, gone: true };
        return await r.json();
      } catch { return null; }
    }));
    const gone = out.filter(x => x && (x as { gone?: boolean }).gone).map(x => (x as { code: string }).code);
    if (gone.length) { for (const c of gone) delete p.games[c]; await this.saveP(); }
    return json({ games: out.filter(x => x && !(x as { gone?: boolean }).gone), push: p.subs.length > 0 });
  }

  // ---------------- the server's push identity ----------------
  private async ownVapid(): Promise<VapidKeys> {
    let k = await this.ctx.storage.get<VapidKeys>('vapid');
    if (!k) { k = await makeVapidKeys(); await this.ctx.storage.put('vapid', k); }
    return k;
  }
  private async getVapid(): Promise<VapidKeys> {
    if (!this.vapid) this.vapid = await (await this.stub('__vapid').fetch('https://castle/vapid')).json() as VapidKeys;
    return this.vapid;
  }
}

/** Requests under /castle/ws/ and /castle/api/, or null when the path isn't one of ours. */
export async function handleCastle(req: Request, url: URL, ns: DurableObjectNamespace): Promise<Response | null> {
  const path = url.pathname;
  if (!path.startsWith('/castle/ws/') && !path.startsWith('/castle/api/') && path !== '/castle/app.webmanifest') return null;
  const stub = (name: string) => ns.get(ns.idFromName(name));
  // Only the game's own pages may call in.
  const origin = req.headers.get('Origin');
  if (origin) {
    try { if (new URL(origin).hostname !== url.hostname) return new Response('Forbidden', { status: 403 }); }
    catch { return new Response('Forbidden', { status: 403 }); }
  }
  if (path.startsWith('/castle/ws/')) {
    const code = path.slice('/castle/ws/'.length).toUpperCase();
    if (!CODE_RE.test(code)) return new Response('Unknown game', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const fwd = new Request(req); fwd.headers.set('X-Castle-Code', code);
    return stub(code).fetch(fwd);
  }
  // The Home Screen app's manifest. It carries the player's key into the installed app, because
  // on iPhone the Home Screen app keeps its storage apart from Safari's.
  if (path === '/castle/app.webmanifest') {
    const p = url.searchParams.get('p') ?? '';
    const start = KEY_RE.test(p) ? `/castle/?p=${p}` : '/castle/';
    return new Response(JSON.stringify({
      name: "Castle's Gammon Salmon", short_name: 'Gammon Salmon', id: '/castle/', start_url: start, scope: '/castle/',
      display: 'standalone', background_color: '#ffe066', theme_color: '#ffd400',
      icons: [
        { src: '/castle/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/castle/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    }), { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store' } });
  }
  if (path === '/castle/api/vapid') {
    const k = await (await stub('__vapid').fetch('https://castle/vapid')).json() as VapidKeys;
    return new Response(JSON.stringify({ key: k.publicKey }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } });
  }
  if (path === '/castle/api/games' && req.method === 'GET') {
    const p = url.searchParams.get('p') ?? '';
    if (!KEY_RE.test(p)) return json({ games: [] });
    return stub('P:' + p).fetch(`https://castle/p/games?p=${encodeURIComponent(p)}`);
  }
  if (path === '/castle/api/push' && req.method === 'POST') {
    const text = await req.text();
    if (text.length > 4000) return json({ ok: false }, 413);
    let body: { p?: string; sub?: unknown; off?: boolean };
    try { body = JSON.parse(text); } catch { return json({ ok: false }, 400); }
    if (!body.p || !KEY_RE.test(body.p)) return json({ ok: false }, 400);
    return stub('P:' + body.p).fetch('https://castle/p/sub', { method: 'POST', body: JSON.stringify({ sub: body.sub, off: !!body.off }) });
  }
  return new Response('Not found', { status: 404 });
}
