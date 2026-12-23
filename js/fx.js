/* Bubbelviken – Effekter (v3.2): partiklar, ringar, skak och konfetti på en egen canvas över allt. */
'use strict';

const fxCv = document.createElement('canvas');
fxCv.id = 'fxCanvas';
fxCv.setAttribute('aria-hidden', 'true');
$('#app').appendChild(fxCv);
const fxc = fxCv.getContext('2d');
const fxParts = [];
let fxRunning = false, fxLast = 0, fxW = 0, fxH = 0, fxDpr = 1;
const fxCalm = (() => { try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } })();
// Färg per pjässort (samma ordning som PIECES)
const FX_COLORS = [
  ['#bdf0ff','#58c8f2','#ffffff'],   // bubblor
  ['#ffc6dc','#ff7fb0','#fff0f6'],   // snäckor
  ['#ffd28a','#ff9f2e','#fff3d6'],   // sjöstjärnor
  ['#f3e6ff','#c9a2ec','#ffffff'],   // pärlor
  ['#b8f5c4','#4cc46a','#eaffef'],   // tång
  ['#ffb3ba','#e8404f','#fff0f1'],   // koraller
];
function fxResize(){
  const r = $('#app').getBoundingClientRect();
  fxDpr = Math.min(window.devicePixelRatio || 1, 2);
  fxW = r.width; fxH = r.height;
  fxCv.width = Math.round(fxW * fxDpr); fxCv.height = Math.round(fxH * fxDpr);
  fxc.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
}
window.addEventListener('resize', fxResize);
fxResize();

function fxAdd(p){
  if(fxParts.length > 420) fxParts.splice(0, fxParts.length - 420);
  p.age = 0; fxParts.push(p);
  if(!fxRunning){ fxRunning = true; fxLast = performance.now(); requestAnimationFrame(fxFrame); }
}
function fxCellXY(r, c){
  const b = boardEl.getBoundingClientRect(), a = $('#app').getBoundingClientRect();
  return [b.left - a.left + (c + 0.5) * cell, b.top - a.top + (r + 0.5) * cell];
}
function fxColors(t){ return t >= 0 && t < FX_COLORS.length ? FX_COLORS[t] : t === STONE ? ['#cfd8de','#7f8d98','#ffffff'] : t === ALGAE ? ['#b6e34a','#5f9e1e','#eaffb0'] : t === URCHIN_FX ? ['#b06bff','#5b2a91','#f0d9ff'] : ['#fff27a','#ff9fc4','#7fdcff']; }

