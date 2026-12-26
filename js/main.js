/* Bubbelviken – Felhantering, livscykel och uppstart. */
'use strict';

/* ---------------- Felhantering & livscykel ---------------- */
let errCount = 0;
function logError(err){
  errCount++;
  try{ console.warn('Bubbelviken återhämtade sig från ett fel:', err && (err.message || err)); }catch(e){}
  try{ if(G) G.busy = false; }catch(e){}
  try{ saveActiveGame(); persist(); }catch(e){}
}
window.addEventListener('error', e => { logError(e.error || e.message); });
window.addEventListener('unhandledrejection', e => { logError(e.reason); try{ e.preventDefault(); }catch(x){} });
function saveNow(){ try{ if(G && !G.over && !G.busy) saveActiveGame(); else persist(); }catch(e){} }
window.addEventListener('pagehide', saveNow);
window.addEventListener('beforeunload', saveNow);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') saveNow(); else if(current === 'akvarium'){ stopAq(); startAq(); } });
// Säkerhetsnät: om spelet ser ut att ha fastnat i "upptaget" i över 8 s, släpp det.
setInterval(() => { try{ if(G && G.busy && Date.now() - G.lastAction > 8000){ G.busy = false; repairBoard(); renderHUD(); } }catch(e){} }, 2000);

updateCoins(); syncSound();
function boot(){
  if(save.activeGame && validActive(save.activeGame)){
    const lv = save.activeGame.level + 1;
    if(resumeGame(save.activeGame)){ if(!G.out && !G.busy) setTimeout(() => toast('Fortsätter på bana ' + lv), 200); return; }
  }
  renderHome();
  // homePopups ligger i pwa.js, som laddas senare: vänta tills allt är inläst, även på en långsam uppkoppling.
  window.addEventListener('load', () => setTimeout(() => homePopups(), 700));
}
boot();
// IndexedDB-spegeln: om den har nyare data (t.ex. om localStorage tömts) används den.
idbOpen().then(async db => {
  idb = db; if(!db) return;
  const raw = await idbGet();
  let o = null; try{ o = raw ? JSON.parse(raw) : null; }catch(e){}
  if(o && (o.savedAt||0) > (save.savedAt||0)){
    save = normalizeSave(o);
    try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){}
    updateCoins(); syncSound();
    if(current === 'home' && save.activeGame && validActive(save.activeGame)){ const lv = save.activeGame.level+1; if(resumeGame(save.activeGame) && !G.busy) toast('Fortsätter på bana ' + lv); }
    else if(current === 'home') renderHome();
  } else persist();
}).catch(()=>{});
