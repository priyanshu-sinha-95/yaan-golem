// Checks that the engine finds simple tactics.
import assert from 'node:assert';
import { parseFen } from '../src/rules/chess.js';
import { search, uci, MATE } from '../src/engine/search.js';
const run = fen => search(parseFen(fen), { time: 3000, depth: 5 });
assert.strictEqual(uci(run('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1').move), 'a1a8');
assert.ok(run('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1').info.score > MATE - 100);
assert.strictEqual(uci(run('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1').move), 'd1d5');
console.log('Engine tests passed');
