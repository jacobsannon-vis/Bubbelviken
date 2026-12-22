/* Bubbelviken – Hjälpfunktioner och slumptal. */
'use strict';

/* ---------------- Utils ---------------- */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let rng = Math.random;
const ri = n => Math.floor(rng()*n);

/* ---------------- Vila (v3.5): sparar batteri ----------------
   Efter 20 s utan beröring pausas rörelserna (klassen "idle" på #app) tills spelaren rör skärmen igen. */
const IDLE_MS = 20000;
let lastTouch = Date.now(), idleOn = false;
function setIdle(on){ if(on === idleOn) return; idleOn = on; const a = $('#app'); if(a) a.classList.toggle('idle', on); }
['pointerdown', 'pointermove', 'keydown'].forEach(n => document.addEventListener(n, () => { lastTouch = Date.now(); setIdle(false); }, {capture: true, passive: true}));
setInterval(() => { if(Date.now() - lastTouch > IDLE_MS) setIdle(true); }, 2000);
