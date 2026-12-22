/* Bubbelviken – Banorna (LEVELS). */
'use strict';

/* ---------------- Banor ---------------- */
const ROWS = 8, COLS = 8, BOMB = -1;
// Mål: bit = samla pjäser av en sort, sand = tvätta bort sand på botten.
// Sand: '1111' betyder sand på de fyra mittersta kolumnerna, varje tecken = antal lager (0–2).
const LEVELS = [
  {moves:20, goals:[{bit:0,n:14}]},
  {moves:20, goals:[{bit:1,n:16},{bit:4,n:12}]},
  {moves:26, goals:[{sand:1}], sand:['00111100','00111100']},
  {moves:22, goals:[{bit:2,n:18},{bit:3,n:18}]},
  {moves:24, goals:[{bit:5,n:20}], sand:['01000010','01000010']},
  {moves:24, goals:[{bit:0,n:20},{bit:1,n:20},{bit:2,n:16}]},
  {moves:30, goals:[{sand:1}], sand:['01111110','01111110']},
  {moves:24, goals:[{bit:3,n:22},{bit:4,n:22}]},
  {moves:26, goals:[{bit:5,n:18},{sand:1}], sand:['00011000','00111100','01111110']},
  {moves:26, goals:[{bit:0,n:24},{bit:2,n:24},{bit:4,n:20}]},
  {moves:32, goals:[{sand:1}], sand:['01111110','01111110']},
  {moves:25, goals:[{bit:1,n:24},{bit:3,n:24}]},
  {moves:32, goals:[{bit:0,n:22},{bit:5,n:22},{sand:1}], sand:['01000010','01100110']},
  {moves:27, goals:[{bit:2,n:26},{bit:4,n:26},{bit:1,n:20}]},
  {moves:32, goals:[{sand:1},{bit:3,n:20}], sand:['01111110','01111110','00111100']},
  {moves:28, goals:[{bit:0,n:28},{bit:1,n:28},{bit:2,n:24},{bit:5,n:24}]},
  {moves:34, goals:[{sand:1}], sand:['02111120','01111110','02111120']},
  {moves:30, goals:[{bit:0,n:26},{bit:3,n:26},{bit:4,n:26},{sand:1}], sand:['00111100','01111110','00111100']},
  {moves:30, goals:[{bit:1,n:30},{bit:2,n:30},{bit:5,n:30}]},
  {moves:36, goals:[{sand:1},{bit:0,n:24},{bit:4,n:24}], sand:['02111120','01111110','01111110']},
];

/* ---------------- Fler banor (v3.0) ----------------
   Efter de 20 handgjorda banorna skapas nya banor automatiskt, i kapitel om 20.
   Varje bana ser alltid likadan ut (samma frö), och svårigheten stiger sakta.
   grid: 8 rader med tecken per ruta: '.' vanlig, '1'/'2' stenblock med 1–2 lager, 'n' fisknät. */
const STONE = -2;
const MINE = -3; // sprängbomben (v3.6): bildas av L-, T- och korsformer, sprängs med ett tryck
const CHAPTER = 20;
const LEVEL_COUNT = 1000; // i praktiken utan tak
const levelCache = new Map();
function getLevel(i){
  if(i < LEVELS.length) return LEVELS[i];
  if(!levelCache.has(i)) levelCache.set(i, generateLevel(i));
  return levelCache.get(i);
}
function generateLevel(i){
  const R = mulberry32(90001 + i * 7919);
  const rr = n => Math.floor(R() * n);
  const n = i - LEVELS.length;              // 0 för bana 21
  const step = Math.min(1, n / 160);        // 0 → 1 över ungefär 160 banor
  const hard = (i + 1) % 10 === 0;          // var tionde bana är lite tuffare
  const kinds = ['stone', 'collect', 'net', 'sand', 'mix'];
  const kind = n < 3 ? ['stone','stone','net'][n] : kinds[n % kinds.length];
  const g = Array.from({length:ROWS}, () => Array(COLS).fill('.'));
  const putSym = (r, c, ch) => { g[r][c] = ch; g[r][COLS-1-c] = ch; };
  const pickTypes = k => { const t = [0,1,2,3,4,5]; for(let a=t.length-1;a>0;a--){ const b=rr(a+1); [t[a],t[b]]=[t[b],t[a]]; } return t.slice(0,k); };
  let moves = 26, goals = [], sand = null;
  const collectN = () => Math.round(16 + step*14 + rr(5));

  function addStones(count, twoChance){
    const rows = [2,3,4,5];
    let placed = 0, guard = 0;
    while(placed < count && guard++ < 200){
      const r = rows[rr(rows.length)], c = rr(COLS/2);
      if(g[r][c] !== '.') continue;
      if(g[r].filter(x => x !== '.').length >= 4) continue;
      putSym(r, c, R() < twoChance ? '2' : '1'); placed += 2;
    }
  }
  function addNets(count){
    let placed = 0, guard = 0;
    while(placed < count && guard++ < 200){
      const r = 1 + rr(6), c = rr(COLS/2);
      if(g[r][c] !== '.') continue;
      putSym(r, c, 'n'); placed += 2;
    }
  }
  function addSand(rowsN, twoChance){
    sand = [];
    for(let k=0;k<rowsN;k++){
      const w = 2 + rr(3); // halva bredden
      let s = '';
      for(let c=0;c<COLS;c++){ const d = Math.min(c, COLS-1-c); s += d >= 4 - w ? (R() < twoChance ? '2' : '1') : '0'; }
      sand.push(s);
    }
  }

  if(kind === 'stone'){
    addStones(n < 3 ? 4 : 6 + Math.round(step*6), 0.15 + step*0.5);
    goals.push({stone:1});
    if(n >= 5 && R() < 0.5) goals.push({bit: pickTypes(1)[0], n: collectN()});
    moves = 24;
  } else if(kind === 'net'){
    addNets(6 + Math.round(step*6));
    goals.push({net:1});
    goals.push({bit: pickTypes(1)[0], n: collectN()});
    moves = 24;
  } else if(kind === 'sand'){
    addSand(2 + (step > 0.4 ? 1 : 0), 0.1 + step*0.5);
    goals.push({sand:1});
    if(R() < 0.5) addNets(4);
    moves = 28;
  } else if(kind === 'collect'){
    pickTypes(2 + (step > 0.3 ? 1 : 0) + (R() < 0.3 ? 1 : 0)).forEach(t => goals.push({bit:t, n: collectN()}));
    if(R() < 0.5) addStones(4, 0.3);
    moves = 22 + goals.length;
  } else {
    addStones(4 + Math.round(step*4), 0.3 + step*0.4);
    addNets(4);
    goals.push({stone:1}, {net:1});
    if(step > 0.25) goals.push({bit: pickTypes(1)[0], n: collectN()});
    moves = 28;
  }
  // Sand får inte ligga under stenblock (där kan man aldrig matcha)
  if(sand){ sand.forEach((row, k) => { const r = ROWS - sand.length + k; for(let c=0;c<COLS;c++) if(g[r][c] === '1' || g[r][c] === '2') g[r][c] = '.'; }); }
  if(hard) moves -= 2;
  moves = Math.max(18, moves - Math.round(step*3));
  return {moves, goals, grid: g.map(r => r.join('')), sand: sand || undefined, gen: true};
}
