/* Bubbelviken – Akvariet: fiskar, dekorationer och canvas-ritning. */
'use strict';

/* ---------------- Akvarium ---------------- */
const FISH = [
  {id:'solfenan', name:'Solfenan', price:0, desc:'Den glada startfisken.', body:'#ffb347', belly:'#ffd79a', fin:'#ff8a1f', shape:'round'},
  {id:'blavinge', name:'Blåvinge', price:80, desc:'Snabbsimmare med blå fenor.', body:'#3d8bff', belly:'#a9ccff', fin:'#1f5fd1', shape:'slim'},
  {id:'rosenkorall', name:'Rosenkorallen', price:120, desc:'Rosa och nyfiken.', body:'#ff7fb0', belly:'#ffc6dc', fin:'#e04c88', shape:'round'},
  {id:'randis', name:'Randis', price:160, desc:'Gul med lila ränder.', body:'#ffd93b', belly:'#fff1a8', fin:'#f0b400', shape:'slim', stripes:'#8d4bd6'},
  {id:'smaragden', name:'Smaragden', price:220, desc:'Glittrar som en ädelsten.', body:'#2fc28a', belly:'#a5f0cf', fin:'#1b8a60', shape:'round', spots:'#d6fff0'},
  {id:'nattpärlan', name:'Nattpärlan', price:300, desc:'Mörkblå med lysande prickar.', body:'#2b3a78', belly:'#5566b0', fin:'#1a2452', shape:'slim', spots:'#8ff7ff'},
  {id:'kungafenan', name:'Kungafenan', price:420, desc:'Stor, lila och ståtlig.', body:'#9b59d0', belly:'#d7b4f2', fin:'#f2c230', shape:'big', crown:true},
  {id:'mango', name:'Mango', price:520, desc:'Orange med långa slöjfenor.', body:'#ff8c42', belly:'#ffd0a8', fin:'#ff5e3a', shape:'fancy'},
  {id:'tigerfenan', name:'Tigerfenan', price:600, desc:'Snabb och randig som en tiger.', body:'#ff9a3c', belly:'#ffe0b8', fin:'#e0661a', shape:'slim', stripes:'#3a2a1a'},
  {id:'parlemor', name:'Pärlemor', price:680, desc:'Skimrar i rosa och vitt.', body:'#f4e8ff', belly:'#ffffff', fin:'#ff9fd0', shape:'fancy', spots:'#ffc6e6'},
  {id:'glodlyktan', name:'Glödlyktan', price:760, desc:'Lyser upp i mörkt vatten.', body:'#1b2a5e', belly:'#33468f', fin:'#0f1a40', shape:'round', spots:'#ffe97a', glow:'#ffe97a'},
  {id:'manfisken', name:'Månfisken', price:900, desc:'Stor, silvrig och lugn.', body:'#c9d6e8', belly:'#f2f6ff', fin:'#8fa6c8', shape:'big', stripes:'#aab8d0'},
  // Nya djur läggs sist. Byt aldrig id på något som har släppts, för sparningarna pekar på det.
  {id:'knipsan', name:'Knipsan', price:240, desc:'En krabba som kilar på sanden och vinkar.', body:'#f0604a', belly:'#ffc2a0', fin:'#b83a2c', shape:'crab'},
  {id:'klockmanet', name:'Klockmaneten', price:340, desc:'Pulserar sakta genom vattnet.', body:'#b9a4ff', belly:'#efe6ff', fin:'#7ff0e0', shape:'jelly'},
  {id:'blackis', name:'Bläckis', price:640, desc:'Liten bläckfisk med åtta krulliga armar.', body:'#ff8f6b', belly:'#ffd9c2', fin:'#8d4bd6', shape:'octo'},
];
const DECO = [
  {id:'tang', name:'Sjötång', price:40, desc:'Vajar mjukt i vattnet.'},
  {id:'snäcka', name:'Snäckskal', price:60, desc:'Ett rosa snäckskal.'},
  {id:'sten', name:'Mossiga stenar', price:70, desc:'Tre stenar med mossa.'},
  {id:'korall', name:'Korallbuske', price:110, desc:'Röd korall att gömma sig i.'},
  {id:'anemon', name:'Havsanemon', price:140, desc:'Lila anemon som viftar.'},
  {id:'kista', name:'Skattkista', price:200, desc:'Öppnas ibland och släpper bubblor.'},
  {id:'slott', name:'Bubbelslott', price:320, desc:'Ett litet slott med torn.'},
  {id:'vrak', name:'Miniatyrvrak', price:450, desc:'Ett sjunket skepp med hål.'},
  {id:'jattemussla', name:'Jättemussla', price:380, desc:'Öppnas och visar en lysande pärla.'},
  {id:'vulkan', name:'Bubbelvulkan', price:420, desc:'Puffar ut bubblor då och då.'},
  {id:'stjarnsten', name:'Stjärnklippan', price:300, desc:'En klippa där sjöstjärnor vilar.'},
  {id:'fyr', name:'Undervattensfyr', price:560, desc:'En liten fyr med roterande ljus.'},
  {id:'dykartrio', name:'Dykartrion', price:650, desc:'Tre dykare som dansar på botten.', max:1, half:50},
  // Ett fullt akvarium ger cirka 5450 akvariepoäng, och alla akvarier läggs ihop. Topplistans regler tillåter högst 100000 (firestore.rules).
  {id:'algras', name:'Ålgräs', price:50, desc:'Kort gräs som vajar i en tät tuva.'},
  {id:'hjarnkorall', name:'Hjärnkorall', price:90, desc:'Rund korall med slingrande fåror.'},
  {id:'kelp', name:'Jättekelp', price:150, desc:'Högt sjögräs med små luftblåsor.', tall:155},
  {id:'solfjader', name:'Solfjäderskorall', price:180, desc:'Lila korall som breder ut sig som en fjäder.'},
];
const MAX_PER_KIND = 3;
function maxOf(it){ return it.max || MAX_PER_KIND; } // vissa saker finns bara i ett exemplar

