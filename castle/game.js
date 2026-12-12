/* Castle's Gammon Salmon: the page (menu, board, turns). Rules and bots live in engine.js. */
(function () {
  'use strict';
  const E = window.Gammon;
  if (window.GAMMON_NET) E.setNet(window.GAMMON_NET);
  const S = E.STRATEGIES;

  // ---------------- The roster ----------------
  const BOTS = [
    {
      id: 'waffles', face: '🐶', name: 'Sir Waffles', tier: 'Hilariously easy', level: 1,
      bio: 'A corgi in a tiny crown. He pushes checkers with his nose and hopes for the best.',
      strat: S.random,
      lines: {
        intro: ['Bork! (He has knocked the dice off the table.)', '*sniffs the board suspiciously*', 'Sir Waffles wags. He does not know the rules. He does not care.'],
        hitYou: ['BORK BORK! (He seems as surprised as you are.)', '*accidentally hits you, then chases his tail in celebration*'],
        gotHit: ['*whimpers, then immediately forgets about it*', 'Bork? :('],
        doubles: ['*zoomies*', 'BORK x4!'],
        win: ['Sir Waffles has won?! He is being given a treat. You are not.'],
        lose: ['*rolls over for belly rubs* Good game, human.', 'Bork. (Translation: rematch, but with snacks.)'],
        think: ['*chewing on a checker*', '*staring at a butterfly*']
      }
    },
    {
      id: 'barnacle', face: '🦜', name: 'Captain Barnacle', tier: 'Very easy', level: 2,
      bio: 'A parrot who has plundered every checker he ever saw and planned none of it. Hits first, thinks never.',
      strat: S.hitter,
      lines: {
        intro: ['SQUAWK! Prepare to be boarded!', 'Arr, I smell blots on the horizon!'],
        hitYou: ['SQUAWK! Walk the plank, ye landlubber!', 'Har har! To the bar with ye!', 'Plunder! PLUNDER!'],
        gotHit: ['Mutiny! MUTINY!', 'Shiver me feathers!'],
        doubles: ['Doubles! Fire all cannons!', 'A double broadside!'],
        win: ['The seas belong to Captain Barnacle! Pieces of eight! Pieces of eight!'],
        lose: ['Scuttled... I be needin\' a cracker.', 'Ye fight like a seagull. A clever seagull. Arr.'],
        think: ['*polishing his tiny hook*', 'Which one can I hit, which one can I hit...']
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
      id: 'salmon', face: '🐟', name: 'The Gammon Salmon', tier: 'World famous', level: 7, boss: true,
      bio: 'Legend of the river circuit. Swims upstream through every position, looking two moves ahead. Almost unbeatable.',
      strat: S.netDeep(10),
      lines: {
        intro: ['Ah. A challenger swims into my river.', 'I have played on every riverbank in the world. Show me what you have.', 'Castle sends another one. How lovely.'],
        hitYou: ['Swept downstream.', 'The current takes you.', 'Splash.'],
        gotHit: ['A lucky cast, angler.', 'Hm. You have teeth.'],
        doubles: ['The river provides.', 'Upstream, double time.'],
        win: ['Every salmon returns to where it began, and so do you: back to the start. Good game.', 'Gammon. Salmon. Gammon Salmon.'],
        lose: ['…Impossible. You have beaten the Gammon Salmon. Castle will hear of this.', 'I bow my fins to you. Truly remarkable.'],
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
  // run a callback later, but only if we're still in the same game
  function later(fn, ms) { const g = gid; setTimeout(() => { if (g === gid) fn(); }, ms); }

  function say(kind) {
    const arr = bot.lines[kind]; if (!arr) return;
    $('bubble').textContent = arr[Math.floor(Math.random() * arr.length)];
  }
  function status(t) { $('status').textContent = t; }

  function startGame(b) {
    bot = b; gid++; busy = false; lastBotMove = null; openingDice = null;
    document.body.classList.add('playing');
    $('menu').style.display = 'none'; $('game').style.display = 'block'; $('modal').style.display = 'none';
    $('oppFace').textContent = b.face; $('oppName').textContent = b.name;
    pos = E.initial(); dice = []; plays = []; prefix = []; selected = null; usedDice = [];
    say('intro');
    phase = 'opening';
    status('Roll to see who goes first.');
    updateButtons(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const roll = () => 1 + Math.floor(Math.random() * 6);

  function onRoll() {
    if (busy) return;
    if (phase === 'opening') {
      let a, c; do { a = roll(); c = roll(); } while (a === c); // re-roll ties
      openingDice = [a, c];
      dice = []; render();
      if (a > c) {
        status(`You rolled ${a}, ${bot.name} rolled ${c}. You go first!`);
        beginHumanTurn([a, c]);
      } else {
        status(`You rolled ${a}, ${bot.name} rolled ${c}. ${bot.name} goes first.`);
        phase = 'bot'; updateButtons(); render();
        later(() => botTurn([c, a]), 1100);
      }
      return;
    }
    if (phase === 'human-roll') beginHumanTurn([roll(), roll()]);
  }

  function beginHumanTurn(d) {
    openingDice = null;
    dice = d; usedDice = [];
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
    const before = curPos();
    prefix.push(m);
    selected = null;
    if (m.hit) say('gotHit');
    // keep the checker selected if it can keep moving from its new spot (feels nicer)
    if (m.t !== 0 && nextSteps().some(x => x.f === m.t)) selected = m.t;
    const after = curPos();
    if (E.winner(after) === 0) { pos = after; prefix = []; endGame(true); return; }
    if (turnComplete()) status('Turn complete. Press End turn (or Undo).');
    else status('Keep going…');
    updateButtons(); render();
  }

  function onUndo() {
    if (phase !== 'human-move' || !prefix.length || busy) return;
    prefix.pop(); selected = null; status('Undone.'); updateButtons(); render();
  }

  function onDone() {
    if (!turnComplete() || busy) return;
    endHumanTurn();
  }

  function endHumanTurn() {
    pos = curPos(); prefix = []; selected = null; dice = [];
    phase = 'bot'; updateButtons(); render();
    later(() => botTurn([roll(), roll()]), 500);
  }

  function botTurn(d) {
    if (phase !== 'bot') return;
    dice = d.slice(); usedDice = [];
    const bs = E.flip(pos);
    say('think');
    status(`${bot.name} rolled ${d[0]}-${d[1]}${d[0] === d[1] ? ' (doubles)' : ''}…`);
    render();
    if (d[0] === d[1] && Math.random() < 0.5) later(() => say('doubles'), 300);
    const thinkStart = performance.now();
    later(() => {
      const play = E.chooseBotPlay(bot.strat, bs, d[0], d[1]);
      const elapsed = performance.now() - thinkStart;
      const delay = Math.max(0, 700 - elapsed);
      later(() => animateBot(bs, play, 0), delay);
    }, 60);
  }

  function animateBot(bs, play, i) {
    if (phase !== 'bot') return;
    if (play.moves.length === 0) {
      status(`${bot.name} can't move.`);
      later(() => toHuman(), 900);
      return;
    }
    if (i >= play.moves.length) { toHuman(); return; }
    const m = play.moves[i];
    const r = E.applyStep(bs, m.f, m.t);
    usedDice.push(m.d);
    if (r.hit) say('hitYou');
    pos = E.flip(r.s);
    lastBotMove = { f: m.f === 25 ? 'bbar' : 25 - m.f, t: m.t === 0 ? 'boff' : 25 - m.t };
    render();
    if (E.winner(r.s) === 0) { later(() => endGame(false), 500); return; }
    later(() => animateBot(r.s, play, i + 1), 520);
  }
  function toHuman() {
    dice = []; usedDice = []; lastBotMove = null;
    phase = 'human-roll';
    status('Your turn. Roll!');
    updateButtons(); render();
  }

  function endGame(humanWon) {
    phase = 'over'; updateButtons(); render();
    // winKind needs perspective: pos is human perspective
    const kind = humanWon ? E.winKind(pos, false) : E.winKind(E.flip(pos), false);
    const label = ['', 'a single game', 'a GAMMON', 'a BACKGAMMON'][kind];
    const rec = records[bot.id] || (records[bot.id] = { w: 0, l: 0 });
    if (humanWon) rec.w++; else rec.l++;
    saveRec();
    say(humanWon ? 'lose' : 'win');
    $('mFace').textContent = humanWon ? (bot.boss ? '👑' : '🏆') : bot.face;
    $('mTitle').textContent = humanWon ? 'You win!' : `${bot.name} wins`;
    $('mText').innerHTML = (humanWon ? `You beat <b>${bot.name}</b> with ${label}` : `${bot.name} took ${label}`) +
      ` (${kind} point${kind > 1 ? 's' : ''}).<br><br><i>"${$('bubble').textContent}"</i><br><br>Record vs ${bot.name}: ${rec.w} W · ${rec.l} L`;
    later(() => { $('modal').style.display = 'flex'; }, 700);
  }

  function updateButtons() {
    $('rollBtn').disabled = !(phase === 'opening' || phase === 'human-roll') || busy;
    $('rollBtn').textContent = phase === 'opening' ? '🎲 Roll for first move' : '🎲 Roll';
    $('undoBtn').disabled = !(phase === 'human-move' && prefix.length > 0);
    $('doneBtn').disabled = !turnComplete();
  }

  // ---------------- Rendering ----------------
  const PW = 62, LX = 30, BARW = 64, TOP = 30, BOT = 650, PH = 260, R = 27;
  const RX = LX + 6 * PW + BARW;           // right half start
  const BOARD_R = RX + 6 * PW;             // right edge of playing area
  const TRAY_X = BOARD_R + 22, TRAY_W = 80;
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
      out += `<text x="${x}" y="${y + 8}" text-anchor="middle" font-size="24" font-weight="700" fill="#3b2a00">${n}</text>`;
    }
    return out;
  }

  function dieSVG(x, y, v, used, mine) {
    const s = 52, pip = (cx, cy) => `<circle cx="${x + cx * s}" cy="${y + cy * s}" r="5" fill="${mine ? '#3b2a00' : '#fff'}"/>`;
    const P = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]],
      5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.27, .25], [.73, .25], [.27, .5], [.73, .5], [.27, .75], [.73, .75]] };
    return `<g class="die" opacity="${used ? .35 : 1}"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="10" fill="${mine ? '#fffbe6' : '#c4473a'}" stroke="${mine ? '#7a5600' : '#6e1e14'}" stroke-width="3"/>
      ${P[v].map(([a, b]) => pip(a, b)).join('')}</g>`;
  }

  function render() {
    const svg = $('board');
    const cur = phase === 'human-move' ? curPos() : pos;
    const steps = phase === 'human-move' ? nextSteps() : [];
    const sources = new Set(steps.map(m => m.f));
    const dests = new Set(selected !== null ? steps.filter(m => m.f === selected).map(m => m.t) : []);
    let h = '';
    // frame
    h += `<rect x="0" y="0" width="1000" height="680" rx="26" fill="#8a5a00"/>`;
    h += `<rect x="8" y="8" width="984" height="664" rx="20" fill="#a86f00"/>`;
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
      h += `<text x="${x}" y="${bottom ? BOT + 17 : TOP - 0}" text-anchor="middle" font-size="12" fill="#fff4c4" opacity=".75" dy="${bottom ? 0 : -1}">${p}</text>`;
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
      <text x="${tx}" y="${mid + 40}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">OFF</text>`;
    h += `<rect class="pt" data-spot="0" x="${TRAY_X}" y="${mid}" width="${TRAY_W}" height="${BOT - mid + 10}" fill="transparent"/>`;
    // home labels
    // dice
    const showDice = openingDice ? null : dice;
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
    svg.innerHTML = h;
    const [pm, po] = E.pips(cur);
    $('pipYou').textContent = `🟡 You: ${pm} pips · ${cur.off[0]} off`;
    $('pipOpp').textContent = `${bot ? bot.name : ''}: ${po} pips · ${cur.off[1]} off 🍣`;
  }

  $('board').addEventListener('click', e => {
    const t = e.target.closest('[data-spot]');
    if (t) clickSpot(+t.dataset.spot);
  });
  $('rollBtn').onclick = onRoll;
  $('undoBtn').onclick = onUndo;
  $('doneBtn').onclick = onDone;
  $('menuBtn').onclick = () => {
    if (phase !== 'over' && phase !== 'opening' && !confirm('Leave this game? It will not count.')) return;
    gid++; phase = 'idle'; $('game').style.display = 'none'; $('menu').style.display = 'block'; document.body.classList.remove('playing'); renderRoster();
  };
  $('againBtn').onclick = () => startGame(bot);
  $('pickBtn').onclick = () => { gid++; $('modal').style.display = 'none'; phase = 'idle'; $('game').style.display = 'none'; $('menu').style.display = 'block'; document.body.classList.remove('playing'); renderRoster(); };
  document.addEventListener('keydown', e => {
    if ($('game').style.display !== 'block') return;
    if (e.key === ' ' || e.key === 'r') { if (!$('rollBtn').disabled) { e.preventDefault(); onRoll(); } else if (!$('doneBtn').disabled) { e.preventDefault(); onDone(); } }
    if (e.key === 'z' || e.key === 'Backspace') onUndo();
    if (e.key === 'Enter' && !$('doneBtn').disabled) onDone();
  });

  // tiny hook for automated tests
  window.__castle = { steps: () => (phase === 'human-move' ? nextSteps() : []), phase: () => phase };
  renderRoster();
})();
