# YAAN GOLEM
Intelligence Beyond the Board. An independent chess-engine research project.

Stage 2: rules, board, and a first engine (alpha-beta, quiescence, material and piece-square tables).

## Put it online (no terminal needed)
1. Unzip the download.
2. On github.com, create a new public repository named `yaan-golem`.
3. Click "uploading an existing file", drag in everything INSIDE the `yaan-golem` folder, then "Commit changes" with the message `Stage 1: rules and board`.
4. Open Settings, then Pages. Choose "Deploy from a branch", branch `main`, folder `/ (root)`, and Save.
5. After a few minutes your site is at `https://YOUR-USERNAME.github.io/yaan-golem/`.

Double-clicking index.html does not work: browsers block JavaScript modules from local files.

## Files
- `index.html`: the page
- `css/style.css`: appearance (follows your light or dark setting)
- `src/rules/chess.js`: rules, FEN, legal moves, game results
- `src/gui/app.js`: board and buttons
- `src/engine/`: `evaluate.js` (scoring), `search.js` (move search), `worker.js` (background thread)
- `tests/perft.js`: rule tests. With Node.js installed, run `npm test`
- `package.json`: tells Node how to run the tests
