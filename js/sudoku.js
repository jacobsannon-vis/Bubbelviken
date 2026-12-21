/* Bubbelviken – Sudoku (4x4) som låser upp köp i butiken. */
'use strict';

/* ---------------- Sudoku (4x4) som låser upp köp ---------------- */
// Regel: varje löst sudoku låser upp ETT köp i butiken. Solfenan är gratis från start och räknas inte.
const SDK_KEY_FIELDS = { sudokuCredits: 0, sudokuSolved: 0, purchases: 0, sudoku: null };
function sdkEnsure(){ for(const k in SDK_KEY_FIELDS){ if(save[k] === undefined) save[k] = SDK_KEY_FIELDS[k]; } }
sdkEnsure();

function sdkShuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function sdkValid(g, i, v){
  const r = Math.floor(i/4), c = i%4;
  for(let k=0;k<4;k++){ if(g[r*4+k]===v || g[k*4+c]===v) return false; }
  const br = r-r%2, bc = c-c%2;
  for(let dr=0;dr<2;dr++) for(let dc=0;dc<2;dc++) if(g[(br+dr)*4+bc+dc]===v) return false;
  return true;
}
function sdkCount(g, limit){
  const i = g.indexOf(0);
  if(i < 0) return 1;
  let n = 0;
  for(let v=1; v<=4; v++){ if(sdkValid(g, i, v)){ g[i]=v; n += sdkCount(g, limit); g[i]=0; if(n >= limit) break; } }
  return n;
}
function sdkSolved(g){ return base => base; }
function sdkComplete(puzzle, grid){
  const g = grid.map((v,i) => puzzle[i] || v);
  if(g.some(v => !v)) return {complete:false};
  for(let i=0;i<16;i++){ const v = g[i]; g[i] = 0; const ok = sdkValid(g, i, v); g[i] = v; if(!ok) return {complete:true, correct:false}; }
  return {complete:true, correct:true};
}
function sdkGenerate(){
  // lösning: utgå från ett grundmönster och blanda siffror, rader och kolumner
  const base = [1,2,3,4, 3,4,1,2, 2,1,4,3, 4,3,2,1];
  const perm = sdkShuffle([1,2,3,4]);
  let sol = base.map(v => perm[v-1]);
  const rows = sdkShuffle([0,1]).flatMap(b => sdkShuffle([0,1]).map(k => b*2+k));
  const cols = sdkShuffle([0,1]).flatMap(b => sdkShuffle([0,1]).map(k => b*2+k));
  sol = rows.flatMap(r => cols.map(c => sol[r*4+c]));
  if(Math.random() < .5){ const t = []; for(let r=0;r<4;r++) for(let c=0;c<4;c++) t.push(sol[c*4+r]); sol = t; }
  const puzzle = sol.slice();
  const order = sdkShuffle([...Array(16).keys()]);
  let clues = 16;
  for(const i of order){
    if(clues <= 6) break;
    const old = puzzle[i]; puzzle[i] = 0;
    if(sdkCount(puzzle.slice(), 2) !== 1) puzzle[i] = old; else clues--;
  }
  return { puzzle, solution: sol, grid: puzzle.slice(), mistakes: 0 };
}
function sdkNew(){ save.sudoku = sdkGenerate(); sdkSel = -1; persist(); }

