/* Bubbelviken – Brädet på skärmen, mål/HUD, starta och återuppta bana. */
'use strict';

/* ---------------- Rendering av brädet ---------------- */
const boardEl = $('#board');
let cell = 44;
const els = new Map(); // piece id -> element

function layoutBoard(){
  const wrap = $('.board-wrap');
  const w = wrap.clientWidth - 4, h = wrap.clientHeight - 4;
  cell = Math.floor(Math.min(w / COLS, h / ROWS, 64));
  boardEl.style.width = (cell*COLS) + 'px';
  boardEl.style.height = (cell*ROWS) + 'px';
}
function pos(el, r, c){ if(!el) return; el.style.transform = 'translate('+(c*cell)+'px,'+(r*cell)+'px)'; el.dataset.r = r; el.dataset.c = c; }
function makePieceEl(p){
  const el = document.createElement('div');
  el.className = 'piece';
  el.style.width = cell+'px'; el.style.height = cell+'px';
  el.style.setProperty('--d', (-Math.random()*5).toFixed(2) + 's');
  el.innerHTML = tileSVG(p);
  els.set(p.id, el);
  boardEl.appendChild(el);
  return el;
}
function refreshPieceEl(p){ const el = els.get(p.id); if(el) el.innerHTML = tileSVG(p); }
function drawBackground(){
  $$('.cellbg', boardEl).forEach(e => e.remove());
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const d = document.createElement('div');
    d.className = 'cellbg ' + ((r+c)%2 ? 'a' : 'b');
    const s = G && G.sand[r][c];
    if(s){ d.style.background = s>=2 ? 'linear-gradient(160deg,#e9cf94,#c9a45f)' : 'linear-gradient(160deg,#f3e1b0,#dcc086)'; d.style.boxShadow = 'inset 0 0 0 2px rgba(140,100,40,.35)'; }
    d.style.left = (c*cell+2)+'px'; d.style.top = (r*cell+2)+'px';
    d.style.width = (cell-4)+'px'; d.style.height = (cell-4)+'px';
    if(s>=2){ d.innerHTML = '<svg viewBox="0 0 40 40" style="width:100%;height:100%;opacity:.5"><circle cx="10" cy="12" r="2" fill="#9c7434"/><circle cx="28" cy="9" r="1.5" fill="#9c7434"/><circle cx="20" cy="27" r="2.2" fill="#9c7434"/><circle cx="32" cy="30" r="1.6" fill="#9c7434"/></svg>'; }
    boardEl.insertBefore(d, boardEl.firstChild);
  }
}
function renderAll(){
  $$('.piece', boardEl).forEach(e => e.remove());
  els.clear();
  drawBackground();
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const p = G.board[r][c]; if(!p) continue;
    const el = makePieceEl(p); pos(el, r, c);
  }
}
function scoreText(r, c, text){
  const f = document.createElement('div'); f.className='float score'; f.textContent = text;
  f.style.left = (c*cell + cell/2)+'px'; f.style.top = (r*cell + cell/2)+'px';
  boardEl.appendChild(f); setTimeout(() => f.remove(), 950);
}
function floatText(r, c, text){
  const f = document.createElement('div'); f.className='float'; f.textContent = text;
  f.style.left = (c*cell + cell/2)+'px'; f.style.top = (r*cell + cell/2)+'px';
  boardEl.appendChild(f); setTimeout(() => f.remove(), 850);
}
let bannerTimer = null;
function banner(text, ms=1100){
  const b = $('#banner'); b.textContent = text; b.classList.add('show');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), ms);
}

