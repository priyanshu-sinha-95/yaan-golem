// Iterative deepening alpha-beta (negamax) with quiescence search.
import { legalMoves, makeMove, inCheck, name } from '../rules/chess.js';
import { evaluate, VALUE } from './evaluate.js';

export const MATE = 30000;
export const uci = m => name(m.from) + name(m.to) + (m.promo || '');
const id = s => s.board.map(p => p || '.').join('') + s.turn + s.castle + s.ep;
const STOP = Symbol('stop');

// Best captures first: biggest victim, cheapest attacker.
const rank = (s, m) => (s.board[m.to] ? 10 * VALUE[s.board[m.to].toLowerCase()] - VALUE[s.board[m.from].toLowerCase()] / 10 + 1000 : 0) +
  (m.promo ? VALUE[m.promo] : 0);
const order = (s, moves, first) => moves
  .map(m => [m, first && uci(m) === first ? 1e9 : rank(s, m)])
  .sort((a, b) => b[1] - a[1]).map(x => x[0]);

export function search(root, { time = 1000, depth = 64, history = [], onInfo } = {}) {
  const start = Date.now(), seen = new Set(history.slice(0, -1).map(id)), path = new Set();
  let nodes = 0, canStop = false, best = null, pv = [];

  function node(s, d, alpha, beta, ply, line) {
    if ((++nodes & 511) === 0 && canStop && Date.now() - start >= time) throw STOP;
    const check = inCheck(s), quiet = d <= 0;
    let moves = legalMoves(s);
    if (!moves.length) return check ? ply - MATE : 0;
    const key = id(s);
    // A single repetition is scored as a draw, so the engine avoids or seeks loops.
    if (ply && (s.half >= 100 || path.has(key) || seen.has(key))) return 0;
    if (ply >= 40) return evaluate(s);
    if (quiet && !check) { // stand pat, then look at captures and promotions only
      const stand = evaluate(s);
      if (stand >= beta) return stand;
      alpha = Math.max(alpha, stand);
      moves = moves.filter(m => s.board[m.to] || m.promo || (m.to === s.ep && /p/i.test(s.board[m.from])));
      if (!moves.length) return alpha;
    }
    path.add(key);
    try {
      for (const m of order(s, moves, pv[ply])) {
        const child = [];
        const score = -node(makeMove(s, m), d - 1, -beta, -alpha, ply + 1, child);
        if (score > alpha) {
          alpha = score;
          line.length = 0;
          line.push(uci(m), ...child);
          if (!ply) best = m;
          if (score >= beta) break;
        }
      }
    } finally { path.delete(key); }
    return alpha;
  }

  let info = null;
  for (let d = 1; d <= depth; d++) {
    const line = [], previous = best;
    try {
      const score = node(root, d, -Infinity, Infinity, 0, line);
      pv = line;
      const ms = Date.now() - start;
      info = { depth: d, score, nodes, nps: Math.round(nodes * 1000 / Math.max(ms, 1)), time: ms, pv };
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
