/* Bubbelviken – Sudoku (4×4, 6×6 och 9×9) som låser upp köp i butiken. */
'use strict';

/* ---------------- Sudoku som låser upp köp ---------------- */
// Regel: varje löst sudoku ger rabattköp (halva priset) i butiken. Svårare nivåer ger fler rabattköp och bonusmynt. Solfenan är gratis från start och räknas inte.
const SDK_KEY_FIELDS = { sudokuCredits: 0, sudokuSolved: 0, purchases: 0, sudoku: null, sudokuLevel: 'medel', sudokuParked: null };
function sdkEnsure(){ for(const k in SDK_KEY_FIELDS){ if(save[k] === undefined) save[k] = SDK_KEY_FIELDS[k]; } if(!SDK_LEVELS[save.sudokuLevel]) save.sudokuLevel = 'medel'; }

// Svårighetsnivåer. "tech" är vilka lösningstekniker som räcker för att lösa det:
// 1 = bara enkla steg (enda möjliga siffra i en ruta / enda plats i en rad, kolumn eller ruta)
// 2 = kräver dessutom kandidat-tekniker (par och "pekande" siffror i en ruta)
// givens = minst så många ifyllda rutor från start (fler ledtrådar = lättare).
// credits = rabattköp (halva priset i butiken), coins = bonusmynt, moves = drag när sudokut löses från en bana, hint = pris i mynt för ett tips.
const SDK_LEVELS = {
  xlatt: { name: 'Lättast', n: 4, br: 2, bc: 2, tech: 1, credits: 1, coins: 0,   moves: 3,  hint: 10, label: 'Lättast 4×4' },
  latt:  { name: 'Lätt',    n: 6, br: 2, bc: 3, tech: 1, credits: 1, coins: 20,  moves: 5,  hint: 15, givens: 16, label: 'Lätt 6×6' },
  medel: { name: 'Medel',   n: 9, br: 3, bc: 3, tech: 1, credits: 2, coins: 60,  moves: 10, hint: 25, label: 'Medel 9×9' },
  svar:  { name: 'Svår',    n: 9, br: 3, bc: 3, tech: 2, credits: 3, coins: 150, moves: 15, hint: 40, label: 'Svår 9×9' }
};
// Gamla sparade sudoku utan nivå var 4×4, som nu heter Lättast.
function sdkLevelOf(S){ return SDK_LEVELS[S && S.level] || SDK_LEVELS.xlatt; }
function sdkRewardText(L){ return (L.credits > 1 ? L.credits + ' rabattköp' : 'ett rabattköp') + (L.coins ? ' + ' + L.coins + ' mynt' : ''); }
sdkEnsure();
// v3.3.3 gjorde 6×6 med 3 rader × 2 kolumner en kort stund. Byt ut sådana mot vanliga 2 rader × 3 kolumner.
function sdkDropOld6(S){ return S && S.n === 6 && S.br === 3 ? null : S; }
save.sudoku = sdkDropOld6(save.sudoku);
if(save.sudokuParked) save.sudokuParked.latt = sdkDropOld6(save.sudokuParked.latt) || undefined;

function sdkShuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
// Gamla sparade sudoku (4×4) saknar storlek – då är det 4×4 med 2×2-rutor.
// Rutornas form sparas i sudokut (br × bc). Äldre 6×6 utan sparad form hade 2 rader × 3 kolumner.
function sdkDims(S){ const n = S && S.n || 4; if(S && S.br && S.bc) return {n, br:S.br, bc:S.bc}; return n === 9 ? {n, br:3, bc:3} : n === 6 ? {n, br:2, bc:3} : {n:4, br:2, bc:2}; }

