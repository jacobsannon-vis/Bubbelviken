/* Bubbelviken – Sparning: localStorage, window.name och IndexedDB-spegel. */
'use strict';

/* ---------------- Sparning ---------------- */
const KEY = 'bubbelviken_save_v1';
const defaults = () => ({ coins: 60, unlocked: 1, stars: {}, fish: {solfenan: 1}, deco: {}, tanks: {}, sound: true, plays: 0, activeGame: null, savedAt: 0 });
// Sparning med flera reservlager: localStorage, window.name och IndexedDB (spegel).
const WN_PREFIX = 'bubbelviken:';
function normalizeSave(o){
  const d = defaults();
  if(o && typeof o === 'object'){
    Object.assign(d, o);
    d.fish = Object.assign({}, o.fish||{}); d.deco = Object.assign({}, o.deco||{}); d.stars = Object.assign({}, o.stars||{});
  }
  if(!d.fish.solfenan) d.fish.solfenan = 1;
  // v3.16: flera akvarier. Det första ligger kvar direkt i save (fish, deco, stash, decoPos), de andra i save.tanks.
  // En äldre sparning har bara det första, så visa det och inte ett tomt akvarium med det tema man hade valt.
  if(!d.tanks || typeof d.tanks !== 'object' || Array.isArray(d.tanks)) d.tanks = {};
  if(o && typeof o === 'object' && !o.tanks) d.aqTheme = 'vik';
  d.coins = Math.max(0, Math.floor(+d.coins || 0));
  d.unlocked = clamp(Math.floor(+d.unlocked || 1), 1, 1000); // samma som LEVEL_COUNT i levels.js (den filen laddas senare)
  return d;
}
function readRaw(){
  const cands = [];
  try{ const raw = localStorage.getItem(KEY); if(raw) cands.push(JSON.parse(raw)); }catch(e){}
  try{ if(typeof window.name === 'string' && window.name.indexOf(WN_PREFIX) === 0) cands.push(JSON.parse(window.name.slice(WN_PREFIX.length))); }catch(e){}
  // välj det senast sparade
  cands.sort((a,b) => (b && b.savedAt || 0) - (a && a.savedAt || 0));
  return cands[0] || null;
}
let save = load();
function load(){ return normalizeSave(readRaw()); }
let idb = null;
function idbOpen(){
  return new Promise(res => {
    try{
      if(!window.indexedDB) return res(null);
      const rq = indexedDB.open('bubbelviken', 1);
      rq.onupgradeneeded = () => { try{ rq.result.createObjectStore('kv'); }catch(e){} };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => res(null);
      rq.onblocked = () => res(null);
      setTimeout(() => res(null), 2500);
    }catch(e){ res(null); }
  });
}
function idbPut(val){
  try{ if(!idb) return; const tx = idb.transaction('kv','readwrite'); tx.objectStore('kv').put(val, KEY); }catch(e){}
}
function idbGet(){
  return new Promise(res => {
    try{ if(!idb) return res(null); const rq = idb.transaction('kv','readonly').objectStore('kv').get(KEY); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); }catch(e){ res(null); }
  });
}
function persist(){
  try{ save.savedAt = Date.now(); }catch(e){}
  let json = '';
  try{ json = JSON.stringify(save); }catch(e){ return; }
  try{ localStorage.setItem(KEY, json); }catch(e){}
  try{ window.name = WN_PREFIX + json; }catch(e){}
  idbPut(json);
}
function updateCoins(){ $$('[data-coins]').forEach(e => e.textContent = save.coins); }
