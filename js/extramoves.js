/* Bubbelviken – Fler drag (v3.7): sparade +5, köp med mynt eller lös ett sudoku. */
'use strict';

const MOVES_PACK = 5;
const MOVES_PRICE = 60; // mynt för första köpet på en bana, sedan 60 dyrare för varje köp
let sdkForMoves = false; // true när sudokut öppnats från en bana och ska ge drag i stället för köp

function movesPrice(){ return MOVES_PRICE * (1 + (G && G.bought || 0)); }

// Knappen under brädet: visar hur många +5 man har och tänds när dragen börjar ta slut.
function renderMovesBtn(){
  const b = $('#btnMoves'); if(!b) return;
  const n = save.boosters.moves5;
  $('#movesN').textContent = n > 0 ? '(' + n + ')' : '';
  b.classList.toggle('lit', !!G && !G.over && G.moves <= 5 && !goalsDone());
  $('#game').classList.toggle('newbie', save.unlocked <= 3);
}

function movesOption(m, icon, title, sub, cls, disabled){
  return '<button type="button" class="mv-opt ' + cls + '" data-m="' + m + '"' + (disabled ? ' disabled' : '') + '><span class="mv-ic">' + icon + '</span><span class="mv-tx"><b>' + title + '</b><small>' + sub + '</small></span></button>';
}
// De tre sätten att få fler drag. Används både när dragen är slut och från knappen under brädet.
function movesOptionsHTML(){
  rwEnsure();
  const have = save.boosters.moves5, price = movesPrice(), lack = price - save.coins;
  const wip = save.sudoku && sdkHasWip();
  const max = Math.max(...Object.values(SDK_LEVELS).map(L => L.moves)), min = Math.min(...Object.values(SDK_LEVELS).map(L => L.moves));
  return '<div class="mv-opts">' +
    (have > 0 ? movesOption('plus5', '🎁', 'Använd +' + MOVES_PACK + ' drag', 'Gratis, du har ' + have + ' sparade', 'free') : '') +
    movesOption('sudokuMoves', '🧩', wip ? 'Fortsätt ditt sudoku' : 'Lös ett sudoku', 'Ger +' + min + ' till +' + max + ' drag, svårare ger fler', 'sudoku') +
    movesOption('buyMoves', '<span class="coin"></span>', 'Köp +' + MOVES_PACK + ' drag', price + ' mynt, du ' + (lack > 0 ? 'saknar ' + lack : 'har ' + save.coins), 'buy', lack > 0) +
    '</div><p class="mv-how"><b>Så får du +5 drag gratis:</b> första gången du klarar var tionde bana (10, 20, 30 …) och i dagens gåva dag 5 och 7.</p>';
}
function openMovesPanel(){
  if(!G || G.busy || G.over) return;
  if(G.hammerMode) setHammerMode(false);
  clearSel();
  modal('<h2>Fler drag</h2><p>Du har <b>' + G.moves + ' drag</b> kvar på banan.</p>' + movesOptionsHTML() +
    '<div class="mv-end"><button class="btn" data-m="close">Spela vidare</button></div>');
}
$('#btnMoves').addEventListener('click', openMovesPanel);

function addMoves(n){
  G.over = false; G.out = false; G.moves += n; G.extra = (G.extra || 0) + n; G.algRest = (G.algRest || 0) + n;
  if(G.moves > 5) G.warned5 = false;
  G.lastAction = Date.now();
  renderHUD(); saveActiveGame();
  const box = $('#hudMoves').parentElement; box.classList.remove('gain'); void box.offsetWidth; box.classList.add('gain');
  banner('+' + n + ' drag!', 1100);
}
function usePlus5(){
  rwEnsure();
  if(!G || save.boosters.moves5 <= 0) return;
  save.boosters.moves5--; sfx.buy(); addMoves(MOVES_PACK);
}
function buyMoves(){
  const price = movesPrice();
  if(!G || save.coins < price) return;
  save.coins -= price; G.bought = (G.bought || 0) + 1;
  updateCoins(); sfx.buy(); addMoves(MOVES_PACK);
}

/* ---------------- Sudoku för fler drag ---------------- */
function openSudokuForMoves(){
  if(!G) return;
  if(!G.over) saveActiveGame();
  openSudoku();
  sdkForMoves = true;
  sdkRender(); sdkRender(); // andra gången mäts rutnätet med den nya texten på plats
}
// Tillbaka till banan. Skärmen kan ha vridits under sudokut, så brädet ritas om.
function backToBoard(){
  sdkForMoves = false;
  show('game'); layoutBoard(); renderAll(); renderHUD();
  G.lastAction = Date.now();
}
function leaveSudoku(){
  if(!sdkForMoves || !G){ show('shop'); return; }
  backToBoard();
  if(G.out) loseLevel();
}
function sudokuGaveMoves(n){
  backToBoard(); addMoves(n);
  sfx.win(); fxConfetti();
  modal('<h2>Sudokut är löst!</h2><div class="reward">+' + n + ' drag</div><p>Du har nu ' + G.moves + ' drag på bana ' + (G.level + 1) + '.</p><div class="row"><button class="btn" data-m="close">Spela vidare</button></div>');
}