// Grannar (samma rad, kolumn eller ruta) för varje storlek, beräknas en gång.
const sdkGeoCache = {};
function sdkGeo(n, br, bc){
  const key = n + ':' + br + ':' + bc;
  if(sdkGeoCache[key]) return sdkGeoCache[key];
  const units = [];
  for(let r=0;r<n;r++){ const u=[]; for(let c=0;c<n;c++) u.push(r*n+c); units.push(u); }
  for(let c=0;c<n;c++){ const u=[]; for(let r=0;r<n;r++) u.push(r*n+c); units.push(u); }
  for(let R=0;R<n;R+=br) for(let C=0;C<n;C+=bc){ const u=[]; for(let r=R;r<R+br;r++) for(let c=C;c<C+bc;c++) u.push(r*n+c); units.push(u); }
  const box = i => Math.floor(Math.floor(i/n)/br) * (n/bc) + Math.floor((i%n)/bc);
  const peers = [];
  for(let i=0;i<n*n;i++){
    const s = new Set();
    for(const u of units) if(u.includes(i)) for(const j of u) if(j !== i) s.add(j);
    peers.push([...s]);
  }
  return sdkGeoCache[key] = { n, br, bc, units, peers, box, all: (1 << (n+1)) - 2 };
}
const sdkBits = m => { let k=0; while(m){ m &= m-1; k++; } return k; };
const sdkLow = m => 31 - Math.clz32(m & -m);

function sdkValid(g, i, v, geo){ for(const j of geo.peers[i]) if(g[j] === v) return false; return true; }
function sdkCands(g, i, geo){ let m = geo.all; for(const j of geo.peers[i]) if(g[j]) m &= ~(1 << g[j]); return m; }

// Räknar lösningar (stannar vid limit). Väljer alltid rutan med minst möjligheter.
function sdkCount(g, limit, geo){
  geo = geo || sdkGeo(...Object.values(sdkDims({n: Math.round(Math.sqrt(g.length))})));
  let best = -1, bestM = 0, bestK = 99;
  for(let i=0;i<g.length;i++){
    if(g[i]) continue;
    const m = sdkCands(g, i, geo), k = sdkBits(m);
    if(k === 0) return 0;
    if(k < bestK){ best = i; bestM = m; bestK = k; if(k === 1) break; }
  }
  if(best < 0) return 1;
  let n = 0;
  for(let m=bestM; m; m &= m-1){ g[best] = sdkLow(m); n += sdkCount(g, limit, geo); if(n >= limit) break; }
  g[best] = 0;
  return n;
}
function sdkFill(g, geo){
  const i = g.indexOf(0); if(i < 0) return true;
  const vals = []; for(let m=sdkCands(g, i, geo); m; m &= m-1) vals.push(sdkLow(m));
  for(const v of sdkShuffle(vals)){ g[i] = v; if(sdkFill(g, geo)) return true; }
  g[i] = 0; return false;
}

// Löser som en människa och svarar med den svåraste teknik som behövdes (1 eller 2), eller 0 om det inte gick.
function sdkGrade(puzzle, geo){
  const N = puzzle.length, g = puzzle.slice();
  const cand = new Array(N).fill(0);
  for(let i=0;i<N;i++) if(!g[i]) cand[i] = sdkCands(g, i, geo);
  let used = 1;
  const place = (i, v) => { g[i] = v; cand[i] = 0; for(const j of geo.peers[i]) cand[j] &= ~(1 << v); };
  const singles = () => {
    let did = false;
    for(let i=0;i<N;i++) if(!g[i] && sdkBits(cand[i]) === 1){ place(i, sdkLow(cand[i])); did = true; }
    for(const u of geo.units){
      for(let v=1; v<=geo.n; v++){
        let where = -1, cnt = 0;
        for(const i of u){ if(g[i] === v){ cnt = -1; break; } if(cand[i] & (1<<v)){ where = i; cnt++; } }
        if(cnt === 1){ place(where, v); did = true; }
      }
    }
    return did;
  };
  const advanced = () => {
    let did = false;
    // Pekande siffror: alla platser för en siffra i en ruta ligger i samma rad/kolumn (och tvärtom).
    for(const u of geo.units){
      for(let v=1; v<=geo.n; v++){
        const b = 1 << v, spots = u.filter(i => cand[i] & b);
        if(spots.length < 2) continue;
        for(const w of geo.units){
          if(w === u || !spots.every(i => w.includes(i))) continue;
          for(const j of w) if(!spots.includes(j) && (cand[j] & b)){ cand[j] &= ~b; did = true; }
        }
      }
    }
    // Nakna par och dolda par i varje rad, kolumn och ruta.
    for(const u of geo.units){
      const open = u.filter(i => !g[i]);
      for(let a=0;a<open.length;a++) for(let c=a+1;c<open.length;c++){
        const m = cand[open[a]];
        if(sdkBits(m) === 2 && cand[open[c]] === m){
          for(const j of open) if(j !== open[a] && j !== open[c] && (cand[j] & m)){ cand[j] &= ~m; did = true; }
        }
      }
      for(let v1=1; v1<=geo.n; v1++) for(let v2=v1+1; v2<=geo.n; v2++){
        const s1 = open.filter(i => cand[i] & (1<<v1)), s2 = open.filter(i => cand[i] & (1<<v2));
        if(s1.length === 2 && s2.length === 2 && s1[0] === s2[0] && s1[1] === s2[1]){
          const m = (1<<v1) | (1<<v2);
          for(const i of s1) if(cand[i] & ~m){ cand[i] &= m; did = true; }
        }
      }
    }
    return did;
  };
  for(;;){
    if(g.every(v => v)) return used;
    if(cand.some((m, i) => !g[i] && !m)) return 0;
    if(singles()) continue;
    if(advanced()){ used = 2; continue; }
    return 0;
  }
}

