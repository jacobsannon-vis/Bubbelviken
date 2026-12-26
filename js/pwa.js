/* Bubbelviken – PWA: offline, installera, uppdateringar och framstegsfil. */
'use strict';

/* ---------------- PWA: offline, installera, uppdateringar, framstegsfil ---------------- */
const APP_VERSION = 'v3.12';
// Spelets adress (GitHub Pages). Visas och kan delas under Inställningar.
const GAME_URL = 'https://jacobsannon-vis.github.io/Bubbelviken/';
const CACHE_NAME = 'bubbelviken-' + APP_VERSION; // måste vara samma som CACHE_NAME i sw.js
let swReg = null;
let deferredInstallPrompt = null;

function isStandalone(){
  try{
    return window.navigator.standalone === true ||
      (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
  }catch(e){ return false; }
}
function isIOS(){
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/* Installera-knapp och guide */
function updateInstallPill(){
  const pill = $('#installPill'); if(!pill) return;
  let dismissed = false;
  try{ dismissed = sessionStorage.getItem('bubbelviken_install_dismissed') === '1'; }catch(e){}
  const visible = !isStandalone() && !dismissed;
  pill.classList.toggle('show', visible);
  // Låter stilmallen ge plats åt knappen så att den inte täcker text (se css, stående läge).
  $('#app').classList.toggle('install-pill', visible);
}
function shareIconSVG(){
  return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="vertical-align:-5px"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="#1e86d8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5v11h14V10h-2" fill="none" stroke="#1e86d8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function openInstallGuide(){
  if(isStandalone()){ toast('Bubbelviken är redan installerad'); return; }
  const ios = isIOS();
  let html = '<h2>Installera Bubbelviken</h2>' +
    '<p>När spelet ligger på hemskärmen kan du spela <b>helt offline</b> i helskärm, och dina framsteg sparas.</p>';
  if(deferredInstallPrompt){
    html += '<div class="row"><button class="btn" id="installNative">Installera nu</button></div>';
  }
  html += '<ol class="inst-steps">' +
    '<li><span class="num">1</span><span><b>Öppna Dela i Safari</b><br>Tryck på Dela-knappen ' + shareIconSVG() + ' om den syns. Annars: tryck på <b>☰</b> (eller <b>•••</b>) i adressfältet och välj <b>Dela</b>.</span></li>' +
    '<li><span class="num">2</span><span><b>Lägg till på hemskärmen</b><br>Välj <b>"Lägg till på hemskärmen"</b> (tryck på <b>Visa mer</b> först om den inte syns) och tryck på <b>Lägg till</b>.</span></li>' +
    '</ol>';
  if(!ios) html += '<p style="font-size:14px">På dator eller Android: öppna webbläsarens meny och välj "Installera app" eller "Lägg till på startskärmen".</p>';
  html += '<p style="font-size:14px">Finns en äldre version på hemskärmen ersätts den när du uppdaterar – framstegen finns kvar.</p>' +
    '<div class="row"><button class="btn blue" data-m="close">Stäng</button></div>';
  modal(html);
  const nb = $('#installNative');
  if(nb) nb.addEventListener('click', async () => {
    const ev = deferredInstallPrompt; if(!ev) return;
    deferredInstallPrompt = null;
    try{ ev.prompt(); await ev.userChoice; }catch(e){}
    closeModal();
  });
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstallPrompt = e; });
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; updateInstallPill(); });
$('#installOpen').addEventListener('click', openInstallGuide);
$('#installDismiss').addEventListener('click', () => {
  try{ sessionStorage.setItem('bubbelviken_install_dismissed', '1'); }catch(e){}
  updateInstallPill();
});
try{ const mq = window.matchMedia('(display-mode: standalone)'); if(mq.addEventListener) mq.addEventListener('change', updateInstallPill); }catch(e){}
updateInstallPill();

/* Nyheter: nyheter.json har det som är nytt i varje version, nyaste först.
   Rutan "Ny version finns" visas av den gamla versionen, så den läser filen ur den nya versionens cache (fungerar även offline).
   Ändra därför inte filens format, eller namnen på cacherna, utan att tänka på versioner som redan ligger på telefonen. */
