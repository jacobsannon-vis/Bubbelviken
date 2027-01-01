/* Bubbelviken – Matchlogik, drag, vinst/förlust och touch på brädet. */
'use strict';

/* ---------------- Matchlogik ---------------- */
function popPiece(p){
  const el = els.get(p.id);
  if(el && el.dataset.r != null){ try{ fxBurstCell(+el.dataset.r, +el.dataset.c, p.t, !!p.sp || p.t < 0); }catch(e){} }
  if(el){ el.classList.remove('sel','hint'); el.classList.add('pop'); setTimeout(() => el.remove(), 260); els.delete(p.id); }
}

// Rensa en pjäs och hantera specialeffekter. Returnerar lista över aktiverade specialare för kedjor.
function clearAt(r, c, cleared, queue, bySpecial){
  const k = key(r,c);
  if(cleared.has(k)) return;
  const p = G.board[r][c];
  if(!p || isHole(p) || isChest(p)) return;
  // Stenblock, alger och fisknät tar en träff i stället för att försvinna direkt
  if(isFixed(p)){ G.hits.add(k); return; }
  cleared.set(k, {r,c,p});
  if(p.sp || isBomb(p) || isMine(p)) queue.push({r,c,p});
}

const MINE_R = 2; // sprängradie: 5 × 5 rutor. Två bomber ihop: 7 × 7.
function activateSpecial(s, cleared, queue, bombColor){
  const {r,c,p} = s;
  if(isMine(p)){
    const R = s.rad || MINE_R;
    sfx.boom(); fxShake(2); try{ fxBlast(r, c, R); }catch(e){}
    for(let rr=r-R;rr<=r+R;rr++) for(let cc=c-R;cc<=c+R;cc++) if(inB(rr,cc)) clearAt(rr,cc,cleared,queue,true);
    return;
  }
  sfx.special();
  if(isBomb(p) || p.sp === 'x' || p.sp === 'a') fxShake(1);
  if(p.sp === 'h') comboFlash(new Set([r]), new Set());
  else if(p.sp === 'v') comboFlash(new Set(), new Set([c]));
  else if(p.sp === 'x') comboFlash(new Set([r]), new Set([c]));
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
    // Matchningar spräcker stenblock och tar bort alger som ligger precis bredvid
    gr.forEach(run => run.cells.forEach(([r,c]) => [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc]) => { const rr=r+dr, cc=c+dc; if(inB(rr,cc) && (isStone(b[rr][cc]) || isAlgae(b[rr][cc]))) G.hits.add(key(rr,cc)); })));
    let make = null;
    const t = gr[0].t;
    const straight5 = gr.find(run => run.cells.length >= 5);
    const cross = gr.length >= 2;
    const four = gr.find(run => run.cells.length === 4);
    // Korsande serier (L, T, kors) ger sprängbomben, även när ena serien är fem lång
    if(cross) make = {mine:true};
    else if(straight5) make = {bomb:true};
    else if(four) make = {sp: four.dir === 'h' ? 'v' : 'h'};
    let spot = null;
    if(make){
      // bomben hamnar där serierna korsar varandra
      const mid = make.mine && [...cells].map(k => [Math.floor(k/COLS), k%COLS]).find(([r,c]) => cellRun.get(key(r,c)).length > 1 && !isFixed(b[r][c]));
      if(mid) spot = mid;
      else if(pref && cells.has(key(pref[0],pref[1])) && !isFixed(b[pref[0]][pref[1]])) spot = pref;
      else {
        const run = straight5 || four || gr[0];
        const free = run.cells.filter(([r,c]) => !isFixed(b[r][c]));
        spot = free.length ? free[Math.floor(free.length/2)] : null;
      }
    }
    // poäng som flyger upp från mitten av matchningen
    { const arr = [...cells].map(k => [Math.floor(k/COLS), k%COLS]); const mr = arr.reduce((a,x)=>a+x[0],0)/arr.length, mc = arr.reduce((a,x)=>a+x[1],0)/arr.length;
      scoreText(mr, mc, '+' + (cells.size * 10 * (1 + G.combo))); }
    if(make && spot){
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
    if(p.tick) goalHit('urchin', r, c);
    if(cleanSand(r,c)) sandChanged = true;
    popPiece(p);
    n++;
  });
  (created||[]).forEach(m => {
    const old = b[m.r][m.c];
    if(old){ popPiece(old); if(old.t>=0) collectBit(old.t); if(old.tick) goalHit('urchin', m.r, m.c); }
    if(m.mine) G.newMine = true;
    const np = m.mine ? {id:uid++, t:MINE, sp:null} : m.bomb ? {id:uid++, t:BOMB, sp:null} : {id:uid++, t:m.t, sp:m.sp};
    b[m.r][m.c] = np;
    const el = makePieceEl(np); pos(el, m.r, m.c);
    el.classList.add('born'); setTimeout(() => el.classList.remove('born'), 500);
    try{ fxSpecialCell(m.r, m.c); sfx.create(); }catch(e){}
    if(cleanSand(m.r, m.c)) sandChanged = true;
  });
  // stenblock, alger och fisknät som träffats
  let hitN = 0;
  if(G.hits && G.hits.size){
    G.hits.forEach(k => { if(hitObstacle(Math.floor(k/COLS), k%COLS)) hitN++; });
    G.hits.clear();
  }
  G.score += n * 10 * (1 + G.combo) + hitN * 20;
  if(n) sfx.match(G.combo);
  if(sandChanged) drawBackground();
  renderHUD();
  await sleep(230);
  await gravity();
}

