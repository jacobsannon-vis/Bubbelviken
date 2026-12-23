/* Bubbelviken – Butiken. */
'use strict';

/* ---------------- Butik ---------------- */
let shopTab = 'fish';
function fishPreview(def){
  const cv = document.createElement('canvas'); const s = 2;
  cv.width = 84*s; cv.height = 60*s; cv.style.width='84px'; cv.style.height='60px';
  const c = cv.getContext('2d'); c.setTransform(s,0,0,s,0,0);
  const size = def.shape==='big' ? 0.72 : def.shape==='fancy' ? 0.7 : 0.85;
  drawFish(c, def, 40, 30, 1, 0.8, size*1.05);
  return cv;
}
function decoPreview(id){
  const cv = document.createElement('canvas'); const s = 2;
  cv.width = 84*s; cv.height = 64*s; cv.style.width='84px'; cv.style.height='64px';
  const c = cv.getContext('2d'); c.setTransform(s,0,0,s,0,0);
  c.fillStyle = '#bfe9fb'; c.fillRect(0,0,84,64);
  c.fillStyle = '#e8cf96'; c.fillRect(0,56,84,8);
  drawDeco(c, id, 42, 57, 0.55, 0.3);
  return cv;
}
function renderShop(){
  sdkEnsure();
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === shopTab));
  const bar = $('#shopSudokuBar');
  const cred = save.sudokuCredits || 0;
  const credTxt = cred === 1 ? '1 olåst köp' : cred + ' olåsta köp';
  const hasWip = save.sudoku && save.sudoku.grid.some((v,i)=>!save.sudoku.puzzle[i] && v);
  bar.innerHTML = '<div class="txt"><b>Så funkar köp:</b> Varje sak kostar <b>mynt</b> (från banorna) <b>+ 1 olåst köp</b> (från sudoku).<div class="sb-stat"><span>Du har: <span class="coin sm"></span> ' + save.coins + ' mynt</span><span>·</span><span>' + (cred > 0 ? '🔓 ' : '🔒 ') + credTxt + '</span></div></div><button class="btn small blue" id="btnSudoku">' + (hasWip ? 'Fortsätt sudoku' : 'Lös sudoku') + '</button>';
  const list = $('#shopList'); list.innerHTML = '';
  const items = shopTab === 'fish' ? FISH : DECO;
  items.slice().sort((a, b) => a.price - b.price).forEach(it => {
    const owned = shopTab === 'fish' ? (save.fish[it.id]||0) : (save.deco[it.id]||0);
    const row = document.createElement('div'); row.className = 'item';
    const pic = document.createElement('div'); pic.className = 'pic';
    pic.appendChild(shopTab === 'fish' ? fishPreview(it) : decoPreview(it.id));
    const info = document.createElement('div');
    info.innerHTML = '<div class="nm">' + it.name + '</div><div class="ds">' + it.desc + '</div>' + (owned ? '<div class="ds" style="color:#2a8a2a;font-weight:800">I akvariet: ' + owned + '</div>' : '');
    const act = document.createElement('div'); act.className = 'act';
    const lack = Math.max(0, it.price - save.coins);
    if(it.price === 0 && shopTab === 'fish'){
      act.innerHTML = '<div class="price">Din från start</div>';
    } else if(owned >= MAX_PER_KIND){
      act.innerHTML = '<div class="price">Max ' + MAX_PER_KIND + ' st</div>';
    } else if(cred <= 0){
      act.innerHTML = '<div class="price"><span class="coin sm"></span>' + it.price + '</div><button class="btn blue" data-locked="' + it.id + '">🔒 Lös 1 sudoku</button>' + (lack > 0 ? '<div class="need">Saknar ' + lack + ' mynt</div>' : '');
    } else if(lack > 0){
      act.innerHTML = '<div class="price"><span class="coin sm"></span>' + it.price + '</div><button class="btn gray" data-buy="' + it.id + '" disabled>Saknar ' + lack + ' mynt</button>';
    } else {
      act.innerHTML = '<div class="price"><span class="coin sm"></span>' + it.price + '</div><button class="btn" data-buy="' + it.id + '">' + (owned ? 'Köp en till' : 'Köp') + '</button>';
    }
    row.append(pic, info, act);
    list.appendChild(row);
  });
}
$('#shopSudokuBar').addEventListener('click', e => { if(e.target.closest('#btnSudoku')) openSudoku(); });
function openSudoku(){ sdkForMoves = false; sdkEnsure(); if(!save.sudoku) sdkNew(); sdkSel = -1; show('sudoku'); sdkRender(); sdkMessage('', false); }
$('#shopList').addEventListener('click', e => {
  const lk = e.target.closest('[data-locked]');
  if(lk){ openSudoku(); sdkMessage('Lös sudokut för att låsa upp ett köp.', false); return; }
  const b = e.target.closest('[data-buy]'); if(!b) return;
  const id = b.dataset.buy;
  const it = (shopTab === 'fish' ? FISH : DECO).find(x => x.id === id);
  const store = shopTab === 'fish' ? save.fish : save.deco;
  if(!it || save.coins < it.price || (store[id]||0) >= MAX_PER_KIND) return;
  if(save.sudokuCredits <= 0){ openSudoku(); return; }
  save.coins -= it.price; store[id] = (store[id]||0) + 1;
  save.sudokuCredits--; save.purchases = (save.purchases||0) + 1;
  persist(); updateCoins(); sfx.buy();
  toast(it.name + ' flyttar in i akvariet!' + (save.sudokuCredits ? '' : ' Lös ett nytt sudoku för nästa köp.'));
  renderShop();
});
$$('.tab').forEach(t => t.addEventListener('click', () => { shopTab = t.dataset.tab; renderShop(); const sc = $('#shopScroll'); if(sc) sc.scrollTop = 0; }));
