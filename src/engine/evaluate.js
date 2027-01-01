// Score in centipawns (100 = one pawn) from the side to move's point of view.
export const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// Piece-square tables, built from simple rules, as White (index 0 = a8).
const table = f => Array.from({ length: 64 }, (_, i) => {
  const x = i % 8, y = i >> 3;
  return f(6 - Math.abs(x - 3.5) - Math.abs(y - 3.5), x, 7 - y); // centrality, file, rank
});
const PST = {
  p: table((c, x, r) => (r - 1) * 6 + (x === 3 || x === 4 ? (r === 1 ? -20 : 15) : 0)),
  n: table((c, x, r) => c * 10 - 30 - (r === 0 ? 10 : 0)),
  b: table((c, x, r) => c * 5 - 10 - (r === 0 ? 10 : 0)),
  r: table((c, x, r) => (r === 6 ? 20 : 0) + (r === 0 && (x === 3 || x === 4) ? 8 : 0)),
  q: table(c => c * 3 - 8),
  k: table((c, x, r) => -r * 12 + (r === 0 && (x === 1 || x === 6) ? 25 : 0)),
  end: table(c => c * 10 - 25), // king in the endgame belongs in the centre
};

export function evaluate({ board, turn }) {
  const heavy = board.reduce((n, p) => n + (/[nbrq]/i.test(p) ? VALUE[p.toLowerCase()] : 0), 0);
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const t = p.toLowerCase(), white = p !== t;
    const pst = PST[t === 'k' && heavy <= 2600 ? 'end' : t][white ? i : i ^ 56];
    score += (white ? 1 : -1) * (VALUE[t] + pst);
  }
  return turn === 'w' ? score : -score;
}