async function gravity(){
  const b = G.board;
  const moves = [], topSpawns = [];
  // Varje kolumn delas upp i delar mellan fasta rutor (stenblock, pjäser i nät).
  // Pjäserna faller nedåt inom sin del och nya pjäser fyller på uppifrån.
  for(let c=0;c<COLS;c++){
    let r = ROWS-1;
    while(r >= 0){
      if(isFixed(b[r][c])){ r--; continue; }
      let top = r; while(top-1 >= 0 && !isFixed(b[top-1][c])) top--;
      let write = r;
      for(let k=r;k>=top;k--){
        if(b[k][c]){
          if(write !== k){ b[write][c] = b[k][c]; b[k][c] = null; moves.push({p:b[write][c], r:write, c}); }
          write--;
        }
      }
      const gap = write - top + 1;
      let open = gap > 0; for(let k=0;k<top;k++) if(!isHole(b[k][c])) open = false;
      if(open) topSpawns.push([top, c]);
      for(let k=write;k>=top;k--){
        const p = newPiece(randType(G.types));
        b[k][c] = p;
        const el = makePieceEl(p);
        el.style.transition = 'none';
        el.style.transform = 'translate('+(c*cell)+'px,'+((k - gap)*cell)+'px)';
        if(top > 0) el.style.opacity = '0';
        moves.push({p, r:k, c, spawn:true, fade: top > 0});
      }
      r = top - 1;
    }
  }
  maybeSpawnChest(topSpawns);
  if(moves.length){
    void boardEl.offsetWidth;
    moves.forEach(m => { const el = els.get(m.p.id); if(!el) return; el.style.transition = ''; if(m.fade) el.style.opacity = ''; el.classList.add('fall'); pos(el, m.r, m.c); });
    await sleep(280);
    moves.forEach(m => { const el = els.get(m.p.id); if(el) el.classList.remove('fall'); });
  }
  if(collectChests()){ renderHUD(); await gravity(); }
}

