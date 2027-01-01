// Counts legal move sequences and compares them with published reference numbers.
import assert from 'node:assert';
import { START, parseFen, perft, result } from '../src/rules/chess.js';
for (const [fen, depth, expected] of [
  [START, 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
]) {
  assert.strictEqual(perft(parseFen(fen), depth), expected, fen);
  console.log('ok', depth, expected);
}
assert.match(result([parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')]), /stalemate/);
assert.match(result([parseFen('8/8/4k3/8/8/3BK3/8/8 w - - 0 1')]), /insufficient/);
console.log('All tests passed');
