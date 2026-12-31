// Castle's Gammon Salmon: online games between friends.
// Each game is one Durable Object ("room"), named by its invite code. The room rolls the dice and
// checks every move with the same rules engine the game page uses, so nobody can cheat by
// editing the page. Players talk to it over a WebSocket at /castle/ws/<CODE>.
import { DurableObject } from 'cloudflare:workers';
// The game's own rules engine (plain JS, shared with the page). Loading it sets globalThis.Gammon.
import '../../public/castle/engine.js';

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
interface Game {
  tokens: (string | null)[];        // each player's private seat key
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
}

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const IDLE_MS = 14 * 24 * 3600 * 1000; // rooms tidy themselves away after two weeks unused

function rollDie(): number {
  const a = new Uint8Array(1);
  do crypto.getRandomValues(a); while (a[0] >= 252);
  return 1 + (a[0] % 6);
}

function cleanName(v: unknown): string {
  const s = String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
  return s || 'Friend';
}

export class CastleRoom extends DurableObject {
  private g: Game | null = null;

  private async load(): Promise<Game | null> {
    if (!this.g) this.g = (await this.ctx.storage.get<Game>('g')) ?? null;
    return this.g;
  }

  private async save(): Promise<void> {
    if (!this.g) return;
    this.g.seq++;
    await this.ctx.storage.put('g', this.g);
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
  }

  async alarm(): Promise<void> {
    this.g = null;
    await this.ctx.storage.deleteAll();
  }

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private seatOf(ws: WebSocket): Seat | null {
    const a = ws.deserializeAttachment() as { seat?: Seat } | null;
    return a && (a.seat === 0 || a.seat === 1) ? a.seat : null;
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
      resigned: g.resigned, score: g.score, rematch: g.rematch, doubles: g.doubles,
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

  // Board from the player on turn's side.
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

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string' || raw.length > 2000) return;
    let msg: Record<string, unknown>;
    try { msg = JSON.parse(raw); } catch { return; }
    let g = await this.load();

    if (msg.t === 'hello') {
      const token = String(msg.token ?? '');
      if (!/^[a-zA-Z0-9]{16,64}$/.test(token)) return this.send(ws, { t: 'error', msg: 'Bad player key.' });
      if (!g) {
        g = this.g = {
          tokens: [token, null], names: [cleanName(msg.name), ''], phase: 'waiting', board: Gammon.initial(), turn: 0,
          dice: null, opening: null, last: null, seq: 0, game: 0, winner: null, kind: 0, resigned: false,
          score: [0, 0], rematch: [false, false], doubles: [0, 0],
        };
      }
      let seat = g.tokens.indexOf(token) as Seat | -1;
      if (seat === -1 && g.tokens[1] === null) { g.tokens[1] = token; seat = 1; }
      if (seat === -1) return this.send(ws, { t: 'error', msg: 'This game already has two players. Ask your friend for a new invite.' });
      g.names[seat] = cleanName(msg.name);
      ws.serializeAttachment({ seat });
      if (g.phase === 'waiting' && g.tokens[0] && g.tokens[1]) this.newGame(g);
      await this.save();
      return this.broadcast();
    }

    const seat = this.seatOf(ws);
    if (seat === null || !g) return;

    if (msg.t === 'emote') {
      const e = String(msg.e ?? '').slice(0, 8);
      if (!['👏', '😂', '😱', '🐟', '🔥', '😤', '🙏', '👋'].includes(e)) return;
      for (const o of this.ctx.getWebSockets()) if (this.seatOf(o) !== null) this.send(o, { t: 'emote', seat, e });
      return;
    }
    if (msg.t === 'rematch' && g.phase === 'over') {
      g.rematch[seat] = true;
      if (g.rematch[0] && g.rematch[1]) this.newGame(g);
      await this.save();
      return this.broadcast();
    }
    if (g.phase !== 'play') return;
    if (msg.t === 'resign') {
      this.finish(g, (1 - seat) as Seat, 1, true);
      await this.save();
      return this.broadcast();
    }
    if (seat !== g.turn) return this.send(ws, { t: 'error', msg: "It's not your turn." });

    if (msg.t === 'roll' && !g.dice) {
      g.dice = [rollDie(), rollDie()];
      if (g.dice[0] === g.dice[1]) g.doubles[seat]++;
      g.last = null;
      this.autoPass(g);
      await this.save();
      return this.broadcast();
    }

    if (msg.t === 'move' && g.dice && Array.isArray(msg.moves)) {
      const sent = (msg.moves as unknown[]).slice(0, 4).map(m => Array.isArray(m) ? [Number(m[0]), Number(m[1])] : [NaN, NaN]);
      const plays = Gammon.legalPlays(this.moverBoard(g), g.dice[0], g.dice[1], false);
      const play = plays.find(p => p.moves.length === sent.length && p.moves.every((m, i) => m.f === sent[i][0] && m.t === sent[i][1]));
      if (!play) return this.send(ws, { t: 'error', msg: "That move isn't allowed.", resync: true });
      g.last = { seat, dice: g.dice, moves: play.moves.map(m => ({ f: m.f, t: m.t, d: m.d, hit: m.hit })) };
      this.setFromMover(g, play.s);
      if (Gammon.winner(play.s) === 0) {
        this.finish(g, seat, Gammon.winKind(play.s, false), false);
      } else {
        g.turn = (1 - seat) as Seat;
        g.dice = null;
      }
      await this.save();
      return this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try { ws.close(); } catch { /* already closed */ }
    // tell the other player their friend dropped off
    await this.load();
    this.broadcast();
  }
}

/** /castle/ws/<CODE>: hand the WebSocket to that game's room. */
export async function handleCastleSocket(req: Request, url: URL, ns: DurableObjectNamespace): Promise<Response> {
  const code = url.pathname.slice('/castle/ws/'.length).toUpperCase();
  if (!CODE_RE.test(code)) return new Response('Unknown game', { status: 404 });
  if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
  // Only the game's own pages may open a room.
  const origin = req.headers.get('Origin');
  if (origin) {
    try { if (new URL(origin).hostname !== url.hostname) return new Response('Forbidden', { status: 403 }); }
    catch { return new Response('Forbidden', { status: 403 }); }
  }
  return ns.get(ns.idFromName(code)).fetch(req);
}
