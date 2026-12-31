/* Castle's Gammon Salmon — backgammon engine + bots.
 * State is always from the perspective of the side to move ("mover"):
 *   b[1..24]: mover's checkers positive, opponent's negative. Mover travels 24 -> 1 and bears off below 1.
 *   bar[0] = mover's checkers on the bar (they re-enter at 25 - die), bar[1] = opponent's.
 *   off[0] = mover's borne-off checkers, off[1] = opponent's.
 */
(function (root) {
  'use strict';

  function initial() {
    const b = new Array(25).fill(0);
    b[24] = 2; b[13] = 5; b[8] = 3; b[6] = 5;
    b[1] = -2; b[12] = -5; b[17] = -3; b[19] = -5;
    return { b, bar: [0, 0], off: [0, 0] };
  }

  function clone(s) { return { b: s.b.slice(), bar: s.bar.slice(), off: s.off.slice() }; }

  function flip(s) {
    const b = new Array(25).fill(0);
    for (let i = 1; i <= 24; i++) b[i] = -s.b[25 - i];
    return { b, bar: [s.bar[1], s.bar[0]], off: [s.off[1], s.off[0]] };
  }

  function key(s) { return s.b.join(',') + '|' + s.bar.join(',') + '|' + s.off.join(','); }

  function allHome(s) {
    if (s.bar[0] > 0) return false;
    for (let i = 7; i <= 24; i++) if (s.b[i] > 0) return false;
    return true;
  }

  // Can the mover move one checker from `f` (25 = bar) using die d? Returns destination (0 = off) or -1.
  function stepTarget(s, f, d) {
    if (s.bar[0] > 0 && f !== 25) return -1;
    if (f === 25) { if (s.bar[0] <= 0) return -1; }
    else if (s.b[f] <= 0) return -1;
    const t = f - d;
    if (t >= 1) return s.b[t] >= -1 ? t : -1;
    if (!allHome(s)) return -1;
    if (t === 0) return 0;
    for (let i = f + 1; i <= 6; i++) if (s.b[i] > 0) return -1;
    return 0;
  }

  function applyStep(s, f, t) {
    const n = clone(s);
    let hit = false;
    if (f === 25) n.bar[0]--; else n.b[f]--;
    if (t === 0) n.off[0]++;
    else {
      if (n.b[t] === -1) { n.b[t] = 0; n.bar[1]++; hit = true; }
      n.b[t]++;
    }
    return { s: n, hit };
  }

  // All legal full plays for dice. Each play: {moves:[{f,t,d,hit}], s: resulting state}.
  // dedupe=true collapses plays with identical resulting positions.
  function legalPlays(s, d1, d2, dedupe) {
    const dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    const out = [];
    let maxUsed = 0, maxDieUsed = 0;
    function rec(st, remaining, moves) {
      let any = false;
      const tried = new Set();
      for (let k = 0; k < remaining.length; k++) {
        const d = remaining[k];
        if (tried.has(d)) continue;
        tried.add(d);
        const rest = remaining.slice(0, k).concat(remaining.slice(k + 1));
        const froms = st.bar[0] > 0 ? [25] : [];
        if (!froms.length) for (let f = 24; f >= 1; f--) if (st.b[f] > 0) froms.push(f);
        for (const f of froms) {
          const t = stepTarget(st, f, d);
          if (t < 0) continue;
          any = true;
          const r = applyStep(st, f, t);
          rec(r.s, rest, moves.concat([{ f, t, d, hit: r.hit }]));
        }
      }
      if (!any) {
        const used = moves.length;
        const dieSum = moves.reduce((a, m) => Math.max(a, m.d), 0);
        if (used > maxUsed) { maxUsed = used; maxDieUsed = dieSum; }
        else if (used === maxUsed && dieSum > maxDieUsed) maxDieUsed = dieSum;
        out.push({ moves, s: st });
      }
    }
    rec(s, dice, []);
    let plays = out.filter(p => p.moves.length === maxUsed);
    if (maxUsed === 1 && d1 !== d2) {
      // must play the larger die if either can be played alone
      plays = plays.filter(p => p.moves[0].d === maxDieUsed);
    }
    if (dedupe) {
      const seen = new Map();
      for (const p of plays) { const k = key(p.s); if (!seen.has(k)) seen.set(k, p); }
      plays = Array.from(seen.values());
    }
    return plays;
  }

  function pips(s) {
    let m = s.bar[0] * 25, o = s.bar[1] * 25;
    for (let i = 1; i <= 24; i++) {
      if (s.b[i] > 0) m += s.b[i] * i;
      else if (s.b[i] < 0) o += -s.b[i] * (25 - i);
    }
    return [m, o];
  }

  function winner(s) { // from mover's perspective: 0 mover won, 1 opp won, -1 none
    if (s.off[0] === 15) return 0;
    if (s.off[1] === 15) return 1;
    return -1;
  }

  // Result multiplier for the loser: 1 single, 2 gammon, 3 backgammon. `loserIsMover` tells which side lost.
  function winKind(s, loserIsMover) {
    const st = loserIsMover ? s : flip(s);
    if (st.off[0] > 0) return 1;
    if (st.bar[0] > 0) return 3;
    for (let i = 19; i <= 24; i++) if (st.b[i] > 0) return 3; // in winner's home board
    return 2;
  }

  // ---------- Evaluation ----------
  // Evaluate position from the perspective of the side that just moved (positive checkers),
  // with the OPPONENT now to roll. Higher = better for the side that just moved.
  const ROLLS = [];
  for (let a = 1; a <= 6; a++) for (let c = a; c <= 6; c++) ROLLS.push([a, c, a === c ? 1 : 2]);

  const POINT_VAL = [0, 1.2, 1.8, 2.6, 3.6, 4.8, 4.6, 3.8, 1.8, 1.0, 0.6, 0.4, 0.2, 0.2, 0, 0, 0, 0, 0.6, 1.6, 2.6, 2.4, 1.2, 0.8, 0.6];

  function contactExists(s) {
    let maxM = s.bar[0] > 0 ? 25 : 0, minO = s.bar[1] > 0 ? 0 : 25;
    for (let i = 24; i >= 1; i--) if (s.b[i] > 0) { maxM = Math.max(maxM, i); break; }
    for (let i = 1; i <= 24; i++) if (s.b[i] < 0) { minO = Math.min(minO, i); break; }
    return maxM > minO;
  }

  function homePointsMade(b, sign) { // mover home 1..6 (sign 1) or opp home 19..24 (sign -1)
    let n = 0;
    if (sign > 0) { for (let i = 1; i <= 6; i++) if (b[i] >= 2) n++; }
    else { for (let i = 19; i <= 24; i++) if (b[i] <= -2) n++; }
    return n;
  }

  // Probability-weighted cost of opponent hitting a blot of ours.
  function blotDanger(s) {
    const b = s.b;
    const blots = [];
    for (let i = 1; i <= 24; i++) if (b[i] === 1) blots.push(i);
    if (!blots.length) return 0;
    const oppHome = homePointsMade(b, -1);
    const oppSrc = [];
    if (s.bar[1] > 0) oppSrc.push(0);
    if (s.bar[1] <= 1) for (let j = 1; j <= 24; j++) if (b[j] < 0) oppSrc.push(j);
    const barOnly = s.bar[1] >= 2;
    let total = 0;
    const blocked = p => p >= 1 && p <= 24 && b[p] >= 2;
    for (const [d1, d2, w] of ROLLS) {
      let worst = 0;
      for (const i of blots) {
        let hit = false;
        for (const j of oppSrc) {
          const dist = i - j;
          if (dist <= 0) continue;
          if (barOnly && j !== 0) continue;
          if (dist === d1 || dist === d2) { hit = true; break; }
          if (barOnly) continue;
          if (d1 !== d2) {
            if (dist === d1 + d2 && (!blocked(j + d1) || !blocked(j + d2))) { hit = true; break; }
          } else {
            for (let k = 2; k <= 4; k++) {
              if (dist === d1 * k) {
                let ok = true;
                for (let q = 1; q < k; q++) if (blocked(j + d1 * q)) { ok = false; break; }
                if (ok) { hit = true; break; }
              }
            }
            if (hit) break;
          }
        }
        if (hit) {
          const cost = 4 + (25 - i) * 0.35 + oppHome * 2.2 + (i <= 6 ? 1.5 : 0);
          if (cost > worst) worst = cost;
        }
      }
      total += worst * w;
    }
    return total / 36;
  }

  function evaluate(s) {
    const w = winner(s);
    if (w === 0) return 1000 * winKind(s, false);
    if (w === 1) return -1000 * winKind(s, true);
    const [pm, po] = pips(s);
    const b = s.b;
    if (!contactExists(s)) {
      // race: opponent on roll gains ~8 pips of tempo
      let wastage = 0;
      for (let i = 1; i <= 6; i++) if (b[i] > 3) wastage += (b[i] - 3) * 0.3;
      for (let i = 19; i <= 24; i++) if (b[i] < -3) wastage -= (-b[i] - 3) * 0.3;
      const lead = po - pm - 8 - wastage;
      return 120 * Math.tanh(lead / (0.15 * (pm + po) / 2 + 6)) + (s.off[0] - s.off[1]) * 0.5;
    }
    let sc = (po - pm) * 1.0;
    // made points
    for (let i = 1; i <= 24; i++) {
      if (b[i] >= 2) sc += POINT_VAL[i];
      if (b[i] <= -2) sc -= POINT_VAL[25 - i];
      if (b[i] > 3) sc -= (b[i] - 3) * 0.6;
      if (b[i] < -3) sc += (-b[i] - 3) * 0.6;
    }
    // primes
    const primeLen = (sign) => {
      let best = 0, run = 0, bestEnd = 0;
      for (let i = 1; i <= 24; i++) {
        const made = sign > 0 ? b[i] >= 2 : b[i] <= -2;
        run = made ? run + 1 : 0;
        if (run > best) { best = run; bestEnd = i; }
      }
      return [best, bestEnd];
    };
    const [pM, endM] = primeLen(1);
    const [pO, endO] = primeLen(-1);
    // our prime only matters if opponent checkers are behind it (lower index than prime start for opp moving up)
    let oppBehind = s.bar[1];
    for (let i = 1; i < endM - pM + 1; i++) if (b[i] < 0) oppBehind += -b[i];
    let usBehind = s.bar[0];
    for (let i = 24; i > endO; i--) if (b[i] > 0) usBehind += b[i];
    if (pM >= 3 && oppBehind) sc += (pM - 2) * (pM - 2) * 1.6 * Math.min(oppBehind, 3);
    if (pO >= 3 && usBehind) sc -= (pO - 2) * (pO - 2) * 1.6 * Math.min(usBehind, 3);
    // bar
    const myHome = homePointsMade(b, 1), oppHome = homePointsMade(b, -1);
    sc += s.bar[1] * (6 + myHome * myHome * 0.9);
    sc -= s.bar[0] * (6 + oppHome * oppHome * 0.9);
    // closed out
    if (myHome === 6 && s.bar[1] > 0) sc += 15;
    if (oppHome === 6 && s.bar[0] > 0) sc -= 15;
    // back checkers and anchors
    let back = 0;
    for (let i = 19; i <= 24; i++) if (b[i] > 0) back += b[i];
    sc -= back * 0.9 * (oppHome / 3);
    // blot danger
    sc -= blotDanger(s);
    // our own blots in the opponent's path that the opponent can attack later (mild), plus their blots we can hit
    const opp = flip(s);
    // opponent's blot danger from our perspective (they leave blots, we roll later; discounted since they move first)
    sc += blotDanger(opp) * 0.25;
    return sc;
  }

  // Value of position for the player TO MOVE (s in mover perspective), averaging over dice, 0-ply reply.
  function evalToMove(s) {
    let tot = 0;
    for (const [d1, d2, w] of ROLLS) {
      const plays = legalPlays(s, d1, d2, true);
      let best = -Infinity;
      if (!plays.length || (plays.length === 1 && plays[0].moves.length === 0)) best = -evaluate(flip(s));
      else for (const p of plays) { const v = evaluate(p.s); if (v > best) best = v; }
      tot += best * w;
    }
    return tot / 36;
  }

  // ---------- Bots ----------
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  const STRATEGIES = {
    random(plays) { return pick(plays); },
    hitter(plays) {
      let best = -1, cands = [];
      for (const p of plays) {
        const h = p.moves.filter(m => m.hit).length;
        if (h > best) { best = h; cands = [p]; } else if (h === best) cands.push(p);
      }
      if (best === 0) {
        // otherwise likes to stack checkers in big piles (very pirate)
        return pick(cands);
      }
      return pick(cands);
    },
    noisy(sd) {
      return function (plays) {
        let best = null, bv = -Infinity;
        for (const p of plays) { const v = evaluate(p.s) + gauss() * sd; if (v > bv) { bv = v; best = p; } }
        return best;
      };
    },
    blunderer(prob, sd) { // usually decent, sometimes picks something terrible
      return function (plays) {
        if (Math.random() < prob) return pick(plays);
        return STRATEGIES.noisy(sd)(plays);
      };
    },
    racer(plays) { // obsessed with running and safety, ignores structure
      let best = null, bv = -Infinity;
      for (const p of plays) {
        const [pm, po] = pips(p.s);
        let v = (po - pm) - blotDanger(p.s) * 0.6 + gauss() * 2;
        for (let i = 19; i <= 24; i++) if (p.s.b[i] > 0) v -= 1.5 * p.s.b[i];
        if (v > bv) { bv = v; best = p; }
      }
      return best;
    },
    lookahead(width) {
      return function (plays) {
        if (plays.length === 1) return plays[0];
        const scored = plays.map(p => ({ p, v: evaluate(p.s) })).sort((a, c) => c.v - a.v);
        const top = scored.slice(0, width);
        let best = top[0].p, bv = -Infinity;
        for (const { p } of top) {
          const opp = flip(p.s);
          if (winner(p.s) === 0) return p;
          const v = -evalToMove(opp);
          if (v > bv) { bv = v; best = p; }
        }
        return best;
      };
    }
  };

  // ---------- Neural evaluator (trained by TD self-play) ----------
  let NET = null, X = null, H = null;
  function setNet(n) {
    NET = { NI: n.NI, NH: n.NH, W1: Float64Array.from(n.W1), B1: Float64Array.from(n.B1), W2: Float64Array.from(n.W2), B2: n.B2 };
    X = new Float64Array(n.NI); H = new Float64Array(n.NH);
  }
  function encode(s, out) {
    out.fill(0);
    for (let i = 1; i <= 24; i++) {
      const v = s.b[i];
      if (v > 0) { const o = (i - 1) * 4; out[o] = 1; if (v > 1) out[o + 1] = 1; if (v > 2) out[o + 2] = 1; if (v > 3) out[o + 3] = (v - 3) / 2; }
      else if (v < 0) { const n = -v, o = 96 + (24 - i) * 4; out[o] = 1; if (n > 1) out[o + 1] = 1; if (n > 2) out[o + 2] = 1; if (n > 3) out[o + 3] = (n - 3) / 2; }
    }
    out[192] = s.bar[0] / 2; out[193] = s.bar[1] / 2; out[194] = s.off[0] / 15; out[195] = s.off[1] / 15;
  }
  // P(win) for the side that just moved (opponent to roll).
  function netValue(s) {
    const w = winner(s);
    if (w === 0) return 1; if (w === 1) return 0;
    encode(s, X);
    const { NI, NH, W1, B1, W2 } = NET;
    let o = NET.B2;
    for (let j = 0; j < NH; j++) {
      let z = B1[j]; const base = j * NI;
      for (let i = 0; i < NI; i++) if (X[i] !== 0) z += W1[base + i] * X[i];
      o += W2[j] / (1 + Math.exp(-z));
    }
    return 1 / (1 + Math.exp(-o));
  }
  // Expected P(win) for side that just moved, letting opponent roll and reply greedily.
  function netOnePly(s) {
    if (winner(s) === 0) return 1;
    const opp = flip(s);
    let tot = 0;
    for (const [d1, d2, w] of ROLLS) {
      const plays = legalPlays(opp, d1, d2, true);
      let best = -1;
      if (plays[0].moves.length === 0) best = 1 - netValue(s);
      else for (const p of plays) { const v = netValue(p.s); if (v > best) best = v; }
      tot += (1 - best) * w;
    }
    return tot / 36;
  }
  STRATEGIES.net = function (sd) {
    return function (plays) {
      if (!NET) return STRATEGIES.noisy(0)(plays);
      let best = null, bv = -Infinity;
      for (const p of plays) { const v = netValue(p.s) + (sd ? gauss() * sd : 0); if (v > bv) { bv = v; best = p; } }
      return best;
    };
  };
  STRATEGIES.netDeep = function (width) {
    return function (plays) {
      if (!NET) return STRATEGIES.lookahead(8)(plays);
      if (plays.length === 1) return plays[0];
      const top = plays.map(p => ({ p, v: netValue(p.s) })).sort((a, c) => c.v - a.v).slice(0, width);
      let best = top[0].p, bv = -Infinity;
      for (const { p } of top) { const v = netOnePly(p.s); if (v > bv) { bv = v; best = p; } }
      return best;
    };
  };

  function chooseBotPlay(strategy, s, d1, d2) {
    const plays = legalPlays(s, d1, d2, true);
    if (!plays.length || plays[0].moves.length === 0) return { moves: [], s };
    return strategy(plays);
  }

  const api = { initial, clone, flip, key, legalPlays, stepTarget, applyStep, pips, winner, winKind, evaluate, evalToMove, STRATEGIES, chooseBotPlay, ROLLS, setNet, netValue, netOnePly };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root || globalThis).Gammon = api;
})(this);
