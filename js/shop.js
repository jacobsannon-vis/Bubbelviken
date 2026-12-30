/* Bubbelviken – Butiken. */
'use strict';

/* ---------------- Butik ---------------- */
// Allt kan köpas direkt för mynt. Ett löst sudoku ger ett rabattköp: då kostar saken bara halva direktpriset.
const DIRECT_PRICE_FACTOR = 2;
// v3.15: mellandagsrea på dekorationer varje år 26 december till och med 3 januari, enligt telefonens datum så att den fungerar offline.
// Rean sänker båda priserna lika mycket, så ett rabattköp är alltid halva priset. Ändra aldrig it.price: det styr även topplistans poäng.
const SALE_PERCENT = 20;
function saleOn(d){ d = d || new Date(); const m = d.getMonth(), n = d.getDate(); return (m === 11 && n >= 26) || (m === 0 && n <= 3); }
function salePrice(it){ return DECO.includes(it) && saleOn() ? Math.round(it.price * (100 - SALE_PERCENT) / 100) : it.price; } // priset med rabattköp
function directPrice(it){ return salePrice(it) * DIRECT_PRICE_FACTOR; }
let shopTab = 'fish';
function fishPreview(def){
  const cv = document.createElement('canvas'); const s = 2;
  cv.width = 84*s; cv.height = 60*s; cv.style.width='84px'; cv.style.height='60px';
  const c = cv.getContext('2d'); c.setTransform(s,0,0,s,0,0);
  const size = def.shape==='big' ? 0.72 : def.shape==='fancy' ? 0.7 : 0.85;
  if(isCritter(def)) drawFish(c, def, 42, def.shape === 'crab' ? 35 : def.shape === 'jelly' ? 26 : 31, 1, 0.8, def.shape === 'crab' ? 0.95 : 0.8);
  else drawFish(c, def, 40, 30, 1, 0.8, size*1.05);
  return cv;
}
function decoPreview(id){
  const cv = document.createElement('canvas'); const s = 2;
  cv.width = 84*s; cv.height = 64*s; cv.style.width='84px'; cv.style.height='64px';
  const c = cv.getContext('2d'); c.setTransform(s,0,0,s,0,0);
  c.fillStyle = '#bfe9fb'; c.fillRect(0,0,84,64);
  c.fillStyle = '#e8cf96'; c.fillRect(0,56,84,8);
  const tall = (DECO.find(d => d.id === id) || {}).tall;
  drawDeco(c, id, 42, 57, tall ? 53 / tall : 0.55, 0.3); // höga växter krymps så att toppen syns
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
  $('#shopTank').innerHTML = '<div>Du handlar till <b>' + curTheme().name + '</b></div><span>' + tankGoalText(curTank()) + '</span>';
  const sale = $('#shopSale'); sale.hidden = !saleOn();
  sale.innerHTML = '🏷️ <b>Mellandagsrea!</b> ' + SALE_PERCENT + ' % på alla dekorationer till och med 3 januari.';
  const list = $('#shopList'); list.innerHTML = '';
  const items = shopTab === 'fish' ? FISH : DECO;
  items.slice().sort((a, b) => a.price - b.price).forEach(it => {
    const owned = shopTab === 'fish' ? (curTank().fish[it.id]||0) : (curTank().deco[it.id]||0);
    const away = stashedOf(shopTab, it);
    const row = document.createElement('div'); row.className = 'item';
    const pic = document.createElement('div'); pic.className = 'pic';
    pic.appendChild(shopTab === 'fish' ? fishPreview(it) : decoPreview(it.id));
    const info = document.createElement('div');
    info.innerHTML = '<div class="nm">' + it.name + '</div><div class="ds">' + it.desc + '</div>' + (owned ? '<div class="ds" style="color:#2a8a2a;font-weight:800">Du har: ' + owned + (away ? ' (' + away + ' i förrådet)' : '') + '</div>' : '');
    const act = document.createElement('div'); act.className = 'act';
    const full = directPrice(it), half = salePrice(it), ordinary = it.price * DIRECT_PRICE_FACTOR;
    if(it.price === 0 && shopTab === 'fish'){
      act.innerHTML = '<div class="price">Din från start</div>';
    } else if(owned >= maxOf(it)){
      act.innerHTML = '<div class="price">Max ' + maxOf(it) + ' st</div>';
    } else if(cred > 0){
      // rabattköp från sudoku: halva priset
      const lack = Math.max(0, half - save.coins);
      act.innerHTML = '<div class="price"><s class="old">' + ordinary + '</s><span class="coin sm"></span>' + half + '</div>' +
        (lack > 0 ? '<button class="btn gray" disabled>Saknar ' + lack + ' mynt</button>'
                  : '<button class="btn" data-buy="' + it.id + '" data-mode="sudoku" data-cost="' + half + '">🔓 ' + (owned ? 'Köp en till' : 'Köp') + '</button>');
    } else {
      const lack = Math.max(0, full - save.coins);
      act.innerHTML = '<div class="price">' + (full < ordinary ? '<s class="old">' + ordinary + '</s>' : '') + '<span class="coin sm"></span>' + full + '</div>' +
        (lack > 0 ? '<button class="btn gray" disabled>Saknar ' + lack + ' mynt</button>'
                  : '<button class="btn" data-buy="' + it.id + '" data-mode="coins" data-cost="' + full + '">' + (owned ? 'Köp en till' : 'Köp') + '</button>') +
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
  const store = shopTab === 'fish' ? curTank().fish : curTank().deco;
  const useCredit = b.dataset.mode === 'sudoku' && save.sudokuCredits > 0;
  if(!it) return;
  const cost = useCredit ? salePrice(it) : directPrice(it);
  if(cost !== +b.dataset.cost){ toast('Priset har ändrats. Titta igen innan du köper.'); renderShop(); return; } // rean började eller tog slut medan butiken var öppen
  if( save.coins < cost || (store[id]||0) >= maxOf(it)) return;
  save.coins -= cost; store[id] = (store[id]||0) + 1;
  if(useCredit) save.sudokuCredits--;
  save.purchases = (save.purchases||0) + 1;
  persist(); updateCoins(); sfx.buy();
  toast(it.name + ' flyttar in i ' + curTheme().name + '!' + (useCredit && !save.sudokuCredits ? ' Lös ett nytt sudoku för nästa rabattköp.' : ''));
  renderShop();
  checkTankStars();
});
$$('.tab').forEach(t => t.addEventListener('click', () => { shopTab = t.dataset.tab; renderShop(); const sc = $('#shopScroll'); if(sc) sc.scrollTop = 0; }));
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && current === 'shop') renderShop(); }); // nytt datum kan ge nya priser