/* ---------------- Mål & HUD ---------------- */
function goalsDone(){ return G.goals.every(g => g.left <= 0); }
function sandSVG(){ return '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="8" width="32" height="26" rx="5" fill="#e6cb8e" stroke="#9c7434" stroke-width="2.5"/><circle cx="13" cy="17" r="2" fill="#a67c38"/><circle cx="25" cy="15" r="1.6" fill="#a67c38"/><circle cx="20" cy="26" r="2.2" fill="#a67c38"/><circle cx="30" cy="27" r="1.5" fill="#a67c38"/></svg>'; }
function renderGoals(target){
  const box = target || $('#hudGoals');
  // Uppdatera på plats om målen är desamma (så att studs-animationer inte avbryts)
  if(!target && box.children.length === G.goals.length && box.dataset.lvl == G.level && box.dataset.uid == G.uid){
    G.goals.forEach((g, i) => { const d = box.children[i]; const ok = g.left <= 0; const was = d.classList.contains('ok'); d.classList.toggle('ok', ok); d.querySelector('span').textContent = ok ? '✓' : g.left; if(ok && !was){ d.classList.remove('done-pop'); void d.offsetWidth; d.classList.add('done-pop'); } });
    return;
  }
  if(!target){ box.dataset.lvl = G.level; box.dataset.uid = G.uid; }
  box.innerHTML = '';
  G.goals.forEach(g => {
    const d = document.createElement('div'); d.className = 'goal' + (g.left<=0 ? ' ok' : ''); d.dataset.gi = G.goals.indexOf(g);
    const icon = g.sand ? sandSVG() : g.stone ? stoneSVG(2) : g.net ? netGoalSVG() : pieceSVG(g.bit, null);
    d.innerHTML = icon + '<span>' + (g.left<=0 ? '✓' : g.left) + '</span>';
    box.appendChild(d);
  });
}
function netGoalSVG(){ return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="8" width="84" height="84" rx="18" fill="#bfe9fb" opacity=".7"/>' + netOverlay() + '</svg>'; }
function renderHUD(){
  $('#hudMoves').textContent = G.moves;
  const mb = $('#hudMoves').parentElement;
  const low = G.moves <= 5 && !G.over && !goalsDone();
  mb.classList.toggle('low', low);
  if(low && G.moves === 5 && !G.warned5){ G.warned5 = true; banner('5 drag kvar!', 1000); }
  $('#hudLvl').textContent = G.level+1;
  $('#hudScore').textContent = G.score;
  renderGoals();
  if(typeof renderBoosters === 'function') renderBoosters();
}
function collectBit(t, r, c){
  G.goals.forEach((g, gi) => { if(g.bit != null && !g.sand && g.bit===t && g.left>0){ g.left--; if(r != null) flyToGoal(gi, r, c, pieceSVG(t, null)); } });
}
function goalHit(kind, r, c){ G.goals.forEach((g, gi) => { if(g[kind] && g.left>0){ g.left--; if(r != null) flyToGoal(gi, r, c, kind === 'stone' ? stoneSVG(1) : netGoalSVG()); } }); }
// Träffa ett stenblock eller ett fisknät. Returnerar true om något ändrades.
function hitObstacle(r, c){
  const p = G.board[r][c]; if(!p) return false;
  if(p.t === STONE){
    p.hp = (p.hp||1) - 1; goalHit('stone', r, c); sfx.stone();
    if(p.hp <= 0){ G.board[r][c] = null; popPiece(p); }
    else { refreshPieceEl(p); try{ fxBurstCell(r, c, STONE, false); }catch(e){} }
    return true;
  }
  if(p.net){ p.net = false; goalHit('net', r, c); sfx.net(); refreshPieceEl(p); try{ const [x,y] = fxCellXY(r,c); fxAdd({k:'ring', x, y, r: cell*0.3, r2: cell*0.9, col:'#e8c48c', life:0.4, w:4}); for(let i=0;i<8;i++){ const a=Math.random()*6.28; fxAdd({k:'dot', x, y, vx:Math.cos(a)*120, vy:Math.sin(a)*120-30, r:2.5, col: i%2?'#b07a3c':'#e8c48c', life:0.5, g:300}); } }catch(e){} return true; }
  return false;
}
function cleanSand(r, c){
  if(G.sand[r][c] > 0){
    G.sand[r][c]--;
    G.goals.forEach((g, gi) => { if(g.sand && g.left>0){ g.left--; flyToGoal(gi, r, c, sandSVG()); } });
    return true;
  }
  return false;
}

/* ---------------- Starta bana ---------------- */
function startLevel(i, seed){
  rng = seed != null ? mulberry32(seed) : Math.random;
  const L = getLevel(i);
  const types = [0,1,2,3,4,5];
  const goals = L.goals.map(g => ({...g}));
  const sand = Array.from({length:ROWS}, () => Array(COLS).fill(0));
  let sandTotal = 0;
  if(L.sand){
    L.sand.forEach((row, k) => {
      const r = ROWS - L.sand.length + k;
      for(let c=0;c<COLS;c++){ const v = +row[c] || 0; sand[r][c] = v; sandTotal += v; }
    });
  }
  let stoneTotal = 0, netTotal = 0;
  (L.grid || []).forEach(row => { for(const ch of row){ if(ch === '1' || ch === '2') stoneTotal += +ch; else if(ch === 'n') netTotal++; } });
  goals.forEach(g => { g.left = g.sand ? sandTotal : g.stone ? stoneTotal : g.net ? netTotal : g.n; });
  G = { uid: Date.now() + Math.random(), level:i, board: applyObstacles(makeBoard(types), L), types, moves: L.moves, goals, sand, score:0, busy:false, over:false, sel:null, combo:0, lastAction: Date.now(), hintShown:false, hits: new Set() };
  let guard = 0;
  while((findRuns(G.board).length || !findHint(G.board)) && guard++ < 100) G.board = applyObstacles(makeBoard(types), L);
  show('game');
  layoutBoard();
  renderAll();
  renderHUD();
  save.plays++;
  saveActiveGame();
  if(!levelIntro(L)) showLevelStart();
}
// Kort startkort: banans nummer, mål och antal drag. Försvinner av sig själv eller vid tryck.
function showLevelStart(){
  const old = $('#lvlStart'); if(old) old.remove();
  const d = document.createElement('div'); d.id = 'lvlStart'; d.className = 'lvl-start';
  const goals = G.goals.map(g => '<div class="ls-goal">' + (g.sand ? sandSVG() : g.stone ? stoneSVG(2) : g.net ? netGoalSVG() : pieceSVG(g.bit, null)) + '<b>' + g.left + '</b></div>').join('');
  d.innerHTML = '<div class="ls-card"><div class="ls-title">Bana ' + (G.level+1) + '</div><div class="ls-goals">' + goals + '</div><div class="ls-moves">' + G.moves + ' drag</div></div>';
  $('#game').appendChild(d);
  const hide = () => { if(!d.parentNode) return; d.classList.add('out'); setTimeout(() => d.remove(), 350); };
  document.addEventListener('pointerdown', hide, {once: true, capture: true});
  setTimeout(hide, 1900);
}

// Visa en kort förklaring första gången ett nytt hinder dyker upp.
function levelIntro(L){
  if(!save.seenTips) save.seenTips = {};
  const has = ch => (L.grid || []).some(row => row.indexOf(ch) >= 0);
  let tip = null;
  if((has('1') || has('2')) && !save.seenTips.stone){ save.seenTips.stone = 1; tip = '<h2>Nytt: Stenblock</h2><div class="tip-pic">' + stoneSVG(2) + stoneSVG(1) + '</div><p>Stenblock kan inte flyttas. Gör en matchning <b>bredvid</b> stenen för att spräcka den. Vissa stenar har två lager.</p>'; }
  else if(has('n') && !save.seenTips.net){ save.seenTips.net = 1; tip = '<h2>Nytt: Fisknät</h2><div class="tip-pic">' + netGoalSVG() + '</div><p>En pjäs i ett nät sitter fast. Matcha pjäsen (eller spräng den) så går nätet sönder och pjäsen blir fri.</p>'; }
  if(tip){ persist(); modal(tip + '<div class="row"><button class="btn" data-m="close">Uppfattat!</button></div>'); }
  return !!tip;
}

/* ---------------- Pågående bana: spara & återuppta ---------------- */
function serializeGame(outOfMoves){
  if(!G || (G.over && !outOfMoves)) return null;
  return {
    level: G.level, moves: G.moves, score: G.score,
    goals: G.goals.map(g => ({...g})),
    sand: G.sand.map(r => r.slice()),
    board: G.board.map(row => row.map(p => p ? [p.t, p.sp || 0, p.t === STONE ? (p.hp||1) : (p.net ? 1 : 0)] : null)),
    extra: G.extra || 0, bought: G.bought || 0, out: !!outOfMoves,
    at: Date.now()
  };
}
function saveActiveGame(){
  try{ const a = serializeGame(); if(a){ save.activeGame = a; persist(); } }catch(e){}
}
// Dragen är slut men banan kan fortsätta om spelaren skaffar fler drag.
function saveOutOfMoves(){
  try{ const a = serializeGame(true); if(a){ save.activeGame = a; persist(); } }catch(e){}
}
function clearActiveGame(){ save.activeGame = null; persist(); }
function validActive(a){
  try{
    if(!a || typeof a !== 'object') return false;
    if(!(a.level >= 0 && a.level < LEVEL_COUNT)) return false;
    if(!(a.moves > 0 || (a.out && a.moves === 0))) return false;
    if(!Array.isArray(a.board) || a.board.length !== ROWS || a.board.some(r => !Array.isArray(r) || r.length !== COLS)) return false;
    if(!Array.isArray(a.sand) || a.sand.length !== ROWS) return false;
    if(!Array.isArray(a.goals) || !a.goals.length) return false;
    return true;
  }catch(e){ return false; }
}
function resumeGame(a){
  if(!validActive(a)) { save.activeGame = null; return false; }
  rng = Math.random;
  const types = [0,1,2,3,4,5];
  const board = a.board.map(row => row.map(x => {
    if(!Array.isArray(x)) return newPiece(randType(types));
    if(x[0] === STONE) return {id: uid++, t: STONE, sp: null, hp: clamp(+x[2]||1, 1, 2)};
    const t = (x[0] === BOMB || x[0] === MINE || (x[0] >= 0 && x[0] < NP)) ? x[0] : randType(types);
    const sp = (x[1] === 'h' || x[1] === 'v' || x[1] === 'x' || x[1] === 'a') ? x[1] : null;
    const p = {id: uid++, t, sp};
    if(x[2] === 1 && t >= 0) p.net = true;
    return p;
  }));
  G = { uid: Date.now() + Math.random(), level:a.level, board, types, moves:a.moves, goals:a.goals.map(g => ({...g, left: Math.max(0, +g.left||0)})), sand:a.sand.map(r => r.map(v => clamp(+v||0,0,3))), score:+a.score||0, busy:false, over:false, sel:null, combo:0, lastAction: Date.now(), hintShown:false, hits: new Set() };
  show('game');
  layoutBoard();
  renderAll();
  renderHUD();
  if(!findHint(G.board)){ shuffleBoard(); renderAll(); }
  G.extra = Math.max(0, +a.extra || 0); G.bought = Math.max(0, +a.bought || 0);
  if(goalsDone()) { checkEnd(); }
  else if(a.out) loseLevel();
  return true;
}
