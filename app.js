import { START, name, colorOf, parseFen, toFen, legalMoves, makeMove, inCheck, result } from '../rules/chess.js';

const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const WORD = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const $ = id => document.getElementById(id);
let history = [parseFen(START)], moves = [], redo = [], selected = -1, flipped = false, worker = null;
const engineTurn = () => history.at(-1).turn === $('engine').value;

function think() {
  worker?.terminate();
  worker = null;
  if (!engineTurn() || result(history)) return;
  const side = history.at(-1).turn;
  worker = new Worker(new URL('../engine/worker.js', import.meta.url), { type: 'module' });
  worker.onerror = () => { $('info').textContent = 'The engine could not start. Check that all three files are in src/engine.'; };
  worker.onmessage = ({ data }) => {
    if (data.info) return showInfo(data.info, side);
    redo = []; selected = -1;
    play(data.move);
    render();
  };
  $('info').textContent = 'Thinking...';
  worker.postMessage({ state: history.at(-1), history, time: +$('time').value });
}

// The score is shown from White's side: + favours White, - favours Black.
function showInfo({ depth, score, nodes, nps, pv }, side) {
  const v = side === 'w' ? score : -score;
  const text = Math.abs(score) > 29000
    ? `${v < 0 ? '-' : ''}mate in ${Math.ceil((30000 - Math.abs(score)) / 2)}`
    : (v > 0 ? '+' : '') + (v / 100).toFixed(2);
  $('info').textContent = `Eval ${text}, depth ${depth}, ${nodes.toLocaleString()} nodes, ${nps.toLocaleString()} per second. Line: ${pv.join(' ')}`;
}

function render() {
  const s = history.at(-1), over = result(history), last = moves.at(-1);
  const targets = selected < 0 ? [] : legalMoves(s).filter(m => m.from === selected).map(m => m.to);
  const focused = document.activeElement?.dataset?.sq;
  $('board').replaceChildren(...[...Array(64).keys()].map(n => {
    const i = flipped ? 63 - n : n, p = s.board[i], b = document.createElement('button');
    b.className = 'sq' + ((i + (i >> 3)) % 2 ? ' dark' : '') +
      (last && (i === last.from || i === last.to) ? ' last' : '') + (i === selected ? ' sel' : '') +
      (targets.includes(i) ? (p ? ' take' : ' dot') : '') +
      (p.toLowerCase() === 'k' && colorOf(p) === s.turn && inCheck(s) ? ' check' : '');
    b.dataset.sq = i;
    b.setAttribute('aria-label', name(i) + (p ? ` ${colorOf(p) === 'w' ? 'white' : 'black'} ${WORD[p.toLowerCase()]}` : ''));
    if (p) {
      const piece = document.createElement('span');
      piece.className = 'piece ' + colorOf(p);
      piece.textContent = GLYPH[p.toLowerCase()] + '\uFE0E';
      piece.draggable = !over && !engineTurn() && colorOf(p) === s.turn;
      b.append(piece);
    }
    if (n % 8 === 0) b.dataset.rank = name(i)[1];
    if (n >= 56) b.dataset.file = name(i)[0];
    return b;
  }));
  if (focused) $('board').querySelector(`[data-sq="${focused}"]`).focus();
  $('status').textContent = over || `${s.turn === 'w' ? 'White' : 'Black'} to move${inCheck(s) ? ', in check' : ''}.`;
  $('moves').textContent = moves.map((m, k) => {
    const h = history[k];
    return (h.turn === 'w' ? `${h.full}. ` : k === 0 ? `${h.full}... ` : '') + name(m.from) + name(m.to) + (m.promo || '');
  }).join(' ');
  $('fen').value = toFen(s);
  $('undo').disabled = !moves.length;
  $('redo').disabled = !redo.length;
  think();
}

function play(move) {
  history.push(makeMove(history.at(-1), move));
  moves.push(move);
}

function tryMove(from, to) {
  const found = legalMoves(history.at(-1)).filter(m => m.from === from && m.to === to);
  if (!found.length || engineTurn() || result(history)) return false;
  const finish = m => { redo = []; selected = -1; play(m); render(); };
  if (found.length === 1) { finish(found[0]); return true; }
  $('promo').onclose = () => {
    const m = found.find(f => f.promo === $('promo').returnValue);
    if (m) finish(m);
  };
  $('promo').returnValue = '';
  $('promo').showModal();
  return true;
}

$('board').onclick = e => {
  const sq = e.target.closest('.sq');
  if (!sq || engineTurn() || result(history)) return;
  const i = +sq.dataset.sq, s = history.at(-1);
  if (selected >= 0 && tryMove(selected, i)) return;
  selected = colorOf(s.board[i]) === s.turn && i !== selected ? i : -1;
  render();
};
let dragged = -1;
$('board').ondragstart = e => {
  dragged = +e.target.closest('.sq').dataset.sq;
  e.dataTransfer.setData('text/plain', name(dragged));
};
$('board').ondragover = e => e.preventDefault();
$('board').ondrop = e => {
  e.preventDefault();
  const sq = e.target.closest('.sq');
  if (sq && dragged >= 0) tryMove(dragged, +sq.dataset.sq);
  dragged = -1;
};

function load(fen) {
  history = [parseFen(fen)];
  moves = []; redo = []; selected = -1;
  render();
}
$('new').onclick = () => load(START);
$('flip').onclick = () => { flipped = !flipped; render(); };
// Against the engine, undo and redo go back or forward to your own turn.
$('undo').onclick = () => {
  do { history.pop(); redo.push(moves.pop()); } while (moves.length && engineTurn());
  selected = -1; render();
};
$('redo').onclick = () => {
  do { play(redo.pop()); } while (redo.length && engineTurn());
  selected = -1; render();
};
$('engine').onchange = () => { flipped = $('engine').value === 'w'; selected = -1; $('info').textContent = ''; render(); };
$('load').onclick = () => {
  try { load($('fen').value); }
  catch { $('status').textContent = 'That FEN is not a valid position. Check it and try again.'; }
};
render();