const NEWS_KEY = 'bubbelviken_news_seen';
const NEWS_BASE = '3.8.4'; // sista versionen utan nyheter
function cmpVersion(a, b){
  const p = v => String(v).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for(let i = 0; i < Math.max(x.length, y.length); i++){ const d = (x[i] || 0) - (y[i] || 0); if(d) return d; }
  return 0;
}
function newsAfter(list, version){
  if(!Array.isArray(list)) return [];
  return list.filter(n => n && n.version && Array.isArray(n.nyheter) && n.nyheter.length && cmpVersion(n.version, version) > 0)
    .sort((a, b) => cmpVersion(b.version, a.version));
}
function newsItemsHTML(news){
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return news.map(n => n.nyheter.map(t => '<li>' + esc(t) + '</li>').join('')).join('');
}
// Hela listan, med en rubrik per dag. Versioner märkta "liten" är med i uppdateringsrutan men inte här.
function newsAllHTML(list){
  const months = ['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
  const days = [];
  newsAfter(list, '0').filter(n => !n.liten).forEach(n => {
    const last = days[days.length - 1];
    if(last && (last.datum === n.datum || !n.datum)) last.news.push(n); else days.push({ datum: n.datum, news: [n] });
  });
  return days.map(d => {
    const p = String(d.datum || '').split('-').map(Number);
    return (p.length === 3 && months[p[1] - 1] ? '<h3 class="news-day">' + p[2] + ' ' + months[p[1] - 1] + ' ' + p[0] + '</h3>' : '') + '<ul class="news-list">' + newsItemsHTML(d.news) + '</ul>';
  }).join('');
}
// Knappen "Allt som är nytt" fäller ut hela listan på plats och tillbaka igen.
function setupNewsToggle(btn, box, news, all){
  const draw = open => {
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Visa mindre ▴' : 'Allt som är nytt ▾';
    box.innerHTML = open ? newsAllHTML(all) : '<ul class="news-list">' + newsItemsHTML(news) + '</ul>';
    box.scrollTop = 0;
    const head = box.parentNode.querySelector('.ub-head');
    if(head) head.hidden = open; // "Nytt i den här versionen" stämmer inte för hela listan
  };
  btn.onclick = () => draw(btn.getAttribute('aria-expanded') !== 'true');
  draw(false);
}
async function openNews(){
  let all = [];
  try{ all = await (await fetch('./nyheter.json')).json(); }catch(e){}
  const html = newsAllHTML(all);
  modal('<h2>Allt som är nytt</h2><div class="news-box">' + (html || '<p>Listan gick inte att läsa just nu.</p>') + '</div><div class="row"><button class="btn news-wide" data-m="close">Stäng</button></div>');
  $('#modal .news-box').scrollTop = 0;
}
$('#btnNews').addEventListener('click', openNews);
async function readWaitingNews(){
  const prefix = 'bubbelviken-';
  const names = (await caches.keys()).filter(k => k.indexOf(prefix) === 0 && cmpVersion(k.slice(prefix.length), APP_VERSION) > 0)
    .sort((a, b) => cmpVersion(b.slice(prefix.length), a.slice(prefix.length)));
  if(!names.length) return [];
  const res = await (await caches.open(names[0])).match('./nyheter.json');
  return res ? res.json() : [];
}
function newsSeen(){ try{ return localStorage.getItem(NEWS_KEY); }catch(e){ return APP_VERSION; } }
function setNewsSeen(v){ try{ localStorage.setItem(NEWS_KEY, v); }catch(e){} }
// iOS kan byta version av sig själv när appen har varit stängd. Då syns aldrig uppdateringsrutan, så nyheterna visas en gång på startsidan i stället.
async function checkNews(){
  const seen = newsSeen();
  if(seen && cmpVersion(seen, APP_VERSION) >= 0) return false;
  const isNew = !seen && save.unlocked <= 1 && !save.plays && !Object.keys(save.stars).length;
  if(isNew){ setNewsSeen(APP_VERSION); return false; }
  let all = [], news = [];
  try{ const res = await fetch('./nyheter.json'); if(!res.ok) return false; all = await res.json(); news = newsAfter(all, seen || NEWS_BASE); }catch(e){ return false; }
  if(current !== 'home' || $('#modalBg').classList.contains('show')) return false;
  setNewsSeen(APP_VERSION);
  if(!news.length) return false;
  modal('<h2>Nyheter</h2><div class="news-box" id="newsBox"></div><button type="button" class="news-more" id="newsMore"></button><div class="row"><button class="btn" data-m="close" id="newsOk">Okej</button><button class="btn blue" data-m="feedback">💡 Tyck till om spelet</button></div>');
  setupNewsToggle($('#newsMore'), $('#newsBox'), news, all);
  $('#newsOk').addEventListener('click', () => setTimeout(() => homePopups(true), 300));
  return true;
}
// Tips om liggande läge: en gång per telefon, bara för den som aldrig har vridit den. Egen nyckel, eftersom det hör till telefonen och inte till framstegen.
const ROTATE_KEY = 'bubbelviken_rotate_tip';
const ROTATE_TIP_PLAYS = 3; // så många banor ska man ha spelat först
const landscapeMq = window.matchMedia('(orientation: landscape)');
function rotateTipSeen(){ try{ return !!localStorage.getItem(ROTATE_KEY); }catch(e){ return true; } }
function setRotateTipSeen(){ try{ localStorage.setItem(ROTATE_KEY, '1'); }catch(e){} }
function noteLandscape(){
  // Tangentbordet kan göra fönstret bredare än högt utan att telefonen har vridits.
  if(landscapeMq.matches && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) setRotateTipSeen();
}
noteLandscape();
if(landscapeMq.addEventListener) landscapeMq.addEventListener('change', noteLandscape);
function checkRotateTip(){
  if(current !== 'home' || $('#modalBg').classList.contains('show') || rotateTipSeen()) return false;
  if(landscapeMq.matches || !window.matchMedia('(pointer: coarse)').matches || (save.plays || 0) < ROTATE_TIP_PLAYS) return false;
  setRotateTipSeen();
  modal('<div class="rot-pic" aria-hidden="true"><div class="rot-phone">' + $('.logo-fish').outerHTML + '</div></div><h2>Vrid på telefonen!</h2>' +
    '<p>Bubbelviken går att spela på bredden också, och akvariet blir extra brett.</p>' +
    '<p class="rot-note">Händer inget? Stäng av rotationslåset i telefonens Kontrollcenter.</p>' +
    '<div class="row"><button class="btn" data-m="close">Uppfattat!</button></div>');
  return true;
}
// Rutor som får dyka upp på startsidan, en i taget: först nyheter, sedan dagens gåva, tipset om liggande läge och sist en inbjudan att tycka till.
async function homePopups(afterNews){
  if(current !== 'home') return;
  if(await checkNews()) return;
  if(current === 'home') checkDailyGift();
  if(afterNews !== true && checkRotateTip()) return; // inte direkt efter nyheterna, så att det inte blir för många rutor
  fbInvite(); // gör inget om gåvan redan visas
}

/* Uppdateringar */
let updateShownFor = null;
let updateNewsVersion = null; // nyaste versionen vars nyheter visas i uppdateringsrutan
async function showUpdateBar(worker){
  if(worker && updateShownFor === worker) return;
  const mine = updateShownFor = worker || true;
  let all = [], news = [];
  try{ all = await Promise.race([readWaitingNews(), new Promise(res => setTimeout(res, 1500))]); news = newsAfter(all, APP_VERSION); }catch(e){}
  if(updateShownFor !== mine) return; // en ännu nyare version hann komma
  updateNewsVersion = news.length ? news[0].version : null;
  if(news.length) setupNewsToggle($('#updateNewsMore'), $('#updateNews'), news, all);
  $('#updateNewsBox').hidden = !news.length;
  $('#updateBar').classList.add('show');
}
function hideUpdateBar(){ $('#updateBar').classList.remove('show'); }
let refreshing = false;
let updateRequested = false;
function watchInstalling(worker){
  if(!worker) return;
  worker.addEventListener('statechange', () => {
    if(worker.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(worker);
  });
}
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if(!updateRequested || refreshing) return;
    refreshing = true;
    try{ saveNow(); }catch(e){}
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
      swReg = reg;
      if(reg.waiting && navigator.serviceWorker.controller) showUpdateBar(reg.waiting);
      reg.addEventListener('updatefound', () => watchInstalling(reg.installing));
      reg.update().catch(() => {});
      updateOfflineStatus();
    }).catch(() => {});
  });
  window.addEventListener('pageshow', () => { if(swReg) swReg.update().then(() => { if(swReg.waiting && navigator.serviceWorker.controller) showUpdateBar(swReg.waiting); }).catch(() => {}); });
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState !== 'visible' || !swReg) return;
    swReg.update().then(() => { if(swReg.waiting && navigator.serviceWorker.controller) showUpdateBar(swReg.waiting); }).catch(() => {});
  });
}
$('#updateNow').addEventListener('click', () => {
  if(updateNewsVersion) setNewsSeen(updateNewsVersion);
  try{ saveNow(); }catch(e){}
  const w = (swReg && swReg.waiting) || (updateShownFor && updateShownFor.postMessage ? updateShownFor : null);
  if(w){ updateRequested = true; w.postMessage({ type: 'SKIP_WAITING' }); }
  else window.location.reload();
});
$('#updateLater').addEventListener('click', hideUpdateBar);