// v3.16: varje tema är ett eget akvarium med egna fiskar och dekorationer. Ett nytt öppnas för varje kapitel man når.
const THEMES = [
  {id:'vik', name:'Grunda viken', ch:0, water:['#72e4ff','#38bde9','#1584c4','#0b5490','#073968'], sil:'rgba(7,58,98,0.38)', weed:'rgba(12,92,126,0.34)', sandBack:['#d8ba7c','#b5904e'], sand:['#f5dfa9','#e4c786','#c69f59'], extra:null},
  {id:'tang', name:'Tångskogen', ch:1, water:['#9af2dc','#4fd0b0','#1d9a8c','#0d6466','#06404a'], sil:'rgba(6,70,60,0.42)', weed:'rgba(20,110,70,0.5)', sandBack:['#cdb47a','#a48a4c'], sand:['#eed9a0','#d9bd7c','#b8954f'], extra:'kelp'},
  {id:'rev', name:'Korallrevet', ch:2, water:['#9af6ff','#55d6f0','#2f98d6','#3d58b0','#2c2a72'], sil:'rgba(60,40,120,0.35)', weed:'rgba(255,120,170,0.35)', sandBack:['#e8c79a','#c49a6a'], sand:['#fbe6c2','#efcfa0','#d2a874'], extra:'coral'},
  {id:'skepp', name:'Sjunkna skeppet', ch:3, water:['#66cbd8','#2e92aa','#16627f','#0c3d5b','#061f36'], sil:'rgba(3,25,45,0.5)', weed:'rgba(20,80,90,0.45)', sandBack:['#b8a27a','#8f7a52'], sand:['#d9c49a','#c2a878','#9f8558'], extra:'wreck'},
  {id:'grotta', name:'Pärlgrottan', ch:4, water:['#7d8cf0','#4a55c0','#2a3088','#171b58','#0a0b2a'], sil:'rgba(10,8,40,0.55)', weed:'rgba(90,70,180,0.45)', sandBack:['#a89cc8','#7c6fa4'], sand:['#d6cdea','#bcb0da','#9486bf'], extra:'glow'},
];
function themeUnlocked(T){ return (save.unlocked || 1) > T.ch * CHAPTER; }
function curTheme(){ return THEMES.find(T => T.id === save.aqTheme && themeUnlocked(T)) || THEMES[0]; }
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
// Akvariets innehåll: {fish, deco, stash, decoPos, star}. Det första är save självt, så att äldre sparningar fungerar som de är.
function tankOf(T){
  if(T === THEMES[0]) return save;
  if(!isObj(save.tanks)) save.tanks = {};
  let k = save.tanks[T.id];
  if(!isObj(k)) k = save.tanks[T.id] = {};
  if(!isObj(k.fish)) k.fish = {};
  if(!isObj(k.deco)) k.deco = {};
  if(!k.fish.solfenan) k.fish.solfenan = 1; // en Solfena flyttar in gratis
  return k;
}
function curTank(){ return tankOf(curTheme()); }
function openTanks(){ return THEMES.filter(themeUnlocked).map(tankOf); }
// Målet: antal olika sorter som ger första, andra och tredje stjärnan. Tre stjärnor = klart.
const TANK_GOALS = [10, 18, 25];
function tankKinds(k){
  return FISH.filter(f => k.fish[f.id] > 0).length + DECO.filter(d => k.deco[d.id] > 0).length;
}
// En stjärna försvinner aldrig, även om målen skulle ändras.
function tankStars(k){ const n = tankKinds(k); return Math.max(clamp(Math.floor(+k.star || 0), 0, 3), TANK_GOALS.filter(g => n >= g).length); }
function drawThemeBack(T, st, t){
  if(!T.extra) return;
  ctx.save();
  if(T.extra === 'kelp'){
    const n = Math.max(5, Math.round(aqW / 80));
    for(let i=0;i<n;i++){
      const bx = aqW * ((i + 0.2 + (i*37 % 10)/25) / n), h = aqH * (0.45 + (i*13 % 7)/20);
      ctx.strokeStyle = i % 2 ? 'rgba(10,90,60,.45)' : 'rgba(8,70,50,.5)'; ctx.lineWidth = 10 + (i%3)*3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, st + 8);
      for(let k=1;k<=10;k++){ ctx.lineTo(bx + Math.sin(t*0.6 + k*0.55 + i)*(6 + k*1.6), st + 8 - h*k/10); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(20,110,70,.4)';
      for(let k=2;k<=9;k+=2){ const ly = st + 8 - h*k/10, lx = bx + Math.sin(t*0.6 + k*0.55 + i)*(6 + k*1.6); ctx.beginPath(); ctx.ellipse(lx + 10, ly, 12, 4, 0.5 + Math.sin(t+k)*0.2, 0, Math.PI*2); ctx.fill(); }
    }
  } else if(T.extra === 'coral'){
    const cols = ['rgba(255,120,170,.38)','rgba(255,170,90,.35)','rgba(190,120,255,.35)'];
    const n = Math.max(4, Math.round(aqW / 95));
    for(let i=0;i<n;i++){
      const bx = aqW * ((i + 0.5) / n) + Math.sin(i*3)*20, sc = 0.9 + (i%3)*0.35;
      ctx.strokeStyle = cols[i % 3]; ctx.lineCap = 'round';
      const br = (x0, y0, a, len, w, d) => { const x1 = x0 + Math.cos(a)*len, y1 = y0 + Math.sin(a)*len; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); if(d>0){ br(x1,y1,a-0.45,len*0.72,w*0.72,d-1); br(x1,y1,a+0.5,len*0.7,w*0.72,d-1); } };
      br(bx, st + 6, -Math.PI/2 + Math.sin(t*0.3+i)*0.05, 46*sc, 16*sc, 3);
      ctx.fillStyle = cols[(i+1) % 3]; ctx.beginPath(); ctx.ellipse(bx + 40*sc, st, 34*sc, 22*sc, 0, Math.PI, 0); ctx.fill();
    }
  } else if(T.extra === 'wreck'){
    const bx = aqW*0.68, by = st + 4, sc = clamp(aqW/390, 0.8, 1.4);
    ctx.fillStyle = 'rgba(4,28,48,.55)';
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.12); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.moveTo(-130,-40); ctx.lineTo(120,-56); ctx.lineTo(96,-6); ctx.quadraticCurveTo(0,14,-110,-6); ctx.closePath(); ctx.fill();
    ctx.fillRect(-60,-200,8,160); ctx.fillRect(30,-170,7,124);
    ctx.beginPath(); ctx.moveTo(-52,-190); ctx.lineTo(-52,-110); ctx.lineTo(10,-126); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if(T.extra === 'glow'){
    ctx.fillStyle = 'rgba(30,20,80,.55)';
    [[0.12,90],[0.3,140],[0.78,170],[0.92,110]].forEach(([fx, h]) => { const bx = aqW*fx; ctx.beginPath(); ctx.moveTo(bx-28, st+8); ctx.lineTo(bx-8, st-h); ctx.lineTo(bx+6, st-h*0.7); ctx.lineTo(bx+26, st+8); ctx.closePath(); ctx.fill(); });
    for(let i=0;i<26;i++){
      const px = (i*97 % 100)/100 * aqW + Math.sin(t*0.4 + i)*14, py = aqH*0.15 + ((i*53) % 70)/100 * (st - aqH*0.15) + Math.cos(t*0.5 + i*2)*10;
      const a = 0.35 + 0.35*Math.sin(t*1.6 + i*1.7);
      const gg = ctx.createRadialGradient(px, py, 0, px, py, 9); gg.addColorStop(0, 'rgba(180,255,240,' + a.toFixed(2) + ')'); gg.addColorStop(1, 'rgba(180,255,240,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI*2); ctx.fill();
    }
  }
  ctx.restore();
}

const aq = $('#aqCanvas');
const aqCtx = aq.getContext('2d');
let ctx = aqCtx; // pekar tillfälligt på ett lager när bakgrunden ritas
let aqW = 0, aqH = 0, dpr = 1;
const swimmers = []; // levande fiskar
const bits = []; // fiskmat
const bubbles = [];
let aqRunning = false, lastT = 0, aqTime = 0;

function resizeAq(){
  const r = aq.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  aqW = r.width; aqH = r.height;
  aq.width = Math.round(aqW*dpr); aq.height = Math.round(aqH*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  aqLayerN = 0;
}
// v3.5: vatten, strålar och sand ritas i två egna lager som bara förnyas var tredje bild. De rör sig så sakta att det inte syns.
const aqLayers = {};
let aqLayerN = 0;
function aqLayer(name, scale, fresh, draw){
  let cv = aqLayers[name];
  if(!cv){ cv = aqLayers[name] = document.createElement('canvas'); }
  const w = Math.round(aqW*scale), h = Math.round(aqH*scale);
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; fresh = true; }
  if(fresh){
    const c = cv.getContext('2d');
    c.setTransform(scale,0,0,scale,0,0); c.clearRect(0,0,aqW,aqH);
    ctx = c;
    try{ draw(); } finally { ctx = aqCtx; }
  }
  ctx.drawImage(cv, 0, 0, aqW, aqH);
}
function sandTop(){ return aqH - Math.max(70, aqH*0.13); }

// v3.14: förrådet, ett per akvarium. fish och deco är alltid allt man äger i akvariet. Här sparas bara vad som är undanlagt just nu:
// antal per fiskart, och varje dekoration för sig (id#nr) så att de som står kvar behåller sina platser.
function stash(){
  const k = curTank();
  if(!isObj(k.stash)) k.stash = {};
  if(!isObj(k.stash.fish)) k.stash.fish = {};
  if(!isObj(k.stash.deco)) k.stash.deco = {};
  return k.stash;
}
function ownedOf(kind, it){ return clamp(Math.floor(+curTank()[kind][it.id] || 0), 0, maxOf(it)); }
function stashedOf(kind, it){
  const n = ownedOf(kind, it), s = stash()[kind];
  if(kind === 'fish') return clamp(Math.floor(+s[it.id] || 0), 0, n);
  let k = 0; for(let i=0;i<n;i++) if(s[it.id + '#' + i]) k++;
  return k;
}
// dir 1 = lägg undan en, -1 = ta fram en
function moveStash(kind, it, dir){
  const n = ownedOf(kind, it), k = stashedOf(kind, it), s = stash()[kind];
  if(k + dir < 0 || k + dir > n) return false;
  if(kind === 'fish'){ if(k + dir) s[it.id] = k + dir; else delete s[it.id]; }
  else if(dir > 0){ for(let i=n-1;i>=0;i--) if(!s[it.id + '#' + i]){ s[it.id + '#' + i] = 1; break; } }
  else { for(let i=0;i<n;i++) if(s[it.id + '#' + i]){ delete s[it.id + '#' + i]; break; } }
  persist();
  if(kind === 'fish') syncSwimmers();
  return true;
}

function syncSwimmers(){
  // Bygg lista utifrån sparade fiskar
  const want = [];
  FISH.forEach(f => { const n = ownedOf('fish', f) - stashedOf('fish', f); for(let i=0;i<n;i++) want.push(f); });
  // behåll befintliga där det går
  const keep = [];
  const pool = swimmers.slice();
  want.forEach(f => {
    const idx = pool.findIndex(s => s.def.id === f.id);
    if(idx >= 0){ keep.push(pool.splice(idx,1)[0]); }
    else keep.push(makeSwimmer(f));
  });
  swimmers.length = 0; swimmers.push(...keep);
}
function pickFishTarget(s, top, bot){
  const mx = clamp(aqW * 0.12, 46, 92);
  const spanX = Math.max(40, aqW - mx * 2);
  const spanY = Math.max(30, bot - top);
  const minDx = Math.min(spanX * 0.45, 130);
  let tx = mx + Math.random() * spanX;
  for(let k = 0; k < 5 && Math.abs(tx - s.x) < minDx; k++){
    tx = mx + Math.random() * spanX;
  }
  if(Math.abs(tx - s.x) < minDx){
    tx = s.x < aqW * 0.5 ? clamp(aqW - mx - Math.random() * spanX * 0.25, mx, aqW - mx) : clamp(mx + Math.random() * spanX * 0.25, mx, aqW - mx);
  }
  s.tx = tx;
  s.ty = top + Math.random() * spanY;
}
function makeSwimmer(def){
  const top = aqH*0.15, bot = sandTop() - 32;
  const dir = Math.random() < .5 ? -1 : 1;
  const baseSp = def.shape==='big' ? 22 : def.shape==='jelly' ? 15 : def.shape==='slim' ? 32 : 26;
  const speed = baseSp + Math.random() * 14;
  const sw = {
    def,
    x: clamp(50 + Math.random()*Math.max(40, aqW-100), 40, Math.max(40, aqW-40)),
    y: top + Math.random()*Math.max(40, bot-top),
    vx: dir * speed * 0.7,
    vy: 0,
    dir,
    facing: dir,
    tilt: 0,
    turnCd: 0,
    speed,
    phase: Math.random()*6.28,
    bobPhase: Math.random()*6.28,
    tx: null,
    ty: null,
    rest: 0, wave: 0, // krabbans pauser
    size: (def.shape==='big'? 1.35 : def.shape==='slim'? 0.95 : 1) * (0.9+Math.random()*0.2)
  };
  if(aqW > 0 && aqH > 0) pickFishTarget(sw, top, bot);
  return sw;
}