// Gör ett sudoku med exakt en lösning som går att lösa med nivåns tekniker.
function sdkMake(L){
  const geo = sdkGeo(L.n, L.br, L.bc), N = L.n * L.n;
  let fallback = null;
  for(let attempt=0; attempt<40; attempt++){
    const sol = new Array(N).fill(0); sdkFill(sol, geo);
    const puzzle = sol.slice();
    let clues = N;
    for(const i of sdkShuffle([...Array(N).keys()])){
      if(L.givens && clues <= L.givens) break;
      const old = puzzle[i]; puzzle[i] = 0;
      if(sdkCount(puzzle.slice(), 2, geo) !== 1){ puzzle[i] = old; continue; }
      const gr = sdkGrade(puzzle, geo);
      if(!gr || gr > L.tech) puzzle[i] = old; else clues--;
    }
    const grade = sdkGrade(puzzle, geo);
    if(grade === L.tech) return { puzzle, solution: sol };
    if(!fallback) fallback = { puzzle, solution: sol };
  }
  return fallback;
}
function sdkGenerate(level){
  const id = SDK_LEVELS[level] ? level : (save.sudokuLevel || 'medel'), L = SDK_LEVELS[id];
  const { puzzle, solution } = sdkMake(L);
  return { level: id, n: L.n, br: L.br, bc: L.bc, puzzle, solution, grid: puzzle.slice(), notes: new Array(L.n * L.n).fill(0), mistakes: 0 };
}
function sdkNew(level){ sdkEnsure(); save.sudoku = sdkGenerate(level || save.sudokuLevel); sdkSel = -1; persist(); }

