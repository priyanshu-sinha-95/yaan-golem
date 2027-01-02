// Stage 3 search: principal variation alpha-beta, transposition table,
// killer and history ordering, null move, late move reductions, check extension.
import { pseudoMoves, makeMove, inCheck, name } from '../rules/chess.js';
import { evaluate, VALUE } from './evaluate.js';

export const MATE = 30000;
export const uci = m => name(m.from) + name(m.to) + (m.promo || '');
const id = s => s.board.map(p => p || '.').join('') + s.turn + s.castle + s.ep;
const STOP = Symbol('stop');
const EXACT = 0, LOWER = 1, UPPER = 2, MAX_PLY = 60;
const isCapture = (s, m) => s.board[m.to] || (m.to === s.ep && /p/i.test(s.board[m.from]));

export function search(root, { time = 1000, depth = 64, history = [], onInfo } = {}) {
  const start = Date.now(), seen = new Set(history.slice(0, -1).map(id)), path = new Set();
  const table = new Map(), killers = [], hist = new Map();
  let nodes = 0, canStop = false, best = null;

  // Order: saved move, captures and promotions, killer moves, then history.
  const rank = (s, m, code, first, ply) => {
    if (code === first) return 1e9;
    if (isCapture(s, m) || m.promo) return 1e8 + 10 * VALUE[(s.board[m.to] || 'p').toLowerCase()] -
      VALUE[s.board[m.from].toLowerCase()] / 10 + (m.promo ? VALUE[m.promo] : 0);
    if (killers[ply]?.includes(code)) return 1e7;
    return hist.get(s.turn + code) || 0;
  };

  function node(s, d, alpha, beta, ply, line, canNull) {
    if ((++nodes & 511) === 0 && canStop && Date.now() - start >= time) throw STOP;
    const check = inCheck(s), key = id(s);
    if (ply && (s.half >= 100 || path.has(key) || seen.has(key))) return 0;
    if (ply >= MAX_PLY) return evaluate(s);
    if (check) d++; // never stop searching in the middle of a check
    const quiet = d <= 0, pvNode = beta - alpha > 1, original = alpha;

    const hit = table.get(key);
    if (hit && ply && !pvNode && hit.depth >= Math.max(d, 0)) {
      const v = hit.score > MATE - 100 ? hit.score - ply : hit.score < 100 - MATE ? hit.score + ply : hit.score;
      if (hit.flag === EXACT || (hit.flag === LOWER && v >= beta) || (hit.flag === UPPER && v <= alpha)) return v;
    }

    let top = -Infinity;
    if (quiet) { // stand pat, then captures and promotions only
      top = evaluate(s);
      if (top >= beta) return top;
      alpha = Math.max(alpha, top);
    } else if (canNull && !check && !pvNode && d >= 3 &&
        s.board.some(p => /[nbrq]/i.test(p) && (p < 'a') === (s.turn === 'w')) && evaluate(s) >= beta) {
      // Null move: if passing still beats beta, this branch is good enough to cut.
      const pass = { ...s, turn: s.turn === 'w' ? 'b' : 'w', ep: -1, half: 0 };
      const v = -node(pass, d - 3, -beta, 1 - beta, ply + 1, [], false);
      if (v >= beta) return beta;
    }

    let moves = pseudoMoves(s);
    if (quiet) moves = moves.filter(m => isCapture(s, m) || m.promo);
    const list = moves.map(m => { const code = uci(m); return [m, code, rank(s, m, code, hit?.move, ply)]; })
      .sort((a, b) => b[2] - a[2]);

    let legal = 0, bestMove = hit?.move;
    path.add(key);
    try {
      for (const [m, code] of list) {
        const next = makeMove(s, m);
        if (inCheck(next, s.turn)) continue;
        legal++;
        const child = [], calm = !isCapture(s, m) && !m.promo;
        let score;
        if (quiet || legal === 1) score = -node(next, d - 1, -beta, -alpha, ply + 1, child, true);
        else {
          // Late quiet moves get a shallower look first.
          const cut = d >= 3 && legal > 3 && calm && !check && !inCheck(next) ? (legal > 10 ? 2 : 1) : 0;
          score = -node(next, d - 1 - cut, -alpha - 1, -alpha, ply + 1, child, true);
          if (cut && score > alpha) score = -node(next, d - 1, -alpha - 1, -alpha, ply + 1, child, true);
          if (score > alpha && score < beta) score = -node(next, d - 1, -beta, -alpha, ply + 1, child, true);
        }
        top = Math.max(top, score);
        if (score > alpha) {
          alpha = score;
          bestMove = code;
          line.length = 0;
          line.push(code, ...child);
          if (!ply) best = m;
          if (score >= beta) {
            if (calm) {
              killers[ply] = [code, killers[ply]?.[0]];
              hist.set(s.turn + code, (hist.get(s.turn + code) || 0) + d * d);
            }
            break;
          }
        }
      }
    } finally { path.delete(key); }

    if (!quiet && !legal) return check ? ply - MATE : 0;
    const stored = top > MATE - 100 ? top + ply : top < 100 - MATE ? top - ply : top;
    if (table.size > 200000) table.clear();
    table.set(key, { depth: Math.max(d, 0), score: stored, move: bestMove,
      flag: top >= beta ? LOWER : top > original ? EXACT : UPPER });
    return top;
  }

  let info = null;
  for (let d = 1; d <= depth; d++) {
    const line = [], previous = best;
    try {
      const score = node(root, d, -Infinity, Infinity, 0, line, false);
      const ms = Date.now() - start;
      info = { depth: d, score, nodes, nps: Math.round(nodes * 1000 / Math.max(ms, 1)), time: ms, pv: line };
      onInfo?.(info);
      canStop = true; // depth 1 always finishes, so there is always a move
      if (Math.abs(score) > MATE - 100 || ms >= time / 2) break;
    } catch (e) {
      if (e !== STOP) throw e;
      best = previous;
      break;
    }
  }
  return { move: best, info };
}