let sdkSel = -1;
function sdkRender(){
  sdkEnsure();
  if(!save.sudoku) sdkNew();
  const S = save.sudoku;
  const wrap = $('.sdk-wrap');
  const avail = Math.min(wrap.clientWidth - 16, wrap.clientHeight - 8, 360);
  const size = Math.max(160, Math.floor(avail));
  const grid = $('#sdkGrid'); grid.style.width = size + 'px'; grid.style.height = size + 'px';
  grid.innerHTML = '';
  const selVal = sdkSel >= 0 ? S.grid[sdkSel] : 0;
  for(let i=0;i<16;i++){
    const d = document.createElement('div');
    const r = Math.floor(i/4), c = i%4;
    d.className = 'sdk-cell' + (S.puzzle[i] ? ' given' : (S.grid[i] ? ' mine' : '')) + (c===2 ? ' bl' : '') + (r===2 ? ' bt' : '');
    if(i === sdkSel) d.classList.add('sel');
    else if(sdkSel >= 0){
      const sr = Math.floor(sdkSel/4), sc = sdkSel%4;
      if(sr===r || sc===c || (sr>>1)===(r>>1) && (sc>>1)===(c>>1)) d.classList.add('peer');
      if(selVal && S.grid[i] === selVal) d.classList.add('peer');
    }
    d.textContent = S.grid[i] || '';
    d.dataset.i = i;
    grid.appendChild(d);
  }
  const left = S.grid.filter(v => !v).length;
  $('#sdkInfo').innerHTML = 'Fyll i siffrorna 1–4 så att varje rad, kolumn och 2×2-ruta innehåller varje siffra en gång.<br>Lösta sudoku: <b>' + save.sudokuSolved + '</b> · Olåsta köp: <b>' + save.sudokuCredits + '</b>' + (left ? ' · ' + left + ' rutor kvar' : '');
}
function sdkMessage(txt, bad){ const m = $('#sdkMsg'); m.textContent = txt; m.style.color = bad ? '#ffe0e0' : '#fff9c4'; }

function sdkCheck(){
  const S = save.sudoku;
  const res = sdkComplete(S.puzzle, S.grid);
  const cells = $$('.sdk-cell', $('#sdkGrid'));
  cells.forEach(c => c.classList.remove('bad'));
  if(!res.complete){ sdkMessage(''); return; }
  if(res.correct){
    save.sudokuSolved++; save.sudokuCredits++;
    sfx.win();
    save.sudoku = null; persist(); sdkSel = -1; sdkRender();
    modal('<h2>Sudokut är löst!</h2><p>Du har låst upp <b>ett köp</b> i butiken.</p><p>Olåsta köp: <b>' + save.sudokuCredits + '</b></p><div class="row"><button class="btn" data-m="sudokuShop">Till butiken</button><button class="btn blue" data-m="sudokuAgain">Lös ett till</button></div>');
  } else {
    // markera rutor som krockar
    const g = S.grid;
    for(let i=0;i<16;i++){ const v=g[i]; const t=[...g]; t[i]=0; if(!sdkValid(t, i, v)) cells[i].classList.add('bad'); }
    S.mistakes = (S.mistakes||0) + 1; persist();
    sfx.bad();
    sdkMessage('Alla rutor är ifyllda, men något är fel. De röda rutorna krockar.', true);
  }
}
function sdkEnter(n){
  if(!save.sudoku || sdkSel < 0) { sdkMessage('Tryck först på en ruta.', false); return; }
  const S = save.sudoku;
  if(S.puzzle[sdkSel]){ sdkMessage('Den rutan är given från början.', false); return; }
  S.grid[sdkSel] = n;
  persist(); sfx.swap();
  sdkRender(); sdkCheck();
}
$('#sdkGrid').addEventListener('pointerdown', e => {
  const c = e.target.closest('.sdk-cell'); if(!c) return;
  e.preventDefault(); audio();
  sdkSel = +c.dataset.i; sdkRender();
});
let sdkPadLast = 0;
$('#sdkPad').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault(); sdkPadLast = Date.now();
  b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 120);
  audio(); sdkEnter(+b.dataset.n);
});
$('#sdkPad').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(e.detail !== 0 && Date.now() - sdkPadLast < 800) return; // redan hanterat av pointerdown
  if(e.detail !== 0 && sdkPadLast) return;
  audio(); sdkEnter(+b.dataset.n);
});
$('#sdkNew').addEventListener('click', () => { sdkNew(); sdkRender(); sdkMessage('Här är ett nytt sudoku.', false); });
$('#sdkClear').addEventListener('click', () => { if(!save.sudoku) return; save.sudoku.grid = save.sudoku.puzzle.slice(); persist(); sdkRender(); sdkMessage('', false); });
