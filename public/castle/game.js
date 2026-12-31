/* Castle's Gammon Salmon: the page (menu, board, turns). Rules and bots live in engine.js. */
(function () {
  'use strict';
  const E = window.Gammon;
  if (window.GAMMON_NET) E.setNet(window.GAMMON_NET);
  const S = E.STRATEGIES;

  // ---------------- The roster ----------------
  const BOTS = [
    {
      id: 'waffles', face: '🐶', name: 'Obii', tier: 'Hilariously easy', level: 1,
      bio: 'A very good dog in a tiny crown. Pushes checkers around with a nose and hopes for the best.',
      strat: S.random,
      lines: {
        intro: ['Bork! (Obii has knocked the dice off the table.)', '*sniffs the board suspiciously*', 'Obii wags. Obii does not know the rules. Obii does not care.'],
        hitYou: ['BORK BORK! (Obii seems as surprised as you are.)', '*accidentally hits you, then does a celebratory tail chase*'],
        gotHit: ['*whimpers, then immediately forgets about it*', 'Bork? :('],
        doubles: ['*zoomies*', 'BORK x4!'],
        win: ['Obii has won?! Obii is getting a treat. You are not.'],
        lose: ['*rolls over for belly rubs* Good game, human.', 'Bork. (Translation: rematch, but with snacks.)'],
        think: ['*chewing on a checker*', '*staring at a butterfly*']
      }
    },
    {
      id: 'barnacle', face: '🦜', name: 'Roy', tier: 'Very easy', level: 2,
      bio: 'A pirate parrot who has plundered every checker in sight and planned none of it. Hits first, thinks never.',
      strat: S.hitter,
      lines: {
        intro: ['SQUAWK! Prepare to be boarded!', 'Arr, I smell blots on the horizon!'],
        hitYou: ['SQUAWK! Walk the plank, ye landlubber!', 'Har har! To the bar with ye!', 'Plunder! PLUNDER!'],
        gotHit: ['Mutiny! MUTINY!', 'Shiver me feathers!'],
        doubles: ['Doubles! Fire all cannons!', 'A double broadside!'],
        win: ['The seas belong to Roy! Pieces of eight! Pieces of eight!'],
        lose: ['Scuttled... I be needin\' a cracker.', 'Ye fight like a seagull. A clever seagull. Arr.'],
        think: ['*polishing a tiny hook*', 'Which one can I hit, which one can I hit...']
      }
    },
    {
      id: 'fortuna', face: '🔮', name: 'Madame Fortuna', tier: 'Easy', level: 3,
      bio: 'Reads tea leaves to choose her moves. The tea leaves are sometimes right.',
      strat: S.noisy(14),
      lines: {
        intro: ['I have foreseen this game. I will not tell you how it ends.', 'The spirits say... you take your sugar in tea. Two lumps.'],
        hitYou: ['The cards said you would land on the bar. The cards are never wrong.', 'Ooooh, I sensed that one coming.'],
        gotHit: ['The tea leaves did NOT mention this.', 'Mercury must be in retrograde.'],
        doubles: ['Doubles! The crystal ball glows!', 'As prophesied!'],
        win: ['Fate has spoken. Also I got some nice rolls.'],
        lose: ['I foresaw this. Definitely. I just chose not to say.', 'Your aura is very... backgammon-shaped.'],
        think: ['*swirls a teacup dramatically*', 'The mists are parting...', '*consults a tarot card labelled "THE SEVEN POINT"*']
      }
    },
    {
      id: 'doug', face: '🧮', name: 'Doug from Accounting', tier: 'Medium', level: 4,
      bio: 'Counts pips like they\'re expense reports. Terrified of risk. Has never once left a blot unaudited.',
      strat: S.racer,
      lines: {
        intro: ['Hi. I\'ve prepared a spreadsheet for this game.', 'Let\'s keep this low-risk, okay? Okay.'],
        hitYou: ['Sorry. That was... a necessary adjustment.', 'Per my last move, you\'re on the bar.'],
        gotHit: ['That\'s going in the incident report.', 'This was not in the forecast.'],
        doubles: ['Doubles. Statistically, a 1 in 6 event. Noted.', 'A favourable variance.'],
        win: ['The numbers balanced. They always balance. Good game.'],
        lose: ['I\'ll need to revise my projections.', 'Could you sign off on this loss? Initial here.'],
        think: ['*clacking calculator*', 'Carry the one...', 'Pip count: concerning.']
      }
    },
    {
      id: 'dolores', face: '👒', name: 'Duchess Dolores', tier: 'Tricky', level: 5,
      bio: 'Learned the game at a country estate in 1974 and has not lost to a guest since. Very polite. Very ruthless.',
      strat: S.noisy(1.5),
      lines: {
        intro: ['Charmed, darling. Shall we? Do try to keep up.', 'More tea? You\'ll need your strength.'],
        hitYou: ['Oh dear, was that your checker? How careless of it.', 'Do pop along to the bar, darling.'],
        gotHit: ['How terribly rude. I shall remember that.', 'Well! I never.'],
        doubles: ['How fortunate. For me.', 'Delightful.'],
        win: ['Splendid game, darling. Do come again. Lose again.'],
        lose: ['Well played, I suppose. I shall be writing to your mother.', 'Hmph. The cucumber sandwiches distracted me.'],
        think: ['*sips tea, pinky out*', 'Hmm, decisions, decisions...']
      }
    },
    {
      id: 'yolk', face: '🥚', name: 'Grandmaster Yolk', tier: 'Hard', level: 6,
      bio: 'A serious egg who played itself 200,000 times in the dark. Speaks rarely. Cracks never.',
      strat: S.net(0),
      lines: {
        intro: ['…', 'I have been waiting for an opponent. The shells were not enough.'],
        hitYou: ['Inevitable.', 'You should not have left that there.'],
        gotHit: ['A hairline crack. Nothing more.', 'Interesting.'],
        doubles: ['Expected value: favourable.', '…good.'],
        win: ['The yolk abides.'],
        lose: ['Impressive. I will need to go back to the carton and think.', 'You have scrambled me. Well done.'],
        think: ['*silent egg contemplation*', '*a single bead of condensation forms*']
      }
    },
    {
      id: 'salmon', face: '🐟', name: 'Ray', tier: 'World famous', level: 7, boss: true,
      bio: 'The world-famous Gammon Salmon. Legend of the river circuit. Swims upstream through every position, looking two moves ahead. Almost unbeatable.',
      strat: S.netDeep(10),
      lines: {
        intro: ['Ah. A challenger swims into my river.', 'I have played on every riverbank in the world. Show me what you have.', 'Castle sends another one. How lovely.'],
        hitYou: ['Swept downstream.', 'The current takes you.', 'Splash.'],
        gotHit: ['A lucky cast, angler.', 'Hm. You have teeth.'],
        doubles: ['The river provides.', 'Upstream, double time.'],
        win: ['Every salmon returns to where it began, and so do you: back to the start. Good game.', 'Gammon. Salmon. Gammon Salmon.'],
        lose: ['…Impossible. You have beaten Ray, the Gammon Salmon. Castle will hear of this.', 'I bow my fins to you. Truly remarkable.'],
        think: ['*swims in a slow circle*', '*peers two moves into the future*', 'Hmmmm.']
      }
    }
  ];

  // ---------------- Persistence ----------------
  const REC_KEY = 'castle-gammon-salmon-records';
  let records = {};
  try { records = JSON.parse(localStorage.getItem(REC_KEY) || '{}'); } catch (e) { records = {}; }
  function saveRec() { try { localStorage.setItem(REC_KEY, JSON.stringify(records)); } catch (e) {} }

  // ---------------- Menu ----------------
  const $ = id => document.getElementById(id);
  function renderRoster() {
    const r = $('roster'); r.innerHTML = '';
    BOTS.forEach(bot => {
      const rec = records[bot.id] || { w: 0, l: 0 };
      const el = document.createElement('button');
      el.className = 'card' + (bot.boss ? ' boss' : '');
      el.innerHTML = `<div class="face">${bot.face}</div><div class="name">${bot.name}</div>
        <div class="tier">${bot.tier}</div><div class="bio">${bot.bio}</div>
        <div class="meter" title="Difficulty">${'🐟'.repeat(bot.level)}<span style="opacity:.2">${'🐟'.repeat(7 - bot.level)}</span></div>
        <div class="rec">Your record: ${rec.w} W · ${rec.l} L${rec.w && bot.boss ? ' 👑' : ''}</div>`;
      el.onclick = () => startGame(bot);
      r.appendChild(el);
    });
  }

  // ---------------- Game state ----------------
  // pos is always in the HUMAN's perspective: b>0 human (yellow), b<0 bot (salmon). bar[0]/off[0] human.
  let bot = null, pos = null, phase = 'idle';
  let dice = [], plays = [], prefix = [], selected = null, usedDice = [], openingDice = null;
  let busy = false, gid = 0, lastBotMove = null;
  let botArrows = [], botMoveText = [], doubles = [0, 0], mover = null, shownDice = '', hintArrows = [];
  // run a callback later, but only if we're still in the same game
  function later(fn, ms) { const g = gid; setTimeout(() => { if (g === gid) fn(); }, ms); }

  function say(kind) {
    const arr = bot.lines[kind]; if (!arr) return;
    const b = $('bubble');
    b.textContent = arr[Math.floor(Math.random() * arr.length)];
    b.classList.remove('talk'); void b.offsetWidth; b.classList.add('talk');
  }
  // ---- pageantry helpers (fx.js) ----
  const fx = window.FX || { sound() {}, burst() {}, confetti() {}, banner() {}, pop() {}, shake() {} };
  // board drawing units -> a point on the screen (works for the turned board too)
  function toScreen(x, y) {
    const svg = $('board'), root = portrait() ? svg.firstElementChild : svg;
    const m = root && root.getScreenCTM(); if (!m) return [innerWidth / 2, innerHeight / 2];
    const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const r = pt.matrixTransform(m);
    return [r.x, r.y];
  }
  function humanSpotXY(t) {
    if (t === 0) return [TRAY_X + TRAY_W / 2, BOT - 60];
    return [ptX(t), isBottom(t) ? BOT - R : TOP + R];
  }
  function diceFanfare(d, who) {
    fx.sound('dice');
    if (d[0] !== d[1]) return;
    setTimeout(() => fx.sound('doubles'), 260);
    fx.banner(who === 'you' ? `🎲 DOUBLE ${d[0]}s! 🎲` : `${bot.face} ${bot.name} rolled double ${d[0]}s`, who === 'you' ? 'gold' : 'salmon');
    const [x, y] = toScreen(who === 'you' ? RX + 3 * PW : LX + 3 * PW, (TOP + BOT) / 2);
    fx.burst(x, y, 30);
  }
  function status(t) { $('status').textContent = t; }

  function startGame(b) {
    bot = b; gid++; busy = false; lastBotMove = null; openingDice = null; botArrows = []; botMoveText = []; doubles = [0, 0]; mover = null;
    document.body.classList.add('playing');
    later(updateLayoutBits, 0);
    $('menu').style.display = 'none'; $('game').style.display = 'block'; $('modal').style.display = 'none';
    $('oppFace').textContent = b.face; $('oppName').textContent = b.name;
    pos = E.initial(); dice = []; plays = []; prefix = []; selected = null; usedDice = [];
    say('intro');
    phase = 'opening';
    status('Roll to see who goes first.');
    updateButtons(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Fair dice from the browser's cryptographic random generator (same source for you and the bots;
  // the bots never see a roll before it happens).
  function roll() {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint8Array(1);
      do { crypto.getRandomValues(a); } while (a[0] >= 252); // 252 = 6 * 42, keeps every face equally likely
      return 1 + (a[0] % 6);
    }
    return 1 + Math.floor(Math.random() * 6);
  }

  function onRoll() {
    if (busy) return;
    if (phase === 'opening') {
      let a, c; do { a = roll(); c = roll(); } while (a === c); // re-roll ties
      openingDice = [a, c];
      dice = []; render();
      if (a > c) {
        status(`You rolled ${a}, ${bot.name} rolled ${c}. You go first!`);
        fx.sound('dice'); fx.banner('🟡 You go first!', 'gold');
        beginHumanTurn([a, c]);
      } else {
        status(`You rolled ${a}, ${bot.name} rolled ${c}. ${bot.name} goes first.`);
        fx.sound('dice'); fx.banner(`${bot.face} ${bot.name} goes first`, 'salmon');
        phase = 'bot'; updateButtons(); render();
        later(() => botTurn([c, a], true), 1100);
      }
      return;
    }
    if (phase === 'human-roll') {
      if (net) { if (!net.pending) { net.pending = true; netSend({ t: 'roll' }); updateButtons(); } return; }
      const d = [roll(), roll()]; diceFanfare(d, 'you'); beginHumanTurn(d);
    }
  }

  function beginHumanTurn(d) {
    openingDice = null; botArrows = []; lastBotMove = null; hintArrows = [];
    dice = d; usedDice = [];
    if (d[0] === d[1]) doubles[0]++;
    plays = E.legalPlays(pos, d[0], d[1], false);
    prefix = []; selected = null;
    phase = 'human-move';
    if (plays[0].moves.length === 0) {
      status(`You rolled ${d[0]}-${d[1]}. No legal moves. Passing...`);
      updateButtons(); render();
      busy = true;
      later(() => { busy = false; endHumanTurn(); }, 1600);
      return;
    }
    status(`You rolled ${d[0]}-${d[1]}${d[0] === d[1] ? ' (doubles!)' : ''}. Tap a checker to move it.`);
    updateButtons(); render();
  }

  function curPos() {
    let s = pos;
    for (const m of prefix) s = E.applyStep(s, m.f, m.t).s;
    return s;
  }
  function matchingPlays() {
    return plays.filter(p => prefix.every((m, i) => p.moves[i] && p.moves[i].f === m.f && p.moves[i].t === m.t && p.moves[i].d === m.d));
  }
  function nextSteps() {
    const k = prefix.length, out = [];
    for (const p of matchingPlays()) {
      const m = p.moves[k];
      if (m && !out.some(o => o.f === m.f && o.t === m.t && o.d === m.d)) out.push(m);
    }
    return out;
  }
  function turnComplete() { return phase === 'human-move' && !busy && plays.length && plays[0].moves.length > 0 && nextSteps().length === 0; }

  function clickSpot(spot) {
    if (phase !== 'human-move' || busy) return;
    const steps = nextSteps();
    if (selected !== null) {
      const cands = steps.filter(m => m.f === selected && m.t === spot).sort((a, c) => a.d - c.d);
      if (cands.length) { doStep(cands[0]); return; }
    }
    if (steps.some(m => m.f === spot)) {
      selected = (selected === spot) ? null : spot;
      render(); return;
    }
    selected = null; render();
  }

  function doStep(m) {
    botArrows = []; lastBotMove = null; hintArrows = [];
    prefix.push(m);
    selected = null;
    if (m.hit) say('gotHit');
    {
      const [x, y] = toScreen(...humanSpotXY(m.t));
      if (m.hit) { fx.sound('hit'); fx.pop(x, y, 'POW!', 'pow'); fx.burst(x, y, 26); fx.shake(document.querySelector('.boardwrap')); }
      else if (m.t === 0) { fx.sound('off'); fx.burst(x, y, 18); fx.pop(x, y, '+1 off', 'off'); }
      else fx.sound('clack');
    }
    // keep the checker selected if it can keep moving from its new spot (feels nicer)
    if (m.t !== 0 && nextSteps().some(x => x.f === m.t)) selected = m.t;
    const after = curPos();
    if (E.winner(after) === 0) {
      if (net) { endHumanTurn(); return; }
      pos = after; prefix = []; endGame(true); return;
    }
    if (turnComplete()) status('Turn complete. Press End turn (or Undo).');
    else status('Keep going…');
    updateButtons(); render();
  }

  // 💡 Hint: the best way to finish this turn, according to Grandmaster Yolk's brain
  function onHint() {
    if (phase !== 'human-move' || busy) return;
    const cands = matchingPlays();
    if (!cands.length || !cands[0].moves.length) return;
    let best = cands[0], bv = -1;
    const seen = new Set();
    for (const p of cands) {
      const k = E.key(p.s); if (seen.has(k)) continue; seen.add(k);
      const v = E.netValue(p.s); if (v > bv) { bv = v; best = p; }
    }
    const rest = best.moves.slice(prefix.length);
    if (!rest.length) return;
    hintArrows = [];
    let st = curPos();
    const words = [];
    for (const m of rest) {
      const a = humanXY(st, m.f, false);
      const z = humanXY(st, m.t, true);
      hintArrows.push([a[0], a[1], z[0], z[1]]);
      words.push(`${m.f === 25 ? 'bar' : m.f}→${m.t === 0 ? 'off' : m.t}${m.hit ? ' (hit!)' : ''}`);
      st = E.applyStep(st, m.f, m.t).s;
    }
    selected = null;
    status(`💡 Try: ${words.join(', ')}. Follow the green arrows.`);
    fx.sound('turn');
    render();
  }
  // where one of YOUR checkers sits, or will land
  function humanXY(st, spot, arriving) {
    const gap = R * 2 - 2, bx = BAR_X + BARW / 2;
    if (spot === 25) { const k = Math.max(0, Math.min(st.bar[0], 4) - 1); return [bx, BOT - 40 - R - k * gap]; }
    if (spot === 0) return [TRAY_X + TRAY_W / 2, BOT - 14 - st.off[0] * 16];
    const v = st.b[spot], mine = v > 0 ? v : 0;
    const k = arriving ? Math.min(mine, 4) : Math.max(0, Math.min(mine, 5) - 1);
    return isBottom(spot) ? [ptX(spot), BOT - R - k * gap] : [ptX(spot), TOP + R + k * gap];
  }

  function onUndo() {
    if (phase !== 'human-move' || !prefix.length || busy) return;
    prefix.pop(); selected = null; hintArrows = []; status('Undone.'); updateButtons(); render();
  }

  function onDone() {
    if (!turnComplete() || busy) return;
    endHumanTurn();
  }

  function endHumanTurn() {
    if (net) {
      netSend({ t: 'move', moves: prefix.map(m => [m.f, m.t]) });
      pos = curPos(); prefix = []; selected = null; dice = []; hintArrows = [];
      phase = 'bot';
      status(pushOn() ? `Move sent! 📨 You can close the game: we'll ping you when ${bot.name} has played.` : `Move sent! Waiting for ${bot.name}… (tap 🔔 on the menu to get pinged instead of waiting)`);
      updateButtons(); render();
      return;
    }
    pos = curPos(); prefix = []; selected = null; dice = []; hintArrows = [];
    phase = 'bot'; updateButtons(); render();
    later(() => botTurn([roll(), roll()]), 500);
  }

  function botTurn(d, fromOpening) {
    if (phase !== 'bot') return;
    dice = d.slice(); usedDice = [];
    if (d[0] === d[1] && !fromOpening) doubles[1]++;
    botArrows = []; botMoveText = []; lastBotMove = null;
    const bs = E.flip(pos);
    say('think');
    status(`${bot.name} rolled ${d[0]}-${d[1]}${d[0] === d[1] ? ' (doubles)' : ''}…`);
    render();
    if (d[0] === d[1] && Math.random() < 0.5) later(() => say('doubles'), 300);
    if (fromOpening) fx.sound('clack'); else diceFanfare(d, 'bot');
    const thinkStart = performance.now();
    later(() => {
      const play = E.chooseBotPlay(bot.strat, bs, d[0], d[1]);
      const elapsed = performance.now() - thinkStart;
      const delay = Math.max(0, 1000 - elapsed);
      later(() => animateBot(bs, play, 0), delay);
    }, 60);
  }

  function animateBot(bs, play, i, done) {
    if (phase !== 'bot') return;
    if (done && i >= play.moves.length) { done(); return; }
    if (play.moves.length === 0) {
      status(`${bot.name} can't move.`);
      later(() => toHuman(), 900);
      return;
    }
    if (i >= play.moves.length) { toHuman(); return; }
    const m = play.moves[i];
    const r = E.applyStep(bs, m.f, m.t);
    const fs = m.f === 25 ? 'bbar' : 25 - m.f, ts = m.t === 0 ? 'boff' : 25 - m.t;
    const a = spotXY(pos, fs, false), z = spotXY(pos, ts, true);
    // draw the board without the moving checker, then slide it across
    const temp = E.clone(pos);
    if (fs === 'bbar') temp.bar[1]--; else temp.b[fs]++;
    mover = { x: a[0], y: a[1] };
    render(temp);
    const t0 = performance.now(), DUR = 480, g = gid;
    const step = now => {
      if (g !== gid) return;
      const k = Math.min(1, (now - t0) / DUR), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const el = document.getElementById('mover');
      if (el) el.setAttribute('transform', `translate(${a[0] + (z[0] - a[0]) * e} ${a[1] + (z[1] - a[1]) * e})`);
      if (k < 1) { requestAnimationFrame(step); return; }
      mover = null;
      usedDice.push(m.d);
      if (r.hit) {
        say('hitYou'); status(`${bot.name} hit you! 💥`);
        const [x, y] = toScreen(z[0], z[1]);
        fx.sound('ouch'); fx.pop(x, y, '💥 HIT!', 'hit'); fx.burst(x, y, 30); fx.shake(document.querySelector('.boardwrap'), true);
      } else if (ts === 'boff') fx.sound('off');
      else fx.sound('clack');
      pos = E.flip(r.s);
      lastBotMove = { f: fs, t: ts };
      botArrows.push([a[0], a[1], z[0], z[1]]);
      botMoveText.push(`${fs === 'bbar' ? 'bar' : fs}→${ts === 'boff' ? 'off' : ts}${r.hit ? ' (hit!)' : ''}`);
      render();
      if (!done && E.winner(r.s) === 0) { later(() => endGame(false), 500); return; }
      later(() => animateBot(r.s, play, i + 1, done), 380);
    };
    requestAnimationFrame(step);
  }

  // Where a checker sits (or will land) on the board, in board coordinates.
  function spotXY(st, spot, arriving) {
    const gap = R * 2 - 2, bx = BAR_X + BARW / 2;
    if (spot === 'bbar') { const k = arriving ? Math.min(st.bar[1], 3) : Math.min(st.bar[1], 4) - 1; return [bx, TOP + 40 + R + k * gap]; }
    if (spot === 'boff') return [TRAY_X + TRAY_W / 2, TOP + 8 + st.off[1] * 16];
    const v = st.b[spot], botHere = v < 0 ? -v : 0;
    const k = arriving ? Math.min(botHere, 4) : Math.min(botHere, 5) - 1;
    return isBottom(spot) ? [ptX(spot), BOT - R - k * gap] : [ptX(spot), TOP + R + k * gap];
  }
  function toHuman() {
    usedDice = [];
    phase = 'human-roll';
    fx.sound('turn');
    status(botMoveText.length ? `${bot.name} played ${dice[0]}-${dice[1]}: ${botMoveText.join(', ')}. Your turn, roll!` : 'Your turn. Roll!');
    updateButtons(); render();
  }

  function onResign() {
    if (!['human-roll', 'human-move', 'bot'].includes(phase)) return;
    if (!confirm(`Resign this game? It counts as a loss against ${bot.name}.`)) return;
    if (net) { netSend({ t: 'resign' }); return; }
    gid++; mover = null; busy = false; prefix = []; selected = null; botArrows = [];
    endGame(false, true);
  }

  function endGame(humanWon, resigned) {
    phase = 'over'; updateButtons(); render();
    // winKind needs perspective: pos is human perspective
    const kind = resigned ? 1 : humanWon ? E.winKind(pos, false) : E.winKind(E.flip(pos), false);
    const label = ['', 'a single game', 'a GAMMON', 'a BACKGAMMON'][kind];
    const rec = records[bot.id] || (records[bot.id] = { w: 0, l: 0 });
    if (humanWon) rec.w++; else rec.l++;
    saveRec();
    say(humanWon ? 'lose' : 'win');
    if (humanWon) {
      fx.sound('win');
      fx.banner(kind === 3 ? '🐟 BACKGAMMON!!! 🐟' : kind === 2 ? '🎉 GAMMON! 🎉' : bot.boss ? '👑 YOU BEAT RAY! 👑' : '🏆 VICTORY! 🏆', 'huge');
      fx.confetti(kind > 1 || bot.boss);
      setTimeout(() => fx.confetti(false), 900);
    } else {
      fx.sound('lose');
      fx.banner(resigned ? `🏳 ${bot.face} ${bot.name} wins` : kind > 1 ? `${bot.face} ${bot.name} gets ${kind === 3 ? 'a BACKGAMMON' : 'a GAMMON'}!` : `${bot.face} ${bot.name} wins`, 'huge salmon');
    }
    $('mFace').textContent = humanWon ? (bot.boss ? '👑' : '🏆') : bot.face;
    $('mTitle').textContent = humanWon ? 'You win!' : resigned ? 'You resigned' : `${bot.name} wins`;
    $('mText').innerHTML = (humanWon ? `You beat <b>${bot.name}</b> with ${label}` : resigned ? `${bot.name} accepts your resignation` : `${bot.name} took ${label}`) +
      ` (${kind} point${kind > 1 ? 's' : ''}).<br><br><i>"${$('bubble').textContent}"</i><br><br>Record vs ${bot.name}: ${rec.w} W · ${rec.l} L`;
    later(() => { $('modal').style.display = 'flex'; }, humanWon ? 2200 : 1600);
  }

  function updateButtons() {
    $('rollBtn').disabled = !(phase === 'opening' || phase === 'human-roll') || busy || !!(net && net.pending);
    $('rollBtn').textContent = phase === 'opening' ? '🎲 Roll for first move' : '🎲 Roll';
    $('undoBtn').disabled = !(phase === 'human-move' && prefix.length > 0);
    $('doneBtn').disabled = !turnComplete();
    document.body.classList.toggle('can-hint', phase === 'human-move' && !turnComplete() && plays.length > 0 && plays[0].moves.length > 0);
    $('resignBtn').disabled = !['human-roll', 'human-move', 'bot'].includes(phase);
    $('menuBtn').textContent = net ? '↩ Menu' : '↩ Opponents';
  }

  // ---------------- Rendering ----------------
  const PW = 62, LX = 18, BARW = 54, TOP = 24, BOT = 644, PH = 260, R = 27;
  const RX = LX + 6 * PW + BARW;           // right half start
  const BOARD_R = RX + 6 * PW;             // right edge of playing area
  const TRAY_X = BOARD_R + 12, TRAY_W = 62;
  const VW = TRAY_X + TRAY_W + 14, VH = BOT + 24; // board size in drawing units
  const BAR_X = LX + 6 * PW;
  function ptX(p) {
    if (p <= 6) return BOARD_R - (p - 0.5) * PW;
    if (p <= 12) return BAR_X - (p - 6.5) * PW;
    if (p <= 18) return LX + (p - 12.5) * PW;
    return RX + (p - 18.5) * PW;
  }
  const isBottom = p => p <= 12;

  function checker(x, y, mine, extra) {
    const fill = mine ? '#ffd400' : '#fa8072', stroke = mine ? '#7a5600' : '#8c2f22', ring = mine ? '#fff09a' : '#ffc2b8';
    return `<g ${extra || ''}><circle cx="${x}" cy="${y + 3}" r="${R}" fill="rgba(0,0,0,.25)"/>
      <circle cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
      <circle cx="${x}" cy="${y}" r="${R - 9}" fill="none" stroke="${ring}" stroke-width="3"/>
      ${mine ? '' : `<path d="M${x - 9} ${y} q6 -7 14 0 q-8 7 -14 0 z M${x + 5} ${y} l6 -5 v10 z" fill="${stroke}" opacity=".55"/>`}</g>`;
  }

  function stack(n, mine, x, bottom, baseY, maxShow) {
    let out = '';
    const show = Math.min(n, maxShow || 5);
    for (let k = 0; k < show; k++) {
      const y = bottom ? baseY - R - k * (R * 2 - 2) : baseY + R + k * (R * 2 - 2);
      out += checker(x, y, mine);
    }
    if (n > show) {
      const y = bottom ? baseY - R - (show - 1) * (R * 2 - 2) : baseY + R + (show - 1) * (R * 2 - 2);
      out += `<text x="${x}" y="${y + 8}" text-anchor="middle" font-size="24" font-weight="700" fill="#3b2a00" ${upright(x, y)}>${n}</text>`;
    }
    return out;
  }

  let animDice = false;
  function dieSVG(x, y, v, used, mine) {
    const s = 52, pip = (cx, cy) => `<circle cx="${x + cx * s}" cy="${y + cy * s}" r="5" fill="${mine ? '#3b2a00' : '#fff'}"/>`;
    const P = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]],
      5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.27, .25], [.73, .25], [.27, .5], [.73, .5], [.27, .75], [.73, .75]] };
    return `<g ${upright(x + s / 2, y + s / 2)}><g class="${animDice ? 'die' : ''}" opacity="${used ? .35 : 1}"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="10" fill="${mine ? '#fffbe6' : '#c4473a'}" stroke="${mine ? '#7a5600' : '#6e1e14'}" stroke-width="3"/>
      ${P[v].map(([a, b]) => pip(a, b)).join('')}</g></g>`;
  }

  // Phones held upright get the board turned on its side so it can be much bigger.
  const uprightPhone = () => window.innerWidth < 820 && window.innerHeight > window.innerWidth * 1.15;
  let classicView = true;
  try { classicView = localStorage.getItem('castle-board-view2') !== 'tall'; } catch (e) {}
  const portrait = () => uprightPhone() && !classicView;
  function updateLayoutBits() {
    document.body.classList.toggle('phone-upright', uprightPhone());
    let seen = false; try { seen = localStorage.getItem('castle-tip2-seen') === '1'; } catch (e) {}
    $('tip').classList.toggle('show', uprightPhone() && !seen && $('game').style.display === 'block');
  }
  function tipSeen() { try { localStorage.setItem('castle-tip2-seen', '1'); } catch (e) {} updateLayoutBits(); }
  const upright = (x, y) => (portrait() ? `transform="rotate(-90 ${x} ${y})"` : '');

  function render(override) {
    const svg = $('board');
    const cur = override || (phase === 'human-move' ? curPos() : pos);
    const steps = phase === 'human-move' ? nextSteps() : [];
    const sources = new Set(steps.map(m => m.f));
    const dests = new Set(selected !== null ? steps.filter(m => m.f === selected).map(m => m.t) : []);
    let h = '';
    // frame
    h += `<rect x="0" y="0" width="${VW}" height="${VH}" rx="22" fill="#8a5a00"/>`;
    h += `<rect x="5" y="5" width="${VW - 10}" height="${VH - 10}" rx="18" fill="#a86f00"/>`;
    h += `<rect x="${LX - 10}" y="${TOP - 10}" width="${6 * PW + 10}" height="${BOT - TOP + 20}" rx="8" fill="#fff4c4"/>`;
    h += `<rect x="${RX}" y="${TOP - 10}" width="${6 * PW + 10}" height="${BOT - TOP + 20}" rx="8" fill="#fff4c4"/>`;
    h += `<rect x="${BAR_X}" y="${TOP - 10}" width="${BARW}" height="${BOT - TOP + 20}" fill="#8a5a00"/>`;
    h += `<rect x="${TRAY_X}" y="${TOP - 10}" width="${TRAY_W}" height="${BOT - TOP + 20}" rx="10" fill="#6e4700"/>`;
    // triangles
    for (let p = 1; p <= 24; p++) {
      const x = ptX(p), bottom = isBottom(p);
      const col = p % 2 ? '#f5b700' : '#ff8c69';
      const yb = bottom ? BOT : TOP, yt = bottom ? BOT - PH : TOP + PH;
      const isDest = dests.has(p), isSrc = sources.has(p) && cur.b[p] > 0;
      h += `<polygon points="${x - PW / 2 + 2},${yb} ${x + PW / 2 - 2},${yb} ${x},${yt}" fill="${col}" ${isDest ? 'stroke="#2e7d32" stroke-width="5"' : ''}/>`;
      if (isDest) h += `<polygon points="${x - PW / 2 + 2},${yb} ${x + PW / 2 - 2},${yb} ${x},${yt}" fill="#7CFC00" opacity=".35"/>`;
      if (lastBotMove && (lastBotMove.f === p || lastBotMove.t === p)) h += `<polygon points="${x - PW / 2 + 2},${yb} ${x + PW / 2 - 2},${yb} ${x},${yt}" fill="#fff" opacity=".35"/>`;
      // point number (human numbering)
      { const ty = bottom ? BOT + 15 : TOP - 15; h += `<text x="${x}" y="${ty + 5}" text-anchor="middle" font-size="15" font-weight="600" fill="#fff4c4" opacity=".85" ${upright(x, ty)}>${p}</text>`; }
      const v = cur.b[p];
      if (v) h += stack(Math.abs(v), v > 0, x, bottom, bottom ? BOT : TOP);
      if (selected === p) {
        const n = Math.min(Math.abs(v), 5), y = bottom ? BOT - R - (n - 1) * (R * 2 - 2) : TOP + R + (n - 1) * (R * 2 - 2);
        h += `<circle cx="${x}" cy="${y}" r="${R + 5}" fill="none" stroke="#2e7d32" stroke-width="5"/>`;
      } else if (isSrc && selected === null) {
        const n = Math.min(Math.abs(v), 5), y = bottom ? BOT - R - (n - 1) * (R * 2 - 2) : TOP + R + (n - 1) * (R * 2 - 2);
        h += `<circle cx="${x}" cy="${y}" r="${R + 4}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" opacity=".9"/>`;
      }
      h += `<rect class="pt" data-spot="${p}" x="${x - PW / 2}" y="${bottom ? BOT - PH - 40 : TOP - 10}" width="${PW}" height="${PH + 50}" fill="transparent"/>`;
    }
    // bar: human bar (spot 25) bottom half of bar, bot bar top half
    const bx = BAR_X + BARW / 2, mid = (TOP + BOT) / 2;
    if (cur.bar[1]) h += stack(cur.bar[1], false, bx, false, TOP + 40, 4);
    if (cur.bar[0]) h += stack(cur.bar[0], true, bx, true, BOT - 40, 4);
    if (sources.has(25)) h += `<circle cx="${bx}" cy="${BOT - 40 - R}" r="${R + 5}" fill="none" stroke="${selected === 25 ? '#2e7d32' : '#fff'}" stroke-width="4" ${selected === 25 ? '' : 'stroke-dasharray="6 5"'}/>`;
    h += `<rect class="pt" data-spot="25" x="${BAR_X}" y="${mid}" width="${BARW}" height="${BOT - mid}" fill="transparent"/>`;
    // off tray
    const tx = TRAY_X + TRAY_W / 2;
    const offDest = dests.has(0);
    for (let k = 0; k < cur.off[0]; k++) h += `<rect x="${TRAY_X + 10}" y="${BOT - 14 - k * 16}" width="${TRAY_W - 20}" height="13" rx="4" fill="#ffd400" stroke="#7a5600" stroke-width="2"/>`;
    for (let k = 0; k < cur.off[1]; k++) h += `<rect x="${TRAY_X + 10}" y="${TOP + 2 + k * 16}" width="${TRAY_W - 20}" height="13" rx="4" fill="#fa8072" stroke="#8c2f22" stroke-width="2"/>`;
    if (offDest) h += `<rect x="${TRAY_X + 3}" y="${mid}" width="${TRAY_W - 6}" height="${BOT - mid + 6}" rx="8" fill="#7CFC00" opacity=".35" stroke="#2e7d32" stroke-width="5"/>
      <text x="${tx}" y="${mid + 40}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff" ${upright(tx, mid + 34)}>OFF</text>`;
    h += `<rect class="pt" data-spot="0" x="${TRAY_X}" y="${mid}" width="${TRAY_W}" height="${BOT - mid + 10}" fill="transparent"/>`;
    // home labels
    // dice
    const showDice = openingDice ? null : dice;
    // only play the roll-in animation the first time a new roll is drawn
    const diceKey = JSON.stringify([openingDice, dice, phase === 'human-move']);
    animDice = diceKey !== shownDice; shownDice = diceKey;
    if (openingDice) {
      h += dieSVG(RX + 3 * PW - 90, mid - 26, openingDice[0], false, true);
      h += dieSVG(RX + 3 * PW + 38, mid - 26, openingDice[1], false, false);
    } else if (showDice && showDice.length) {
      const mine = phase === 'human-move';
      const list = showDice[0] === showDice[1] ? [showDice[0], showDice[0], showDice[0], showDice[0]] : showDice.slice();
      const used = mine ? prefix.map(m => m.d) : usedDice.slice();
      const usedFlags = list.map(v => { const i = used.indexOf(v); if (i >= 0) { used.splice(i, 1); return true; } return false; });
      const cx = mine ? RX + 3 * PW : LX + 3 * PW;
      const total = list.length * 60 - 8;
      list.forEach((v, i) => { h += dieSVG(cx - total / 2 + i * 60, mid - 26, v, usedFlags[i], mine); });
    }
    // arrows showing the opponent's last turn
    if (botArrows.length) {
      h += `<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#b34a3c"/></marker></defs>`;
      // once the opponent's turn is over, the arrows fade out by themselves
      h += `<g class="${phase === 'bot' ? '' : 'arrows-fade'}">`;
      for (const [x1, y1, x2, y2] of botArrows) {
        h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".7"/>`;
        h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b34a3c" stroke-width="6" stroke-linecap="round" marker-end="url(#ah)"/>`;
        h += `<circle cx="${x1}" cy="${y1}" r="7" fill="#b34a3c"/>`;
      }
      h += '</g>';
    }
    if (hintArrows.length && phase === 'human-move') {
      h += `<defs><marker id="hh" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#2e7d32"/></marker></defs><g class="hint-arrows">`;
      hintArrows.forEach(([x1, y1, x2, y2], i) => {
        h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".8"/>`;
        h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2e7d32" stroke-width="7" stroke-linecap="round" marker-end="url(#hh)"/>`;
        h += `<circle cx="${x1}" cy="${y1}" r="13" fill="#2e7d32"/><text x="${x1}" y="${y1 + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#fff" ${upright(x1, y1)}>${i + 1}</text>`;
      });
      h += '</g>';
    }
    if (mover) h += `<g id="mover" transform="translate(${mover.x} ${mover.y})"><circle r="${R + 7}" fill="#fff" opacity=".5"/>${checker(0, 0, false)}</g>`;
    if (portrait()) { svg.setAttribute('viewBox', `0 0 ${VH} ${VW}`); h = `<g transform="translate(${VH} 0) rotate(90)">${h}</g>`; }
    else svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    svg.innerHTML = h;
    const [pm, po] = E.pips(cur);
    $('pipYou').textContent = `🟡 You: ${pm} pips · ${cur.off[0]} off · ${doubles[0]} double${doubles[0] === 1 ? '' : 's'}`;
    $('pipOpp').textContent = `🍣 ${bot ? bot.name : ''}: ${po} pips · ${cur.off[1]} off · ${doubles[1]} double${doubles[1] === 1 ? '' : 's'}`;
  }

  $('board').addEventListener('click', e => {
    const t = e.target.closest('[data-spot]');
    if (t) clickSpot(+t.dataset.spot);
  });
  let lastPortrait = null;
  window.addEventListener('resize', () => { updateLayoutBits(); if (bot && portrait() !== lastPortrait && !mover) { lastPortrait = portrait(); render(); } });
  $('tipOk').onclick = tipSeen;
  $('turnBtn').onclick = () => {
    classicView = !classicView;
    try { localStorage.setItem('castle-board-view2', classicView ? 'classic' : 'tall'); } catch (e) {}
    tipSeen();
    if (!mover) render();
  };
  $('rollBtn').onclick = onRoll;
  $('resignBtn').onclick = onResign;
  $('hintBtn').onclick = onHint;
  const muteLabel = () => { $('muteBtn').textContent = fx.muted ? '🔇' : '🔊'; };
  if ($('muteBtn')) { muteLabel(); $('muteBtn').onclick = () => { if (window.FX) FX.toggleMute(); muteLabel(); }; }
  $('undoBtn').onclick = onUndo;
  $('doneBtn').onclick = onDone;
  $('menuBtn').onclick = () => {
    if (net) { netLeave(); return; }
    if (phase !== 'over' && phase !== 'opening' && !confirm('Leave this game? It will not count.')) return;
    gid++; phase = 'idle'; $('game').style.display = 'none'; $('menu').style.display = 'block'; document.body.classList.remove('playing'); renderRoster();
  };
  $('againBtn').onclick = () => {
    if (net) { netSend({ t: 'rematch' }); $('againBtn').disabled = true; $('againBtn').textContent = `Waiting for ${bot.name}…`; return; }
    startGame(bot);
  };
  $('pickBtn').onclick = () => {
    if (net) { netLeave(); return; } gid++; $('modal').style.display = 'none'; phase = 'idle'; $('game').style.display = 'none'; $('menu').style.display = 'block'; document.body.classList.remove('playing'); renderRoster(); };
  document.addEventListener('keydown', e => {
    if ($('game').style.display !== 'block') return;
    if (e.target && e.target.closest && e.target.closest('input, textarea, .sheet')) return;
    if (e.key === ' ' || e.key === 'r') { if (!$('rollBtn').disabled) { e.preventDefault(); onRoll(); } else if (!$('doneBtn').disabled) { e.preventDefault(); onDone(); } }
    if (e.key === 'z' || e.key === 'Backspace') onUndo();
    if (e.key === 'Enter' && !$('doneBtn').disabled) onDone();
  });

  // ---------------- Online games with friends ----------------
  // The server (dpiyf.com/castle/ws/<CODE>) rolls the dice and checks every move; this page just
  // shows its state. Your checkers are always yellow on your screen.
  let net = null;
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randStr = (n, chars) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, x => chars[x % chars.length]).join(''); };
  const myName = () => { try { return localStorage.getItem('castle-name') || ''; } catch (e) { return ''; } };
  // One private key per player (it's how the server knows you, across all your games and devices).
  const KEY_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let memKey = null;
  function playerKey() {
    try {
      let k = localStorage.getItem('castle-player');
      if (!k) { k = randStr(24, KEY_CHARS); localStorage.setItem('castle-player', k); }
      return k;
    } catch (e) { return memKey || (memKey = randStr(24, KEY_CHARS)); }
  }
  // games from before player keys had their own key each
  function tokenFor(code) {
    try { const t = localStorage.getItem('castle-seat-' + code); if (t) return t; } catch (e) {}
    return playerKey();
  }
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  // The Home Screen app on iPhone has its own storage, so the key travels in its start address.
  { const q = new URLSearchParams(location.search), pk = q.get('p');
    if (pk && /^[a-z0-9]{16,64}$/.test(pk)) {
      try { if (!localStorage.getItem('castle-player') || standalone) localStorage.setItem('castle-player', pk); } catch (e) {}
      q.delete('p'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    }
    const ml = document.getElementById('manifestLink'); if (ml) ml.href = 'app.webmanifest?p=' + playerKey();
  }
  const inviteURL = code => `${location.origin}${location.pathname}?g=${code}`;
  function netSend(m) { if (net && net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); else if (net) status('Reconnecting… try again in a moment.'); }

  function netStart(code, name) {
    try { localStorage.setItem('castle-name', name); } catch (e) {}
    if (net) netLeave(true);
    history.replaceState(null, '', `${location.pathname}?g=${code}`);
    bot = { id: 'friend', face: '🙂', name: 'Your friend', lines: {} };
    net = { code, name, token: tokenFor(code), ws: null, st: null, game: -1, lastKey: null, animating: false, pending: false, tries: 0, over: -1, rolled: null };
    gid++; busy = false; lastBotMove = null; openingDice = null; botArrows = []; botMoveText = []; doubles = [0, 0]; mover = null;
    document.body.classList.add('playing', 'online');
    later(updateLayoutBits, 0);
    $('menu').style.display = 'none'; $('game').style.display = 'block'; $('modal').style.display = 'none';
    $('oppFace').textContent = '⏳'; $('oppName').textContent = 'Connecting…'; $('bubble').textContent = '…';
    pos = E.initial(); dice = []; plays = []; prefix = []; selected = null; usedDice = [];
    phase = 'waiting'; status('Connecting to the game…');
    updateButtons(); render();
    netConnect();
  }

  function netConnect() {
    if (!net) return;
    const n = net;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/castle/ws/${n.code}`);
    n.ws = ws;
    ws.onopen = () => { n.tries = 0; ws.send(JSON.stringify({ t: 'hello', token: n.token, name: n.name, hidden: document.hidden })); };
    ws.onmessage = e => {
      if (net !== n) return;
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'state') { n.pending = false; n.st = m; if (!n.animating) netApply(); }
      else if (m.t === 'emote') showEmote(m.seat === (n.st && n.st.you), m.e);
      else if (m.t === 'chat') gotChat(m.seat === (n.st && n.st.you), m.text);
      else if (m.t === 'error') {
        n.pending = false; status(m.msg); updateButtons();
        if (m.resync && n.st) { n.st = Object.assign({}, n.st, { seq: -1 }); phase = 'resync'; netApply(); }
        if (!n.st) { n.dead = true; $('oppName').textContent = 'Game full'; $('oppFace').textContent = '🚫'; }
      }
    };
    ws.onclose = () => {
      if (net !== n || n.dead) return;
      n.ws = null;
      $('bubble').textContent = '📶 Connection lost. Reconnecting…';
      n.tries++;
      if (!document.hidden) n.retry = setTimeout(() => { if (net === n && !n.ws) netConnect(); }, Math.min(8000, 500 * Math.pow(2, n.tries)));
    };
  }

  function netLeave(quiet) {
    const n = net; net = null;
    if (n && n.ws) { n.dead = true; try { n.ws.close(); } catch (e) {} }
    history.replaceState(null, '', location.pathname);
    document.body.classList.remove('online');
    if (quiet) return;
    gid++; phase = 'idle'; $('modal').style.display = 'none'; $('invite').classList.remove('show');
    $('game').style.display = 'none'; $('menu').style.display = 'block'; document.body.classList.remove('playing');
    $('againBtn').disabled = false; $('againBtn').textContent = 'Rematch'; $('pickBtn').textContent = 'Pick opponent';
    renderRoster(); renderFriendBox(); loadGames();
  }

  const mvText = m => `${m.f === 25 ? 'bar' : m.f}→${m.t === 0 ? 'off' : m.t}${m.hit ? ' (hit!)' : ''}`;

  // Bring the screen up to date with the server's latest state.
  function netApply() {
    const n = net, st = n && n.st; if (!st) return;
    const me = st.you, them = 1 - me;
    const mine = me === 0 ? st.board : E.flip(st.board);
    const oppName = st.names[them] || 'Waiting for a friend…';
    renderChat(st);
    bot.name = st.names[them] || 'Your friend';
    $('oppName').textContent = oppName + (st.phase !== 'waiting' && st.score ? `  ·  ${st.score[me]}–${st.score[them]}` : '');
    $('oppFace').textContent = st.phase === 'waiting' ? '⏳' : st.online[them] ? '🙂' : '📴';
    $('invite').classList.toggle('show', st.phase === 'waiting');
    if (st.phase === 'waiting') {
      $('invLink').value = inviteURL(n.code);
      $('bubble').textContent = 'Nobody here yet. Send your friend the link!';
      phase = 'waiting';
      status(pushOn() ? "Waiting for your friend… You can close the game: we'll ping you when they join." : 'Waiting for your friend to open the link…');
      updateButtons(); render(); return;
    }
    if (!st.online[them]) $('bubble').textContent = `📴 ${bot.name} isn't here right now. Make your move: it'll be waiting for them.`;
    else if (/^(📴|📶|Nobody|…)/.test($('bubble').textContent)) $('bubble').textContent = `${bot.name} is here. Good luck! 🍀`;

    // A new game (the first, or a rematch): who goes first
    if (st.game !== n.game) {
      n.game = st.game; n.lastKey = null; n.over = -1; n.sawRoll = true;
      n.rolled = st.dice ? JSON.stringify([st.game, st.dice, E.key(st.board)]) : null; // the opening roll gets its own show
      $('modal').style.display = 'none'; $('againBtn').disabled = false; $('againBtn').textContent = 'Rematch';
      botArrows = []; botMoveText = []; lastBotMove = null; prefix = []; selected = null;
      if (st.opening && !st.last && (st.turn !== me || st.dice)) {
        const [a, c] = me === 0 ? st.opening : [st.opening[1], st.opening[0]];
        pos = E.initial(); openingDice = [a, c]; dice = [];
        fx.sound('dice');
        if (a > c) fx.banner('🟡 You go first!', 'gold'); else fx.banner(`🙂 ${bot.name} goes first`, 'salmon');
        status(`You rolled ${a}, ${bot.name} rolled ${c}. ${a > c ? 'You go first!' : `${bot.name} goes first.`}`);
        phase = 'opening-show'; updateButtons(); render();
        n.animating = true;
        later(() => { n.animating = false; openingDice = null; netApply(); }, 1500);
        return;
      }
      pos = mine;
    }

    // Replay the friend's last turn, checker by checker
    const L = st.last;
    const lkey = L ? JSON.stringify([st.game, L]) : null;
    if (L && L.seat === them && lkey !== n.lastKey) {
      n.lastKey = lkey;
      // only animate it if it starts from the position on screen
      let s = E.flip(pos), ok = true;
      for (const m of L.moves) { try { s = E.applyStep(s, m.f, m.t).s; } catch (e) { ok = false; break; } }
      if (ok && L.moves.length && E.key(s) === E.key(E.flip(mine))) {
        phase = 'bot'; dice = L.dice.slice(); usedDice = []; botArrows = []; botMoveText = [];
        if (!n.sawRoll) diceFanfare(L.dice, 'bot'); // we never saw them roll (it came with the move)
        n.sawRoll = false;
        status(`${bot.name} rolled ${L.dice[0]}-${L.dice[1]}…`);
        render();
        n.animating = true;
        later(() => animateBot(E.flip(pos), { moves: L.moves }, 0, () => {
          n.animating = false; pos = mine; netApply();
        }), 500);
        return;
      }
      botArrows = []; botMoveText = L.moves.map(mvText);
      if (!L.moves.length) botMoveText = [];
    }
    pos = mine;
    doubles = me === 0 ? st.doubles.slice() : [st.doubles[1], st.doubles[0]];

    if (st.phase === 'over') {
      if (n.over !== st.game) { n.over = st.game; netGameOver(st); }
      else if (st.rematch[them] && !st.rematch[me]) $('mText').querySelector('.rm') && ($('mText').querySelector('.rm').textContent = `${bot.name} wants a rematch!`);
      phase = 'over'; updateButtons(); render(); return;
    }

    if (st.turn === me) {
      if (!st.dice) {
        if (phase !== 'human-roll') {
          dice = [];
          const lastMove = L && L.seat === them;
          if (lastMove && !L.moves.length) status(`${bot.name} rolled ${L.dice[0]}-${L.dice[1]} and can't move. Your turn, roll!`);
          else if (lastMove) status(`${bot.name} played ${L.dice[0]}-${L.dice[1]}: ${L.moves.map(mvText).join(', ')}. Your turn, roll!`);
          else status('Your turn. Roll!');
          phase = 'human-roll'; fx.sound('turn');
        }
      } else if (phase !== 'human-move') {
        const first = !L && st.opening && (me === 0 ? st.opening[0] > st.opening[1] : st.opening[1] > st.opening[0]);
        if (!first) diceFanfare(st.dice, 'you');
        beginHumanTurn(st.dice);
        if (st.dice[0] === st.dice[1]) doubles[0]--; // the server already counted it
      }
    } else {
      // the friend's turn
      if (L && L.seat === me && !L.moves.length && phase !== 'bot-wait') {
        fx.sound('dice');
        status(`You rolled ${L.dice[0]}-${L.dice[1]}: no legal moves. ${bot.name}'s turn.`);
        dice = L.dice.slice(); phase = 'bot-wait';
      } else if (st.dice) {
        const rk = JSON.stringify([st.game, st.dice, E.key(st.board)]);
        if (n.rolled !== rk) { n.rolled = rk; diceFanfare(st.dice, 'bot'); }
        n.sawRoll = true;
        dice = st.dice.slice(); usedDice = [];
        status(`${bot.name} rolled ${st.dice[0]}-${st.dice[1]} and is thinking…`);
      } else if (!['bot', 'bot-wait'].includes(phase) || !/Waiting|no legal|Move sent/.test($('status').textContent)) {
        dice = []; phase = 'bot';
        status(pushOn() ? `${bot.name}'s turn. We'll ping you when it's yours.` : `Waiting for ${bot.name} to roll…`);
      }
      phase = 'bot';
    }
    updateButtons(); render();
  }

  function netGameOver(st) {
    const me = st.you, won = st.winner === me, kind = st.kind;
    const label = ['', 'a single game', 'a GAMMON', 'a BACKGAMMON'][kind];
    if (won) {
      fx.sound('win');
      fx.banner(st.resigned ? `🏳 ${bot.name} resigned!` : kind === 3 ? '🐟 BACKGAMMON!!! 🐟' : kind === 2 ? '🎉 GAMMON! 🎉' : '🏆 VICTORY! 🏆', 'huge');
      fx.confetti(kind > 1); setTimeout(() => fx.confetti(false), 900);
    } else {
      fx.sound('lose');
      fx.banner(st.resigned ? '🏳 You resigned' : kind > 1 ? `🙂 ${bot.name} gets ${label}!` : `🙂 ${bot.name} wins`, 'huge salmon');
    }
    $('mFace').textContent = won ? '🏆' : '🙂';
    $('mTitle').textContent = won ? 'You win!' : st.resigned ? 'You resigned' : `${bot.name} wins`;
    $('mText').innerHTML = '';
    const p1 = document.createElement('div');
    p1.textContent = won
      ? (st.resigned ? `${bot.name} resigned. You get 1 point.` : `You beat ${bot.name} with ${label} (${kind} point${kind > 1 ? 's' : ''}).`)
      : (st.resigned ? `${bot.name} gets 1 point.` : `${bot.name} took ${label} (${kind} point${kind > 1 ? 's' : ''}).`);
    const p2 = document.createElement('div'); p2.style.marginTop = '10px';
    p2.innerHTML = `<b>Score:</b> You ${st.score[me]} – ${st.score[1 - me]} `; p2.appendChild(document.createTextNode(bot.name));
    const p3 = document.createElement('div'); p3.className = 'rm'; p3.style.marginTop = '10px'; p3.style.fontWeight = '700';
    if (st.rematch[1 - me]) p3.textContent = `${bot.name} wants a rematch!`;
    $('mText').append(p1, p2, p3);
    $('againBtn').textContent = 'Rematch'; $('againBtn').disabled = false; $('pickBtn').textContent = 'Leave';
    later(() => { $('modal').style.display = 'flex'; }, won ? 2200 : 1600);
  }

  function showEmote(fromMe, e) {
    const [x, y] = fromMe ? [innerWidth / 2, innerHeight * 0.75] : [innerWidth / 2, innerHeight * 0.22];
    fx.pop(x, y, e, 'pow');
    if (!fromMe) { $('bubble').textContent = e; $('bubble').classList.remove('talk'); void $('bubble').offsetWidth; $('bubble').classList.add('talk'); fx.sound('clack'); }
  }

  // ---------------- Trash talk ----------------
  const QUICK = ['Is that your best move? 🐟', 'Obii plays better than that 🐶', 'Enjoy the bar! 🍹', 'Swim faster, little salmon',
    'Lucky roll. VERY lucky.', "I'm just warming up 🔥", 'Back to the start with you!', 'Did you mean to leave that there?',
    'Doubles? Of course 😎', 'You call that a move?', 'I can smell a gammon 👃', 'GG… almost 😏'];
  let unread = 0;
  $('quick').innerHTML = '';
  QUICK.forEach(q => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.onclick = () => sendChat(q); $('quick').appendChild(b); });
  function sendChat(text) { text = String(text || '').trim().slice(0, 140); if (!text) return; netSend({ t: 'chat', text }); $('chatInput').value = ''; }
  $('chatForm').onsubmit = e => { e.preventDefault(); sendChat($('chatInput').value); };
  function openChat() { $('chat').classList.add('show'); unread = 0; chatBadge(); const l = $('chatLog'); l.scrollTop = l.scrollHeight; }
  $('chatBtn').onclick = openChat;
  $('chatClose').onclick = () => $('chat').classList.remove('show');
  $('chat').addEventListener('click', e => { if (e.target === $('chat')) $('chat').classList.remove('show'); });
  function chatBadge() { $('chatBtn').textContent = unread ? `💬 Trash talk (${unread})` : '💬 Trash talk'; }
  let chatShown = '';
  function renderChat(st) {
    const key = JSON.stringify([st.you, st.chat]); if (key === chatShown) return; chatShown = key;
    const log = $('chatLog'); log.innerHTML = '';
    for (const c of st.chat || []) {
      const d = document.createElement('div'); d.className = 'msg' + (c.seat === st.you ? ' me' : '');
      d.textContent = c.text; log.appendChild(d);
    }
    log.scrollTop = log.scrollHeight;
  }
  function gotChat(fromMe, text) {
    if (fromMe) return;
    const b = $('bubble'); b.textContent = `💬 ${text}`; b.classList.add('chat'); b.classList.remove('talk'); void b.offsetWidth; b.classList.add('talk');
    setTimeout(() => b.classList.remove('chat'), 6000);
    fx.sound('turn');
    if (!$('chat').classList.contains('show')) { unread++; chatBadge(); }
    // in the sideways view the bubble is hidden, so pop it on the board too
    fx.pop(innerWidth / 2, innerHeight * 0.3, `💬 ${text.length > 40 ? text.slice(0, 38) + '…' : text}`, 'hit');
  }

  // ---------------- Notifications ("your turn") ----------------
  const pushOn = () => { try { return localStorage.getItem('castle-push') === '1' && Notification.permission === 'granted'; } catch (e) { return false; } };
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let swReg = null;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { scope: './' }).then(r => { swReg = r; if (pushOn()) syncPush(false); }).catch(() => {});
    navigator.serviceWorker.addEventListener('message', e => {
      const m = e.data || {}; if (m.t !== 'open' || !m.url) return;
      const code = new URL(m.url).searchParams.get('g');
      if (code && (!net || net.code !== code)) netStart(code, myName() || 'Friend');
    });
  }
  function pushLabel() {
    const b = $('pushBtn');
    if (pushOn()) { b.textContent = "🔔 Notifications on"; b.classList.add('on'); }
    else if (isIOS && !standalone) { b.textContent = "🔔 Tell me when it's my turn"; b.classList.remove('on'); }
    else if (!pushSupported()) { b.style.display = 'none'; }
    else if (Notification.permission === 'denied') { b.textContent = '🔕 Notifications are blocked in your settings'; b.classList.add('on'); }
    else { b.textContent = "🔔 Tell me when it's my turn"; b.classList.remove('on'); }
  }
  async function syncPush(ask) {
    if (!pushSupported()) return false;
    if (ask) { const r = await Notification.requestPermission(); if (r !== 'granted') { pushLabel(); return false; } }
    else if (Notification.permission !== 'granted') return false;
    const reg = swReg || await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await (await fetch('/castle/api/vapid')).json();
      const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((key.length + 3) % 4)), c => c.charCodeAt(0));
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    }
    const res = await fetch('/castle/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: playerKey(), sub: sub.toJSON() }) });
    if (res.ok) { try { localStorage.setItem('castle-push', '1'); } catch (e) {} }
    pushLabel();
    return res.ok;
  }
  $('pushBtn').onclick = async () => {
    if (pushOn()) { fx.banner('🔔 Already on!', 'gold'); return; }
    if (isIOS && !standalone) {
      // so the Home Screen app opens as you, whichever address iPhone keeps for it
      const q = new URLSearchParams(location.search); q.set('p', playerKey());
      history.replaceState(null, '', location.pathname + '?' + q);
      $('installHelp').style.display = 'flex'; return;
    }
    try {
      if (await syncPush(true)) { fx.sound('turn'); fx.banner("🔔 We'll ping you!", 'gold'); }
      else if (Notification.permission === 'denied') alert('Notifications are turned off for this site. You can turn them on in your browser or phone settings.');
    } catch (e) { alert("Couldn't turn on notifications here. Try again in a moment."); }
  };
  // (the address keeps the key while they add the game, so the Home Screen copy opens as them)
  $('installOk').onclick = () => { $('installHelp').style.display = 'none'; };

  // ---------------- Your games ----------------
  let gamesTimer = null;
  async function loadGames() {
    clearTimeout(gamesTimer);
    if ($('menu').style.display === 'none') return;
    try {
      const r = await fetch('/castle/api/games?p=' + playerKey());
      if (r.ok) renderGames((await r.json()).games || []);
    } catch (e) {}
    gamesTimer = setTimeout(() => { if (!document.hidden) loadGames(); }, 25000);
  }
  function renderGames(list) {
    const box = $('myGames'); box.innerHTML = '';
    list = list.filter(g => g && g.code).sort((a, b) => (b.yourTurn - a.yourTurn) || (b.updated - a.updated));
    if (!list.length) return;
    const h = document.createElement('h3'); h.textContent = '🎲 Your games'; box.appendChild(h);
    for (const g of list) {
      const row = document.createElement('button'); row.type = 'button'; row.className = 'gamerow' + (g.yourTurn ? ' mine' : '');
      const name = document.createElement('span'); name.className = 'gr-name'; name.textContent = g.opp ? `vs ${g.opp}` : 'Waiting for your friend';
      const st = document.createElement('span'); st.className = 'gr-st';
      st.textContent = g.phase === 'waiting' ? '📨 invite sent' : g.phase === 'over' ? (g.yourTurn ? '🔁 rematch?' : `${g.won ? '🏆' : '🐟'} ${g.score[0]}–${g.score[1]}`)
        : g.yourTurn ? `👉 Your turn · ${g.score[0]}–${g.score[1]}` : `⏳ Their turn · ${g.score[0]}–${g.score[1]}`;
      row.append(name, st);
      row.onclick = () => netStart(g.code, myName() || $('myName').value.trim() || 'Friend');
      box.appendChild(row);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    if (net) {
      if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify({ t: 'vis', hidden: document.hidden }));
      else if (!document.hidden && !net.ws) { clearTimeout(net.retry); netConnect(); }
    } else if (!document.hidden) loadGames();
  });
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});

  // The "Play a friend" box on the menu
  function renderFriendBox() {
    const code = new URLSearchParams(location.search).get('g');
    const invited = code && /^[A-HJ-NP-Z2-9]{6}$/i.test(code);
    $('fbTitle').textContent = invited ? "🎲 You've been invited to a game!" : '👫 Play a friend online';
    $('fbText').textContent = invited ? 'Type your name and jump in.' : "Get a link to text a friend. Play live, or a move at a time: no need to sit and wait.";
    $('inviteBtn').textContent = invited ? '▶ Join the game' : '🔗 Create invite link';
    $('friendBox').classList.toggle('invited', !!invited);
    if (!$('myName').value) $('myName').value = myName();
  }
  $('inviteBtn').onclick = () => {
    const name = $('myName').value.trim().slice(0, 16);
    if (!name) { $('myName').focus(); $('myName').classList.add('need'); return; }
    const q = new URLSearchParams(location.search).get('g');
    const code = q && /^[A-HJ-NP-Z2-9]{6}$/i.test(q) ? q.toUpperCase() : randStr(6, CODE_CHARS);
    netStart(code, name);
  };
  $('myName').addEventListener('keydown', e => { if (e.key === 'Enter') $('inviteBtn').click(); });
  $('shareBtn').onclick = async () => {
    const url = $('invLink').value, text = `${myName() || 'Your friend'} challenges you to backgammon! 🐟`;
    if (navigator.share) { try { await navigator.share({ title: "Castle's Gammon Salmon", text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); $('shareBtn').textContent = '✅ Copied!'; setTimeout(() => { $('shareBtn').textContent = '📤 Share link'; }, 1800); }
    catch (e) { $('invLink').select(); }
  };
  $('invLink').onclick = () => $('invLink').select();
  document.querySelectorAll('#emotes button:not(.talk)').forEach(b => { b.onclick = () => netSend({ t: 'emote', e: b.textContent.trim() }); });

  // tiny hook for automated tests
  window.__castle = { steps: () => (phase === 'human-move' ? nextSteps() : []), phase: () => phase };
  renderRoster(); renderFriendBox(); pushLabel(); loadGames();
  // Opened an invite link with a name already saved: straight into the game
  { const q = new URLSearchParams(location.search).get('g');
    if (q && /^[A-HJ-NP-Z2-9]{6}$/i.test(q) && myName()) netStart(q.toUpperCase(), myName());
    else if (q) $('friendBox').scrollIntoView({ block: 'center' }); }
})();