let sdkSel = -1;
let sdkNoteMode = false;
function sdkHasWip(){ const S = save.sudoku; return !!S && S.grid.some((v,i) => !S.puzzle[i] && v); }
function sdkConflicts(S, geo){
  const bad = new Set();
  for(let i=0;i<S.grid.length;i++){ const v = S.grid[i]; if(v && !S.puzzle[i] && !sdkValid(S.grid, i, v, geo)) bad.add(i); }
  return bad;
}
function sdkRender(){
  sdkEnsure();
  if(!save.sudoku) sdkNew();
  const S = save.sudoku, D = sdkDims(S), geo = sdkGeo(D.n, D.br, D.bc), n = D.n;
  if(!S.notes) S.notes = new Array(n*n).fill(0);
  const grid = $('#sdkGrid');
  grid.style.setProperty('--n', n); grid.style.setProperty('--br', D.br); grid.style.setProperty('--bc', D.bc);
  grid.className = 'sdk-grid n' + n;
  grid.innerHTML = '';
  const selVal = sdkSel >= 0 ? S.grid[sdkSel] : 0;
  const bad = sdkConflicts(S, geo);
  for(let i=0;i<n*n;i++){
    const d = document.createElement('div');
    const r = Math.floor(i/n), c = i%n;
    d.className = 'sdk-cell' + (S.hinted && S.hinted[i] ? ' hint' : S.puzzle[i] ? ' given' : (S.grid[i] ? ' mine' : '')) + (c && c % D.bc === 0 ? ' bl' : '') + (r && r % D.br === 0 ? ' bt' : '') +
      ((Math.floor(r / D.br) + Math.floor(c / D.bc)) % 2 ? ' alt' : ''); // varannan ruta skuggad så att indelningen syns
    if(i === sdkSel) d.classList.add('sel');
    else if(sdkSel >= 0){
      if(geo.peers[sdkSel].includes(i)) d.classList.add('peer');
      if(selVal && S.grid[i] === selVal) d.classList.add('same');
    }
    if(bad.has(i)) d.classList.add('bad');
    if(S.grid[i]) d.textContent = S.grid[i];
    else if(S.notes[i]){
      const nt = document.createElement('div'); nt.className = 'sdk-notes';
      for(let v=1; v<=n; v++){ const s = document.createElement('span'); if(S.notes[i] & (1<<v)) s.textContent = v; if(selVal === v && (S.notes[i] & (1<<v))) s.className = 'hl'; nt.appendChild(s); }
      d.appendChild(nt);
    }
    d.dataset.i = i;
    grid.appendChild(d);
  }
  sdkRenderPad(S, n);
  const left = S.grid.filter(v => !v).length;
  const L = sdkLevelOf(S);
  const lv = Object.keys(SDK_LEVELS).map(k => '<button type="button" class="sdk-lvl' + (k === (S.level || '') ? ' on' : '') + '" data-lvl="' + k + '">' + SDK_LEVELS[k].label + (sdkForMoves ? '<small>+' + SDK_LEVELS[k].moves + ' drag</small>' : '') + '</button>').join('');
  $('#sdkInfo').innerHTML = '<div class="sdk-levels" role="group" aria-label="Svårighet">' + lv + '</div>' +
    '<div class="sdk-stat">' + (sdkForMoves ? '<b>Lös sudokut så får du +' + (L.moves || 5) + ' drag på bana ' + (G.level + 1) + '!</b><br>' : '') + '<span class="rule">Siffrorna 1–' + n + ' en gång i varje rad, kolumn och inramad ruta. ' + (!sdkForMoves ? '<b>Belöning: ' + sdkRewardText(L) + '.</b>' : '') +
    '<br></span>Lösta: <b>' + save.sudokuSolved + '</b>' + (sdkForMoves ? '' : ' · Rabattköp: <b>' + save.sudokuCredits + '</b>') + (left ? ' · ' + left + ' kvar' : '') + '</div>';
  sdkFit(n);
}
// Rutnätets storlek mäts sist, när texten ovanför och knapparna under har fått sin riktiga höjd.
function sdkFit(n){
  const wrap = $('.sdk-wrap'), grid = $('#sdkGrid');
  grid.style.width = '0px'; grid.style.height = '0px';
  const avail = Math.min(wrap.clientWidth - 8, wrap.clientHeight - 4, n === 9 ? 460 : 380);
  const size = Math.max(120, Math.floor(avail));
  grid.style.width = size + 'px'; grid.style.height = size + 'px';
  grid.style.setProperty('--cell', (size / n) + 'px');
}
function sdkRenderPad(S, n){
  const pad = $('#sdkPad');
  const counts = new Array(n+1).fill(0); S.grid.forEach(v => { if(v) counts[v]++; });
  const L = sdkLevelOf(S);
  const cols = Math.ceil((n + 3) / 2), extra = cols * 2 - (n + 3), lspan = 1 + (3 - (n + 3) % 3) % 3;
  const key = n + ':' + sdkNoteMode + ':' + counts.join(',') + ':' + L.hint;
  if(pad.dataset.key === key) return;
  pad.dataset.key = key;
  pad.className = 'sdk-pad n' + n;
  pad.style.setProperty('--cols', cols);
  let h = '';
  for(let v=1; v<=n; v++) h += '<button type="button" data-n="' + v + '"' + (counts[v] >= n ? ' class="done"' : '') + '>' + v + '</button>';
  h += '<button type="button" data-act="note" class="note' + (sdkNoteMode ? ' on' : '') + '" aria-pressed="' + sdkNoteMode + '">✏️<small>' + (sdkNoteMode ? 'Anteckna: på' : 'Anteckna') + '</small></button>';
  h += '<button type="button" data-n="0" class="erase" aria-label="Sudda" style="--span:' + (1 + extra) + '">Sudda</button>';
  h += '<button type="button" data-act="hint" class="hint" style="--lspan:' + lspan + '" aria-label="Tips för ' + L.hint + ' mynt">💡<small>Tips ' + L.hint + '<span class="coin sm"></span></small></button>';
  pad.innerHTML = h;
}
function sdkMessage(txt, bad){ const m = $('#sdkMsg'); m.textContent = txt; m.style.color = bad ? '#ffe0e0' : '#fff9c4'; if(save.sudoku && $('#sudoku').classList.contains('active')) sdkFit(sdkDims(save.sudoku).n); }

