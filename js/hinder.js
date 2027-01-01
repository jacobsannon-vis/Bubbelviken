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
   Matcha bredvid en alg för att ta bort den. Två drag i rad utan att röra någon alg låter dem växa en ruta.
   Efter extra drag (G.algRest) vilar de lika många drag, så att köpta drag alltid hjälper. */
const ALGAE_PATIENCE = 2;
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

// Fler försök ger fler drag: 2 extra för varje förlust på samma bana, som mest 10. Nollställs vid vinst.
function failBonus(i){ return Math.min(10, 2 * (save.fails && save.fails[i] || 0)); }
function countFail(){
  if(G.failed) return;
  G.failed = true;
  if(!save.fails) save.fails = {};
  save.fails[G.level] = (save.fails[G.level] || 0) + 1;
}

// Körs efter varje drag som räknas, när brädet lugnat sig.
function endTurn(){
  const algHit = G.algHit; G.algHit = false;
  G.turn = (G.turn || 0) + 1;
  if(goalsDone()) return;
  G.algIdle = algHit ? 0 : (G.algIdle || 0) + 1;
  if(G.algRest > 0){ G.algRest--; G.algIdle = 0; }
  else if(G.algIdle >= ALGAE_PATIENCE){ G.algIdle = 0; growAlgae(); }
  tickUrchins();
  spawnUrchins();
}

/* ---------------- Förklaringar ----------------
   Visas första gången ett hinder dyker upp, och när som helst genom att trycka på målrutan. */