// Pjäs försvinner: gnistor i pjäsens färg + en liten ring
function fxBurst(x, y, t, big){
  const col = fxColors(t);
  const n = fxCalm ? 4 : (big ? 16 : 9);
  for(let i=0;i<n;i++){
    const a = Math.random() * Math.PI * 2, sp = (big ? 140 : 90) + Math.random() * 110;
    fxAdd({k:'dot', x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 40, r: 2 + Math.random()*3.2, col: col[i % 3], life: 0.45 + Math.random()*0.35, g: 260});
  }
  if(!fxCalm && Math.random() < 0.7) fxAdd({k:'star', x: x + (Math.random()-.5)*cell*.5, y: y + (Math.random()-.5)*cell*.5, r: 5 + Math.random()*5, col: '#ffffff', life: 0.45, rot: Math.random()*3});
  fxAdd({k:'ring', x, y, r: cell*0.2, r2: cell*(big ? 0.95 : 0.6), col: col[1], life: 0.32, w: big ? 4 : 2.5});
}
function fxBurstCell(r, c, t, big){ const [x, y] = fxCellXY(r, c); fxBurst(x, y, t, big); }
// Ny specialpjäs: stor glittrande ring
function fxSpecialCell(r, c){
  const [x, y] = fxCellXY(r, c);
  fxAdd({k:'ring', x, y, r: cell*0.3, r2: cell*1.6, col: '#fff3a0', life: 0.5, w: 5});
  if(!fxCalm) for(let i=0;i<8;i++){ const a = i*Math.PI/4; fxAdd({k:'star', x: x + Math.cos(a)*cell*0.55, y: y + Math.sin(a)*cell*0.55, r: 6, col: '#fff7c2', life: 0.6, rot: a, vx: Math.cos(a)*60, vy: Math.sin(a)*60}); }
}
// Sprängbomben: blixt, två tryckvågor och gnistor. rad = sprängradie i rutor.
function fxBlast(r, c, rad){
  const [x, y] = fxCellXY(r, c), R = cell * (rad + 0.7);
  fxAdd({k:'dot', x, y, vx: 0, vy: 0, r: R * 0.75, col: 'rgba(255,240,170,.75)', life: 0.22});
  fxAdd({k:'ring', x, y, r: cell*0.3, r2: R, col: '#ff8a1f', life: 0.45, w: 12});
  fxAdd({k:'ring', x, y, r: cell*0.1, r2: R*1.2, col: '#fff3a0', life: 0.6, w: 6});
  const n = fxCalm ? 6 : 34;
  for(let i=0;i<n;i++){ const a = Math.random()*Math.PI*2, sp = 140 + Math.random()*300; fxAdd({k: i%3 ? 'dot' : 'star', x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 40, r: 3 + Math.random()*4, col: ['#ffd45e','#ff7b3a','#ffffff'][i%3], life: 0.5 + Math.random()*0.4, g: 300, rot: a}); }
}
// Uppstigande bubblor från en punkt
function fxBubbles(x, y, n){
  for(let i=0;i<(fxCalm ? 2 : n);i++) fxAdd({k:'bub', x: x + (Math.random()-.5)*30, y, vx: (Math.random()-.5)*20, vy: -60 - Math.random()*90, r: 3 + Math.random()*6, col: 'rgba(230,250,255,.85)', life: 1 + Math.random()*0.8, g: -20, ph: Math.random()*6});
}
// Skaka brädet vid stora smällar
function fxShake(level){
  if(fxCalm) return;
  const w = $('.board-wrap'); if(!w) return;
  w.classList.remove('shake1','shake2'); void w.offsetWidth;
  w.classList.add(level >= 2 ? 'shake2' : 'shake1');
  setTimeout(() => w.classList.remove('shake1','shake2'), 420);
}
// Vinst: konfetti och bubblor över hela skärmen
function fxConfetti(){
  const cols = ['#ffd45e','#7ed957','#5cc8ff','#ff8fbf','#c9a2ec','#ffb347','#ffffff'];
  const n = fxCalm ? 20 : 120;
  for(let i=0;i<n;i++){
    fxAdd({k:'conf', x: Math.random()*fxW, y: -20 - Math.random()*fxH*0.4, vx: (Math.random()-.5)*80, vy: 120 + Math.random()*160, w: 6 + Math.random()*6, h: 9 + Math.random()*8, rot: Math.random()*6, vr: (Math.random()-.5)*10, col: cols[i % cols.length], life: 2.6 + Math.random()*1.4, g: 30, ph: Math.random()*6});
  }
  for(let i=0;i<(fxCalm ? 4 : 24);i++) fxAdd({k:'bub', x: Math.random()*fxW, y: fxH + 10, vx: 0, vy: -120 - Math.random()*160, r: 4 + Math.random()*10, col: 'rgba(230,250,255,.8)', life: 3, g: -10, ph: Math.random()*6});
}

