# YAAN GOLEM

**Intelligence Beyond the Board.**

An independent chess engine and web chess platform, built as a learning and research project.

**Play it:** https://priyanshu-sinha-95.github.io/yaan-golem/

## Features

- All standard chess rules, including castling, en passant and promotion
- Draw detection: stalemate, repetition, fifty-move rule, insufficient material
- Play against the engine as White or Black, or play with two people
- Adjustable thinking time
- Live evaluation, search depth, node count and best line
- Undo, redo, board flip and FEN position loading

## How the engine works

- Iterative deepening with alpha-beta pruning
- Quiescence search
- Transposition table, principal variation search, null move pruning and late move reductions
- Check extension; capture, killer and history move ordering
- Evaluation using material, piece-square tables, pawn structure, mobility and king safety
- Runs in a Web Worker, so the page does not freeze

## Project structure

```
index.html          Main page
css/style.css       Appearance
src/rules/          Chess rules
src/engine/         Search, evaluation and background worker
src/gui/            Board and controls
tests/              Rule and engine tests
package.json        Test command
```

## Running the tests

With Node.js installed:

```
npm test
```

## Roadmap

- [x] Stage 1: rules and interactive board
- [x] Stage 2: first engine
- [x] Stage 3: stronger search and evaluation
- [ ] Stage 4: complete interface
- [ ] Stage 5: strength levels and personalities
- [ ] Stage 6: analysis studio and openings
- [ ] Stage 7: performance and benchmarking
- [ ] Stage 8: final release

## Current limitations

This is an early version. The engine is weak compared with established engines such as Stockfish, and improving it is the goal of the coming stages.