// Liten rörlig bild, två rader med tre rutor. Varje ruta: [svg, klass], klasserna finns i css (dm-...).
function demoPic(cells){
  return '<div class="demo">' + cells.map(([svg, cls], i) => '<div class="dm-cell" style="left:' + (i % 3 * 33.33) + '%;top:' + (i < 3 ? 0 : 50) + '%"><div class="' + (cls || '') + '">' + svg + '</div></div>').join('') + '</div>';
}
const dmP = (t, cls, sp, tick) => [pieceSVG(t, sp || null, tick), cls];
const dmNet = () => '<svg viewBox="0 0 100 100">' + netOverlay() + '</svg>';
// id höjs (t.ex. chest → chest2) när texten ändrats så mycket att alla bör se den en gång till.
const HAZARD_TIPS = [
  {id:'stone', goal:'stone', on: L => gridHas(L, '123'), is: isStone, title:'Stenblock', short:'Matcha bredvid stenen för att spräcka den',
    pic: () => demoPic([dmP(2,'dm-go'), dmP(2,'dm-go'), dmP(2,'dm-go'), dmP(0), [stoneSVG(1),'dm-go2'], dmP(4)]),
    text:'Stenblock kan inte flyttas. Gör en matchning <b>bredvid</b> stenen för att spräcka den. Vissa stenar har flera lager.'},
  {id:'net', goal:'net', on: L => gridHas(L, 'n'), is: p => !!p.net, title:'Fisknät', short:'Matcha pjäsen i nätet så går nätet sönder',
    pic: () => demoPic([dmP(1), dmP(4), dmP(0), dmP(3,'dm-go'), [pieceSVG(3, null) + '<div class="dm-over dm-go">' + dmNet() + '</div>'], dmP(3,'dm-go')]),
    text:'En pjäs i ett nät sitter fast. Låt den vara med i en matchning (eller spräng den) så går nätet sönder och pjäsen blir fri.'},
  {id:'chest2', goal:'chest', on: L => gridHas(L, 'k'), is: isChest, title:'Skattkistor', short:'Ta bort pjäserna under kistan så faller den',
    pic: () => demoPic([dmP(0,'dm-fall'), [chestSVG(),'dm-chest'], dmP(4,'dm-fall'), dmP(1,'dm-go'), dmP(1,'dm-go'), dmP(1,'dm-go')]),
    text:'Få ner kistan till <b>den understa rutan</b>, där den gula pilen pekar. Matcha bort pjäserna <b>under</b> kistan så faller den. Den kan inte sprängas. Nya kistor kommer uppifrån tills du har fått alla.'},
  {id:'algae3', goal:'alg', on: L => gridHas(L, 'a'), is: isAlgae, title:'Alger som växer', short:'Matcha bredvid algen för att ta bort den',
    pic: () => demoPic([dmP(3,'dm-go'), dmP(3,'dm-go'), dmP(3,'dm-go'), dmP(5), [algaeSVG(),'dm-go2'], dmP(2)]),
    text:'Gör en matchning <b>precis bredvid</b> en alg för att ta bort den. Gör du <b>två drag i rad</b> utan att ta bort någon alg växer de en ruta till. Målet är att få bort alla.'},
  {id:'urchin2', goal:'urchin', on: L => !!L.urchin, is: p => p.tick > 0, title:'Sjöborrar', short:'Matcha pjäsen innan siffran når noll',
    pic: () => demoPic([dmP(1), dmP(2), dmP(5), dmP(0,'dm-go'), dmP(0,'dm-go',null,3), dmP(0,'dm-go')]),
    text:'Sjöborren sitter på en vanlig pjäs. Matcha pjäsen med två likadana <b>innan siffran når noll</b>. Den räknar ner för varje drag, och hinner den till noll <b>förlorar du ' + URCHIN_COST + ' drag</b>.'},
  {id:'iron', on: L => gridHas(L, '3'), is: p => isStone(p) && p.hp >= 3, title:'Järnbeslagna stenar', short:'Tre lager: matcha bredvid stenen tre gånger', pic: () => '<div class="tip-pic">' + stoneSVG(3) + '</div>', text:'De här stenarna har <b>tre lager</b>. Bomber och randiga pjäser hjälper till.'},
];
const GOAL_HELP = {
  sand: {title:'Sand', pic: () => '<div class="tip-pic">' + sandSVG() + '</div>', text:'Matcha pjäser som ligger <b>på sanden</b> så tvättas den bort. Mörk sand har två lager.'},
  bit: {title:'Samla pjäser', text:'Matcha tre eller fler av pjäserna i målrutan. Bomber och randiga pjäser räknas också.'},
};
function gridHas(L, chars){ return (L.grid || []).some(row => [...row].some(ch => chars.indexOf(ch) >= 0)); }
// Visar en ruta per nytt hinder på banan. Returnerar true om något visades.
function levelIntro(L){
  if(!save.seenTips) save.seenTips = {};
  const tips = HAZARD_TIPS.filter(t => !save.seenTips[t.id] && t.on(L));
  if(!tips.length) return false;
  const showTip = k => {
    const t = tips[k], more = k + 1 < tips.length;
    save.seenTips[t.id] = 1; persist();
    modal('<h2>Nytt: ' + t.title + '</h2>' + t.pic() + '<p>' + t.text + '</p>' + (more ? '' : '<p class="help-note">Tryck på <b>Mål</b> om du vill läsa det här igen.</p>') + '<div class="row"><button class="btn" data-m="close">' + (more ? 'Nästa' : 'Uppfattat!') + '</button></div>');
    if(more) $('#modal [data-m="close"]').addEventListener('click', () => setTimeout(() => showTip(k + 1), 60));
  };
  showTip(0);
  return true;
}
// Hjälp för banan som spelas: ett stycke per mål och hinder som finns kvar.
function showLevelHelp(){
  if(!G || G.over) return;
  leaveBoosterMode();
  const left = k => { const g = G.goals.find(g => g[k]); return g ? g.left : null; };
  const row = (h, pic, n) => '<div class="help-row">' + pic + '<div><b class="help-t">' + h.title + (n != null ? ' <span>' + (n > 0 ? n + ' kvar' : 'klart ✓') + '</span>' : '') + '</b><p>' + h.text + '</p></div></div>';
  let html = '';
  HAZARD_TIPS.forEach(t => { if((t.goal && left(t.goal) != null) || cellsWhere(t.is).length) html += row(t, t.pic(), t.goal ? left(t.goal) : null); });
  if(left('sand') != null) html += row(GOAL_HELP.sand, GOAL_HELP.sand.pic(), left('sand'));
  const bits = G.goals.filter(g => g.bit != null);
  if(bits.length) html += row(GOAL_HELP.bit, '<div class="tip-pic">' + bits.map(g => pieceSVG(g.bit, null)).join('') + '</div>');
  const total = getLevel(G.level).moves, need = n => '<b>' + (movesForStars(n, total) + (G.extra || 0)) + '</b>';
  html += row({title:'Stjärnor', text:'Spara drag för fler stjärnor. Har du minst ' + need(3) + ' drag kvar när banan är klar får du tre stjärnor, minst ' + need(2) + ' ger två. Nya stjärnor ger extra mynt.' + (G.extra ? ' Dina ' + G.extra + ' extra drag är inräknade i siffrorna.' : '')}, '<div class="tip-pic help-stars">★★★</div>');
  $('#toast').classList.remove('show');
  modal('<h2>Så klarar du banan</h2><div class="help-list">' + html + '</div><div class="row"><button class="btn" data-m="close">Spela vidare</button></div>');
  $('#modal').scrollTop = 0;
}
$('#goalBox').addEventListener('click', showLevelHelp);
// Tryck på ett hinder på brädet: kort tips, en gång per sort och bana
function tapTip(p){
  const t = HAZARD_TIPS.filter(t => t.is(p)).pop(); // järnstenar ligger sist och går före vanliga stenar
  if(!t) return;
  G.tapped = G.tapped || {};
  if(G.tapped[t.id]) return;
  G.tapped[t.id] = 1; toast(t.short); $('#toast').classList.add('tip');
}
// Gul pil i rutan dit varje skattkista ska
function markChestGoals(){
  $$('.chest-mark', boardEl).forEach(e => e.remove());
  cellsWhere(isChest).forEach(([, c]) => {
    let r = ROWS - 1; while(r > 0 && isHole(G.board[r][c])) r--;
    if($('.chest-mark[data-c="' + c + '"]', boardEl)) return;
    const d = document.createElement('div'); d.className = 'chest-mark'; d.dataset.c = c;
    Object.assign(d.style, {left: c*cell + 'px', top: r*cell + 'px', width: cell + 'px', height: cell + 'px'});
    d.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 4 H26 V18 H35 L20 35 L5 18 H14 Z" fill="#ffd84a" stroke="#7a4a00" stroke-width="3" stroke-linejoin="round"/></svg>';
    boardEl.appendChild(d);
  });
}
