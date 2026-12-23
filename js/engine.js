/* Bubbelviken – Spelmotor: bräde, serier, giltiga byten, tips. */
'use strict';

/* ---------------- Spelmotor ---------------- */
let G = null; // current game
let uid = 1;
const key = (r,c) => r*COLS+c;

function newPiece(t){ return {id: uid++, t, sp: null}; }
function randType(types){ return types[ri(types.length)]; }

function inB(r,c){ return r>=0 && r<ROWS && c>=0 && c<COLS; }

function makeBoard(types){
  const b = Array.from({length:ROWS}, () => Array(COLS).fill(null));
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    let t, tries=0;
    do { t = randType(types); tries++; }
    while(tries<50 && ((c>=2 && b[r][c-1].t===t && b[r][c-2].t===t) || (r>=2 && b[r-1][c].t===t && b[r-2][c].t===t)));
    b[r][c] = newPiece(t);
  }
  return b;
}

function isBomb(p){ return p && p.t === BOMB; }
function isMine(p){ return !!p && p.t === MINE; }
function isStone(p){ return !!p && p.t === STONE; }
function isAlgae(p){ return !!p && p.t === ALGAE; }
function isChest(p){ return !!p && p.t === CHEST; }
function isHole(p){ return !!p && p.t === HOLE; }
// Fasta rutor: stenblock, alger, hål i brädet och pjäser i fisknät. De kan inte flyttas och faller inte.
function isFixed(p){ return !!p && (p.t === STONE || p.t === ALGAE || p.t === HOLE || !!p.net); }

// Lägg banans hinder på ett nytt bräde. Tecknen förklaras i levels.js.
function applyObstacles(b, L){
  if(!L || !L.grid) return b;
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const ch = (L.grid[r] || '')[c];
    if(ch >= '1' && ch <= '3') b[r][c] = {id: uid++, t: STONE, sp: null, hp: +ch};
    else if(ch === 'n') b[r][c].net = true;
    else if(ch === 'a') b[r][c] = {id: uid++, t: ALGAE, sp: null};
    else if(ch === 'k') b[r][c] = {id: uid++, t: CHEST, sp: null};
    else if(ch === '#') b[r][c] = {id: uid++, t: HOLE, sp: null};
  }
  return b;
}

// Hitta alla raka serier (>=3) av samma sort. Bomber matchar aldrig själva.
function findRuns(b){
  const runs = [];
  for(let r=0;r<ROWS;r++){
    let c=0;
    while(c<COLS){
      const p=b[r][c];
      if(!p || p.t < 0){ c++; continue; }
      let e=c; while(e+1<COLS && b[r][e+1] && b[r][e+1].t===p.t) e++;
      if(e-c+1>=3){ const cells=[]; for(let k=c;k<=e;k++) cells.push([r,k]); runs.push({dir:'h', t:p.t, cells}); }
      c=e+1;
    }
  }
  for(let c=0;c<COLS;c++){
    let r=0;
    while(r<ROWS){
      const p=b[r][c];
      if(!p || p.t < 0){ r++; continue; }
      let e=r; while(e+1<ROWS && b[e+1][c] && b[e+1][c].t===p.t) e++;
      if(e-r+1>=3){ const cells=[]; for(let k=r;k<=e;k++) cells.push([k,c]); runs.push({dir:'v', t:p.t, cells}); }
      r=e+1;
    }
  }
  return runs;
}

function swapCells(b, r1,c1,r2,c2){ const t=b[r1][c1]; b[r1][c1]=b[r2][c2]; b[r2][c2]=t; }

// Skulle ett byte skapa en match eller aktivera specialare?
function swapValid(b, r1,c1,r2,c2){
  const a=b[r1][c1], d=b[r2][c2];
  if(!a || !d) return false;
  if(isFixed(a) || isFixed(d)) return false;
  if(isBomb(a) || isBomb(d) || isMine(a) || isMine(d)) return true;
  if(a.sp && d.sp) return true;
  swapCells(b,r1,c1,r2,c2);
  const runs = findRuns(b);
  const hit = runs.some(run => run.cells.some(([r,c]) => (r===r1&&c===c1) || (r===r2&&c===c2)));
  swapCells(b,r1,c1,r2,c2);
  return hit;
}
function findHint(b){
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    if(c+1<COLS && swapValid(b,r,c,r,c+1)) return [[r,c],[r,c+1]];
    if(r+1<ROWS && swapValid(b,r,c,r+1,c)) return [[r,c],[r+1,c]];
  }
  return null;
}