// v3.18: djur som inte är fiskar. Ritas framifrån och speglas aldrig. pose = hur högt krabban vinkar (0–1).
function isCritter(def){ return def.shape === 'crab' || def.shape === 'jelly' || def.shape === 'octo'; }
function drawCritter(c, def, x, y, phase, size, alpha, tilt, pose){
  const calm = fxCalm ? 0.35 : 1;
  c.save();
  c.translate(x, y); c.scale(size, size); if(tilt) c.rotate(tilt); c.globalAlpha = alpha;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const eye = (ex, ey, r) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, r, 0, Math.PI*2); c.fill();
    c.fillStyle = '#14243c'; c.beginPath(); c.arc(ex, ey + r*0.1, r*0.58, 0, Math.PI*2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + r*0.22, ey - r*0.2, r*0.22, 0, Math.PI*2); c.fill();
  };
  const smile = (my, r) => { c.strokeStyle = 'rgba(80,30,10,.65)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, my, r, 0.35, Math.PI - 0.35); c.stroke(); };
  if(def.shape === 'crab'){
    // ben: tre på varje sida som trippar i otakt
    c.strokeStyle = def.fin; c.lineWidth = 4;
    [-1, 1].forEach(s => { for(let i=0;i<3;i++){
      const st = Math.sin(phase + i*2.1 + (s > 0 ? 0 : 1)) * 3, lift = Math.max(0, Math.cos(phase + i*2.1 + (s > 0 ? 0 : 1))) * 3;
      c.beginPath(); c.moveTo(s*(12 + i*3), 5); c.lineTo(s*(22 + i*5), 3 + i*2 - lift); c.lineTo(s*(25 + i*4) + st, 16 - lift); c.stroke();
    } });
    // klor
    [-1, 1].forEach(s => {
      const up = (s > 0 ? pose : pose*0.35), sw = s > 0 ? Math.sin(phase*1.4) * 4 * pose * calm : 0;
      const cx = s*31 + sw, cy = -5 - up*17;
      c.strokeStyle = def.fin; c.lineWidth = 5; c.beginPath(); c.moveTo(s*19, 0); c.quadraticCurveTo(s*31, 4 - up*6, cx, cy + 4); c.stroke();
      c.save(); c.translate(cx, cy); c.rotate(s*0.25);
      const gap = 0.35 + 0.15*Math.sin(phase*0.9);
      c.fillStyle = def.body; c.beginPath(); c.moveTo(0, 0); c.arc(0, -4, 9, -Math.PI/2 + gap, Math.PI*1.5 - gap); c.closePath(); c.fill();
      c.restore();
    });
    // ögon på skaft
    c.strokeStyle = def.body; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-7, -8); c.lineTo(-8, -18); c.moveTo(7, -8); c.lineTo(8, -18); c.stroke();
    // skal
    c.fillStyle = def.body; c.beginPath(); c.moveTo(-23, 0); c.bezierCurveTo(-22, -17, 22, -17, 23, 0); c.bezierCurveTo(20, 15, -20, 15, -23, 0); c.fill();
    c.fillStyle = def.belly; c.beginPath(); c.ellipse(0, 7, 14, 4.5, 0, 0, Math.PI*2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-9, -8, 7, 2.5, -0.3, 0, Math.PI*2); c.fill();
    c.fillStyle = def.fin; [[-15,-2],[15,-2],[11,-7]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 1.6, 0, Math.PI*2); c.fill(); });
    eye(-8, -20, 5); eye(8, -20, 5); smile(-2, 4);
  } else if(def.shape === 'jelly'){
    const sq = Math.sin(phase) * calm, w = 22 - sq*3.5, h = 25 + sq*3; // klockan drar ihop sig och öppnar sig
    // trådar som släpar efter
    c.lineWidth = 2; c.strokeStyle = def.fin;
    for(let i=0;i<6;i++){
      const tx = (i - 2.5) * w * 0.3;
      c.beginPath(); c.moveTo(tx, 0);
      for(let k=1;k<=6;k++) c.lineTo(tx*(1 + k*0.03) + Math.sin(phase*0.8 - k*0.75 + i)*k*0.8*calm - tilt*k*5, k*(5 + (i%2)*1.3));
      c.stroke();
    }
    c.lineWidth = 5; c.strokeStyle = def.belly;
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s*4, 0); c.bezierCurveTo(s*9, 8, s*1 + Math.sin(phase*0.8)*3*calm, 14, s*6 + Math.sin(phase*0.8 - 1.5)*4*calm, 23); c.stroke(); });
    // klocka med vågig kant
    const g = c.createLinearGradient(0, -h, 0, 4); g.addColorStop(0, def.belly); g.addColorStop(1, def.body); c.fillStyle = g;
    c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w*1.05, -h*1.32, w*1.05, -h*1.32, w, 0);
    for(let i=0;i<5;i++){ const x0 = w - i*w*0.4; c.quadraticCurveTo(x0 - w*0.2, 6, x0 - w*0.4, 0); }
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-w*0.42, -h*0.72, 5.5, 2.6, -0.6, 0, Math.PI*2); c.fill();
    c.fillStyle = 'rgba(255,120,160,.4)'; [-12, 12].forEach(a => { c.beginPath(); c.arc(a, -5, 2.6, 0, Math.PI*2); c.fill(); });
    eye(-6.5, -9, 4.2); eye(6.5, -9, 4.2); smile(-6, 2.8);
  } else {
    const sp = 0.5 + 0.5*Math.cos(phase)*calm; // armarna spretar mellan stötarna och samlas i farten
    const arm = i => { const k = (i - 3.5) / 3.5, bx = k*13, ex = k*(16 + sp*17), ey = 27 - Math.abs(k)*sp*11 + (i%2)*2;
      const curl = Math.sin(phase + i*1.3)*3*calm, s = k < 0 ? -1 : 1;
      c.beginPath(); c.moveTo(bx, 2); c.bezierCurveTo(bx*1.1, 14, ex*0.8 + curl, 26, ex, ey); c.quadraticCurveTo(ex + s*5, ey - 3, ex + s*2.5, ey - 7); c.stroke(); };
    [0,1,2,3,4,5,6,7].sort((a, b) => b%2 - a%2).forEach(i => { c.strokeStyle = i%2 ? def.fin : def.body; c.lineWidth = i%2 ? 5 : 6; arm(i); });
    c.fillStyle = def.body; c.beginPath(); c.moveTo(-15, 6); c.bezierCurveTo(-15, -2, -24, -8, -21, -19); c.bezierCurveTo(-17, -37, 17, -37, 21, -19); c.bezierCurveTo(24, -8, 15, -2, 15, 6); c.quadraticCurveTo(0, 12, -15, 6); c.fill();
    c.fillStyle = def.fin; [[-10,-26,2.6],[-3,-29,1.8],[13,-23,2.2]].forEach(([a, b, r]) => { c.beginPath(); c.arc(a, b, r, 0, Math.PI*2); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(6, -27, 7, 2.8, 0.3, 0, Math.PI*2); c.fill();
    c.fillStyle = 'rgba(255,90,110,.35)'; [-13, 13].forEach(a => { c.beginPath(); c.arc(a, -3, 3, 0, Math.PI*2); c.fill(); });
    eye(-7.5, -10, 6); eye(7.5, -10, 6); smile(-3, 3.6);
  }
  c.restore();
}

function drawFish(c, def, x, y, dir, phase, size, alpha=1, tilt=0, pose=0){
  if(isCritter(def)){ drawCritter(c, def, x, y, phase, size, alpha, tilt, pose); return; }
  c.save();
  c.translate(x, y); c.scale(dir * size, size); if(tilt) c.rotate(tilt); c.globalAlpha = alpha;
  if(def.glow){ const gg = c.createRadialGradient(0,0,4,0,0,62); gg.addColorStop(0,'rgba(255,240,140,.35)'); gg.addColorStop(1,'rgba(255,240,140,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0,0,62,0,Math.PI*2); c.fill(); }
  const wag = Math.sin(phase) * 0.35;
  const L = 34, H = def.shape==='round' ? 22 : def.shape==='big' ? 24 : 16;
  // stjärtfena
  c.save(); c.translate(-L*0.85, 0); c.rotate(wag);
  c.fillStyle = def.fin;
  if(def.shape === 'fancy'){
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-L*0.9,-H*1.6,-L*1.5,-H*0.6); c.quadraticCurveTo(-L*1.1,0,-L*1.5,H*0.8); c.quadraticCurveTo(-L*0.8,H*1.5,0,0); c.fill();
  } else {
    c.beginPath(); c.moveTo(0,0); c.lineTo(-L*0.6,-H*0.8); c.quadraticCurveTo(-L*0.4,0,-L*0.6,H*0.8); c.closePath(); c.fill();
  }
  c.restore();
  // rygg- och bukfena
  c.fillStyle = def.fin;
  c.beginPath(); c.moveTo(-L*0.3,-H*0.8); c.quadraticCurveTo(0,-H*(def.shape==='fancy'?2.0:1.5), L*0.35,-H*0.75); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-L*0.2,H*0.75); c.quadraticCurveTo(0,H*(def.shape==='fancy'?1.8:1.35), L*0.25,H*0.7); c.closePath(); c.fill();
  // kropp
  c.fillStyle = def.body;
  c.beginPath(); c.ellipse(0, 0, L, H, 0, 0, Math.PI*2); c.fill();
  c.save(); c.beginPath(); c.ellipse(0, 0, L, H, 0, 0, Math.PI*2); c.clip();
  c.fillStyle = def.belly; c.beginPath(); c.ellipse(L*0.1, H*0.55, L*0.8, H*0.5, 0, 0, Math.PI*2); c.fill();
  if(def.stripes){ c.fillStyle = def.stripes; [-0.45,-0.1,0.25].forEach(k => { c.beginPath(); c.ellipse(L*k, 0, L*0.08, H, 0.15, 0, Math.PI*2); c.fill(); }); }
  if(def.spots){ c.fillStyle = def.spots; [[-0.5,-0.3],[-0.2,0.1],[-0.35,0.35],[0.05,-0.35],[0.1,0.3],[-0.6,0.15]].forEach(([a,b]) => { c.beginPath(); c.arc(L*a, H*b, 2.6, 0, Math.PI*2); c.fill(); }); }
  c.restore();
  // bröstfena
  c.fillStyle = def.fin; c.globalAlpha *= .9;
  c.save(); c.translate(L*0.05, H*0.2); c.rotate(Math.sin(phase*1.3)*0.3 + 0.4);
  c.beginPath(); c.ellipse(0, H*0.25, L*0.25, H*0.18, 0.3, 0, Math.PI*2); c.fill(); c.restore();
  c.globalAlpha = alpha;
  // öga
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-L*0.05, -H*0.36, L*0.65, H*0.28, -0.06, 0, Math.PI*2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(L*0.58, -H*0.25, H*0.26, 0, Math.PI*2); c.fill();
  c.fillStyle = '#14243c'; c.beginPath(); c.arc(L*0.63, -H*0.25, H*0.14, 0, Math.PI*2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(L*0.67, -H*0.30, H*0.055, 0, Math.PI*2); c.fill();
  // mun
  c.strokeStyle = 'rgba(80,30,10,.6)'; c.lineWidth = 1.6; c.lineCap='round';
  c.beginPath(); c.arc(L*0.86, H*0.15, H*0.18, 0.2, 1.4); c.stroke();
  if(def.crown){ c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(-L*0.15,-H*0.95); c.lineTo(-L*0.1,-H*1.5); c.lineTo(0,-H*1.15); c.lineTo(L*0.1,-H*1.55); c.lineTo(L*0.2,-H*1.1); c.lineTo(L*0.25,-H*0.9); c.closePath(); c.fill(); }
  c.restore();
}

// Dykartrion: tre små dykare i kopparhjälm som dansar i takt på en sten. t = tid, i = plats i raden.
const DIVERS = [{x:-30, suit:'#3d8bff', dark:'#2462bd'}, {x:0, suit:'#ff7fb0', dark:'#cf4f84'}, {x:30, suit:'#2fc28a', dark:'#1b8a60'}];
function drawDiver(c, D, i, t){
  const calm = fxCalm ? 0.25 : 1;             // lugnare om telefonen är inställd på mindre rörelse
  const beat = t * 2.4, sw = Math.sin(beat) * calm;
  const part = t % 16;                        // 0–14 gungar de, 14–16 snurrar de ett varv, en efter en
  const sp = clamp((part - 14 - i*0.25) / 1.4, 0, 1);
  const turn = fxCalm ? 1 : Math.cos(sp * sp * (3 - 2*sp) * Math.PI * 2);
  const wave = 0.5 - 0.5 * Math.cos(clamp((part - 7) / 6, 0, 1) * Math.PI * 2); // armarna upp en stund mitt i dansen
  const hop = Math.abs(Math.sin(beat)) * 3 * calm;
  const limb = (x0, y0, x1, y1, x2, y2, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); };
  c.save(); c.translate(D.x, -11); c.lineCap = 'round'; c.lineJoin = 'round';
  // ben och kängor: fötterna står kvar medan höften gungar
  const hx = sw * 4, hy = -20 - hop;
  [-1, 1].forEach(s => {
    const lift = Math.max(0, Math.sin(beat) * s) * 5 * calm, fx = s * 6.5 * (0.55 + 0.45 * Math.abs(turn));
    limb(hx + s*3.5, hy, fx + s*2, -10 - lift, fx, -4 - lift, 7, D.dark);
    c.fillStyle = '#6b4a2c'; c.beginPath(); c.ellipse(fx + s*1.5, -2.5 - lift, 6, 3.6, 0, 0, Math.PI*2); c.fill();
  });
  c.translate(hx, hy); c.rotate(sw * 0.09); c.scale(Math.abs(turn) < 0.18 ? (turn < 0 ? -0.18 : 0.18) : turn, 1);
  // armar
  [-1, 1].forEach(s => {
    const up = clamp(0.15 + 0.35 * Math.sin(beat + (s > 0 ? 0 : Math.PI)) * calm + wave, 0, 1);
    const ax = s * (15 + 1.5 * Math.sin(beat * 2) * calm * wave), ay = 2 - up * 26;
    limb(s*7, -13, s*14, -9 + (ay + 9) * 0.3, ax, ay, 5.5, D.suit);
    c.fillStyle = '#ffd9b8'; c.beginPath(); c.arc(ax, ay, 3.3, 0, Math.PI*2); c.fill();
  });
  // kropp med bälte
  c.fillStyle = D.suit; c.beginPath(); c.moveTo(-8, 3); c.quadraticCurveTo(-11, -14, -7, -19); c.lineTo(7, -19); c.quadraticCurveTo(11, -14, 8, 3); c.quadraticCurveTo(0, 6, -8, 3); c.closePath(); c.fill();
  c.fillStyle = '#6b4a2c'; c.fillRect(-9, -3.5, 18, 4); c.fillStyle = '#f2c230'; c.fillRect(-2.5, -4, 5, 5);
  // hjälm
  c.fillStyle = '#a9672b'; c.beginPath(); c.ellipse(0, -19, 10.5, 3.6, 0, 0, Math.PI*2); c.fill();
  c.fillStyle = '#d98d45'; c.beginPath(); c.arc(0, -31, 13, 0, Math.PI*2); c.fill();
  c.fillStyle = 'rgba(255,240,205,.5)'; c.beginPath(); c.ellipse(-5, -40, 5, 2.2, -0.5, 0, Math.PI*2); c.fill();
  if(turn > 0){ // framifrån: fönster med ansikte
    c.fillStyle = '#a9672b'; c.beginPath(); c.arc(0, -30, 9.6, 0, Math.PI*2); c.fill();
    c.fillStyle = '#ffe0c2'; c.beginPath(); c.arc(0, -30, 7.8, 0, Math.PI*2); c.fill();
    c.fillStyle = '#14243c'; [-2.8, 2.8].forEach(x => { c.beginPath(); c.arc(x, -31, 1.25, 0, Math.PI*2); c.fill(); });
    c.fillStyle = 'rgba(255,120,120,.45)'; [-5, 5].forEach(x => { c.beginPath(); c.arc(x, -28.4, 1.5, 0, Math.PI*2); c.fill(); });
    c.strokeStyle = '#9a4d12'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -29, 2.8, 0.35, Math.PI - 0.35); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -30, 6.2, Math.PI*1.1, Math.PI*1.4); c.stroke();
  } else { // bakifrån: nitar
    c.fillStyle = '#a9672b'; [-6, 0, 6].forEach(x => { c.beginPath(); c.arc(x, -28, 1.5, 0, Math.PI*2); c.fill(); });
  }
  c.fillStyle = '#f2c230'; c.beginPath(); c.arc(0, -44.5, 2.6, 0, Math.PI*2); c.fill();
  c.restore();
  // några luftbubblor ur hjälmen
  const b = (t * 0.45 + i * 0.37) % 1.6;
  if(b < 1){ c.strokeStyle = 'rgba(235,252,255,' + (0.8 * (1 - b)).toFixed(2) + ')'; c.lineWidth = 1.3; c.beginPath(); c.arc(D.x + 9 + Math.sin(b*7 + i)*3, -78 - b*22, 2 + i%2, 0, Math.PI*2); c.stroke(); }
}

