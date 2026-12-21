/* Bubbelviken – Matchlogik, drag, vinst/förlust och touch på brädet. */
'use strict';

/* ---------------- Matchlogik ---------------- */
function popPiece(p){
  const el = els.get(p.id);
  if(el){ el.classList.remove('sel','hint'); el.classList.add('pop'); setTimeout(() => el.remove(), 260); els.delete(p.id); }
}

// Rensa en pjäs och hantera specialeffekter. Returnerar lista över aktiverade specialare för kedjor.
function clearAt(r, c, cleared, queue, bySpecial){
  const k = key(r,c);
  if(cleared.has(k)) return;
  const p = G.board[r][c];
  if(!p) return;
  cleared.set(k, {r,c,p});
  if(p.sp || isBomb(p)) queue.push({r,c,p});
}

function activateSpecial(s, cleared, queue, bombColor){
  const {r,c,p} = s;
  sfx.special();
  if(isBomb(p)){
    const col = bombColor != null ? bombColor : mostCommonType();
    for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++){ const q=G.board[rr][cc]; if(q && q.t===col) clearAt(rr,cc,cleared,queue,true); }
  } else if(p.sp === 'h'){
    for(let cc=0;cc<COLS;cc++) clearAt(r,cc,cleared,queue,true);
  } else if(p.sp === 'v'){
    for(let rr=0;rr<ROWS;rr++) clearAt(rr,c,cleared,queue,true);
  } else if(p.sp === 'x'){
    for(let cc=0;cc<COLS;cc++) clearAt(r,cc,cleared,queue,true);
    for(let rr=0;rr<ROWS;rr++) clearAt(rr,c,cleared,queue,true);
  } else if(p.sp === 'a'){
    for(let rr=r-1;rr<=r+1;rr++) for(let cc=c-1;cc<=c+1;cc++) if(inB(rr,cc)) clearAt(rr,cc,cleared,queue,true);
  }
}
function mostCommonType(){
  const cnt = Array(NP).fill(0);
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const p=G.board[r][c]; if(p && p.t>=0) cnt[p.t]++; }
  let best = 0; cnt.forEach((v,i) => { if(v>cnt[best]) best=i; });
  return best;
}

// Utför en rensningsomgång utifrån hittade serier. pref = ruta där spelaren släppte pjäsen.
async function resolveMatches(runs, pref){
  const b = G.board;
  const cleared = new Map();
  const queue = [];
  const created = []; // {r,c,sp,t} eller bomb
  // Gruppera serier som hänger ihop (för L/T-former => kors)
  const cellRun = new Map();
  runs.forEach((run, i) => run.cells.forEach(([r,c]) => { const k=key(r,c); if(!cellRun.has(k)) cellRun.set(k, []); cellRun.get(k).push(i); }));
  const groupOf = new Array(runs.length).fill(-1);
  let ng = 0;
  for(let i=0;i<runs.length;i++){
    if(groupOf[i] >= 0) continue;
    const stack=[i]; groupOf[i]=ng;
    while(stack.length){
      const x = stack.pop();
      runs[x].cells.forEach(([r,c]) => cellRun.get(key(r,c)).forEach(j => { if(groupOf[j]<0){ groupOf[j]=ng; stack.push(j);} }));
    }
    ng++;
  }
  const groups = Array.from({length:ng}, () => []);
  runs.forEach((run,i) => groups[groupOf[i]].push(run));

  groups.forEach(gr => {
    const cells = new Set(); gr.forEach(run => run.cells.forEach(([r,c]) => cells.add(key(r,c))));
    gr.forEach(run => run.cells.forEach(([r,c]) => clearAt(r,c,cleared,queue)));
    let make = null;
    const t = gr[0].t;
    const straight5 = gr.find(run => run.cells.length >= 5);
    const cross = gr.length >= 2;
    const four = gr.find(run => run.cells.length === 4);
    if(straight5) make = {bomb:true};
    else if(cross) make = {sp:'x'};
    else if(four) make = {sp: four.dir === 'h' ? 'v' : 'h'};
    if(make){
      let spot = null;
      if(pref && cells.has(key(pref[0],pref[1]))) spot = pref;
      else { const run = straight5 || four || gr[0]; spot = run.cells[Math.floor(run.cells.length/2)]; }
      created.push({r:spot[0], c:spot[1], t, ...make});
      cleared.delete(key(spot[0], spot[1]));
    }
  });
  await applyClears(cleared, queue, created, null);
}

