/* Bubbelviken – Butiken. */
'use strict';

/* ---------------- Butik ---------------- */
// Allt kan köpas direkt för mynt. Ett löst sudoku ger ett rabattköp: då kostar saken bara halva direktpriset.
const DIRECT_PRICE_FACTOR = 2;
function directPrice(it){ return it.price * DIRECT_PRICE_FACTOR; }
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
  const credTxt = cred === 1 ? '1 rabattköp' : cred + ' rabattköp';
  const hasWip = save.sudoku && save.sudoku.grid.some((v,i)=>!save.sudoku.puzzle[i] && v);
  bar.innerHTML = '<div class="txt"><b>Köp direkt med mynt</b>, eller <b>lös ett sudoku</b> så får du ett rabattköp till <b>halva priset</b>.<div class="sb-stat"><span>Du har: <span class="coin sm"></span> ' + save.coins + ' mynt</span><span>·</span><span>' + (cred > 0 ? '🔓 ' : '🔒 ') + credTxt + '</span></div></div><button class="btn small blue" id="btnSudoku">' + (hasWip ? 'Fortsätt sudoku' : 'Lös sudoku') + '</button>';
  const list = $('#shopList'); list.innerHTML = '';
  const items = shopTab === 'fish' ? FISH : DECO;
  items.slice().sort((a, b) => a.price - b.price).forEach(it => {
    const owned = shopTab === 'fish' ? (save.fish[it.id]||0) : (save.deco[it.id]||0);
    const away = stashedOf(shopTab, it);
    const row = document.createElement('div'); row.className = 'item';
    const pic = document.createElement('div'); pic.className = 'pic';
    pic.appendChild(shopTab === 'fish' ? fishPreview(it) : decoPreview(it.id));
    const info = document.createElement('div');
    info.innerHTML = '<div class="nm">' + it.name + '</div><div class="ds">' + it.desc + '</div>' + (owned ? '<div class="ds" style="color:#2a8a2a;font-weight:800">Du har: ' + owned + (away ? ' (' + away + ' i förrådet)' : '') + '</div>' : '');
    const act = document.createElement('div'); act.className = 'act';
    const full = directPrice(it);
    if(it.price === 0 && shopTab === 'fish'){
      act.innerHTML = '<div class="price">Din från start</div>';
    } else if(owned >= maxOf(it)){
      act.innerHTML = '<div class="price">Max ' + maxOf(it) + ' st</div>';
    } else if(cred > 0){
      // rabattköp från sudoku: halva priset
      const lack = Math.max(0, it.price - save.coins);
      act.innerHTML = '<div class="price"><s class="old">' + full + '</s><span class="coin sm"></span>' + it.price + '</div>' +
        (lack > 0 ? '<button class="btn gray" disabled>Saknar ' + lack + ' mynt</button>'
                  : '<button class="btn" data-buy="' + it.id + '" data-mode="sudoku">🔓 ' + (owned ? 'Köp en till' : 'Köp') + '</button>');
    } else {
      const lack = Math.max(0, full - save.coins);
      act.innerHTML = '<div class="price"><span class="coin sm"></span>' + full + '</div>' +
        (lack > 0 ? '<button class="btn gray" disabled>Saknar ' + lack + ' mynt</button>'
                  : '<button class="btn" data-buy="' + it.id + '" data-mode="coins">' + (owned ? 'Köp en till' : 'Köp') + '</button>') +
        '<button class="btn blue half" data-locked="' + it.id + '">🧩 Halva priset</button>';
    }
    row.append(pic, info, act);
    list.appendChild(row);
  });
}
$('#shopSudokuBar').addEventListener('click', e => { if(e.target.closest('#btnSudoku')) openSudoku(); });
function openSudoku(){ sdkForMoves = false; sdkEnsure(); if(!save.sudoku) sdkNew(); sdkSel = -1; show('sudoku'); sdkRender(); sdkMessage('', false); }
$('#shopList').addEventListener('click', e => {
  const lk = e.target.closest('[data-locked]');
  if(lk){ openSudoku(); sdkMessage('Lös sudokut så får du ett köp till halva priset.', false); return; }
  const b = e.target.closest('[data-buy]'); if(!b) return;
  const id = b.dataset.buy;
  const it = (shopTab === 'fish' ? FISH : DECO).find(x => x.id === id);
  const store = shopTab === 'fish' ? save.fish : save.deco;
  const useCredit = b.dataset.mode === 'sudoku' && save.sudokuCredits > 0;
  const cost = useCredit ? it.price : directPrice(it);
  if(!it || save.coins < cost || (store[id]||0) >= maxOf(it)) return;
  save.coins -= cost; store[id] = (store[id]||0) + 1;
  if(useCredit) save.sudokuCredits--;
  save.purchases = (save.purchases||0) + 1;
  persist(); updateCoins(); sfx.buy();
  toast(it.name + ' flyttar in i akvariet!' + (useCredit && !save.sudokuCredits ? ' Lös ett nytt sudoku för nästa rabattköp.' : ''));
  renderShop();
});
$$('.tab').forEach(t => t.addEventListener('click', () => { shopTab = t.dataset.tab; renderShop(); const sc = $('#shopScroll'); if(sc) sc.scrollTop = 0; }));