// Dekorationer ritas med canvas
function drawDeco(c, id, x, base, s, t){
  c.save(); c.translate(x, base); c.scale(s, s);
  const sway = Math.sin(t*1.2 + x) * 4;
  if(id === 'tang'){
    ['#2fae5e','#3fcf74','#24924c'].forEach((col,i) => {
      c.strokeStyle = col; c.lineWidth = 9 - i*1.5; c.lineCap = 'round';
      const ox = (i-1)*12;
      c.beginPath(); c.moveTo(ox, 4);
      for(let k=1;k<=8;k++){ const yy = -k*11; const xx = ox + Math.sin(t*1.3 + k*0.7 + i)*6 + sway*k/8; c.lineTo(xx, yy); }
      c.stroke();
    });
  } else if(id === 'snäcka'){
    c.fillStyle = '#ff9fc4'; c.strokeStyle = '#b83b6f'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-30,-34, 0,-40); c.quadraticCurveTo(30,-34, 26, 0); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#d4578a'; c.lineWidth = 2;
    for(let i=-2;i<=2;i++){ c.beginPath(); c.moveTo(0,-38); c.lineTo(i*11, -2); c.stroke(); }
    c.fillStyle = '#ffd3e4'; c.beginPath(); c.ellipse(0, 0, 30, 5, 0, 0, Math.PI*2); c.fill(); c.stroke();
  } else if(id === 'sten'){
    [[-20,0,22,15,'#7d8794'],[14,-2,26,18,'#8e97a3'],[-2,-16,18,13,'#6f7a88']].forEach(([a,b,rx,ry,col]) => { c.fillStyle = col; c.beginPath(); c.ellipse(a,b-ry*0.6,rx,ry,0,0,Math.PI*2); c.fill(); c.fillStyle='#4f9a55'; c.beginPath(); c.ellipse(a-rx*0.2,b-ry*1.2,rx*0.55,ry*0.28,0,0,Math.PI*2); c.fill(); });
  } else if(id === 'korall'){
    c.strokeStyle = '#e8404f'; c.lineCap = 'round'; c.lineJoin = 'round';
    const branch = (x0,y0,ang,len,w,d) => { const x1 = x0 + Math.cos(ang)*len + sway*0.3, y1 = y0 + Math.sin(ang)*len; c.lineWidth = w; c.beginPath(); c.moveTo(x0,y0); c.lineTo(x1,y1); c.stroke(); if(d>0){ branch(x1,y1, ang-0.5, len*0.7, w*0.7, d-1); branch(x1,y1, ang+0.45, len*0.72, w*0.7, d-1);} };
    branch(0, 2, -Math.PI/2, 30, 11, 3);
  } else if(id === 'anemon'){
    c.fillStyle = '#c58bea'; c.beginPath(); c.moveTo(-16,0); c.quadraticCurveTo(-20,-26, -12,-30); c.lineTo(12,-30); c.quadraticCurveTo(20,-26, 16,0); c.closePath(); c.fill();
    c.strokeStyle = '#b06fdd'; c.lineWidth = 5; c.lineCap = 'round';
    for(let i=0;i<9;i++){ const a = -Math.PI + (i/8)*Math.PI; const bx = Math.cos(a)*10, by = -30 + Math.sin(a)*3; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx*1.8 + Math.sin(t*2+i)*4, by-16, bx*2.4 + Math.sin(t*2.4+i)*7, by - 26 + Math.abs(i-4)*2); c.stroke(); }
    c.fillStyle = '#e3bdf7'; for(let i=0;i<9;i++){ const a = -Math.PI + (i/8)*Math.PI; const bx = Math.cos(a)*10; c.beginPath(); c.arc(bx*2.4 + Math.sin(t*2.4+i)*7, -30 - 26 + Math.abs(i-4)*2, 3.5, 0, Math.PI*2); c.fill(); }
  } else if(id === 'kista'){
    const open = (Math.sin(t*0.5 + 1) > 0.6);
    if(open){ const gl = c.createRadialGradient(0,-26,2,0,-26,34); gl.addColorStop(0,'rgba(255,235,120,.9)'); gl.addColorStop(1,'rgba(255,235,120,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0,-26,34,0,Math.PI*2); c.fill(); }
    c.fillStyle = '#8b5a2b'; c.fillRect(-30, -26, 60, 26);
    c.fillStyle = '#a06a34'; c.save(); c.translate(0,-26); if(open) c.rotate(-0.6); c.beginPath(); c.moveTo(-30,0); c.quadraticCurveTo(-30,-22,0,-22); c.quadraticCurveTo(30,-22,30,0); c.closePath(); c.fill();
    c.strokeStyle = '#f2c230'; c.lineWidth = 3; c.strokeRect(-30,-21,60,21); c.restore();
    c.strokeStyle = '#f2c230'; c.lineWidth = 3; c.strokeRect(-30,-26,60,26);
    c.fillStyle = '#f2c230'; c.fillRect(-5,-30,10,10);
  } else if(id === 'slott'){
    c.fillStyle = '#f1d6a4'; c.strokeStyle = '#b8905a'; c.lineWidth = 2;
    c.fillRect(-36,-50,20,50); c.strokeRect(-36,-50,20,50);
    c.fillRect(16,-50,20,50); c.strokeRect(16,-50,20,50);
    c.fillRect(-18,-40,36,40); c.strokeRect(-18,-40,36,40);
    c.fillStyle = '#e26d5c';
    [[-38,-50,24],[-20,-40,40],[14,-50,24]].forEach(([a,b,w]) => { c.beginPath(); c.moveTo(a,b); c.lineTo(a+w/2,b-20); c.lineTo(a+w,b); c.closePath(); c.fill(); });
    c.fillStyle = '#4a6f8f'; c.beginPath(); c.moveTo(-8,0); c.lineTo(-8,-18); c.arc(0,-18,8,Math.PI,0); c.lineTo(8,0); c.closePath(); c.fill();
    [[-26,-36],[26,-36]].forEach(([a,b]) => { c.beginPath(); c.arc(a,b,4,0,Math.PI*2); c.fill(); });
    c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0,-60); c.lineTo(0,-74); c.stroke();
    c.fillStyle = '#ffd93b'; c.beginPath(); c.moveTo(0,-74); c.lineTo(12,-70); c.lineTo(0,-66); c.closePath(); c.fill();
  } else if(id === 'vrak'){
    c.save(); c.rotate(-0.08);
    c.fillStyle = '#7a4b2a'; c.beginPath(); c.moveTo(-52,-30); c.lineTo(50,-34); c.lineTo(38,-4); c.quadraticCurveTo(0,6,-40,-4); c.closePath(); c.fill();
    c.fillStyle = '#5e3720'; c.fillRect(-50,-24,100,4);
    c.fillStyle = '#1d2b3a'; c.beginPath(); c.ellipse(8,-14,9,7,0,0,Math.PI*2); c.fill();
    c.strokeStyle = '#6b4226'; c.lineWidth = 4; c.beginPath(); c.moveTo(-20,-32); c.lineTo(-26,-80); c.stroke();
    c.fillStyle = 'rgba(240,240,230,.85)'; c.beginPath(); c.moveTo(-25,-76); c.lineTo(-25,-44); c.lineTo(-4,-50); c.closePath(); c.fill();
    c.restore();
  } else if(id === 'jattemussla'){
    const op = 0.25 + 0.5 * Math.max(0, Math.sin(t*0.6 + x));
    const shell = (flip) => { c.save(); c.scale(1, flip); c.beginPath(); c.moveTo(-36,0); c.quadraticCurveTo(-38,-30,0,-34); c.quadraticCurveTo(38,-30,36,0); c.closePath();
      const gg = c.createLinearGradient(0,-34,0,0); gg.addColorStop(0,'#9fd8f0'); gg.addColorStop(1,'#4f8fc0'); c.fillStyle = gg; c.fill(); c.strokeStyle = '#2f5f8a'; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for(let i=-3;i<=3;i++){ c.beginPath(); c.moveTo(i*3,-32); c.lineTo(i*11,-2); c.stroke(); } c.restore(); };
    c.save(); c.translate(0,-6); shell(1); c.restore();
    const gl = c.createRadialGradient(0,-14,1,0,-14,22); gl.addColorStop(0,'rgba(255,255,255,'+(0.5*op+0.2)+')'); gl.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0,-14,22,0,Math.PI*2); c.fill();
    const pg = c.createRadialGradient(-3,-17,1,0,-14,8); pg.addColorStop(0,'#fff'); pg.addColorStop(1,'#e4d2f2'); c.fillStyle = pg; c.beginPath(); c.arc(0,-14,7,0,Math.PI*2); c.fill();
    c.save(); c.translate(0,-8); c.rotate(-op*0.9); c.translate(0,0); c.scale(1,-1); c.translate(0,0); shell(1); c.restore();
  } else if(id === 'vulkan'){
    const vg = c.createLinearGradient(0,-48,0,0); vg.addColorStop(0,'#7a5a4a'); vg.addColorStop(1,'#4a352c'); c.fillStyle = vg;
    c.beginPath(); c.moveTo(-40,0); c.quadraticCurveTo(-22,-20,-10,-46); c.lineTo(10,-46); c.quadraticCurveTo(22,-20,40,0); c.closePath(); c.fill();
    c.fillStyle = '#ff9a4a'; c.beginPath(); c.ellipse(0,-46,10,3.5,0,0,Math.PI*2); c.fill();
    c.fillStyle = 'rgba(255,170,90,.35)'; c.beginPath(); c.moveTo(-6,-44); c.lineTo(-12,-20); c.lineTo(-4,-30); c.closePath(); c.fill();
    const ph = (t*0.7 + x*0.01) % 3;
    if(ph < 1.2){ c.strokeStyle = 'rgba(230,250,255,.8)'; c.lineWidth = 1.6; for(let i=0;i<5;i++){ const k = (ph*1.4 + i*0.22) % 1.2; c.beginPath(); c.arc(Math.sin(i*2+t*3)*6, -50 - k*70, 3 + i%3*2, 0, Math.PI*2); c.stroke(); } }
  } else if(id === 'stjarnsten'){
    c.fillStyle = '#8a95a3'; c.beginPath(); c.moveTo(-42,0); c.quadraticCurveTo(-44,-30,-14,-40); c.quadraticCurveTo(18,-48,36,-26); c.quadraticCurveTo(46,-10,42,0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-12,-30,16,6,-0.3,0,Math.PI*2); c.fill();
    const star = (sx, sy, r, col, rot) => { c.save(); c.translate(sx, sy); c.rotate(rot); c.fillStyle = col; c.beginPath(); for(let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, rr = i%2 ? r*0.45 : r; c.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); } c.closePath(); c.fill(); c.restore(); };
    star(-16,-34,11,'#ff9f2e',0.2); star(18,-30,9,'#ff7fb0',-0.3); star(30,-8,7,'#ffd93b',0.5);
  } else if(id === 'fyr'){
    c.fillStyle = '#6f7a88'; c.beginPath(); c.ellipse(0,0,30,8,0,0,Math.PI*2); c.fill();
    for(let i=0;i<5;i++){ c.fillStyle = i%2 ? '#e8404f' : '#f8f8f8'; const y0 = -i*16, w0 = 14 - i*1.5, w1 = 14 - (i+1)*1.5; c.beginPath(); c.moveTo(-w0, y0); c.lineTo(-w1, y0-16); c.lineTo(w1, y0-16); c.lineTo(w0, y0); c.closePath(); c.fill(); }
    c.fillStyle = '#ffe97a'; c.fillRect(-7,-96,14,14); c.fillStyle = '#3a4a5a'; c.beginPath(); c.moveTo(-10,-96); c.lineTo(0,-108); c.lineTo(10,-96); c.closePath(); c.fill();
    const ang = t*1.4 + x*0.01, dir = Math.cos(ang);
    const bg = c.createLinearGradient(0,-89, dir*120, -89); bg.addColorStop(0,'rgba(255,240,150,.55)'); bg.addColorStop(1,'rgba(255,240,150,0)');
    c.fillStyle = bg; c.beginPath(); c.moveTo(0,-89); c.lineTo(dir*120, -89 - 22*Math.abs(dir)); c.lineTo(dir*120, -89 + 22*Math.abs(dir)); c.closePath(); c.fill();
  }
  else if(id === 'dykartrio'){
    c.fillStyle = '#6f7a88'; c.beginPath(); c.moveTo(-49,2); c.quadraticCurveTo(-51,-10,-42,-11); c.lineTo(42,-11); c.quadraticCurveTo(51,-10,49,2); c.closePath(); c.fill();
    c.fillStyle = '#98a3b0'; c.beginPath(); c.ellipse(0,-11,44,5.5,0,0,Math.PI*2); c.fill();
    DIVERS.forEach((D, i) => drawDiver(c, D, i, t));
  } else if(id === 'algras'){
    const calm = fxCalm ? 0.3 : 1;
    for(let i=0;i<11;i++){
      const bx = (i-5)*4.6, h = 20 + (i*7 % 11)*1.9, tip = bx*1.35 + Math.sin(t*1.9 + i*0.6 + x)*5*calm;
      c.fillStyle = i % 2 ? '#7ccf5a' : '#4fa84a';
      c.beginPath(); c.moveTo(bx-2.6, 3); c.quadraticCurveTo(bx-2, -h*0.55, tip, -h); c.quadraticCurveTo(bx+2.8, -h*0.5, bx+2.6, 3); c.closePath(); c.fill();
    }
  } else if(id === 'hjarnkorall'){
    const dome = () => { c.beginPath(); c.moveTo(-31, 3); c.bezierCurveTo(-35, -50, 35, -50, 31, 3); c.closePath(); };
    c.fillStyle = '#ffb27a'; dome(); c.fill();
    c.save(); dome(); c.clip();
    c.strokeStyle = '#d97f4a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    for(let r=0;r<5;r++){ for(let k=0;k<=24;k++){ const px = -33 + k*2.75, py = -33 + r*8.5 + (px*px)*0.008 + Math.sin(k*1.25 + r*2.1)*2.9; if(k) c.lineTo(px, py); else c.moveTo(px, py); } }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-11, -29, 11, 4.5, -0.35, 0, Math.PI*2); c.fill();
    c.restore();
    c.strokeStyle = '#c56c3a'; c.lineWidth = 2; dome(); c.stroke();
  } else if(id === 'kelp'){
    const calm = fxCalm ? 0.3 : 1;
    [[-13, 92, '#6d7f2c'], [12, 120, '#7b8c33'], [0, 148, '#8a9a3a']].forEach(([ox, h, col], i) => {
      const at = k => ox + Math.sin(t*0.8 + k*2.6 + i*1.4 + x)*9*k*calm; // k = 0 vid botten, 1 i toppen
      c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(ox, 4); for(let k=1;k<=8;k++) c.lineTo(at(k/8), -h*k/8); c.stroke();
      const n = Math.round(h / 17);
      c.fillStyle = col; c.beginPath();
      for(let j=1;j<=n;j++){ const k = j/n, s2 = j % 2 ? 1 : -1, lx = at(k), ly = -h*k; c.moveTo(lx, ly); c.quadraticCurveTo(lx + s2*10, ly - 9, lx + s2*19, ly - 1); c.quadraticCurveTo(lx + s2*10, ly + 3, lx, ly); }
      c.fill();
      c.fillStyle = '#d9c95a'; c.beginPath();
      for(let j=1;j<n;j++){ const k = j/n, s2 = j % 2 ? 1 : -1, lx = at(k) + s2*3.5, ly = -h*k; c.moveTo(lx + 2.6, ly); c.arc(lx, ly, 2.6, 0, Math.PI*2); }
      c.fill();
    });
  } else if(id === 'solfjader'){
    c.rotate(Math.sin(t*0.9 + x)*0.035*(fxCalm ? 0.3 : 1));
    c.lineCap = 'round'; c.lineJoin = 'round';
    const R = a => 50 + Math.sin(a*9)*3, P = (a, k) => [Math.cos(a)*R(a)*k*0.78, -12 + Math.sin(a)*R(a)*k];
    const A0 = -Math.PI*1.08, A1 = Math.PI*0.08;
    c.fillStyle = '#9b59d0'; c.beginPath(); c.moveTo(0, -6);
    for(let i=0;i<=20;i++) c.lineTo(...P(A0 + (A1-A0)*i/20, 1));
    c.closePath(); c.fill();
    c.strokeStyle = '#d7b4f2'; c.lineWidth = 1.5; c.beginPath();
    for(let i=1;i<12;i++){ c.moveTo(0, -10); c.lineTo(...P(A0 + (A1-A0)*i/12, 0.94)); }
    [0.4, 0.62, 0.83].forEach(k => { for(let i=0;i<=16;i++){ const p = P(A0 + (A1-A0)*i/16, k); if(i) c.lineTo(...p); else c.moveTo(...p); } });
    c.stroke();
    c.strokeStyle = '#7a3fae'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -14); c.stroke();
  }
  c.restore();
}