function fxStarPath(x, y, r, rot){
  fxc.beginPath();
  for(let i=0;i<8;i++){ const a = rot + i*Math.PI/4, rr = i % 2 ? r*0.32 : r; fxc.lineTo(x + Math.cos(a)*rr, y + Math.sin(a)*rr); }
  fxc.closePath();
}
function fxFrame(ts){
  const dt = Math.min(0.05, (ts - fxLast) / 1000 || 0.016); fxLast = ts;
  if(fxCv.width !== Math.round(fxW * fxDpr) || !fxW) fxResize();
  fxc.clearRect(0, 0, fxW, fxH);
  for(let i=fxParts.length-1;i>=0;i--){
    const p = fxParts[i];
    p.age += dt;
    const f = p.age / p.life;
    if(f >= 1){ fxParts.splice(i, 1); continue; }
    if(p.vx != null){ p.x += p.vx*dt; p.y += p.vy*dt; }
    if(p.g) p.vy += p.g*dt;
    fxc.globalAlpha = p.k === 'conf' ? Math.min(1, (1 - f) * 3) : 1 - f*f;
    if(p.k === 'dot'){
      fxc.fillStyle = p.col; fxc.beginPath(); fxc.arc(p.x, p.y, p.r * (1 - f*0.5), 0, Math.PI*2); fxc.fill();
    } else if(p.k === 'ring'){
      fxc.strokeStyle = p.col; fxc.lineWidth = p.w * (1 - f); fxc.beginPath(); fxc.arc(p.x, p.y, p.r + (p.r2 - p.r) * (1 - (1-f)*(1-f)), 0, Math.PI*2); fxc.stroke();
    } else if(p.k === 'star'){
      fxc.fillStyle = p.col; fxStarPath(p.x, p.y, p.r * Math.sin(Math.PI * Math.min(1, f*1.2)), (p.rot||0) + f*2); fxc.fill();
    } else if(p.k === 'bub'){
      p.x += Math.sin(p.age*4 + p.ph) * 18 * dt;
      fxc.strokeStyle = p.col; fxc.lineWidth = 1.6; fxc.beginPath(); fxc.arc(p.x, p.y, p.r, 0, Math.PI*2); fxc.stroke();
      fxc.fillStyle = 'rgba(255,255,255,.55)'; fxc.beginPath(); fxc.arc(p.x - p.r*0.35, p.y - p.r*0.35, p.r*0.25, 0, Math.PI*2); fxc.fill();
    } else if(p.k === 'conf'){
      p.rot += p.vr*dt; p.x += Math.sin(p.age*3 + p.ph) * 40 * dt;
      fxc.save(); fxc.translate(p.x, p.y); fxc.rotate(p.rot); fxc.scale(1, Math.abs(Math.cos(p.age*5 + p.ph)) * 0.8 + 0.2);
      fxc.fillStyle = p.col; fxc.fillRect(-p.w/2, -p.h/2, p.w, p.h); fxc.restore();
    }
  }
  fxc.globalAlpha = 1;
  if(fxParts.length) requestAnimationFrame(fxFrame);
  else { fxRunning = false; fxc.clearRect(0, 0, fxW, fxH); }
}

/* ---------------- v3.3: insamlade pjäser flyger till målräknaren ---------------- */
let flyersLive = 0;
function flyToGoal(gi, r, c, svg){
  try{
    if(flyersLive > 16) return;
    const box = $('#hudGoals'); if(!box || !$('#game').classList.contains('active')) return;
    const tgt = box.querySelector('.goal[data-gi="' + gi + '"] svg') || box.querySelector('.goal[data-gi="' + gi + '"]');
    if(!tgt) return;
    const a = $('#app').getBoundingClientRect(), tr = tgt.getBoundingClientRect();
    const [x0, y0] = fxCellXY(r, c);
    const x1 = tr.left - a.left + tr.width/2, y1 = tr.top - a.top + tr.height/2;
    const sz = cell * 0.9;
    const f = document.createElement('div');
    f.className = 'flyer'; f.innerHTML = svg;
    f.style.width = sz + 'px'; f.style.height = sz + 'px';
    $('#app').appendChild(f);
    flyersLive++;
    const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 120, my = Math.min(y0, y1) - 40 - Math.random() * 60;
    const k = tr.width / sz;
    const anim = f.animate([
      {transform: 'translate(' + (x0 - sz/2) + 'px,' + (y0 - sz/2) + 'px) scale(1)', opacity: 1},
      {transform: 'translate(' + (x0 - sz/2) + 'px,' + (y0 - sz/2 - 14) + 'px) scale(1.25)', opacity: 1, offset: 0.15},
      {transform: 'translate(' + (mx - sz/2) + 'px,' + (my - sz/2) + 'px) scale(1)', opacity: 1, offset: 0.55},
      {transform: 'translate(' + (x1 - sz/2) + 'px,' + (y1 - sz/2) + 'px) scale(' + Math.max(0.35, k).toFixed(2) + ')', opacity: 0.9}
    ], {duration: 620 + Math.random() * 220, easing: 'cubic-bezier(.45,.05,.55,.95)', delay: Math.random() * 120, fill: 'forwards'});
    const done = () => {
      f.remove(); flyersLive--;
      const g = box.querySelector('.goal[data-gi="' + gi + '"]');
      if(g){ g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); }
      fxAdd({k:'ring', x: x1, y: y1, r: 4, r2: 26, col: '#ffffff', life: 0.3, w: 3});
      sfx.tick();
    };
    anim.onfinish = done; anim.oncancel = done;
  }catch(e){}
}