async function settle(pref){
  let guard = 0;
  while(guard++ < 50){
    const runs = findRuns(G.board);
    if(!runs.length) break;
    await resolveMatches(runs, pref);
    pref = null;
    G.combo++;
    if(G.combo >= 2){
      const words = ['', '', 'Kedja!', 'Snyggt!', 'Fantastiskt!', 'Otroligt!', 'Bubbelmästare!'];
      banner(words[Math.min(G.combo, words.length-1)] + ' ×' + G.combo, 850);
      sfx.chain(G.combo);
      if(G.combo >= 4) fxShake(1);
      if(G.combo >= 3) gameBgCheer(1);
    }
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
  const items = [], spots = [];
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(!isFixed(b[r][c]) && !isChest(b[r][c])){ items.push(b[r][c]); spots.push([r,c]); }
  let guard = 0;
  do {
    // Går det inte att få ihop ett bra bräde av pjäserna som finns byts de vanliga pjäserna ut
    if(guard > 60) items.forEach(p => { if(isPlain(p)){ p.t = randType(G.types); refreshPieceEl(p); } });
    for(let i=items.length-1;i>0;i--){ const j=ri(i+1); [items[i], items[j]] = [items[j], items[i]]; }
    spots.forEach(([r,c], k) => { b[r][c] = items[k]; });
  } while((findRuns(b).length || !findHint(b)) && guard++ < 200);
}

/* ---------------- Drag ---------------- */
async function trySwap(r1,c1,r2,c2){
  if(!G || G.busy || G.over) return;
  if(!inB(r2,c2)) return;
  if(!inB(r1,c1) || !G.board[r1][c1] || !G.board[r2][c2]) return;
  if(isFixed(G.board[r1][c1]) || isFixed(G.board[r2][c2])){
    sfx.bad(); clearSel();
    [G.board[r1][c1], G.board[r2][c2]].forEach(p => { const el = isFixed(p) && els.get(p.id); if(el){ el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } });
    return;
  }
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
    if((isBomb(A) || isMine(A)) && (isBomb(B) || isMine(B))){
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) clearAt(r,c,cleared,queue,true);
      banner('Bubbelstorm!', 900); fxShake(2); gameBgCheer(3);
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
      const col = other.t >= 0 ? other.t : mostCommonType();
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const q=b[r][c]; if(q && q.t===col) clearAt(r,c,cleared,queue,true); }
      cleared.set(key(br,bcc), {r:br, c:bcc, p:bomb});
      sfx.special();
    }
    // ta bort bomben ur kön så den inte aktiveras två gånger
    for(let i=queue.length-1;i>=0;i--) if(isBomb(queue[i].p)) queue.splice(i,1);
    G.moves--;
    await applyClears(cleared, queue, [], null);
    await settle(null);
  } else if(isMine(A) || isMine(B)){
    // Sprängbomben smäller där den hamnar. Tillsammans med en annan specialpjäs blir smällen större.
    handled = true;
    const cleared = new Map(), queue = [];
    const mine = isMine(A) ? A : B, other = isMine(A) ? B : A;
    const mr = isMine(A) ? r2 : r1, mc = isMine(A) ? c2 : c1;
    const both = isMine(A) && isMine(B);
    clearAt(mr, mc, cleared, queue, true);
    if(both || other.sp){
      clearAt(mr === r1 ? r2 : r1, mc === c1 ? c2 : c1, cleared, queue, true);
      for(let i=queue.length-1;i>=0;i--) if(queue[i].p === A || queue[i].p === B) queue.splice(i,1);
    }
    if(both){ queue.push({r: mr, c: mc, p: mine, rad: MINE_R + 1}); banner('Megasmäll!', 900); }
    else if(other.sp){
      const rows = new Set([mr-1, mr, mr+1]), cols = new Set([mc-1, mc, mc+1]);
      rows.forEach(r => { if(r>=0 && r<ROWS) for(let c=0;c<COLS;c++) clearAt(r,c,cleared,queue,true); });
      cols.forEach(c => { if(c>=0 && c<COLS) for(let r=0;r<ROWS;r++) clearAt(r,c,cleared,queue,true); });
      queue.push({r: mr, c: mc, p: mine}); banner('Trippelkors!', 900); comboFlash(rows, cols);
    }
    gameBgCheer(both || other.sp ? 2 : 1);
    G.moves--;
    await applyClears(cleared, queue, [], null);
    await settle(null);
  } else if(A.sp && B.sp){
    handled = true;
    const cleared = new Map(), queue = [];
    clearAt(r1,c1,cleared,queue,true); clearAt(r2,c2,cleared,queue,true);
    // De två specialpjäserna slås ihop till en större effekt i stället för att smälla var för sig
    for(let i=queue.length-1;i>=0;i--) if(queue[i].p === A || queue[i].p === B) queue.splice(i,1);
    // Båda ligger nu på varandras platser: A på (r2,c2), B på (r1,c1)
    const rr = r2, cc = c2;
    const line = sp => sp === 'h' || sp === 'v';
    const rows = new Set(), cols = new Set();
    let name = '';
    if(A.sp === 'a' || B.sp === 'a' || (A.sp === 'x' && B.sp === 'x')){
      // Superkors: stor ruta 5x5 plus hela raden och kolumnen
      for(let r=rr-2;r<=rr+2;r++) for(let c=cc-2;c<=cc+2;c++) if(inB(r,c)) clearAt(r,c,cleared,queue,true);
      rows.add(rr); cols.add(cc); name = 'Megasmäll!';
    } else if(line(A.sp) && line(B.sp)){
      // Rand + rand: kors genom hela brädet
      rows.add(rr); cols.add(cc); name = 'Korseld!';
    } else {
      // Rand + kors: tre rader och tre kolumner
      for(let d=-1; d<=1; d++){ rows.add(rr+d); cols.add(cc+d); }
      name = 'Trippelkors!';
    }
    rows.forEach(r => { if(r>=0 && r<ROWS) for(let c=0;c<COLS;c++) clearAt(r,c,cleared,queue,true); });
    cols.forEach(c => { if(c>=0 && c<COLS) for(let r=0;r<ROWS;r++) clearAt(r,c,cleared,queue,true); });
    banner(name, 900); sfx.combo(); comboFlash(rows, cols); fxShake(2); gameBgCheer(2);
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
  endTurn();
  await ensureMoves();
  renderHUD();
  } catch(err){
    logError(err);
    try{ if(G === game){ repairBoard(); renderAll(); renderHUD(); } }catch(e){}
  } finally {
    game.busy = false;
    game.lastAction = Date.now();
  }
  if(G === game){ checkEnd(); if(!G.over){ saveActiveGame(); mineTip(); } }
}
// Tryck på sprängbomben: den smäller på plats och kostar ett drag.
async function detonate(r, c){
  if(!G || G.busy || G.over || !isMine(G.board[r][c])) return;
  const game = G;
  game.busy = true; game.lastAction = Date.now(); clearSel(); clearHint();
  try{
    G.moves--; gameBgCheer(1);
    const cleared = new Map(), queue = [];
    clearAt(r, c, cleared, queue, true);
    await applyClears(cleared, queue, [], null);
    await settle(null);
    if(G !== game) return;
    repairBoard();
    endTurn();
    await ensureMoves();
    renderHUD();
  } catch(err){
    logError(err);
    try{ if(G === game){ repairBoard(); renderAll(); renderHUD(); } }catch(e){}
  } finally { game.busy = false; game.lastAction = Date.now(); }
  if(G === game){ checkEnd(); if(!G.over){ saveActiveGame(); mineTip(); } }
}
// Kort förklaring första gången spelaren får en sprängbomb.
function mineTip(){
  if(!G.newMine) return;
  G.newMine = false;
  if(!save.seenTips) save.seenTips = {};
  if(save.seenTips.mine) return;
  save.seenTips.mine = 1; persist();
  modal('<h2>Du fick en bomb!</h2><div class="tip-pic">' + mineSVG() + '</div><p>Matcha i form av ett <b>L, T eller kors</b> så bildas en bomb.</p><p><b>Tryck på den</b> när du vill, så spränger den allt i en stor ruta runt sig. Det kostar ett drag.</p><div class="row"><button class="btn" data-m="close">Uppfattat!</button></div>');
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
  if(goalsDone()){ G.over = true; setTimeout(finale, 350); }
  else if(G.moves <= 0){ G.over = true; setTimeout(loseLevel, 350); }
}

