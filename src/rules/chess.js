// Chess rules only: no page code here. Board index 0 = a8, 63 = h1.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const name = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));
export const colorOf = p => !p ? null : p === p.toUpperCase() ? 'w' : 'b';
const other = c => c === 'w' ? 'b' : 'w';
const DIAG = [[1,1],[1,-1],[-1,1],[-1,-1]], LINE = [[1,0],[-1,0],[0,1],[0,-1]];
const KNIGHT = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const DIRS = { n: KNIGHT, b: DIAG, r: LINE, q: [...DIAG, ...LINE], k: [...DIAG, ...LINE] };
const step = (i, [dx, dy]) => {
  const x = i % 8 + dx, y = (i >> 3) + dy;
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
};

export function parseFen(fen) {
  const [rows, turn = 'w', castle = '-', ep = '-', half = '0', full = '1'] = fen.trim().split(/\s+/);
  const ranks = rows.split('/');
  const bad = () => { throw new Error('Invalid FEN'); };
  if (ranks.length !== 8 || !'wb'.includes(turn)) bad();
  const board = ranks.flatMap(r => {
    const out = [];
    for (const ch of r) {
      if (/[1-8]/.test(ch)) out.push(...Array(+ch).fill(''));
      else if (/[pnbrqk]/i.test(ch)) out.push(ch);
      else bad();
    }
    if (out.length !== 8) bad();
    return out;
  });
  if (['K', 'k'].some(k => board.filter(p => p === k).length !== 1)) bad();
  if (board.some((p, i) => /p/i.test(p) && (i < 8 || i > 55))) bad();
  // Keep only castling rights that match the pieces on the board.
  const home = { K: [60, 63], Q: [60, 56], k: [4, 7], q: [4, 0] };
  const rights = Object.keys(home).filter(c => castle.includes(c) &&
    board[home[c][0]] === (c < 'a' ? 'K' : 'k') && board[home[c][1]] === (c < 'a' ? 'R' : 'r')).join('');
  let target = -1;
  if (ep !== '-') {
    target = [...Array(64).keys()].find(i => name(i) === ep) ?? bad();
    const w = turn === 'w';
    if ((target >> 3) !== (w ? 2 : 5) || board[target] || board[target + (w ? 8 : -8)] !== (w ? 'p' : 'P')) bad();
  }
  const s = { board, turn, castle: rights, ep: target, half: +half || 0, full: +full || 1 };
  if (inCheck(s, other(turn))) bad();
  return s;
}

export function toFen(s) {
  const rows = [];
  for (let y = 0; y < 8; y++)
    rows.push(s.board.slice(y * 8, y * 8 + 8).map(p => p || '1').join('').replace(/1+/g, m => m.length));
  return `${rows.join('/')} ${s.turn} ${s.castle || '-'} ${s.ep < 0 ? '-' : name(s.ep)} ${s.half} ${s.full}`;
}

export function attacked(board, sq, by) {
  const is = (i, types) => i >= 0 && colorOf(board[i]) === by && types.includes(board[i].toLowerCase());
  const dy = by === 'w' ? 1 : -1;
  if (is(step(sq, [1, dy]), 'p') || is(step(sq, [-1, dy]), 'p')) return true;
  if (KNIGHT.some(d => is(step(sq, d), 'n'))) return true;
  if (DIRS.k.some(d => is(step(sq, d), 'k'))) return true;
  return [[DIAG, 'bq'], [LINE, 'rq']].some(([dirs, types]) => dirs.some(d => {
    let i = step(sq, d);
    while (i >= 0 && !board[i]) i = step(i, d);
    return is(i, types);
  }));
}
export const inCheck = (s, c = s.turn) =>
  attacked(s.board, s.board.indexOf(c === 'w' ? 'K' : 'k'), other(c));

