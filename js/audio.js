/* Bubbelviken – Ljudeffekter (skapas i koden med WebAudio). */
'use strict';

/* ---------------- Ljud (skapas i koden) ---------------- */
let actx = null;
function audio(){ try{ if(!actx){ const AC = window.AudioContext||window.webkitAudioContext; if(AC) actx = new AC(); } if(actx && actx.state==='suspended'){ const p = actx.resume(); if(p && p.catch) p.catch(()=>{}); } }catch(e){ actx = null; } return actx; }
function tone(freq, dur, type='sine', vol=0.15, delay=0, slide=0){
  if(!save.sound) return; const a = audio(); if(!a) return;
  try{
  const t = a.currentTime + delay; const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq+slide), t+dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.01); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+dur+0.02);
  }catch(e){}
}
const sfx = {
  swap(){ tone(420,.08,'triangle',.08); },
  bad(){ tone(180,.15,'sawtooth',.06,0,-60); },
  match(n){ const base = 520 + Math.min(n,6)*60; tone(base,.12,'sine',.14); tone(base*1.5,.14,'sine',.08,.05); },
  special(){ tone(300,.25,'square',.06,0,500); },
  win(){ [523,659,784,1046].forEach((f,i)=>tone(f,.22,'triangle',.14,i*.12)); },
  lose(){ [400,350,300].forEach((f,i)=>tone(f,.25,'sine',.12,i*.16)); },
  buy(){ tone(880,.1,'sine',.12); tone(1320,.16,'sine',.1,.08); },
  stone(){ tone(150,.12,'triangle',.12,0,-40); tone(90,.1,'square',.04,.02); },
  combo(){ [440,660,880,1320].forEach((f,i)=>tone(f,.16,'square',.05,i*.05)); },
  fest(){ tone(990,.08,'triangle',.08); tone(1480,.1,'sine',.06,.04); },
  blub(){ tone(700,.12,'sine',.08,0,500); },
};
