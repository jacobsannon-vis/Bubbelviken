/* Bubbelviken – Banorna (LEVELS). */
'use strict';

/* ---------------- Banor ---------------- */
const ROWS = 8, COLS = 8, BOMB = -1;
// Mål: bit = samla pjäser av en sort, sand = tvätta bort sand på botten.
// Sand: '1111' betyder sand på de fyra mittersta kolumnerna, varje tecken = antal lager (0–2).
// Brädets form: '#' är ett hål. Formerna i CHEST_SHAPES fungerar med skattkistor (inget hål under en spelbar ruta).
const SHAPES = {
  ruta:    ['##....##','#......#','........','........','........','........','#......#','##....##'],
  timglas: ['........','........','#......#','##....##','##....##','#......#','........','........'],
  ring:    ['........','........','........','...##...','...##...','........','........','........'],
  bro:     ['...##...','...##...','........','........','........','........','...##...','...##...'],
  pelare:  ['........','........','.#....#.','.#....#.','.#....#.','.#....#.','........','........'],
  prickar: ['........','.#....#.','........','...##...','........','.#....#.','........','........'],
  horn:    ['#......#','........','........','........','........','........','........','#......#'],
};
const CHEST_SHAPES = ['ruta','bro','horn'];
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
  {moves:25, goals:[{bit:1,n:24},{bit:3,n:24}], grid: SHAPES.ruta},
  {moves:32, goals:[{bit:0,n:22},{bit:5,n:22},{sand:1}], sand:['01000010','01100110']},
  {moves:27, goals:[{chest:1,n:2},{bit:2,n:16}], grid:['...k....']},
  {moves:32, goals:[{sand:1},{bit:3,n:20}], sand:['01111110','01111110','00111100']},
  {moves:28, goals:[{bit:0,n:24},{bit:1,n:24},{bit:2,n:20}], grid: SHAPES.timglas},
  {moves:34, goals:[{sand:1}], sand:['02111120','01111110','02111120']},
  {moves:30, goals:[{chest:1,n:3},{sand:1}], sand:['00111100','01111110'], grid:['..k.....']},
  {moves:30, goals:[{bit:1,n:22},{bit:2,n:22},{bit:5,n:22}], grid: SHAPES.ring},
  {moves:36, goals:[{sand:1},{bit:0,n:24},{bit:4,n:24}], sand:['02111120','01111110','01111110']},
];

/* ---------------- Fler banor (v3.0, nya hinder och svårighetsgrader i v3.8) ----------------
   Efter de 20 handgjorda banorna skapas nya banor automatiskt, i kapitel om 20.
   Varje bana ser alltid likadan ut (samma frö).
   grid: rader med tecken per ruta: '.' vanlig, '1'–'3' stenblock med så många lager, 'n' fisknät,
   'a' alg, 'k' skattkista, '#' hål i brädet.
   Antalet drag kommer från BALANS (js/balans.js), som räknas fram med tools/balansera.js.
   Kör om den när något här ändras, annars stämmer inte svårigheten. */