function starsFor(movesLeft, total){ const f = movesLeft/total; return f >= 0.35 ? 3 : f >= 0.15 ? 2 : 1; }

// Avslutningsfest: drag som blir kvar blir randiga pjäser som smäller av. Ger extra poäng.
async function finale(){
  const game = G;
  const left = game.moves;
  clearActiveGame();
  if(left > 0){
    game.busy = true;
    try{
      banner('Bubbelfest!', 1300); await sleep(450);
      const n = Math.min(left, 12);
      for(let i=0;i<n;i++){
        if(G !== game) return;
        const cand = [];
        for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const p = G.board[r][c]; if(p && p.t >= 0 && !p.sp && !p.net) cand.push([r,c]); }
        if(!cand.length) break;
        const [r,c] = cand[ri(cand.length)]; const p = G.board[r][c];
        p.sp = rng() < 0.5 ? 'h' : 'v'; refreshPieceEl(p);
        G.moves--; renderHUD(); sfx.fest(); floatText(r, c, '+1');
        game.lastAction = Date.now();
        await sleep(120);
      }
      for(let round=0; round<6; round++){
        if(G !== game) return;
        const cleared = new Map(), queue = [];
        for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const p = G.board[r][c]; if(p && (p.sp || isBomb(p) || isMine(p)) && !p.net) clearAt(r,c,cleared,queue,true); }
        if(!cleared.size) break;
        game.lastAction = Date.now();
        await applyClears(cleared, queue, [], null);
        await settle(null);
      }
    } catch(err){ logError(err); }
    finally { game.busy = false; }
  }
  if(G !== game) return;
  winLevel(left);
}

