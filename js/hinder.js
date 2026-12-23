/* Bubbelviken – Levande hinder (v3.8): alger som växer, sjöborrar som räknar ner, skattkistor och hål i brädet. */
'use strict';

const URCHIN_COST = 3;   // så många drag kostar en sjöborre som hinner stickas
const ALGAE_MAX = 22;    // algerna slutar växa här, så att brädet alltid går att spela
const CHESTS_AT_ONCE = 2;

function eachCell(f){ for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) f(G.board[r][c], r, c); }
function cellsWhere(test){ const out = []; eachCell((p, r, c) => { if(p && test(p, r, c)) out.push([r, c]); }); return out; }
const isPlain = p => p.t >= 0 && !p.sp && !p.net && !p.tick;

/* ---------------- Skattkistor ----------------
   Kistan kan inte matchas eller sprängas. Den faller när rutorna under den rensas
   och är räddad när den nått kolumnens lägsta ruta. */
function chestAtBottom(r, c){
  if(!isChest(G.board[r][c])) return false;
  for(let k=r+1;k<ROWS;k++) if(!isHole(G.board[k][c])) return false;
  return true;
}
function collectChests(){
  const done = cellsWhere((p, r, c) => chestAtBottom(r, c));
  done.forEach(([r, c]) => {
    const p = G.board[r][c];
    G.board[r][c] = null; popPiece(p);
    goalHit('chest', r, c); G.score += 250;
    sfx.chest(); gameBgCheer(1);
  });
  return done.length > 0;
}
// Nya kistor kommer uppifrån tills målet är nått. spawned = rutor där en ny pjäs just fallit in överst.
function maybeSpawnChest(spawned){
  const goal = G.goals.find(g => g.chest && g.left > 0);
  if(!goal || !spawned.length) return;
  const n = cellsWhere(isChest).length;
  if(n >= Math.min(goal.left, CHESTS_AT_ONCE)) return;
  const open = spawned.filter(([r, c]) => !chestAtBottom(r, c));
  if(!open.length) return;
  const [r, c] = open[ri(open.length)], p = G.board[r][c];
  p.t = CHEST; refreshPieceEl(p);
}

/* ---------------- Sjöborrar ----------------
   En sjöborre sitter på en vanlig pjäs och räknar ner varje drag. Matcha pjäsen i tid, annars sticks den. */
function addUrchin(){
  const spots = cellsWhere(isPlain);
  if(!spots.length) return;
  const [r, c] = spots[ri(spots.length)], p = G.board[r][c];
  p.tick = G.urchin.ticks; refreshPieceEl(p);
}
function tickUrchins(){
  let stung = 0;
  eachCell((p, r, c) => {
    if(!p || !p.tick) return;
    p.tick--;
    if(p.tick <= 0){
      p.tick = 0; stung++;
      G.moves = Math.max(0, G.moves - URCHIN_COST);
      floatText(r, c, '−' + URCHIN_COST + ' drag');
      fxBurstCell(r, c, URCHIN_FX, true);
    }
    refreshPieceEl(p);
  });
  if(stung){ sfx.sting(); fxShake(1); banner('Aj! Sjöborren stacks', 1100); }
}
function spawnUrchins(){
  if(!G.urchin) return;
  const goal = G.goals.find(g => g.urchin);
  if(goal && goal.left <= 0) return;
  const n = cellsWhere(p => p.tick > 0).length;
  if(n < G.urchin.max && (n === 0 || G.turn % G.urchin.every === 0)) addUrchin();
}

/* ---------------- Alger ----------------
   Matcha bredvid en alg för att ta bort den. Ett drag utan att röra någon alg låter dem växa en ruta. */
function growAlgae(){
  const algae = cellsWhere(isAlgae);
  if(!algae.length || algae.length >= ALGAE_MAX) return;
  const next = [];
  algae.forEach(([r, c]) => [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a, d]) => { if(inB(r+a, c+d) && G.board[r+a][c+d] && isPlain(G.board[r+a][c+d])) next.push([r+a, c+d]); }));
  if(!next.length) return;
  const [r, c] = next[ri(next.length)], old = G.board[r][c];
  popPiece(old);
  const p = {id: uid++, t: ALGAE, sp: null};
  G.board[r][c] = p;
  const el = makePieceEl(p); pos(el, r, c);
  el.classList.add('born'); setTimeout(() => el.classList.remove('born'), 500);
  G.goals.forEach(g => { if(g.alg) g.left++; });
  sfx.algae();
}

// Körs efter varje drag som räknas, när brädet lugnat sig.
function endTurn(){
  const algHit = G.algHit; G.algHit = false;
  G.turn = (G.turn || 0) + 1;
  if(goalsDone()) return;
  if(!algHit) growAlgae();
  tickUrchins();
  spawnUrchins();
}

/* ---------------- Förklaringar första gången ---------------- */
const HAZARD_TIPS = [
  {id:'stone', on: L => gridHas(L, '123'), title:'Stenblock', pic: () => stoneSVG(2) + stoneSVG(1), text:'Stenblock kan inte flyttas. Gör en matchning <b>bredvid</b> stenen för att spräcka den. Vissa stenar har flera lager.'},
  {id:'net', on: L => gridHas(L, 'n'), title:'Fisknät', pic: () => netGoalSVG(), text:'En pjäs i ett nät sitter fast. Matcha pjäsen (eller spräng den) så går nätet sönder och pjäsen blir fri.'},
  {id:'chest', on: L => gridHas(L, 'k'), title:'Skattkistor', pic: () => chestSVG(), text:'Få ner kistan till <b>botten</b> av brädet. Rensa pjäserna under den så faller den. Kistan kan inte sprängas.'},
  {id:'algae', on: L => gridHas(L, 'a'), title:'Alger som växer', pic: () => algaeSVG(), text:'Matcha <b>bredvid</b> algerna för att ta bort dem. Gör du ett drag utan att röra någon alg <b>växer de en ruta till</b>.'},
  {id:'urchin', on: L => !!L.urchin, title:'Sjöborrar', pic: () => pieceSVG(3, null, 5), text:'Siffran räknar ner för varje drag. Matcha pjäsen innan den når noll, annars sticks sjöborren och du <b>förlorar ' + URCHIN_COST + ' drag</b>.'},
  {id:'iron', on: L => gridHas(L, '3'), title:'Järnbeslagna stenar', pic: () => stoneSVG(3), text:'De här stenarna har <b>tre lager</b>. Bomber och randiga pjäser hjälper till.'},
];
function gridHas(L, chars){ return (L.grid || []).some(row => [...row].some(ch => chars.indexOf(ch) >= 0)); }
// Visar en ruta per nytt hinder på banan. Returnerar true om något visades.
function levelIntro(L){
  if(!save.seenTips) save.seenTips = {};
  const tips = HAZARD_TIPS.filter(t => !save.seenTips[t.id] && t.on(L));
  if(!tips.length) return false;
  const showTip = k => {
    const t = tips[k], more = k + 1 < tips.length;
    save.seenTips[t.id] = 1; persist();
    modal('<h2>Nytt: ' + t.title + '</h2><div class="tip-pic">' + t.pic() + '</div><p>' + t.text + '</p><div class="row"><button class="btn" data-m="close">' + (more ? 'Nästa' : 'Uppfattat!') + '</button></div>');
    if(more) $('#modal [data-m="close"]').addEventListener('click', () => setTimeout(() => showTip(k + 1), 60));
  };
  showTip(0);
  return true;
}
