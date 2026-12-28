/* Bubbelviken – Belöningar (v3.1): daglig gåva, skattmusslan (fiskarna ger mynt), mynt för matning och hjälpmedel. */
'use strict';

function rwEnsure(){
  if(!save.boosters || typeof save.boosters !== 'object') save.boosters = {hammer: 1, moves5: 1};
  save.boosters.hammer = Math.max(0, Math.floor(+save.boosters.hammer || 0));
  save.boosters.moves5 = Math.max(0, Math.floor(+save.boosters.moves5 || 0));
  if(!save.gift || typeof save.gift !== 'object') save.gift = {day: '', streak: 0};
  if(!save.feed || typeof save.feed !== 'object') save.feed = {day: '', n: 0};
  if(!save.decoPos || typeof save.decoPos !== 'object') save.decoPos = {};
  if(!(save.clamAt > 0) || save.clamAt > Date.now()) save.clamAt = Date.now();
}
function dayStr(d){ d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); }

/* ---------------- Skattmusslan: fiskarna samlar mynt medan man är borta ---------------- */
const CLAM_MAX_HOURS = 6;
function fishRatePerHour(){
  let r = 0;
  FISH.forEach(f => { r += (save.fish[f.id] || 0) * (1 + f.price / 100); });
  return r;
}
function clamCoins(){
  rwEnsure();
  const hours = clamp((Date.now() - save.clamAt) / 3600000, 0, CLAM_MAX_HOURS);
  return Math.floor(hours * fishRatePerHour());
}
function renderClam(){
  const b = $('#aqClam'); if(!b) return;
  const n = clamCoins();
  const full = (Date.now() - save.clamAt) >= CLAM_MAX_HOURS * 3600000;
  if(n >= 1){
    b.innerHTML = '<span class="clam-ic">🐚</span><span><b>+' + n + ' mynt</b><small>' + (full ? 'Musslan är full!' : 'Fiskarna har samlat') + '</small></span>';
    b.classList.add('show'); b.classList.toggle('full', full);
  } else {
    const per = fishRatePerHour();
    const mins = Math.max(1, Math.ceil(60 / Math.max(0.1, per)));
    b.innerHTML = '<span class="clam-ic">🐚</span><span><small>Nästa mynt om ca ' + mins + ' min</small></span>';
    b.classList.add('show'); b.classList.remove('full');
  }
}
$('#aqClam').addEventListener('click', () => {
  const n = clamCoins();
  if(n < 1){ toast('Fiskarna samlar mynt åt dig. Ju fler fiskar, desto snabbare.'); return; }
  const per = fishRatePerHour();
  const used = per > 0 ? (n / per) * 3600000 : 0;
  save.clamAt = Math.min(Date.now(), Math.max(save.clamAt, Date.now() - CLAM_MAX_HOURS * 3600000) + used);
  save.coins += n; persist(); updateCoins(); sfx.buy();
  aqFloats.push({x: aqW/2, y: 140, text: '+' + n + ' mynt', age: 0});
  renderClam();
});
setInterval(() => { if(current === 'akvarium') renderClam(); }, 5000);

/* ---------------- Mata fiskarna: 1 mynt per tugga, max 25 per dag ---------------- */
const FEED_MAX = 25;
function feedReward(x, y){
  rwEnsure();
  const today = dayStr();
  if(save.feed.day !== today) save.feed = {day: today, n: 0};
  if(save.feed.n >= FEED_MAX) return;
  save.feed.n++; save.coins++;
  updateCoins(); persist();
  aqFloats.push({x, y, text: '+1', age: 0});
  if(save.feed.n === FEED_MAX) toast('Fiskarna är mätta för idag. Kom tillbaka i morgon!');
}