// v3.1: dekorationerna kan flyttas. Sparad plats = andel av akvariets bredd (akvariets decoPos['id#nr']).
function decoLayout(){
  const list = [];
  DECO.forEach(d => { const n = ownedOf('deco', d); for(let i=0;i<n;i++) list.push({id: d.id, key: d.id + '#' + i, half: d.half || 0, tall: d.tall || 110}); });
  const n = list.length;
  const pos = curTank().decoPos || {};
  const s = clamp(aqW/390, 0.8, 1.3);
  return list.map((d, i) => {
    const x = (pos[d.key] != null ? pos[d.key] : (n === 1 ? 0.5 : 0.1 + 0.8 * (i/(n-1)))) * aqW;
    return { id: d.id, key: d.key, x: d.half ? clamp(x, d.half*s, aqW - d.half*s) : x, s, tall: d.tall }; // breda saker hålls innanför kanten
  }).filter(d => !stash().deco[d.key]); // undanlagda sist, så att de andra inte byter plats
}
let aqEdit = false, decoDrag = null;
const aqFloats = []; // små texter som "+1" i akvariet
function setAqEdit(on){
  aqEdit = on; decoDrag = null;
  $('#akvarium').classList.toggle('aq-editing', on);
  const b = $('#btnAqEdit'); if(b) b.textContent = on ? '✓ Klar' : '✋ Ordna';
  const tip = $('#aqTip');
  if(on){ tip.textContent = decoLayout().length ? 'Dra dekorationerna dit du vill ha dem' : 'Lägg undan eller ta fram saker i 📦 Förråd'; tip.style.opacity = 1; clearTimeout(tipTimer); }
  else { tip.style.opacity = 0; persist(); setTimeout(() => { tip.textContent = 'Tryck i vattnet för att mata fiskarna'; }, 600); }
}
function decoAt(x, y){
  const st = sandTop();
  const dl = decoLayout();
  let best = null, bd = 1e9;
  dl.forEach(d => {
    const w = 46 * d.s, h = d.tall * d.s;
    if(Math.abs(x - d.x) <= w && y >= st + 12 - h && y <= st + 40){ const dd = Math.abs(x - d.x); if(dd < bd){ bd = dd; best = d; } }
  });
  return best;
}