// Kort ljusblixt längs raderna/kolumnerna vid en kombination
function comboFlash(rows, cols){
  const mk = (st) => { const d = document.createElement('div'); d.className = 'beam'; Object.assign(d.style, st); boardEl.appendChild(d); setTimeout(() => d.remove(), 520); };
  rows.forEach(r => { if(r>=0 && r<ROWS) mk({left:'0px', top:(r*cell)+'px', width:(COLS*cell)+'px', height:cell+'px'}); });
  cols.forEach(c => { if(c>=0 && c<COLS) mk({left:(c*cell)+'px', top:'0px', width:cell+'px', height:(ROWS*cell)+'px'}); });
}

const STAR_COINS = [0, 10, 15]; // mynt för första, andra och tredje stjärnan (förstavinsten täcker den första)
// Engångsbonus för stjärnor som är nya på banan: bara de över det tidigare rekordet, så den kan inte samlas om och om igen
function starBonus(old, stars, tier){ let n = 0; for(let i=old;i<stars;i++) n += Math.round(STAR_COINS[i] * [1, 1.5, 2][tier]); return n; }
function winLevel(movesLeft){
  clearActiveGame();
  const L = getLevel(G.level);
  if(movesLeft == null) movesLeft = G.moves;
  const oldStars = save.stars[G.level] || 0, first = !(oldStars > 0);
  const stars = starsFor(Math.max(0, movesLeft - (G.extra || 0)), L.moves); // extra drag ger inga extra stjärnor
  const tier = levelTier(G.level);
  const reward = Math.round((first ? 50 + Math.min(G.level, 40)*5 : 15) * [1, 1.5, 2][tier]) + movesLeft*2;
  const bonus = starBonus(oldStars, stars, tier);
  save.coins += reward + bonus;
  if(save.fails) delete save.fails[G.level];
  save.stars[G.level] = Math.max(save.stars[G.level]||0, stars);
  const boosterTxt = levelBoosterReward(G.level, first);
  const prevUnlocked = save.unlocked;
  const nextUnlocked = G.level + 2 > save.unlocked && G.level + 1 < LEVEL_COUNT;
  if(G.level + 2 > save.unlocked) save.unlocked = Math.min(LEVEL_COUNT, G.level + 2);
  const newTank = tankUnlockedSince(prevUnlocked);
  const themeTxt = newTank ? '🐠 Nytt akvarium: ' + newTank.name + '!' : '';
  const chest = chapChestReady(Math.floor(G.level / CHAPTER)); // alla stjärnor i kapitlet: skatten hämtas på bankartan
  persist(); updateCoins();
  sfx.win(); fxConfetti(); gameBgCheer(3);
  const last = G.level + 1 >= LEVEL_COUNT;
  modal('<h2>' + ['Banan klar!', 'Svår bana klar!', 'Supersvår bana klar!'][tier] + '</h2>' +
    '<div class="stars">' + [0,1,2].map(i => '<span class="' + (i < stars ? 'st-on' : 'st-off') + '" style="animation-delay:' + (0.25 + i*0.3) + 's">★</span>').join('') + '</div>' +
    '<p>' + G.score + ' poäng · ' + movesLeft + ' drag kvar</p>' +
    '<div class="reward"><span class="coin"></span>+' + reward + ' mynt</div>' +
    (bonus ? '<div class="reward" style="font-size:18px">⭐ ' + (stars - Math.max(1, oldStars) > 1 ? 'Nya stjärnor' : 'Ny stjärna') + '! +' + bonus + ' mynt</div>' : '') +
    (boosterTxt ? '<div class="reward" style="font-size:18px">' + boosterTxt + '</div>' : '') +
    (themeTxt ? '<div class="reward" style="font-size:18px">' + themeTxt + '</div>' : '') +
    (chest ? '<div class="reward" style="font-size:18px">🎁 Du har alla stjärnor i kapitlet!</div>' : '') +
    (first || bonus ? '' : '<p style="font-size:13px;opacity:.7">Du har klarat banan förut, därför blir belöningen mindre.</p>') +
    (nextUnlocked ? '<p>Bana ' + (G.level+2) + ' är upplåst!</p>' : '') +
    '<div class="row">' +
    (last ? '' : '<button class="btn" data-m="next">Nästa bana</button>') +
    (chest ? '<button class="btn gold" data-m="chest">🎁 Hämta skatten</button>' : '') +
    (save.stars[G.level] < 3 ? '<button class="btn blue" data-m="retry">Spela igen för 3 ★ <span style="white-space:nowrap"><span class="coin"></span>+' + starBonus(save.stars[G.level], 3, tier) + '</span></button>' : '') +
    '<button class="btn blue" data-m="aq' + (newTank ? ':' + newTank.id + '">Till nya akvariet' : '">Till akvariet') + '</button>' +
    (chest ? '' : '<button class="btn gray small" data-m="levels">Alla banor</button>') + lbInvite() + '</div>');
  const rw = $('#modal .reward'); if(rw) flyCoins(rw, reward + bonus);
}
function loseLevel(){
  G.over = true; G.out = true; countFail();
  saveOutOfMoves(); // banan ligger kvar så att den kan fortsätta med fler drag, även om appen stängs
  sfx.lose();
  const left = G.goals.map(g => g.left).reduce((a,b)=>a+b,0);
  modal('<h2>Slut på drag</h2><p>Det fattades ' + left + ' till målet. Skaffa fler drag och fortsätt'+ (cellsWhere(isAlgae).length ? ', så vilar algerna under tiden' : '') + '!</p>' +
    '<div class="goals" id="loseGoals"></div>' +
    movesOptionsHTML() +
    '<div class="mv-end"><button class="btn small gray" data-m="retry">Spela om, +' + failBonus(G.level) + ' drag</button>' +
    '<button class="btn small gray" data-m="aq">Akvariet</button>' +
    '<button class="btn small gray" data-m="levels">Alla banor</button></div>');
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
  if(G.hammerMode){ touch = null; useHammer(rc[0], rc[1]); return; }
  try{ boardEl.setPointerCapture(e.pointerId); }catch(err){}
  touch = {r: rc[0], c: rc[1], x: e.clientX, y: e.clientY, moved: false, swirl: !!G.swirlMode};
});
boardEl.addEventListener('pointermove', e => {
  if(!touch || touch.moved || !G || G.busy) return;
  if(touch.swirl !== !!G.swirlMode){ touch = null; return; } // läget ändrades med ett annat finger
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  if(Math.max(Math.abs(dx), Math.abs(dy)) < cell*0.3) return;
  touch.moved = true;
  let r2 = touch.r, c2 = touch.c;
  if(Math.abs(dx) > Math.abs(dy)) c2 += dx > 0 ? 1 : -1; else r2 += dy > 0 ? 1 : -1;
  clearSel();
  if(inB(r2,c2)) (touch.swirl ? useSwirl : trySwap)(touch.r, touch.c, r2, c2);
});
function endTouch(e){
  if(!touch) return;
  const t = touch; touch = null;
  if(t.moved || !G || G.busy || G.over || t.swirl !== !!G.swirlMode) return;
  // tryck på sprängbomben: den smäller direkt
  if(!t.swirl && isMine(G.board[t.r][t.c])){ detonate(t.r, t.c); return; }
  // tryck: välj eller byt med vald granne
  if(G.sel){
    const [sr, sc] = G.sel;
    if(sr === t.r && sc === t.c){ clearSel(); return; }
    if(Math.abs(sr - t.r) + Math.abs(sc - t.c) === 1){ const a=[sr,sc]; clearSel(); (t.swirl ? useSwirl : trySwap)(a[0],a[1],t.r,t.c); return; }
    clearSel();
  }
  if(isHole(G.board[t.r][t.c])) return;
  if(t.swirl){ const no = swirlBlocked(G.board[t.r][t.c]); if(no){ sfx.bad(); toast(no); return; } }
  else tapTip(G.board[t.r][t.c]);
  G.sel = [t.r, t.c];
  const p = G.board[t.r][t.c]; const el = p && els.get(p.id); if(el) el.classList.add('sel');
  G.lastAction = Date.now();
}
boardEl.addEventListener('pointerup', endTouch);
boardEl.addEventListener('pointercancel', () => { touch = null; });
boardEl.addEventListener('touchstart', e => e.preventDefault(), {passive:false});

