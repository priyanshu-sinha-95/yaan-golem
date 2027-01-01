import assert from 'node:assert';
import { START, parseFen } from '../src/rules/chess.js';
import { search, uci } from '../src/engine/search.js';

const run = (fen, opts) => search(parseFen(fen), opts);
assert.equal(uci(run('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { depth: 3 }).move), 'a1a8'); // mate in 1
assert.equal(uci(run('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1', { depth: 3 }).move), 'd1d5'); // free queen
assert.notEqual(uci(run('4k3/2p5/3p4/8/8/8/8/3QK3 w - - 0 1', { depth: 1 }).move), 'd1d6'); // poisoned pawn
const { move, info } = run(START, { time: 2000 });
assert.ok(move);
console.log('Engine tests passed. Baseline:', info);