// Krabban går i sidled på sanden, stannar ibland och vinkar. Mat hämtar den när den nästan nått botten.
function walkCrab(s, dt, st, sc){
  s.y = st + 4;
  let food = null, bd = 1e9;
  bits.forEach(b => { const d = Math.abs(b.x - s.x); if(b.y > st - 110 && b.y <= st + 6 && d < 220 && d < bd){ bd = d; food = b; } });
  let want = 0;
  if(food){
    s.rest = 0;
    if(bd > 6) want = Math.sign(food.x - s.x) * s.speed * 2.4;
    if(bd < 26 && food.y > s.y - 26) eatBit(s, food);
  } else if(s.rest > 0){
    s.rest -= dt;
    if(s.rest <= 0) s.tx = 40 + Math.random() * Math.max(1, aqW - 80);
  } else {
    if(s.tx == null || s.tx > aqW - 30) s.tx = 40 + Math.random() * Math.max(1, aqW - 80);
    if(Math.abs(s.tx - s.x) < 8) s.rest = 1.5 + Math.random() * 3.5;
    else want = Math.sign(s.tx - s.x) * s.speed;
  }
  s.vx += (want - s.vx) * Math.min(1, dt * 6); s.vy = 0;
  s.x = clamp(s.x + s.vx * dt, 34, Math.max(34, aqW - 34));
  s.wave += ((s.rest > 0 ? 1 : 0) - s.wave) * Math.min(1, dt * 4);
  s.phase += dt * (s.rest > 0 ? 4 : 2 + Math.abs(s.vx) * 0.32);
  drawFish(ctx, s.def, s.x, s.y, 1, s.phase, s.size * sc, 1, 0, s.wave);
}
function eatBit(s, b){
  const bi = bits.indexOf(b);
  if(bi >= 0) bits.splice(bi, 1);
  sfx.blub();
  if(typeof feedReward === 'function') feedReward(s.x, s.y - 18);
  const mouth = isCritter(s.def) ? 0 : s.dir*26;
  for(let k=0;k<3;k++) bubbles.push({x:s.x + mouth, y:s.y-6, r:2+Math.random()*3, v:28+Math.random()*22, w:Math.random()*6.28});
}

