/* Bubbelviken – Levande bakgrund på spelskärmen (v3.3): dina egna fiskar simmar bakom brädet och jublar vid stora smällar. */
'use strict';

const gbCv = document.createElement('canvas');
gbCv.id = 'gameBg'; gbCv.setAttribute('aria-hidden', 'true');
$('#game').insertBefore(gbCv, $('#game').firstChild);
const gbc = gbCv.getContext('2d');
let gbW = 0, gbH = 0, gbDpr = 1, gbRun = false, gbLast = 0, gbT = 0, gbCheer = 0;
const gbFish = [], gbBubs = [];
function gbResize(){
  const r = gbCv.getBoundingClientRect();
  gbDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  gbW = r.width; gbH = r.height;
  gbCv.width = Math.round(gbW * gbDpr); gbCv.height = Math.round(gbH * gbDpr);
  gbc.setTransform(gbDpr, 0, 0, gbDpr, 0, 0);
}
function gbPickFish(){
  gbFish.length = 0;
  const owned = FISH.filter(f => f.shape !== 'crab' && ownedOf('fish', f) > stashedOf('fish', f)); // krabban går på botten och hör inte hemma här
  const list = owned.length ? owned : [FISH[0]];
  // de dyraste först, högst fem
  list.sort((a, b) => b.price - a.price).slice(0, 5).forEach((def, i) => {
    const dir = Math.random() < 0.5 ? 1 : -1;
    gbFish.push({def, dir, x: Math.random() * gbW, y: gbH * (0.12 + 0.76 * Math.random()), sp: 18 + Math.random()*16, ph: Math.random()*6, size: 0.55 + Math.random()*0.35, flip: 0, jump: 0});
  });
}
function gameBgStart(){
  if(gbRun) return;
  gbResize(); gbPickFish();
  gbRun = true; gbLast = performance.now(); gbRaf = requestAnimationFrame(gbFrame);
}
let gbRaf = 0;
function gameBgStop(){ gbRun = false; cancelAnimationFrame(gbRaf); }
// Fiskarna jublar: snabbare sim, ett skutt och bubblor
function gameBgCheer(strength){
  gbCheer = Math.max(gbCheer, 1.2 + (strength || 1) * 0.4);
  gbFish.forEach((f, i) => { f.jump = 1; f.jumpDelay = i * 0.08; });
  for(let i=0;i<(fxCalm ? 3 : 18);i++) gbBubs.push({x: Math.random()*gbW, y: gbH + 10, r: 2 + Math.random()*6, v: 60 + Math.random()*90, w: Math.random()*6});
  try{ sfx.cheer(); }catch(e){}
}
const GB_STEP = 1000 / 20; // 20 bilder/s räcker när det är lugnt, oavsett skärmens frekvens
function gbFrame(ts){
  if(!gbRun) return;
  gbRaf = requestAnimationFrame(gbFrame);
  if(idleOn && !gbCheer) return;
  if(ts - gbLast < (gbCheer ? 1000 / 60 : GB_STEP) - 4) return;
  const dt = Math.min(0.06, (ts - gbLast) / 1000 || 0.016); gbLast = ts; gbT += dt;
  if(gbCv.width !== Math.round(gbW*gbDpr) || !gbW) gbResize();
  gbc.clearRect(0, 0, gbW, gbH);
  if(gbCheer > 0) gbCheer = Math.max(0, gbCheer - dt);
  const boost = 1 + gbCheer * 2.2;
  // bubblor
  if(Math.random() < dt * 1.6) gbBubs.push({x: Math.random()*gbW, y: gbH + 10, r: 2 + Math.random()*4, v: 30 + Math.random()*40, w: Math.random()*6});
  for(let i=gbBubs.length-1;i>=0;i--){
    const b = gbBubs[i]; b.y -= b.v*dt; b.x += Math.sin(gbT*2 + b.w)*10*dt;
    if(b.y < -10){ gbBubs.splice(i,1); continue; }
    gbc.strokeStyle = 'rgba(230,250,255,.45)'; gbc.lineWidth = 1.3; gbc.beginPath(); gbc.arc(b.x, b.y, b.r, 0, Math.PI*2); gbc.stroke();
  }
  // fiskar
  gbFish.forEach(f => {
    f.x += f.dir * f.sp * boost * dt;
    if(f.x > gbW + 70){ f.dir = -1; f.y = gbH * (0.12 + 0.76*Math.random()); }
    else if(f.x < -70){ f.dir = 1; f.y = gbH * (0.12 + 0.76*Math.random()); }
    let jy = 0, tilt = Math.sin(gbT*1.3 + f.ph) * 0.06;
    if(f.jump > 0){
      if(f.jumpDelay > 0) f.jumpDelay -= dt;
      else { f.jump = Math.max(0, f.jump - dt*1.4); const k = 1 - f.jump; jy = -Math.sin(k*Math.PI) * 60; tilt = -Math.cos(k*Math.PI) * 0.6; }
    }
    f.ph += dt * (isCritter(f.def) ? 1.6 + boost : 3 + boost*2);
    if(isCritter(f.def) && !(f.jump > 0)) tilt = f.dir * 0.2;
    drawFish(gbc, f.def, f.x, f.y + Math.sin(gbT*0.9 + f.ph*0.2)*8 + jy, f.dir, f.ph, f.size, 0.6, tilt);
  });
}
window.addEventListener('resize', () => { if(gbRun) gbResize(); });