/* ---------------- Daglig gåva (7 dagar i rad) ---------------- */
const GIFTS = [
  {coins: 20}, {coins: 30}, {hammer: 1}, {coins: 50}, {moves5: 1}, {coins: 80}, {coins: 120, hammer: 1, moves5: 1}
];
function giftLabel(g){
  const p = [];
  if(g.coins) p.push('<span class="coin sm"></span>' + g.coins);
  if(g.hammer) p.push('🔨' + (g.hammer > 1 ? '×' + g.hammer : ''));
  if(g.moves5) p.push('+5 drag');
  return p.join(' ');
}
function checkDailyGift(){
  rwEnsure();
  const today = dayStr();
  if(save.gift.day === today) return false;
  if($('#modalBg').classList.contains('show')) return false;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = save.gift.day === dayStr(y) ? (save.gift.streak % GIFTS.length) + 1 : 1;
  let boxes = '';
  GIFTS.forEach((g, i) => {
    const cls = i + 1 < streak ? 'got' : i + 1 === streak ? 'now' : '';
    boxes += '<div class="gift-day ' + cls + '"><div class="gd-n">Dag ' + (i+1) + '</div><div class="gd-r">' + giftLabel(g) + '</div></div>';
  });
  modal('<h2>Dagens gåva 🎁</h2><p>Kom tillbaka varje dag. Dag 7 ger den största gåvan.</p><div class="gift-grid">' + boxes + '</div>' +
    '<div class="row"><button class="btn" data-m="gift">Hämta!</button></div>');
  return true;
}
function claimDailyGift(){
  rwEnsure();
  const today = dayStr();
  if(save.gift.day === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = save.gift.day === dayStr(y) ? (save.gift.streak % GIFTS.length) + 1 : 1;
  const g = GIFTS[streak - 1];
  save.gift = {day: today, streak};
  if(g.coins) save.coins += g.coins;
  if(g.hammer) save.boosters.hammer += g.hammer;
  if(g.moves5) save.boosters.moves5 += g.moves5;
  persist(); updateCoins(); sfx.win();
  toast('Du fick ' + [g.coins ? g.coins + ' mynt' : '', g.hammer ? 'en hammare' : '', g.moves5 ? '+5 drag (finns under brädet)' : ''].filter(Boolean).join(', ') + '!');
  if(current === 'home') renderHome();
}

/* ---------------- Kapitelskatten: alla stjärnor på alla banor i ett kapitel (v3.13) ---------------- */
const CHAP_CHEST = {coins: 300, hammer: 1, moves5: 1};
function chapClaims(){
  if(!save.chapChest || typeof save.chapChest !== 'object' || Array.isArray(save.chapChest)) save.chapChest = {};
  return save.chapChest;
}
function chapFull(ch){
  const from = ch * CHAPTER, to = Math.min(LEVEL_COUNT, from + CHAPTER);
  for(let i=from;i<to;i++) if(!(save.stars[i] >= 3)) return false;
  return to > from;
}
function chapChestReady(ch){ return !chapClaims()[ch] && chapFull(ch); }
function anyChapChest(){
  for(let ch=0; ch * CHAPTER < Math.min(save.unlocked, LEVEL_COUNT); ch++) if(chapChestReady(ch)) return true;
  return false;
}
function renderChapChest(ch){
  const b = $('#chapChest'), ready = chapChestReady(ch), got = !!chapClaims()[ch];
  b.className = 'chap-chest' + (ready ? ' ready' : got ? ' got' : '');
  b.textContent = ready ? '🎁 Hämta skatten!' : got ? '🏆 Alla stjärnor!' : '🎁 Alla ★ ger en skatt';
}
function claimChapChest(ch){
  if(!chapChestReady(ch)) return;
  rwEnsure();
  chapClaims()[ch] = 1;
  save.coins += CHAP_CHEST.coins; save.boosters.hammer += CHAP_CHEST.hammer; save.boosters.moves5 += CHAP_CHEST.moves5;
  persist(); updateCoins(); sfx.win(); fxConfetti();
  modal('<h2>Skatten är din! 🎁</h2><p>Du har alla stjärnor i <b>' + chapterName(ch) + '</b>.</p>' +
    '<div class="reward"><span class="coin"></span>+' + CHAP_CHEST.coins + ' mynt</div><div class="reward" style="font-size:18px">🔨 +1 hammare och +5 drag</div>' +
    '<div class="row"><button class="btn chest-ok" data-m="close">Härligt!</button></div>');
  renderLevels();
}
$('#chapChest').addEventListener('click', () => {
  const ch = viewChapter;
  if(chapChestReady(ch)){ claimChapChest(ch); return; }
  if(chapClaims()[ch]){ toast('Du har redan hämtat skatten här. Snyggt!'); return; }
  let left = 0; const from = ch * CHAPTER;
  for(let i=from;i<Math.min(LEVEL_COUNT, from + CHAPTER);i++) if(!(save.stars[i] >= 3)) left++;
  toast('Få 3 ★ på alla banor här så får du en skatt. ' + left + (left === 1 ? ' bana' : ' banor') + ' kvar.');
});

/* ---------------- Hjälpmedel ---------------- */
function renderBoosters(){
  rwEnsure();
  const n = $('#hammerN'); if(n) n.textContent = save.boosters.hammer;
  renderMovesBtn();
  boardEl.classList.toggle('hammer-mode', !!(G && G.hammerMode));
  const b = $('#btnHammer'); if(b){ b.classList.toggle('empty', save.boosters.hammer <= 0); b.classList.toggle('on', !!(G && G.hammerMode)); }
}
function setHammerMode(on){
  if(!G) return;
  G.hammerMode = on;
  boardEl.classList.toggle('hammer-mode', on);
  if(on) banner('Tryck på en ruta', 1000);
  renderBoosters();
}
$('#btnHammer').addEventListener('click', () => {
  rwEnsure();
  if(!G || G.busy || G.over) return;
  if(G.hammerMode){ setHammerMode(false); return; }
  if(save.boosters.hammer <= 0){ toast('Du har ingen hammare. Du får fler från dagens gåva och var femte bana.'); return; }
  clearSel(); setHammerMode(true);
});
async function useHammer(r, c){
  if(!G || G.busy || G.over || !G.board[r][c] || isHole(G.board[r][c])) return;
  if(isChest(G.board[r][c])){ toast('Kistan går inte att slå sönder. Ta bort pjäserna under den.'); return; }
  const game = G;
  setHammerMode(false);
  save.boosters.hammer--; persist(); renderBoosters();
  game.busy = true; game.lastAction = Date.now(); clearHint();
  try{
    sfx.special(); floatText(r, c, '🔨');
    const cleared = new Map(), queue = [];
    clearAt(r, c, cleared, queue, true);
    await applyClears(cleared, queue, [], null);
    await settle(null);
    if(G !== game) return;
    repairBoard();
    await ensureMoves();
    renderHUD();
  } catch(err){ logError(err); }
  finally { game.busy = false; game.lastAction = Date.now(); }
  if(G === game){ checkEnd(); if(!G.over) saveActiveGame(); }
}
// Belöning för första vinsten på var femte bana
function levelBoosterReward(level, first){
  rwEnsure();
  if(!first || (level + 1) % 5 !== 0) return '';
  const kind = ((level + 1) / 5) % 2 ? 'hammer' : 'moves5';
  save.boosters[kind]++;
  return kind === 'hammer' ? '🔨 +1 hammare' : '+5 drag. Finns under brädet!';
}
$('#btnAqEdit').addEventListener('click', () => {
  setAqEdit(!aqEdit);
});
/* ---------------- Förrådet: lägg undan fiskar och dekorationer (v3.14) ---------------- */
function openStash(){
  modal('<h2>Förråd 📦</h2><p>Lägg undan det du inte vill ha framme just nu. Undanlagda fiskar fortsätter att samla mynt.</p><div class="stash-list" id="stashList"></div><div class="row"><button class="btn stash-ok" data-m="close">Klar</button></div>');
  const list = $('#stashList');
  [['fish', FISH], ['deco', DECO]].forEach(([kind, items]) => items.forEach(it => {
    if(!ownedOf(kind, it)) return;
    const row = document.createElement('div'); row.className = 'stash-it';
    const pic = document.createElement('div'); pic.className = 'stash-pic'; pic.appendChild(kind === 'fish' ? fishPreview(it) : decoPreview(it.id));
    const txt = document.createElement('div'); txt.className = 'stash-tx';
    const btn = (label, aria, dir) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'stash-b'; b.textContent = label; b.setAttribute('aria-label', aria + ' ' + it.name); b.addEventListener('click', () => { if(moveStash(kind, it, dir)){ sfx.swap(); draw(); } }); return b; };
    const less = btn('−', 'Lägg undan', 1), more = btn('+', 'Ta fram', -1);
    const draw = () => {
      const k = stashedOf(kind, it), out = ownedOf(kind, it) - k;
      txt.innerHTML = '<b>' + it.name + '</b><small>Framme: ' + out + (k ? '<span>I förrådet: ' + k + '</span>' : '') + '</small>';
      less.disabled = out <= 0; more.disabled = k <= 0; row.classList.toggle('away', out <= 0);
    };
    draw(); row.append(pic, txt, less, more); list.appendChild(row);
  }));
  $('#modal').scrollTop = 0;
}
$('#btnStash').addEventListener('click', openStash);
/* ---------------- Hjälp i akvariet ---------------- */
function showAqHelp(){
  if(aqEdit) setAqEdit(false);
  rwEnsure();
  save.seenTips = save.seenTips || {}; save.seenTips.akvarium = 1; persist();
  const fed = save.feed.day === dayStr() ? save.feed.n : 0;
  const row = (pic, title, text, extra) => '<div class="help-row"><div class="tip-pic">' + pic + '</div><div><b class="help-t">' + title + (extra ? ' <span>' + extra + '</span>' : '') + '</b><p>' + text + '</p></div></div>';
  modal('<h2>Så funkar akvariet</h2><div class="help-list">' +
    row('', 'Mata fiskarna', 'Tryck i vattnet så faller det mat. Varje tugga ger <b>1 mynt</b>, högst ' + FEED_MAX + ' om dagen. Fiskarna mår bra även om du glömmer.', fed + ' av ' + FEED_MAX + ' i dag') +
    row('<span class="tip-emoji">🐚</span>', 'Hämta mynt', 'Fiskarna samlar mynt åt dig, även när du är borta, i upp till ' + CLAM_MAX_HOURS + ' timmar. Tryck på <b>musslan</b> för att hämta dem. Fler och dyrare fiskar samlar snabbare.') +
    row('', 'Inred', 'Köp fiskar och dekorationer i <b>🛒 Butik</b>. Tryck på <b>✋ Ordna</b> och dra dekorationerna dit du vill ha dem. I <b>📦 Förråd</b> lägger du undan det du inte vill ha framme.') +
    row('<span class="tip-emoji">🎨</span>', 'Byt tema', 'Ge akvariet ett nytt utseende. Fler teman låses upp när du når nya kapitel.') +
    '</div><div class="row"><button class="btn" data-m="close">Uppfattat!</button></div>');
  const pics = $$('#modal .tip-pic');
  pics[0].appendChild(fishPreview(FISH.find(f => save.fish[f.id]) || FISH[0]));
  pics[2].appendChild(decoPreview('slott'));
  $('#modal').scrollTop = 0;
}
// Visas av sig själv första gången man öppnar akvariet, men aldrig ovanpå en annan ruta.
function aqIntro(){
  if(current !== 'akvarium' || (save.seenTips && save.seenTips.akvarium) || $('#modalBg').classList.contains('show')) return;
  showAqHelp();
}
$('#btnAqHelp').addEventListener('click', showAqHelp);
/* ---------------- Akvarieteman ---------------- */
function openThemes(){
  const cur = curTheme().id;
  let h = '<h2>Välj tema</h2><p>Nya teman låses upp när du når nästa kapitel.</p><div class="theme-list">';
  THEMES.forEach(T => {
    const ok = themeUnlocked(T);
    const sw = 'background:linear-gradient(180deg,' + T.water[0] + ',' + T.water[2] + ' 60%,' + T.water[4] + ' 85%,' + T.sand[1] + ' 86%)';
    h += '<button type="button" class="theme-it' + (T.id === cur ? ' on' : '') + (ok ? '' : ' locked') + '" data-m="theme:' + T.id + '"><span class="th-sw" style="' + sw + '"></span><span class="th-nm">' + T.name + '</span><span class="th-st">' + (T.id === cur ? '✓ Valt' : ok ? 'Välj' : '🔒 Kapitel ' + (T.ch + 1)) + '</span></button>';
  });
  modal(h + '</div><div class="row"><button class="btn" data-m="close">Klar</button></div>');
}
function pickTheme(id){
  const T = THEMES.find(x => x.id === id); if(!T) return;
  if(!themeUnlocked(T)){ toast('Nå kapitel ' + (T.ch + 1) + ' för att låsa upp ' + T.name); return; }
  save.aqTheme = id; persist(); sfx.buy(); toast('Nytt tema: ' + T.name);
}
$('#btnTheme').addEventListener('click', () => { if(aqEdit) setAqEdit(false); openThemes(); });
// Text till vinstrutan när ett nytt tema låses upp
function themeUnlockText(prevUnlocked){
  const T = THEMES.find(x => x.ch > 0 && prevUnlocked <= x.ch * CHAPTER && themeUnlocked(x));
  return T ? '🎨 Nytt akvarietema: ' + T.name + '!' : '';
}
rwEnsure();