function updateOfflineStatus(){
  const el = $('#pwaOffline'); if(!el) return;
  if(!('serviceWorker' in navigator) || !('caches' in window)){ el.textContent = 'Offline: stöds inte i den här webbläsaren'; return; }
  caches.has(CACHE_NAME).then(async has => {
    let ready = false;
    if(has){ const c = await caches.open(CACHE_NAME); ready = !!((await c.match('./index.html')) || (await c.match('./'))); }
    const controlled = !!navigator.serviceWorker.controller;
    el.textContent = ready && controlled ? 'Offline: redo – spelet fungerar utan internet' : (ready ? 'Offline: sparat, aktiveras vid nästa start' : 'Offline: förbereds…');
  }).catch(() => { el.textContent = 'Offline: okänd status'; });
}

/* Framstegsfil (.json) */
const FILE_SCHEMA = 'bubbelviken-framsteg';
function dateStamp(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function exportProgressFile(){
  try{
    saveNow();
    const data = {
      schema: FILE_SCHEMA,
      schemaVersion: 1,
      appVersion: APP_VERSION,
      exportedAt: new Date().toISOString(),
      save: JSON.parse(JSON.stringify(save)),
      activeGame: save.activeGame || null
    };
    const json = JSON.stringify(data, null, 2);
    const name = 'bubbelviken-framsteg-' + dateStamp() + '.json';
    const blob = new Blob([json], { type: 'application/json' });
    const file = (typeof File === 'function') ? new File([blob], name, { type: 'application/json' }) : null;
    if(file && isIOS() && navigator.canShare && navigator.share){
      try{
        if(navigator.canShare({ files: [file] })){
          navigator.share({ files: [file], title: 'Bubbelviken framsteg' }).then(() => toast('Framstegsfilen är sparad'), err => { if(!err || err.name !== 'AbortError') downloadBlob(blob, name); });
          return;
        }
      }catch(e){}
    }
    downloadBlob(blob, name);
  }catch(e){ toast('Kunde inte skapa framstegsfilen'); }
}
function downloadBlob(blob, name){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
  toast('Framstegsfilen ' + name + ' är sparad');
}
function parseProgressFile(text){
  let o;
  try{ o = JSON.parse(String(text || '').replace(/^\uFEFF/, '')); }
  catch(e){
    // kanske en spelkod i filen
    try{ o = decodeSave(text); }catch(x){ throw new Error('ogiltig json'); }
  }
  if(!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('fel format');
  let s = o;
  if(o.schema === FILE_SCHEMA || (o.save && typeof o.save === 'object')){
    if(!o.save || typeof o.save !== 'object') throw new Error('saknar sparning');
    s = Object.assign({}, o.save);
    if(o.activeGame !== undefined && (s.activeGame === undefined || s.activeGame === null)) s.activeGame = o.activeGame;
  }
  const looksLikeSave = ['coins','unlocked','stars','fish','deco','activeGame'].some(k => k in s);
  if(!looksLikeSave) throw new Error('inte en Bubbelviken-fil');
  return s;
}
function idbPutAwait(json){
  return new Promise(res => {
    try{
      if(!idb) return res(false);
      const tx = idb.transaction('kv','readwrite');
      tx.objectStore('kv').put(json, KEY);
      tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false);
    }catch(e){ res(false); }
  });
}
async function importProgressText(text){
  const s = parseProgressFile(text);
  save = normalizeSave(s);
  save.savedAt = Date.now();
  const json = JSON.stringify(save);
  try{ localStorage.setItem(KEY, json); }catch(e){}
  try{ window.name = WN_PREFIX + json; }catch(e){}
  if(!idb){ try{ idb = await idbOpen(); }catch(e){} }
  await idbPutAwait(json);
  G = null;
  try{ swimmers.length = 0; syncSwimmers(); }catch(e){}
  updateCoins(); syncSound();
  closeModal();
  if(save.activeGame && validActive(save.activeGame)){
    const lv = save.activeGame.level + 1;
    if(resumeGame(save.activeGame)){ toast('Framstegen från filen är inlästa. Fortsätter på bana ' + lv); return; }
  }
  save.activeGame = null;
  show('home');
  toast('Framstegen från filen är inlästa');
}
$('#progressFile').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if(!f) return;
  try{
    const text = await f.text();
    let s;
    try{ s = parseProgressFile(text); }catch(err){ toast('Filen kunde inte läsas. Välj en framstegsfil från Bubbelviken.'); return; }
    const coins = Math.max(0, Math.floor(+s.coins || 0));
    modal('<h2>Läs in framsteg?</h2><p>Filen innehåller <b>' + coins + ' mynt</b> och högsta upplåsta bana är <b>' + clamp(Math.floor(+s.unlocked || 1), 1, LEVEL_COUNT) + '</b>.</p><p>Nuvarande framsteg ersätts.</p>' +
      '<div class="row"><button class="btn" id="fileImportOk">Ja, läs in</button><button class="btn gray" data-m="close">Avbryt</button></div>');
    $('#fileImportOk').addEventListener('click', () => { importProgressText(text).catch(() => toast('Filen kunde inte läsas in')); });
  }catch(err){ toast('Filen kunde inte läsas. Välj en framstegsfil från Bubbelviken.'); }
  finally{ e.target.value = ''; }
});
