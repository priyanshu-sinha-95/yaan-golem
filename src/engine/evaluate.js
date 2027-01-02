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

// Blends middlegame and endgame scores, and adds pawn structure, mobility and king safety.
const PHASE = { n: 1, b: 1, r: 2, q: 4 };
const STEPS = {
  n: [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],
  b: [[1,1],[1,-1],[-1,1],[-1,-1]], r: [[1,0],[-1,0],[0,1],[0,-1]],
};
STEPS.q = [...STEPS.b, ...STEPS.r];
const PASSED = [0, 5, 10, 20, 35, 60, 100, 0];

function mobility(board, i, t, white) {
  let count = 0;
  for (const [dx, dy] of STEPS[t]) {
    let x = i % 8 + dx, y = (i >> 3) + dy;
    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      const q = board[y * 8 + x];
      if (!q || (q < 'a') !== white) count++;
      if (q || t === 'n') break;
      x += dx; y += dy;
    }
  }
  return count;
}

export function evaluate({ board, turn }) {
  // pawns[side][file] lists pawn ranks, counted from that side's own back rank.
  const pawns = [0, 1].map(() => Array.from({ length: 8 }, () => []));
  board.forEach((p, i) => {
    if (p === 'P') pawns[0][i % 8].push(7 - (i >> 3));
    else if (p === 'p') pawns[1][i % 8].push(i >> 3);
  });
  let mg = 0, eg = 0, phase = 0;
  const bishops = [0, 0];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const t = p.toLowerCase(), white = p !== t, side = white ? 0 : 1, sign = white ? 1 : -1;
    const sq = white ? i : i ^ 56, x = i % 8, r = 7 - (sq >> 3);
    let m = VALUE[t] + PST[t][sq], e = VALUE[t] + PST[t === 'k' ? 'end' : t][sq];
    phase += PHASE[t] || 0;
    if (t === 'p') {
      const own = pawns[side], foe = pawns[1 - side];
      if (own[x].length > 1) { m -= 10; e -= 18; }
      if (!own[x - 1]?.length && !own[x + 1]?.length) { m -= 12; e -= 10; }
      if (![x - 1, x, x + 1].some(f => foe[f]?.some(fr => 7 - fr > r))) { m += PASSED[r] / 2; e += PASSED[r]; }
    } else if (t === 'k') {
      const dy = white ? -8 : 8;
      for (const dx of [-1, 0, 1])
        if (x + dx >= 0 && x + dx < 8 && board[i + dy + dx] === (white ? 'P' : 'p')) m += 12;
    } else {
      const free = mobility(board, i, t, white) - { n: 4, b: 6, r: 7, q: 13 }[t];
      m += free * (t === 'q' ? 1 : 3); e += free * (t === 'q' ? 2 : 4);
      if (t === 'b' && ++bishops[side] === 2) { m += 30; e += 45; }
      if (t === 'r' && !pawns[side][x].length) { const b = pawns[1 - side][x].length ? 12 : 25; m += b; e += b / 2; }
    }
    mg += sign * m; eg += sign * e;
  }
  const w = Math.min(phase, 24);
  const score = Math.round((mg * w + eg * (24 - w)) / 24);
  return turn === 'w' ? score : -score;
}