export function pseudoMoves(s) {
  const { board, turn } = s, out = [];
  board.forEach((p, from) => {
    if (colorOf(p) !== turn) return;
    const t = p.toLowerCase();
    if (t === 'p') {
      const dy = turn === 'w' ? -1 : 1;
      const add = to => {
        if (to < 8 || to > 55) for (const promo of 'qrbn') out.push({ from, to, promo });
        else out.push({ from, to });
      };
      const one = step(from, [0, dy]);
      if (one >= 0 && !board[one]) {
        add(one);
        if ((from >> 3) === (turn === 'w' ? 6 : 1) && !board[one + dy * 8]) add(one + dy * 8);
      }
      for (const dx of [-1, 1]) {
        const to = step(from, [dx, dy]);
        if (to >= 0 && (to === s.ep || (board[to] && colorOf(board[to]) !== turn))) add(to);
      }
      return;
    }
    for (const d of DIRS[t]) {
      for (let to = step(from, d); to >= 0 && colorOf(board[to]) !== turn; to = step(to, d)) {
        out.push({ from, to });
        if (board[to] || t === 'n' || t === 'k') break;
      }
    }
    if (t === 'k') {
      const e = turn === 'w' ? 60 : 4, enemy = other(turn);
      const can = (flag, empty, path) => s.castle.includes(turn === 'w' ? flag.toUpperCase() : flag) &&
        empty.every(o => !board[e + o]) && path.every(o => !attacked(board, e + o, enemy));
      if (from === e && can('k', [1, 2], [0, 1, 2])) out.push({ from, to: e + 2 });
      if (from === e && can('q', [-1, -2, -3], [0, -1, -2])) out.push({ from, to: e - 2 });
    }
  });
  return out;
}

export function makeMove(s, { from, to, promo }) {
  const board = s.board.slice(), p = board[from], pawn = p.toLowerCase() === 'p';
  const capture = board[to] || (pawn && to === s.ep);
  if (pawn && to === s.ep) board[to + (s.turn === 'w' ? 8 : -8)] = '';
  board[to] = promo ? (s.turn === 'w' ? promo.toUpperCase() : promo) : p;
  board[from] = '';
  if (p.toLowerCase() === 'k' && Math.abs(to - from) === 2) {
    const rook = to > from ? from + 3 : from - 4;
    board[(from + to) / 2] = board[rook];
    board[rook] = '';
  }
  let castle = s.castle;
  for (const [sq, flags] of [[60, 'KQ'], [63, 'K'], [56, 'Q'], [4, 'kq'], [7, 'k'], [0, 'q']])
    if (from === sq || to === sq) for (const f of flags) castle = castle.replace(f, '');
  return {
    board, castle, turn: other(s.turn),
    ep: pawn && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
    half: pawn || capture ? 0 : s.half + 1,
    full: s.full + (s.turn === 'b' ? 1 : 0),
  };
}

export const legalMoves = s => pseudoMoves(s).filter(m => !inCheck(makeMove(s, m), s.turn));

// Same position = pieces, side, castling, and en passant only if it can really be played.
export function key(s) {
  const ep = s.ep >= 0 && legalMoves(s).some(m => m.to === s.ep && /p/i.test(s.board[m.from]));
  return toFen({ ...s, ep: ep ? s.ep : -1 }).split(' ').slice(0, 4).join(' ');
}

function insufficient(board) {
  const rest = board.map((p, i) => ({ t: p.toLowerCase(), dark: (i + (i >> 3)) % 2 }))
    .filter(x => x.t && x.t !== 'k');
  if (rest.length === 0) return true;
  if (rest.length === 1 && 'bn'.includes(rest[0].t)) return true;
  return rest.every(x => x.t === 'b' && x.dark === rest[0].dark);
}

// history = every position of the game, oldest first. Returns '' while the game goes on.
export function result(history) {
  const s = history.at(-1);
  if (!legalMoves(s).length)
    return inCheck(s) ? `Checkmate. ${s.turn === 'w' ? 'Black' : 'White'} wins.` : 'Draw by stalemate.';
  if (insufficient(s.board)) return 'Draw: insufficient material.';
  if (s.half >= 100) return 'Draw by the fifty-move rule.';
  const k = key(s);
  return history.filter(h => key(h) === k).length >= 3 ? 'Draw by threefold repetition.' : '';
}

export const perft = (s, d) => d === 0 ? 1 :
  legalMoves(s).reduce((n, m) => n + perft(makeMove(s, m), d - 1), 0);