function sdkCheck(){
  const S = save.sudoku, D = sdkDims(S), geo = sdkGeo(D.n, D.br, D.bc);
  if(S.grid.some(v => !v)){ sdkMessage(''); return; }
  if(sdkConflicts(S, geo).size === 0){
    const L = sdkLevelOf(S);
    if(sdkForMoves && G){ save.sudokuSolved++; save.sudoku = null; sdkSel = -1; sudokuGaveMoves(L.moves || 5); return; }
    save.sudokuSolved++; save.sudokuCredits += L.credits; save.coins += L.coins || 0;
    if(L.coins) updateCoins();
    sfx.win();
    save.sudoku = null; persist(); sdkSel = -1; sdkRender();
    modal('<h2>Sudokut är löst!</h2><p>Du har fått <b>' + sdkRewardText({credits: L.credits}) + '</b> till halva priset i butiken' + (L.coins ? ' och <b>' + L.coins + ' mynt</b>' : '') + '.</p><p>Rabattköp: <b>' + save.sudokuCredits + '</b></p><div class="row"><button class="btn" data-m="sudokuShop">Till butiken</button><button class="btn blue" data-m="sudokuAgain">Lös ett till</button></div>');
  } else {
    S.mistakes = (S.mistakes||0) + 1; persist();
    sfx.bad();
    sdkMessage('Alla rutor är ifyllda, men något är fel. De röda rutorna krockar.', true);
  }
}
// Tips mot mynt: fyller i rätt siffra i den valda rutan (om den är tom eller fel), annars i den tomma ruta som har minst möjligheter.
function sdkHint(){
  const S = save.sudoku; if(!S) return;
  const D = sdkDims(S), geo = sdkGeo(D.n, D.br, D.bc), L = sdkLevelOf(S);
  let i = sdkSel >= 0 && !S.puzzle[sdkSel] && S.grid[sdkSel] !== S.solution[sdkSel] ? sdkSel : -1;
  if(i < 0){
    // först en felaktig siffra, sedan den tomma ruta som är lättast att lista ut
    i = S.grid.findIndex((v, k) => v && !S.puzzle[k] && v !== S.solution[k]);
    if(i < 0){
      let best = 99;
      for(let k=0;k<S.grid.length;k++){ if(S.grid[k]) continue; const c = sdkBits(sdkCands(S.grid, k, geo)); if(c < best){ best = c; i = k; } }
    }
  }
  if(i < 0) return;
  if(save.coins < L.hint){ sfx.bad(); sdkMessage('Ett tips kostar ' + L.hint + ' mynt. Du har ' + save.coins + '.', true); return; }
  save.coins -= L.hint; updateCoins();
  const v = S.solution[i];
  S.grid[i] = v; S.puzzle[i] = v; if(S.notes) S.notes[i] = 0;
  S.hinted = S.hinted || {}; S.hinted[i] = 1;
  for(const j of geo.peers[i]) if(S.notes) S.notes[j] &= ~(1 << v);
  sdkSel = i; persist(); sfx.buy();
  sdkRender(); sdkCheck();
  if(save.sudoku === S) sdkMessage('Tips: ' + v + ' ska stå i den gröna rutan (−' + L.hint + ' mynt).', false);
}
function sdkEnter(v){
  if(!save.sudoku || sdkSel < 0) { sdkMessage('Tryck först på en ruta.', false); return; }
  const S = save.sudoku, D = sdkDims(S), geo = sdkGeo(D.n, D.br, D.bc);
  if(!S.notes) S.notes = new Array(D.n*D.n).fill(0);
  if(S.puzzle[sdkSel]){ sdkMessage(S.hinted && S.hinted[sdkSel] ? 'Den rutan fick du som tips.' : 'Den rutan är given från början.', false); return; }
  if(v === 0){ S.grid[sdkSel] = 0; S.notes[sdkSel] = 0; }
  else if(sdkNoteMode){
    if(S.grid[sdkSel]) return;
    S.notes[sdkSel] ^= (1 << v);
  } else {
    S.grid[sdkSel] = S.grid[sdkSel] === v ? 0 : v;
    if(S.grid[sdkSel]){
      // ta bort siffran ur anteckningarna i samma rad, kolumn och ruta
      for(const j of geo.peers[sdkSel]) S.notes[j] &= ~(1 << v);
      if(!sdkValid(S.grid, sdkSel, v, geo)){ S.mistakes = (S.mistakes||0) + 1; sfx.bad(); }
    }
  }
  persist(); sfx.swap();
  sdkMessage('');
  sdkRender(); sdkCheck();
}
$('#sdkGrid').addEventListener('pointerdown', e => {
  const c = e.target.closest('.sdk-cell'); if(!c) return;
  e.preventDefault(); audio();
  sdkSel = +c.dataset.i; sdkRender();
});
function sdkPadPress(b){
  if(b.dataset.act === 'hint'){ sdkHint(); return; }
  if(b.dataset.act === 'note'){ sdkNoteMode = !sdkNoteMode; sdkRender(); sdkMessage(sdkNoteMode ? 'Anteckningsläge: siffrorna skrivs som små anteckningar.' : '', false); return; }
  sdkEnter(+b.dataset.n);
}
let sdkPadLast = 0;
$('#sdkPad').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault(); sdkPadLast = Date.now();
  b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 120);
  audio(); sdkPadPress(b);
});
$('#sdkPad').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(e.detail !== 0 && Date.now() - sdkPadLast < 800) return; // redan hanterat av pointerdown
  if(e.detail !== 0 && sdkPadLast) return;
  audio(); sdkPadPress(b);
});
$('#sdkInfo').addEventListener('click', e => {
  const b = e.target.closest('[data-lvl]'); if(!b) return;
  const lvl = b.dataset.lvl;
  if(!SDK_LEVELS[lvl] || (save.sudoku && save.sudoku.level === lvl)) return;
  // Byt nivå direkt. Ett påbörjat sudoku sparas undan och kommer tillbaka när man väljer den nivån igen.
  const parked = save.sudokuParked = save.sudokuParked || {};
  if(save.sudoku && SDK_LEVELS[save.sudoku.level] && sdkHasWip()) parked[save.sudoku.level] = save.sudoku;
  save.sudokuLevel = lvl;
  const back = parked[lvl]; delete parked[lvl];
  if(back){ save.sudoku = back; sdkSel = -1; persist(); } else sdkNew(lvl);
  sdkRender();
  sdkMessage((back ? 'Fortsätter ditt ' : 'Nytt sudoku: ') + SDK_LEVELS[lvl].label + '.', false);
});
$('#sdkNew').addEventListener('click', () => { sdkNew(); sdkRender(); sdkMessage('Här är ett nytt sudoku.', false); });
$('#sdkClear').addEventListener('click', () => { if(!save.sudoku) return; const S = save.sudoku; S.grid = S.puzzle.slice(); S.notes = new Array(S.grid.length).fill(0); persist(); sdkRender(); sdkMessage('', false); });
