/* Boten: väljer det drag som ger mest nytta för målen just nu. Körs i spelets eget scope (se simulera.js). */
'use strict';
const T_ALGAE = typeof ALGAE === 'undefined' ? 99 : ALGAE, T_CHEST = typeof CHEST === 'undefined' ? 98 : CHEST;

function botValue(){
  // Värdet av att rensa varje ruta
  const b = G.board, want = {}, has = {};
  G.goals.forEach(g => { if(g.left > 0){ if(g.bit != null) want[g.bit] = g.left; else for(const k of ['sand','stone','net','alg','chest','urchin']) if(g[k]) has[k] = g.left; } });
  const v = [];
  for(let r=0;r<ROWS;r++){ v.push([]); for(let c=0;c<COLS;c++){
    const p = b[r][c]; let x = 1 + r * 0.05;
    if(p.t >= 0 && want[p.t]) x += 6;
    if(has.sand && G.sand[r][c]) x += 9;
    if(p.t === STONE) x = has.stone ? 9 : 2;
    if(p.t === T_ALGAE) x = 12;
    if(p.net) x += has.net ? 8 : 1;
    if(p.tick) x += (has.urchin ? 8 : 0) + (p.tick <= 3 ? 14 : 4);
    if(p.sp) x += 6;
    if(p.t < T_ALGAE) x = 0;
    if(has.chest) for(let k=r-1;k>=0;k--){ if(b[k][c].t === T_CHEST) x += 7; if(isFixed(b[k][c])) break; }
    v[r].push(x);
  } }
  return v;
}
function botArea(p, r, c, add, depth = 0){
  if(depth > 2) return;
  const go = (rr, cc) => { if(inB(rr, cc) && add(rr, cc)){ const q = G.board[rr][cc]; if(q !== p && !q.net && (q.sp || isMine(q))) botArea(q, rr, cc, add, depth + 1); } };
  if(p.sp === 'h') for(let k=0;k<COLS;k++) go(r, k);
  else if(p.sp === 'v') for(let k=0;k<ROWS;k++) go(k, c);
  else if(isMine(p)) for(let a=-2;a<=2;a++) for(let d=-2;d<=2;d++) go(r+a, c+d);
}
function botScore(v, r1, c1, r2, c2){
  const b = G.board, A = b[r1][c1], B = b[r2][c2];
  const seen = new Set(); let s = 0;
  const add = (r, c) => { const k = key(r, c); if(seen.has(k)) return false; seen.add(k); s += v[r][c]; return true; };
  if(isBomb(A) || isBomb(B)){
    const o = isBomb(A) ? B : A;
    if(isBomb(o) || isMine(o)) s = 400;
    else for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(b[r][c].t === o.t) add(r, c);
    if(o.sp) s += 150;
    return s - 25;
  }
  if(isMine(A) || isMine(B)){
    const mr = isMine(A) ? r2 : r1, mc = isMine(A) ? c2 : c1;
    botArea(isMine(A) ? A : B, mr, mc, add);
    if((A.sp || isMine(A)) && (B.sp || isMine(B))) s += 120;
    return s - 25;
  }
  if(A.sp && B.sp){ for(let k=0;k<COLS;k++){ add(r2, k); add(k, c2); } return s; }
  swapCells(b, r1, c1, r2, c2); swapCells(v, r1, c1, r2, c2);
  const runs = findRuns(b), cells = {};
  runs.forEach(run => { if(run.cells.length >= 5) s += 45; else if(run.cells.length === 4) s += 18;
    run.cells.forEach(([r, c]) => {
      const k = key(r, c); if(cells[k]) s += 28; cells[k] = 1;
      add(r, c); if(b[r][c].sp) botArea(b[r][c], r, c, add);
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a, d]) => { if(inB(r+a, c+d)){ const t = b[r+a][c+d].t; if(t === STONE || t === T_ALGAE) add(r+a, c+d); } });
    }); });
  swapCells(b, r1, c1, r2, c2); swapCells(v, r1, c1, r2, c2);
  if(r1 !== r2){ if(A.t === T_CHEST) s += 12; if(B.t === T_CHEST) s -= 12; }
  return s;
}
async function botPlay(i, cap){
  startLevel(i); G.moves = cap;
  let guard = 0;
  while(!goalsDone() && G.moves > 0 && guard++ < cap){
    const v = botValue(); let best = -1e9, mv = null;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) for(const [a, d] of [[0,1],[1,0]]){
      const r2 = r+a, c2 = c+d; if(!inB(r2, c2) || !swapValid(G.board, r, c, r2, c2)) continue;
      const s = botScore(v, r, c, r2, c2) + Math.random() * 4;
      if(s > best){ best = s; mv = [r, c, r2, c2]; }
    }
    if(!mv) return {stuck: true, used: cap};
    await trySwap(...mv);
  }
  return {stuck: false, used: goalsDone() ? cap - G.moves : cap + 1};
}