async function applyClears(cleared, queue, created, bombColorFirst){
  const b = G.board;
  // kedja specialare
  let bc = bombColorFirst;
  while(queue.length){
    const s = queue.shift();
    if(!cleared.has(key(s.r,s.c)) && !(created||[]).some(m => m.r===s.r && m.c===s.c)) continue;
    activateSpecial(s, cleared, queue, bc);
    bc = null;
  }
  // ta bort
  let n = 0; let sandChanged = false;
  cleared.forEach(({r,c,p}) => {
    if(b[r][c] !== p) return;
    b[r][c] = null;
    if(p.t >= 0) collectBit(p.t, r, c);
    if(cleanSand(r,c)) sandChanged = true;
    popPiece(p);
    n++;
  });
  (created||[]).forEach(m => {
    const old = b[m.r][m.c];
    if(old){ popPiece(old); if(old.t>=0) collectBit(old.t); }
    const np = m.bomb ? {id:uid++, t:BOMB, sp:null} : {id:uid++, t:m.t, sp:m.sp};
    b[m.r][m.c] = np;
    const el = makePieceEl(np); pos(el, m.r, m.c);
    if(cleanSand(m.r, m.c)) sandChanged = true;
  });
  G.score += n * 10 * (1 + G.combo);
  if(n) sfx.match(G.combo);
  if(sandChanged) drawBackground();
  renderHUD();
  await sleep(230);
  await gravity();
}

async function gravity(){
  const b = G.board;
  const moves = [];
  for(let c=0;c<COLS;c++){
    let write = ROWS-1;
    for(let r=ROWS-1;r>=0;r--){
      if(b[r][c]){
        if(write !== r){ b[write][c] = b[r][c]; b[r][c] = null; moves.push({p:b[write][c], r:write, c}); }
        write--;
      }
    }
    let spawn = 1;
    for(let r=write;r>=0;r--){
      const p = newPiece(randType(G.types));
      b[r][c] = p;
      const el = makePieceEl(p);
      el.style.transition = 'none';
      pos(el, r - (write+1) - 0 , c);
      el.style.transform = 'translate('+(c*cell)+'px,'+((r - write - 1)*cell)+'px)';
      moves.push({p, r, c, spawn:true});
      spawn++;
    }
  }
  if(moves.length){
    void boardEl.offsetWidth;
    moves.forEach(m => { const el = els.get(m.p.id); if(!el) return; el.style.transition = ''; el.classList.add('fall'); pos(el, m.r, m.c); });
    await sleep(280);
    moves.forEach(m => { const el = els.get(m.p.id); if(el) el.classList.remove('fall'); });
  }
}

async function settle(pref){
  let guard = 0;
  while(guard++ < 50){
    const runs = findRuns(G.board);
    if(!runs.length) break;
    await resolveMatches(runs, pref);
    pref = null;
    G.combo++;
    if(G.combo === 2) banner('Kedja!', 800);
    else if(G.combo >= 3) banner('Fantastiskt!', 800);
  }
  G.combo = 0;
}

async function ensureMoves(){
  if(findHint(G.board)) return;
  banner('Inga drag kvar – blandar om', 1400);
  shuffleBoard();
  await sleep(300);
  renderAll();
}

function shuffleBoard(){
  const b = G.board;
  const items = [];
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) items.push(b[r][c]);
  let guard = 0;
  do {
    for(let i=items.length-1;i>0;i--){ const j=ri(i+1); [items[i], items[j]] = [items[j], items[i]]; }
    let k=0; for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) b[r][c] = items[k++];
  } while((findRuns(b).length || !findHint(b)) && guard++ < 200);
}