$('#btnShuffle').addEventListener('click', async () => {
  if(!G || G.busy || G.over) return;
  // Att blanda om räknas som ett drag (v3.8.2): alger växer och sjöborrar räknar ner
  if(G.moves <= 1){ toast('Att blanda om kostar ett drag, och du har bara ett kvar'); return; }
  const game = G; game.busy = true; game.lastAction = Date.now(); clearSel(); clearHint();
  leaveBoosterMode();
  try{
    game.moves--; floatText(3, 3.5, '−1 drag');
    shuffleBoard(); renderAll(); sfx.swap(); renderHUD();
    await sleep(200);
    if(G !== game) return;
    endTurn();
    await ensureMoves();
    renderHUD();
  } catch(err){ logError(err); }
  finally{ game.busy = false; game.lastAction = Date.now(); }
  if(G === game){ checkEnd(); if(!G.over) saveActiveGame(); }
});
$('#btnQuit').addEventListener('click', () => {
  if(!G) return show('levels');
  if(G.over) return show('levels');
  modal('<h2>Avsluta banan?</h2><p>Du förlorar inga mynt, men banan börjar om nästa gång. Om du bara går tillbaka med pilen sparas banan och fortsätter där du var.</p><div class="row"><button class="btn" data-m="resume">Fortsätt spela</button><button class="btn gray" data-m="quit">Avsluta</button></div>');
});