function aqFrame(ts){
  if(!aqRunning) return;
  aqRaf = requestAnimationFrame(aqFrame);
  if(ts - lastT < 1000 / 30 - 4) return; // 30 bilder/s oavsett skärmens frekvens
  try{ aqDraw(ts); }catch(err){ logError(err); }
}
function aqDraw(ts){
  if(!aqW || !aqH) { resizeAq(); if(!aqW || !aqH) return; }
  const dt = Math.min(0.1, Math.max(0, (ts - lastT)/1000) || 0.016); lastT = ts; aqTime += dt;
  const t = aqTime;
  const fresh = aqLayerN++ % 3 === 0;
  const st = sandTop();
  const TH = curTheme();
  aqLayer('back', Math.min(dpr, 1.5), fresh, () => {
  // 1. Djupare vattenskikt
  const g = ctx.createLinearGradient(0,0,0,aqH);
  [0, 0.14, 0.45, 0.78, 1].forEach((o, i) => g.addColorStop(o, TH.water[i]));
  ctx.fillStyle = g; ctx.fillRect(0,0,aqW,aqH);

  // 2. Skimrande vattenyta högst upp
  ctx.save();
  const surfG = ctx.createLinearGradient(0,0,0,26);
  surfG.addColorStop(0,'rgba(225,253,255,0.42)');
  surfG.addColorStop(1,'rgba(114,228,255,0)');
  ctx.fillStyle = surfG;
  ctx.beginPath(); ctx.moveTo(0,0);
  for(let x=0;x<=aqW+24;x+=24){
    const wy = 12 + Math.sin(x*0.028 + t*1.4)*3.5 + Math.cos(x*0.017 - t*0.9)*2;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(aqW,0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(235,254,255,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for(let x=0;x<=aqW+24;x+=24){
    const wy = 8 + Math.sin(x*0.032 + t*1.6)*2.5;
    if(x===0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.restore();

  // 3. Mjuka, långsamt drivande ljusstrålar (god-rays)
  ctx.save();
  for(let i=0;i<5;i++){
    const bx = aqW*(0.06 + i*0.22) + Math.sin(t*0.22 + i*1.7)*18;
    const topW = 28 + (i%3)*14;
    const botW = topW * 3.1;
    const slant = 55 + i*10;
    const rayH = Math.min(aqH, st + 35);
    const rg = ctx.createLinearGradient(bx, 0, bx + slant*0.6, rayH);
    const a = 0.085 + 0.035 * Math.sin(t*0.45 + i*2.1);
    rg.addColorStop(0, 'rgba(220,253,255,' + a.toFixed(3) + ')');
    rg.addColorStop(0.55, 'rgba(180,242,255,' + (a*0.45).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(160,235,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(bx, 0); ctx.lineTo(bx + topW, 0);
    ctx.lineTo(bx + slant + botW, rayH); ctx.lineTo(bx + slant, rayH);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // 4. Bakgrundssilhuetter (temats egna former, avlägsen sandrygg + vajande sjögräs för djup)
  drawThemeBack(TH, st, t);
  ctx.save();
  ctx.fillStyle = TH.sil;
  ctx.beginPath(); ctx.moveTo(0, st - 6);
  for(let x=0;x<=aqW+24;x+=24) ctx.lineTo(x, st - 10 + Math.sin(x*0.012 + 1.1)*9 + Math.cos(x*0.024)*4);
  ctx.lineTo(aqW, aqH); ctx.lineTo(0, aqH); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = TH.weed; ctx.lineCap = 'round';
  const weedCount = Math.max(6, Math.round(aqW / 75));
  for(let i=0;i<weedCount;i++){
    const wx = aqW * ((i + 0.45) / weedCount);
    const wh = 42 + (i*29 % 46);
    const sway = Math.sin(t*0.95 + i*1.3) * 10;
    ctx.lineWidth = 4.5 - (i%2);
    ctx.beginPath();
    ctx.moveTo(wx, st + 6);
    ctx.quadraticCurveTo(wx + sway*0.5, st - wh*0.5, wx + sway, st - wh);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Bakre sanddyn (så dekorationerna står stadigt i sanden)
  const backSandG = ctx.createLinearGradient(0, st - 8, 0, aqH);
  backSandG.addColorStop(0,TH.sandBack[0]); backSandG.addColorStop(1,TH.sandBack[1]);
  ctx.fillStyle = backSandG;
  ctx.beginPath(); ctx.moveTo(0, st + 4);
  for(let x=0;x<=aqW+20;x+=20) ctx.lineTo(x, st - 2 + Math.sin(x*0.016 + 2.2)*6);
  ctx.lineTo(aqW, aqH); ctx.lineTo(0, aqH); ctx.closePath(); ctx.fill();

  });

  // 6. Dekorationer (planterade på sandbotten)
  const dl = decoLayout();
  dl.forEach(d => {
    if(aqEdit){
      const on = decoDrag && decoDrag.key === d.key;
      ctx.save(); ctx.fillStyle = on ? 'rgba(255,240,140,.55)' : 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.ellipse(d.x, st + 14, 40*d.s, 10*d.s, 0, 0, Math.PI*2); ctx.fill(); ctx.restore();
    }
    drawDeco(ctx, d.id, d.x, st + 12, d.s, t);
  });

  // 7. Främre sandbotten med kaustik, småsten och snäckor
  aqLayer('front', dpr, fresh, () => {
  const sandG = ctx.createLinearGradient(0, st, 0, aqH);
  sandG.addColorStop(0,TH.sand[0]);
  sandG.addColorStop(0.45,TH.sand[1]);
  sandG.addColorStop(1,TH.sand[2]);
  ctx.fillStyle = sandG;
  ctx.beginPath(); ctx.moveTo(0, st + 12);
  for(let x=0;x<=aqW+18;x+=18) ctx.lineTo(x, st + 6 + Math.sin(x*0.019)*5 + Math.cos(x*0.037)*2);
  ctx.lineTo(aqW, aqH); ctx.lineTo(0, aqH); ctx.closePath(); ctx.fill();

  // Mjuk ljus-kaustik som glider över sanden
  ctx.save();
  ctx.fillStyle = 'rgba(255,250,220,0.22)';
  for(let i=0;i<6;i++){
    const cx = ((aqW * (i/6) + t * (8 + (i%3)*3)) % (aqW + 90)) - 45;
    const cy = st + 14 + (i%3)*6 + Math.sin(t*1.1 + i)*2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 24 + (i%2)*10, 4.5, 0, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();

  // Sandkorn och mjuka småstenar
  const sandH = Math.max(20, aqH - st - 16);
  for(let i=0;i<22;i++){
    const sx = ((i*137 + 31) % Math.max(1, Math.floor(aqW)));
    const sy = st + 16 + ((i*67) % Math.max(8, Math.floor(sandH - 6)));
    ctx.fillStyle = i%3===0 ? 'rgba(155,118,62,.32)' : 'rgba(255,244,210,.32)';
    ctx.beginPath(); ctx.arc(sx, sy, 1.4 + (i%2)*0.7, 0, Math.PI*2); ctx.fill();
  }
  const pebbleCols = ['#b8a384','#9aa39c','#c99e7e','#8e9ea8'];
  for(let i=0;i<7;i++){
    const px = aqW * (0.08 + i*0.14) + ((i*23)%19 - 9);
    const py = st + 20 + ((i*37) % Math.max(10, Math.floor(sandH * 0.55)));
    ctx.fillStyle = pebbleCols[i % pebbleCols.length];
    ctx.beginPath(); ctx.ellipse(px, py, 6 + (i%3)*2.5, 3.5 + (i%2), (i%3-1)*0.15, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(px - 1.5, py - 1, 2.5, 1.2, 0, 0, Math.PI*2); ctx.fill();
  }

  });

  // 8. Fiskar – lugn, mjuk styrfysik utan ryckiga vändningar
  const top = Math.max(54, aqH*0.14), bot = Math.max(top + 36, st - 28);
  const mx = clamp(aqW * 0.10, 42, 86);
  const sc = clamp(aqW/390, 0.85, 1.28);
  swimmers.forEach(s => {
    if(s.vx == null){ s.vx = (s.dir||1) * s.speed * 0.7; s.vy = 0; s.facing = s.dir||1; s.tilt = 0; s.turnCd = 0; s.bobPhase = s.phase; }
    if(s.def.shape === 'crab'){ walkCrab(s, dt, st, sc); return; }
    const critter = isCritter(s.def);
    // maneten och bläckfisken tar sig fram i stötar: fart när kroppen drar ihop sig, sedan glid
    const push = s.def.shape === 'jelly' ? 0.45 + 1.1 * Math.max(0, Math.sin(s.phase)) : s.def.shape === 'octo' ? 0.3 + 1.9 * Math.pow(Math.max(0, -Math.cos(s.phase)), 3) : 1;
    if(s.turnCd > 0) s.turnCd -= dt;

    // Leta närmaste matsmula
    let target = null, bd = 1e9;
    for(let i=0;i<bits.length;i++){
      const b = bits[i];
      if(b.y > st + 2) continue;
      const d = Math.hypot(b.x - s.x, b.y - s.y);
      if(d < bd){ bd = d; target = b; }
    }

    if(target && bd < 280){
      const dx = target.x - s.x, dy = target.y - s.y;
      const inv = bd > 1 ? 1 / bd : 0;
      const approach = bd < 40 ? clamp(0.45 + bd / 75, 0.45, 1) : 1;
      const sp = s.speed * 2.1 * approach * (critter ? 0.5 + push * 0.5 : 1);
      const steer = Math.min(1, dt * 4.2);
      s.vx += (dx * inv * sp - s.vx) * steer;
      s.vy += (dy * inv * sp - s.vy) * steer;
      if(bd < 24){
        eatBit(s, target);
        pickFishTarget(s, top, bot);
      }
    } else {
      if(s.tx == null || s.tx < mx*0.5 || s.tx > aqW - mx*0.5 || s.ty < top || s.ty > bot || Math.hypot(s.tx - s.x, s.ty - s.y) < 38){
        pickFishTarget(s, top, bot);
      }
      const dx = s.tx - s.x, dy = s.ty - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      const cruise = s.speed * clamp(0.55 + dist / 140, 0.6, 1.05) * push;
      const steer = Math.min(1, dt * 2.1);
      s.vx += ((dx / dist) * cruise - s.vx) * steer;
      s.vy += ((dy / dist) * cruise * 0.7 - s.vy) * steer;
    }

    // Mjuk väggbuffert så fiskarna aldrig fastnar eller studsar hårt
    if(s.x < mx) s.vx += (mx - s.x) * 2.2 * dt;
    else if(s.x > aqW - mx) s.vx -= (s.x - (aqW - mx)) * 2.2 * dt;
    if(s.y < top) s.vy += (top - s.y) * 2.5 * dt;
    else if(s.y > bot) s.vy -= (s.y - bot) * 2.5 * dt;

    // Uppdatera position med lätt vertikal gungning
    s.x = clamp(s.x + s.vx * dt, 22, Math.max(22, aqW - 22));
    s.y = clamp(s.y + (s.vy + Math.sin(t * 1.6 + s.bobPhase) * 4.5) * dt, top - 6, bot + 6);

    if(critter){
      if(s.def.shape === 'jelly') s.y = clamp(s.y + (1 - push) * 7 * dt, top - 6, bot + 6); // sjunker sakta mellan pulserna
      s.tilt += (clamp(s.vx / 60, -0.4, 0.4) - s.tilt) * Math.min(1, dt * 3);
      s.phase += dt * (s.def.shape === 'jelly' ? 2.6 : 3);
      drawFish(ctx, s.def, s.x, s.y, 1, s.phase, s.size * sc, 1, s.tilt);
      return;
    }

    // Hysteres + mjuk vändning så fisken aldrig fladdrar fram och tillbaka
    if(s.turnCd <= 0){
      if(s.dir === 1 && s.vx < -9){ s.dir = -1; s.turnCd = 0.65; }
      else if(s.dir === -1 && s.vx > 9){ s.dir = 1; s.turnCd = 0.65; }
    }
    s.facing += (s.dir - s.facing) * Math.min(1, dt * 6.5);
    const drawDir = Math.abs(s.facing) < 0.22 ? (s.facing >= 0 ? 0.22 : -0.22) : s.facing;

    // Mjuk lutning efter vertikal rörelse
    const wantTilt = clamp(s.vy / Math.max(28, Math.abs(s.vx) + 20) * 0.30, -0.26, 0.26);
    s.tilt += (wantTilt - s.tilt) * Math.min(1, dt * 5);

    const curSp = Math.hypot(s.vx, s.vy);
    s.phase += dt * (3.6 + curSp * 0.085);
    drawFish(ctx, s.def, s.x, s.y, drawDir, s.phase, s.size * sc, 1, s.tilt);
  });

  // 9. Fiskmat
  bits.forEach(b => { b.y += 24*dt; b.x += Math.sin(t*2.6 + b.y*0.05)*6*dt; });
  for(let i=bits.length-1;i>=0;i--) if(bits[i].y > st + 6) bits.splice(i,1);
  bits.forEach(b => {
    ctx.fillStyle = '#c98a3a'; ctx.beginPath(); ctx.arc(b.x, b.y, 3.3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f2c87d'; ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, 1.2, 0, Math.PI*2); ctx.fill();
  });

  // 10. Finare stigande bubblor med glanspunkt
  if(Math.random() < dt*2.6) bubbles.push({x: 16 + Math.random()*Math.max(10, aqW-32), y: st + 14, r: 1.8+Math.random()*4.8, v: 24+Math.random()*32, w: Math.random()*6.28});
  if(dl.some(d => d.id==='kista') && Math.random() < dt*1.8){ const k = dl.find(d => d.id==='kista'); bubbles.push({x: k.x + (Math.random()-.5)*18, y: st-16, r: 2+Math.random()*3.8, v: 28+Math.random()*16, w: Math.random()*6.28}); }
  for(let i=bubbles.length-1;i>=0;i--){
    const b = bubbles[i];
    b.y -= b.v*dt;
    b.x += Math.sin(t*2.1 + (b.w||0) + b.y*0.03)*9*dt;
    if(b.y < 6){ bubbles.splice(i,1); continue; }
    ctx.fillStyle = 'rgba(215,248,255,0.16)';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.58)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2); ctx.stroke();
    if(b.r >= 2.5){
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(b.x - b.r*0.32, b.y - b.r*0.32, Math.max(0.8, b.r*0.24), 0, Math.PI*2); ctx.fill();
    }
  }

  // 11. Svaga drivande ljuspartiklar i vattnet
  ctx.save();
  for(let i=0;i<20;i++){
    const mxp = ((i*113 + t*(4 + (i%4)*1.5)) % Math.max(1, aqW));
    const myp = 24 + ((i*79 + Math.sin(t*0.6 + i)*18 + st) % Math.max(40, st - 28));
    const ma = 0.14 + 0.12 * Math.sin(t*1.2 + i*1.9);
    ctx.fillStyle = 'rgba(220,252,255,' + ma.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(mxp, myp, 1.1 + (i%2)*0.7, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();

  // 10. Små texter (mynt från matade fiskar)
  for(let i=aqFloats.length-1;i>=0;i--){
    const f = aqFloats[i]; f.age += dt; f.y -= 26*dt;
    if(f.age > 1.4){ aqFloats.splice(i,1); continue; }
    ctx.save(); ctx.globalAlpha = clamp(1.4 - f.age, 0, 1);
    ctx.font = '900 18px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(80,50,0,.7)'; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = '#ffe27a'; ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }

  if(bubbles.length > 260) bubbles.splice(0, bubbles.length - 260);
  if(bits.length > 120) bits.splice(0, bits.length - 120);
}
function startAq(){ if(aqRunning) return; resizeAq(); syncSwimmers(); aqRunning = true; lastT = performance.now(); aqRaf = requestAnimationFrame(aqFrame); }
let aqRaf = 0;
function stopAq(){ aqRunning = false; cancelAnimationFrame(aqRaf); } // avbryt väntande bild, annars kan två loopar gå samtidigt
aq.addEventListener('pointerdown', e => {
  const r = aq.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  audio();
  if(aqEdit){
    const d = decoAt(x, y);
    if(d){ decoDrag = {key: d.key, dx: x - d.x}; try{ aq.setPointerCapture(e.pointerId); }catch(err){} sfx.swap(); }
    return;
  }
  if(y < sandTop() + 10){ for(let k=0;k<3;k++) bits.push({x: x + (k-1)*7, y: y + k*3}); sfx.blub(); }
});
aq.addEventListener('pointermove', e => {
  if(!aqEdit || !decoDrag) return;
  const r = aq.getBoundingClientRect();
  const x = e.clientX - r.left;
  const k = curTank();
  if(!isObj(k.decoPos)) k.decoPos = {};
  k.decoPos[decoDrag.key] = clamp((x - decoDrag.dx) / Math.max(1, aqW), 0.06, 0.94);
});
function endDecoDrag(){ if(decoDrag){ decoDrag = null; persist(); } }
aq.addEventListener('pointerup', endDecoDrag);
aq.addEventListener('pointercancel', endDecoDrag);
function relayoutAll(){
  try{
    if(aqRunning) resizeAq();
    if(G && $('#game').classList.contains('active')){ layoutBoard(); renderAll(); }
    if($('#sudoku').classList.contains('active')) sdkRender();
  }catch(e){}
}
window.addEventListener('resize', relayoutAll);
window.addEventListener('orientationchange', () => { relayoutAll(); setTimeout(relayoutAll, 150); setTimeout(relayoutAll, 450); });
try{ if(window.visualViewport) window.visualViewport.addEventListener('resize', relayoutAll); }catch(e){}
try{ const lmq = window.matchMedia('(orientation: landscape)'); if(lmq.addEventListener) lmq.addEventListener('change', () => { relayoutAll(); setTimeout(relayoutAll, 200); }); }catch(e){}