/* ---------------- Drag ---------------- */
async function trySwap(r1,c1,r2,c2){
  if(!G || G.busy || G.over) return;
  if(!inB(r2,c2)) return;
  if(!inB(r1,c1) || !G.board[r1][c1] || !G.board[r2][c2]) return;
  const game = G;
  game.busy = true; clearSel(); clearHint(); game.lastAction = Date.now();
  try{
  const b = game.board;
  const A = b[r1][c1], B = b[r2][c2];
  const ea = els.get(A.id), eb = els.get(B.id);
  sfx.swap();
  swapCells(b, r1,c1,r2,c2);
  pos(ea, r2, c2); pos(eb, r1, c1);
  await sleep(190);

  let handled = false;
  // Specialkombinationer
  if(isBomb(A) || isBomb(B)){
    handled = true;
    const cleared = new Map(), queue = [];
    if(isBomb(A) && isBomb(B)){
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) clearAt(r,c,cleared,queue,true);
      banner('Bubbelstorm!', 900);
    } else {
      const bomb = isBomb(A) ? A : B, other = isBomb(A) ? B : A;
      const br = isBomb(A) ? r2 : r1, bcc = isBomb(A) ? c2 : c1;
      clearAt(br, bcc, cleared, queue, true);
      if(other.sp){
        // bomben gör alla av den sorten till strimmor
        const sp = (other.sp === 'v') ? 'v' : 'h';
        for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const q=b[r][c]; if(q && q.t===other.t && !q.sp){ q.sp = sp; refreshPieceEl(q);} }
      }
      queue.push({r: br, c: bcc, p: bomb, force:true});
      // aktivera bomben direkt
      const col = other.t;
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const q=b[r][c]; if(q && q.t===col) clearAt(r,c,cleared,queue,true); }
      cleared.set(key(br,bcc), {r:br, c:bcc, p:bomb});
      sfx.special();
    }
    // ta bort bomben ur kön så den inte aktiveras två gånger
    for(let i=queue.length-1;i>=0;i--) if(isBomb(queue[i].p)) queue.splice(i,1);
    G.moves--;
    await applyClears(cleared, queue, [], null);
    await settle(null);
  } else if(A.sp && B.sp){
    handled = true;
    const cleared = new Map(), queue = [];
    clearAt(r1,c1,cleared,queue,true); clearAt(r2,c2,cleared,queue,true);
    // Båda ligger nu på varandras platser: A på (r2,c2), B på (r1,c1)
    if(A.sp === 'a' || B.sp === 'a'){
      const rr = r2, cc = c2;
      for(let r=rr-2;r<=rr+2;r++) for(let c=cc-2;c<=cc+2;c++) if(inB(r,c)) clearAt(r,c,cleared,queue,true);
    }
    G.moves--;
    await applyClears(cleared, queue, [], null);
    await settle(null);
  } else {
    const runs = findRuns(b);
    const involved = runs.some(run => run.cells.some(([r,c]) => (r===r1&&c===c1) || (r===r2&&c===c2)));
    if(involved){
      handled = true;
      G.moves--;
      renderHUD();
      // specialare som flyttats och ingår i match aktiveras via clearAt
      await settle([r2,c2]);
    }
  }

  if(!handled){
    sfx.bad();
    swapCells(b, r1,c1,r2,c2);
    pos(ea, r1, c1); pos(eb, r2, c2);
    await sleep(190);
    return;
  }
  if(G !== game) return;
  repairBoard();
  await ensureMoves();
  renderHUD();
  } catch(err){
    logError(err);
    try{ if(G === game){ repairBoard(); renderAll(); renderHUD(); } }catch(e){}
  } finally {
    game.busy = false;
    game.lastAction = Date.now();
  }
  if(G === game){ checkEnd(); if(!G.over) saveActiveGame(); }
}

// Fyll eventuella tomma rutor (skydd om en animation avbröts mitt i)
function repairBoard(){
  if(!G) return;
  let fixed = false;
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    if(!G.board[r][c]){ G.board[r][c] = newPiece(randType(G.types)); fixed = true; }
  }
  if(fixed) renderAll();
}

function checkEnd(){
  if(G.over) return;
  if(goalsDone()){ G.over = true; setTimeout(winLevel, 350); }
  else if(G.moves <= 0){ G.over = true; setTimeout(loseLevel, 350); }
}

function starsFor(movesLeft, total){ const f = movesLeft/total; return f >= 0.35 ? 3 : f >= 0.15 ? 2 : 1; }

function winLevel(){
  clearActiveGame();
  const L = LEVELS[G.level];
  const first = !(save.stars[G.level] > 0);
  const stars = starsFor(G.moves, L.moves);
  const reward = (first ? 50 + G.level*5 : 15) + G.moves*2;
  save.coins += reward;
  save.stars[G.level] = Math.max(save.stars[G.level]||0, stars);
  const nextUnlocked = G.level + 2 > save.unlocked && G.level + 1 < LEVELS.length;
  if(G.level + 2 > save.unlocked) save.unlocked = Math.min(LEVELS.length, G.level + 2);
  persist(); updateCoins();
  sfx.win();
  const last = G.level + 1 >= LEVELS.length;
  modal('<h2>Banan klar!</h2>' +
    '<div class="stars">' + '★'.repeat(stars) + '<span style="color:#c9d6df">' + '★'.repeat(3-stars) + '</span></div>' +
    '<p>' + G.score + ' poäng · ' + G.moves + ' drag kvar</p>' +
    '<div class="reward"><span class="coin"></span>+' + reward + ' mynt</div>' +
    (first ? '' : '<p style="font-size:13px;opacity:.7">Du har klarat banan förut, därför blir belöningen mindre.</p>') +
    (nextUnlocked ? '<p>Bana ' + (G.level+2) + ' är upplåst!</p>' : '') +
    '<div class="row">' +
    (last ? '' : '<button class="btn" data-m="next">Nästa bana</button>') +
    '<button class="btn blue" data-m="aq">Till akvariet</button>' +
    '<button class="btn gray small" data-m="levels">Alla banor</button></div>');
}
function loseLevel(){
  clearActiveGame();
  sfx.lose();
  const left = G.goals.map(g => g.left).reduce((a,b)=>a+b,0);
  modal('<h2>Slut på drag</h2><p>Det fattades ' + left + ' till målet. Försök igen!</p>' +
    '<div class="goals" id="loseGoals"></div>' +
    '<div class="row"><button class="btn" data-m="retry">Försök igen</button>' +
    '<button class="btn blue" data-m="aq">Till akvariet</button>' +
    '<button class="btn gray small" data-m="levels">Alla banor</button></div>');
  renderGoals($('#loseGoals'));
}

