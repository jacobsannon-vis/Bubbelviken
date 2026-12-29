/* Bubbelviken – Navigering, startskärm, banval, dialogrutor och inställningar. */
'use strict';

/* ---------------- Navigering, modaler ---------------- */
let current = 'home';
function show(name){
  if(name === 'sudokuBack') return leaveSudoku();
  current = name;
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === name));
  try{ ['home','levels','game','akvarium','shop','sudoku','topplista'].forEach(n => $('#app').classList.toggle('land-' + n, n === name)); }catch(e){}
  if(name !== 'akvarium' && typeof aqEdit !== 'undefined' && aqEdit) setAqEdit(false);
  if(name === 'akvarium'){ startAq(); showAqTip(); renderClam(); renderAqHead(); setTimeout(aqIntro, 500); } else stopAq();
  if(name === 'game') gameBgStart(); else gameBgStop();
  if(name === 'home') setTimeout(homePopups, 500);
  if(name === 'home') renderHome();
  if(name === 'levels') renderLevels();
  if(name === 'topplista') lbOpen();
  if(name === 'shop'){ renderShop(); const sc = $('#shopScroll'); if(sc) sc.scrollTop = 0; }
  updateCoins();
}
function renderHome(){
  const lvl = Math.min(save.unlocked, LEVEL_COUNT);
  $('#btnPlay').innerHTML = 'Spela bana <span id="homeLvl">' + lvl + '</span>';
  const tanks = openTanks(), ready = tanks.filter(k => tankStars(k) >= 3).length, next = THEMES.find(T => !themeUnlocked(T));
  const done = Object.values(save.stars).filter(s => s>0).length;
  $('#btnLevels').textContent = 'Välj bana' + (anyChapChest() ? ' 🎁' : '');
  $('#homeStats').textContent = done + (done === 1 ? ' bana klar · ' : ' banor klara · ') + ready + ' av ' + THEMES.length + ' akvarier klara' + (next ? '\nNästa akvarium öppnas vid bana ' + tankLevel(next) : '');
}
// Kapitel om 20 banor. Visar kapitlet med nästa ospelade bana, och man kan bläddra.
const CHAPTER_NAMES = ['Grunda viken','Tångskogen','Korallrevet','Sjunkna skeppet','Pärlgrottan','Kelpklippan','Månljusbukten','Djuphavsdalen','Isfjorden','Vulkanbubblorna'];
let viewChapter = null;
function chapterName(ch){ return CHAPTER_NAMES[ch % CHAPTER_NAMES.length] + (ch >= CHAPTER_NAMES.length ? ' ' + (Math.floor(ch / CHAPTER_NAMES.length) + 1) : ''); }
function renderLevels(){
  const maxCh = Math.floor((Math.min(save.unlocked, LEVEL_COUNT) - 1) / CHAPTER);
  if(viewChapter == null || viewChapter > maxCh) viewChapter = maxCh;
  const ch = viewChapter;
  const from = ch * CHAPTER, to = Math.min(LEVEL_COUNT, from + CHAPTER);
  let chStars = 0; for(let i=from;i<to;i++) chStars += save.stars[i] || 0;
  $('#chapTitle').innerHTML = 'Kapitel ' + (ch+1) + ': ' + chapterName(ch) + '<span class="chap-sub">★ ' + chStars + ' av ' + ((to-from)*3) + '</span>';
  $('#chapPrev').disabled = ch <= 0;
  $('#chapNext').disabled = ch >= maxCh;
  // en väntande skatt i ett annat kapitel syns som en prick på pilen dit
  let before = false, after = false;
  for(let k=0;k<=maxCh;k++) if(chapChestReady(k)){ if(k < ch) before = true; else if(k > ch) after = true; }
  $('#chapPrev').classList.toggle('chest-dot', before);
  $('#chapNext').classList.toggle('chest-dot', after);
  renderChapChest(ch);
  // v3.3: banorna ligger längs en slingrande stig under vattnet, bana 1 längst ner
  const grid = $('#lvlGrid'); grid.innerHTML = ''; grid.className = 'lvl-map';
  const T = THEMES[ch % THEMES.length];
  grid.style.background = 'linear-gradient(180deg,' + T.water[1] + ' 0%,' + T.water[2] + ' 45%,' + T.water[3] + ' 85%,' + T.sand[2] + ' 100%)';
  const n = to - from;
  const W = Math.max(260, grid.clientWidth || 360);
  const rowH = 86, pad = 70, H = n * rowH + pad * 2;
  const amp = Math.min(W * 0.3, 150);
  const inner = document.createElement('div'); inner.className = 'map-inner'; inner.style.height = H + 'px';
  const pts = [];
  for(let k=0;k<n;k++) pts.push([W/2 + amp * Math.sin(k * 0.95 + ch), H - pad - k * rowH]);
  // stigen: mjuk kurva genom alla punkter
  let d = 'M' + pts[0][0].toFixed(1) + ' ' + (pts[0][1] + pad*0.8).toFixed(1) + ' L' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
  for(let k=1;k<n;k++){ const a = pts[k-1], b = pts[k], my = (a[1] + b[1]) / 2; d += ' C' + a[0].toFixed(1) + ' ' + my.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + my.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); }
  let svg = '<svg class="map-path" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
  svg += '<path d="' + d + '" stroke="rgba(0,30,60,.25)" stroke-width="30" fill="none" stroke-linecap="round" transform="translate(0,4)"/>';
  svg += '<path d="' + d + '" stroke="#f3dca6" stroke-width="24" fill="none" stroke-linecap="round"/>';
  svg += '<path d="' + d + '" stroke="#d9b978" stroke-width="4" fill="none" stroke-dasharray="2 14" stroke-linecap="round"/>';
  // dekor längs stigen: växter, snäckor och stenar på motsatt sida om kurvan
  const decoT = [4, 5, 1, 2, 4, 3];
  for(let k=0;k<n;k++){
    const side = Math.sin(k * 0.95 + ch) > 0 ? -1 : 1;
    const x = pts[k][0] + side * (amp * 0.9 + 40), y = pts[k][1] + 10;
    if(x < 18 || x > W - 18) continue;
    const t = decoT[(k + ch) % decoT.length];
    svg += '<g transform="translate(' + (x - 22).toFixed(1) + ',' + (y - 22).toFixed(1) + ') scale(.44)" opacity=".85">' + PIECES[t].svg.replace(/id="g(\w+)"/g, 'id="m$1' + k + '"').replace(/url\(#g(\w+)\)/g, 'url(#m$1' + k + ')') + '</g>';
  }
  svg += '</svg>';
  inner.innerHTML = svg;
  for(let k=0;k<n;k++){
    const i = from + k;
    const b = document.createElement('button');
    const st = save.stars[i]||0;
    const locked = i+1 > save.unlocked;
    const isNext = !locked && i+1 === save.unlocked && !st;
    b.className = 'lvl' + (locked ? ' locked' : st ? ' done' : '') + (isNext ? ' next' : '') + (levelTier(i) ? ' tier' + levelTier(i) : '');
    b.style.left = pts[k][0] + 'px'; b.style.top = pts[k][1] + 'px';
    b.innerHTML = locked ? '🔒' : (i+1) + (levelTier(i) ? '<span class="lvl-tier">' + (levelTier(i) === 2 ? '💀' : '🔥') + '</span>' : '') + '<span class="stars">' + (st ? '★'.repeat(st) : '&nbsp;') + '</span>';
    b.setAttribute('aria-label', 'Bana ' + (i+1) + (levelTier(i) ? ', ' + TIER_NAMES[levelTier(i)].toLowerCase() : '') + (locked ? ', låst' : ''));
    b.addEventListener('click', () => { if(locked){ toast('Klara bana ' + i + ' först'); return; } startLevel(i); });
    inner.appendChild(b);
    if(isNext || (k === n-1 && !locked && save.unlocked > to)){
      const m = document.createElement('div'); m.className = 'map-me';
      m.style.left = (pts[k][0] + (pts[k][0] > W/2 ? -78 : 44)) + 'px'; m.style.top = (pts[k][1] - 30) + 'px';
      m.innerHTML = $('.logo-fish').outerHTML;
      if(pts[k][0] > W/2) m.classList.add('flip');
      inner.appendChild(m);
    }
  }
  grid.appendChild(inner);
  // rulla så att nästa bana syns
  const cur = Math.min(n-1, Math.max(0, save.unlocked - 1 - from));
  requestAnimationFrame(() => { grid.scrollTop = Math.max(0, pts[cur][1] - grid.clientHeight * 0.6); });
}
window.addEventListener('resize', () => { if(current === 'levels') renderLevels(); });
$('#chapPrev').addEventListener('click', () => { if(viewChapter > 0){ viewChapter--; renderLevels(); } });
$('#chapNext').addEventListener('click', () => { viewChapter++; renderLevels(); });
let tipTimer = null;
function showAqTip(){ const t = $('#aqTip'); t.style.opacity = 1; clearTimeout(tipTimer); tipTimer = setTimeout(() => t.style.opacity = 0, 4000); }

function modal(html){ leaveTextField(); $('#modal').innerHTML = html; $('#modalBg').classList.add('show'); }
// Safari säger inte alltid till när ett textfält försvinner medan man skriver i det.
function leaveTextField(){ if(document.documentElement.classList.contains('typing')){ document.activeElement.blur(); endTyping(); } }
function closeModal(){ leaveTextField(); $('#modalBg').classList.remove('show'); }
$('#modal').addEventListener('click', e => {
  const b = e.target.closest('[data-m]'); if(!b) return;
  const m = b.dataset.m;
  closeModal();
  if(m === 'next') startLevel(Math.min(G.level+1, LEVEL_COUNT-1));
  else if(m === 'retry') startLevel(G.level);
  else if(m === 'aq' || m === 'levels'){ if(G && G.out) clearActiveGame(); show(m === 'aq' ? 'akvarium' : 'levels'); }
  else if(m.indexOf('aq:') === 0){ save.aqTheme = m.slice(3); persist(); swimmers.length = 0; show('akvarium'); }
  else if(m === 'aqstars'){ checkTankStars(); }
  else if(m === 'chest'){ viewChapter = Math.floor(G.level / CHAPTER); show('levels'); }
  else if(m === 'topplista'){ lbTab = 'level'; show('topplista'); }
  else if(m === 'quit'){ if(G) G.over = true; clearActiveGame(); show('levels'); }
  else if(m === 'export'){ openExport(); }
  else if(m === 'import'){ doImport(); }
  else if(m === 'jump'){ doJump(); }
  else if(m === 'resume') {}
  else if(m === 'gift'){ claimDailyGift(); }
  else if(m.indexOf('theme:') === 0){ pickTheme(m.slice(6)); }
  else if(m === 'plus5'){ usePlus5(); }
  else if(m === 'buyMoves'){ buyMoves(); }
  else if(m === 'sudokuMoves'){ openSudokuForMoves(); }
  else if(m === 'sound'){ setSound(!save.sound); openSettings(); }
  else if(m === 'music'){ save.music = save.music === false; persist(); syncSound(); startMusic(); openSettings(); }
  else if(m === 'reset'){ modal('<h2>Radera hela spelet?</h2><p><b>Allt försvinner:</b> mynt, banor, stjärnor och alla dina akvarier med fiskar och dekorationer. Det går inte att ångra.</p>' +
    '<p>Vill du bara spela om en bana? Tryck på Avbryt och välj den under Alla banor.</p><div class="row"><button class="btn" data-m="close">Avbryt</button><button class="btn blue" data-m="fileSave">💾 Spara till fil först</button><button class="btn danger" data-m="reset2">Ja, radera allt</button></div>'); }
  // G = null: annars sparas banan man höll på med tillbaka när spelet stängs
  else if(m === 'reset2'){ G = null; save = defaults(); persist(); updateCoins(); syncSound(); swimmers.length = 0; syncSwimmers(); show('home'); toast('Allt är raderat. Spelet börjar om från början'); }
  else if(m === 'sudokuShop'){ show('shop'); }
  else if(m === 'sudokuAgain'){ sdkNew(); show('sudoku'); sdkRender(); sdkMessage('', false); }
  else if(m === 'close'){}
  else if(m === 'fileSave'){ exportProgressFile(); }
  else if(m === 'fileLoad'){ const fi = $('#progressFile'); if(fi){ fi.value = ''; fi.click(); } }
  else if(m === 'feedback'){ fbOpen(); }
  else if(m === 'install'){ openInstallGuide(); }
});
function encodeSave(){
  const json = JSON.stringify(save);
  const bytes = new TextEncoder().encode(json);
  let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
  return 'BV1-' + btoa(bin);
}
function decodeSave(code){
  code = String(code||'').trim().replace(/\s+/g,'');
  if(code.indexOf('BV1-') !== 0) throw new Error('fel format');
  const bin = atob(code.slice(4));
  const bytes = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}
function openExport(){
  const code = encodeSave();
  modal('<h2>Din spelkod</h2><p>Kopiera koden och spara den, till exempel i Anteckningar. Klistra in den här senare för att få tillbaka mynt, banor, fiskar och pågående bana.</p>' +
    '<textarea id="codeBox" readonly style="width:100%;height:110px;font-size:12px;border-radius:12px;border:2px solid #9cc6e0;padding:8px;color:#0b3550">' + code + '</textarea>' +
    '<div class="row"><button class="btn blue" id="btnCopy">Kopiera koden</button><button class="btn" data-m="close">Klar</button></div>');
  const box = $('#codeBox');
  $('#btnCopy').addEventListener('click', async () => {
    let ok = false;
    try{ if(navigator.clipboard && navigator.clipboard.writeText){ await navigator.clipboard.writeText(code); ok = true; } }catch(e){}
    if(!ok){ try{ box.removeAttribute('readonly'); box.focus(); box.select(); box.setSelectionRange(0, code.length); ok = document.execCommand('copy'); box.setAttribute('readonly',''); }catch(e){} }
    toast(ok ? 'Koden är kopierad' : 'Markera texten och kopiera den själv');
  });
}
function doImport(){
  const el = $('#importBox'); if(!el) return;
  try{
    const o = decodeSave(el.value);
    save = normalizeSave(o); persist(); updateCoins(); syncSound();
    swimmers.length = 0;
    closeModal();
    if(save.activeGame && resumeGame(save.activeGame)) toast('Framstegen är laddade. Fortsätter på bana ' + (save.activeGame.level+1));
    else { show('home'); toast('Framstegen är laddade'); }
  }catch(e){ toast('Koden fungerade inte. Kontrollera att hela koden kom med.'); }
}
function doJump(){
  const el = $('#jumpSel'); if(!el) return;
  // Bara upplåsta banor: att hoppa får aldrig låsa upp något.
  const n = clamp(parseInt(el.value,10) || 1, 1, Math.min(save.unlocked, LEVEL_COUNT));
  persist(); closeModal();
  startLevel(n-1);
  toast('Startar bana ' + n);
}
function openSettings(){
  const maxJump = Math.min(save.unlocked, LEVEL_COUNT);
  let opts = ''; for(let i=1;i<=maxJump;i++) opts += '<option value="' + i + '"' + (i === maxJump ? ' selected' : '') + '>Bana ' + i + '</option>';
  modal('<h2>Inställningar</h2><p>Bubbelviken sparar automatiskt, även mitt i en bana. Vrid telefonen på sidan om du vill spela på bredden.</p><div class="row">' +
    '<button class="btn blue" data-m="sound">Ljud: ' + (save.sound ? 'på' : 'av') + '</button>' +
    (save.sound ? '<button class="btn blue" data-m="music">Musik: ' + (save.music !== false ? 'på' : 'av') + '</button>' : '') +
    (maxJump > 1 ? '<div style="display:flex;gap:8px;align-items:center"><select id="jumpSel" style="flex:1;min-height:44px;font-size:17px;border-radius:12px;border:2px solid #9cc6e0;padding:0 8px;color:#0b3550;background:#fff">' + opts + '</select><button class="btn small" data-m="jump">Hoppa dit</button></div>' : '') +
    '<button class="btn blue" data-m="export">Visa spelkod (spara framsteg)</button>' +
    '<textarea id="importBox" placeholder="Klistra in en spelkod här" style="width:100%;height:60px;font-size:13px;border-radius:12px;border:2px solid #9cc6e0;padding:8px;color:#0b3550"></textarea>' +
    '<button class="btn small blue" data-m="import">Ladda spelkod</button>' +
    '<button class="btn blue" data-m="fileSave">💾 Spara framsteg till fil</button>' +
    '<button class="btn blue" data-m="fileLoad">📂 Läs in framsteg från fil</button>' +
    '<button class="btn gray" data-m="reset">🗑️ Radera allt och börja om</button>' +
    '<button class="btn" data-m="close">Stäng</button></div>' +
    '<div class="game-url">Spelets adress:<br><b>' + GAME_URL.replace('https://','') + '</b><button type="button" class="btn small blue" id="btnShareUrl">' + (navigator.share ? 'Dela' : 'Kopiera') + '</button></div>' +
    '<div class="pwa-info" id="pwaInfo">Version ' + APP_VERSION + '<br><span id="pwaOffline">Offline: kontrollerar…</span></div>' +
    (isStandalone() ? '' : '<div class="row"><button class="btn small blue" data-m="install">📲 Installera på hemskärmen</button></div>'));
  updateOfflineStatus();
  const su = $('#btnShareUrl');
  if(su) su.addEventListener('click', async () => {
    try{ if(navigator.share){ await navigator.share({title: 'Bubbelviken', url: GAME_URL}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
    let ok = false;
    try{ if(navigator.clipboard && navigator.clipboard.writeText){ await navigator.clipboard.writeText(GAME_URL); ok = true; } }catch(e){}
    toast(ok ? 'Adressen är kopierad' : GAME_URL);
  });
}
$$('[data-settings]').forEach(b => b.addEventListener('click', openSettings));
$$('[data-sound]').forEach(b => b.addEventListener('click', () => { setSound(!save.sound); toast(save.sound ? 'Ljudet är på' : 'Ljudet är av'); }));
/* Tillbaka-/navigeringsknappar: reagera direkt på pointerup (iOS kan hoppa över click om fingret glider lite), click bara för tangentbord */
let navLastPointer = 0;
$$('[data-go]').forEach(b => {
  let down = null;
  b.style.touchAction = 'manipulation';
  b.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  b.addEventListener('pointerup', e => {
    if(!down) return;
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null;
    if(moved > 14) return;
    navLastPointer = Date.now();
    show(b.dataset.go);
  });
  b.addEventListener('pointercancel', () => { down = null; });
  b.addEventListener('click', e => { if(e.detail !== 0 && Date.now() - navLastPointer < 900) return; show(b.dataset.go); });
});
$('#btnPlay').addEventListener('click', () => { audio(); startLevel(Math.min(save.unlocked, LEVEL_COUNT)-1); });
$('#btnLevels').addEventListener('click', () => show('levels'));
$('#btnAq').addEventListener('click', () => show('akvarium'));
$('#btnShop').addEventListener('click', () => show('shop'));
$('#btnAqPlay').addEventListener('click', () => startLevel(Math.min(save.unlocked, LEVEL_COUNT)-1));

let toastTimer = null;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.remove('tip'); t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200); }

// Hindra zoomgester och dubbeltryck-zoom på iPhone
const isTextField = el => !!(el && el.closest && el.closest('input,textarea'));
document.addEventListener('gesturestart', e => { if(!isTextField(e.target)) e.preventDefault(); });
document.addEventListener('dblclick', e => { if(!isTextField(e.target)) e.preventDefault(); }); // i textfält ska telefonens egen textmarkering fungera
const blockPan = e => { if(!e.target.closest('.shop-scroll,.shop-list,.lvl-grid,.lvl-map,.lb-me,.modal')) e.preventDefault(); };
document.addEventListener('touchmove', blockPan, {passive:false});
// Medan man skriver släpps alla spärrar, så att telefonens egen textmarkering inte störs.
document.addEventListener('focusin', e => { if(isTextField(e.target)){ document.documentElement.classList.add('typing'); document.removeEventListener('touchmove', blockPan, {passive:false}); } });
function endTyping(){ document.documentElement.classList.remove('typing'); document.addEventListener('touchmove', blockPan, {passive:false}); }
document.addEventListener('focusout', endTyping);