/* ---------------- Mynt flyger till plånboken ---------------- */
function flyCoins(fromEl, n){
  try{
    const a = $('#app').getBoundingClientRect();
    const fr = fromEl.getBoundingClientRect();
    const to = Array.from(document.querySelectorAll('.screen.active [data-coins]'))[0];
    if(!to) return;
    const tr = to.parentElement.querySelector('.coin').getBoundingClientRect();
    const count = Math.min(14, Math.max(4, Math.round(n / 15)));
    for(let i=0;i<count;i++){
      const f = document.createElement('div'); f.className = 'flyer coinfly';
      $('#app').appendChild(f);
      const x0 = fr.left - a.left + fr.width*0.3 + Math.random()*fr.width*0.4, y0 = fr.top - a.top + fr.height/2;
      const x1 = tr.left - a.left + tr.width/2, y1 = tr.top - a.top + tr.height/2;
      const mx = x0 + (Math.random()-0.5)*160, my = y0 - 60 - Math.random()*80;
      const anim = f.animate([
        {transform: 'translate(' + (x0-12) + 'px,' + (y0-12) + 'px) scale(.4)', opacity: 0},
        {transform: 'translate(' + (mx-12) + 'px,' + (my-12) + 'px) scale(1.2)', opacity: 1, offset: 0.4},
        {transform: 'translate(' + (x1-12) + 'px,' + (y1-12) + 'px) scale(.8)', opacity: 1}
      ], {duration: 700 + i*45, easing: 'cubic-bezier(.5,0,.5,1)', delay: 250 + i*60, fill: 'both'});
      anim.onfinish = () => { f.remove(); sfx.tick(); const c = to.parentElement; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); };
    }
  }catch(e){}
}

/* ---------------- Liv på brädet ----------------
   Några pjäser i taget rör sig och glittrar en kort stund, och däremellan står brädet helt stilla.
   Att animera alla 64 pjäser hela tiden gjorde telefonerna varma. */
setInterval(() => {
  try{
    if(fxCalm || idleOn || !G || G.over || G.busy || !$('#game').classList.contains('active') || document.hidden) return;
    if($('#modalBg').classList.contains('show')) return;
    for(let k=0;k<5;k++){
      const r = Math.floor(Math.random()*ROWS), c = Math.floor(Math.random()*COLS), p = G.board[r] && G.board[r][c];
      if(!p || p.t < 0) continue;
      const el = els.get(p.id);
      if(el && !el.classList.contains('live')){ el.classList.add('live'); setTimeout(() => el.classList.remove('live'), 1150); }
      if(k > 1) continue;
      const [x, y] = fxCellXY(r, c);
      fxAdd({k:'star', x: x + (Math.random()-.5)*cell*0.6, y: y + (Math.random()-.5)*cell*0.6, r: 4 + Math.random()*4, col: '#ffffff', life: 0.7, rot: Math.random()*3});
    }
  }catch(e){}
}, 3000);