/* ---------------- Markering & touch ---------------- */
function clearSel(){ if(G && G.sel){ const p = G.board[G.sel[0]][G.sel[1]]; const el = p && els.get(p.id); if(el) el.classList.remove('sel'); } if(G) G.sel = null; }
function clearHint(){ $$('.piece.hint', boardEl).forEach(e => e.classList.remove('hint')); if(G) G.hintShown = false; }
function showHint(){
  if(!G || G.busy || G.over) return;
  const h = findHint(G.board); if(!h) return;
  h.forEach(([r,c]) => { const p = G.board[r] && G.board[r][c]; const el = p && els.get(p.id); if(el) el.classList.add('hint'); });
  G.hintShown = true;
}
setInterval(() => { if(G && $('#game').classList.contains('active') && !G.busy && !G.over && !G.hintShown && Date.now() - G.lastAction > 6000 && !$('#modalBg').classList.contains('show')) showHint(); }, 1000);

let touch = null;
function cellFromEvent(e){
  const rect = boardEl.getBoundingClientRect();
  const c = Math.floor((e.clientX - rect.left) / cell), r = Math.floor((e.clientY - rect.top) / cell);
  return inB(r,c) ? [r,c] : null;
}
boardEl.addEventListener('pointerdown', e => {
  if(!G || G.busy || G.over) return;
  audio();
  const rc = cellFromEvent(e); if(!rc) return;
  e.preventDefault();
  try{ boardEl.setPointerCapture(e.pointerId); }catch(err){}
  touch = {r: rc[0], c: rc[1], x: e.clientX, y: e.clientY, moved: false};
});
boardEl.addEventListener('pointermove', e => {
  if(!touch || touch.moved || !G || G.busy) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  if(Math.max(Math.abs(dx), Math.abs(dy)) < cell*0.3) return;
  touch.moved = true;
  let r2 = touch.r, c2 = touch.c;
  if(Math.abs(dx) > Math.abs(dy)) c2 += dx > 0 ? 1 : -1; else r2 += dy > 0 ? 1 : -1;
  clearSel();
  if(inB(r2,c2)) trySwap(touch.r, touch.c, r2, c2);
});
function endTouch(e){
  if(!touch) return;
  const t = touch; touch = null;
  if(t.moved || !G || G.busy || G.over) return;
  // tryck: välj eller byt med vald granne
  if(G.sel){
    const [sr, sc] = G.sel;
    if(sr === t.r && sc === t.c){ clearSel(); return; }
    if(Math.abs(sr - t.r) + Math.abs(sc - t.c) === 1){ const a=[sr,sc]; clearSel(); trySwap(a[0],a[1],t.r,t.c); return; }
    clearSel();
  }
  G.sel = [t.r, t.c];
  const p = G.board[t.r][t.c]; const el = p && els.get(p.id); if(el) el.classList.add('sel');
  G.lastAction = Date.now();
}
boardEl.addEventListener('pointerup', endTouch);
boardEl.addEventListener('pointercancel', () => { touch = null; });
boardEl.addEventListener('touchstart', e => e.preventDefault(), {passive:false});

$('#btnShuffle').addEventListener('click', async () => {
  if(!G || G.busy || G.over) return;
  const game = G; game.busy = true; clearSel();
  try{ shuffleBoard(); renderAll(); sfx.swap(); await sleep(200); }
  catch(err){ logError(err); }
  finally{ game.busy = false; }
  saveActiveGame();
});
$('#btnQuit').addEventListener('click', () => {
  if(!G) return show('levels');
  if(G.over) return show('levels');
  modal('<h2>Avsluta banan?</h2><p>Du förlorar inga mynt, men banan börjar om nästa gång. Om du bara går tillbaka med pilen sparas banan och fortsätter där du var.</p><div class="row"><button class="btn" data-m="resume">Fortsätt spela</button><button class="btn gray" data-m="quit">Avsluta</button></div>');
});