const STONE = -2;
const MINE = -3; // sprängbomben (v3.6): bildas av L-, T- och korsformer, sprängs med ett tryck
const ALGAE = -4, CHEST = -5, HOLE = -6; // v3.8, se hinder.js
const URCHIN_FX = -7; // bara färgval för sjöborrens partiklar
const CHAPTER = 20;
const LEVEL_COUNT = 1000; // i praktiken utan tak
const BALANCE_FROM = 10;  // de första tio banorna har handsatta drag
// Var femte bana är svår och var tionde supersvår, från bana 25.
const TIER_NAMES = ['', 'Svår bana', 'Supersvår bana'];
function levelTier(i){ const nr = i + 1; return nr < 25 ? 0 : nr % 10 === 0 ? 2 : nr % 5 === 0 ? 1 : 0; }
const levelCache = new Map();
function getLevel(i){
  if(!levelCache.has(i)){
    // BALANS: tre tecken per bana, två för antalet drag och ett för vilken variant av banan som används
    const code = i >= BALANCE_FROM ? BALANS.substr((i - BALANCE_FROM) * 3, 3) : '';
    levelCache.set(i, buildLevel(i, parseInt(code[2], 36) || 0, parseInt(code.slice(0, 2), 36) || 0));
  }
  return levelCache.get(i);
}
function buildLevel(i, variant, moves){
  const L = {...(i < LEVELS.length ? LEVELS[i] : generateLevel(i, variant))};
  if(moves) L.moves = moves;
  return L;
}
// Banans huvudhinder. Nya saker visas en i taget på bana 21–28, sedan roterar de.
const KINDS = ['chest','algae','urchin','stone','shape','sand','net','collect'];
const FIRST_KINDS = ['stone','net','algae','chest','urchin','shape'];
function generateLevel(i, variant){
  const R = mulberry32(90001 + i * 7919 + (variant || 0) * 104729);
  const rr = n => Math.floor(R() * n);
  const n = i - LEVELS.length;              // 0 för bana 21
  const step = Math.min(1, n / 160);        // 0 → 1 över ungefär 160 banor
  const tier = levelTier(i);
  const main = n < FIRST_KINDS.length ? FIRST_KINDS[n] : KINDS[(n + 3) % KINDS.length];
  // Extra hinder utöver huvudhindret: fler på svåra banor och längre fram
  const extras = n < FIRST_KINDS.length ? 0 : Math.min(i < 60 ? Math.max(1, tier) : 3, tier + (R() < 0.35 + step ? 1 : 0));
  const kinds = [main];
  const pool = KINDS.filter(k => k !== main && k !== 'collect');
  while(kinds.length < 1 + extras) kinds.push(pool.splice(rr(pool.length), 1)[0]);
  const has = k => kinds.includes(k);
  const amount = (lo, hi) => Math.round(lo + (hi - lo) * step) / (kinds.length > 2 ? 1.4 : 1); // mindre av varje när flera blandas

  const g = Array.from({length:ROWS}, () => Array(COLS).fill('.'));
  const goals = [];
  let sand = null, urchin;
  if(has('shape')){
    const names = has('chest') ? CHEST_SHAPES : Object.keys(SHAPES);
    SHAPES[names[rr(names.length)]].forEach((row, r) => { for(let c=0;c<COLS;c++) g[r][c] = row[c]; });
  }
  // Lägg ut spegelvända par på lediga rutor
  function scatter(count, rows, pick){
    let placed = 0, guard = 0;
    while(placed < count && guard++ < 200){
      const r = rows[rr(rows.length)], c = rr(COLS/2);
      if(g[r][c] !== '.' || g[r].filter(x => x !== '.').length >= 4) continue;
      const ch = pick(); g[r][c] = ch; g[r][COLS-1-c] = ch; placed += 2;
    }
  }
  if(has('chest')){
    const top = g[0].map((x, c) => x === '.' ? c : -1).filter(c => c >= 0);
    g[0][top[rr(top.length)]] = 'k';
    goals.push({chest:1, n: Math.max(2, Math.round(amount(main === 'chest' ? 2.6 : 2, 3.4)))});
  }
  if(has('algae')){ scatter(amount(4, 6), [3,4,5,6], () => 'a'); goals.push({alg:1}); }
  if(has('stone')){
    const thick = 0.25 + step*0.4, iron = n >= 12 ? 0.12 + step*0.2 + tier*0.05 : 0;
    scatter(amount(8, 12), [2,3,4,5,6], () => { const x = R(); return x < iron ? '3' : x < iron + thick ? '2' : '1'; });
    goals.push({stone:1});
  }
  if(has('net')){ scatter(amount(6, 10), [1,2,3,4,5,6], () => 'n'); goals.push({net:1}); }
  if(has('urchin')){
    urchin = {every: step > 0.5 ? 3 : 4, ticks: 9 - tier - (step > 0.6 ? 1 : 0), max: main === 'urchin' ? 3 : 2};
    goals.push({urchin:1, n: Math.max(3, Math.round(amount(main === 'urchin' ? 5 : 4, 7)))});
  }
  if(has('sand')){
    const free = (r, c) => g[r][c] === '.' || g[r][c] === 'n';
    const at = [(r, c) => r >= 6, (r, c) => r >= 3 && r <= 4, (r, c) => (r < 2 || r > 5) && (c < 2 || c > 5), (r, c) => r === c || r + c === 7][rr(4)];
    const two = 0.05 + step*0.25;
    const half = Array.from({length:ROWS}, () => Array.from({length:COLS/2}, () => R() < two ? '2' : '1'));
    sand = g.map((row, r) => row.map((_, c) => at(r, c) && free(r, c) ? half[r][Math.min(c, COLS-1-c)] : '0').join(''));
    goals.push({sand:1});
  }
  // Pjäser att samla: fyller ut banor med få mål
  const bits = main === 'collect' ? 2 + (step > 0.3 ? 1 : 0) : goals.length === 0 ? 2 : goals.length === 1 ? 1 : 0;
  const types = [0,1,2,3,4,5];
  for(let k=0;k<bits;k++) goals.push({bit: types.splice(rr(types.length), 1)[0], n: Math.round((main === 'collect' || main === 'shape' ? 16 : 10) + step*4 + rr(5))});
  return {moves: 28, goals, grid: g.map(r => r.join('')), sand: sand || undefined, urchin, gen: true};
}
