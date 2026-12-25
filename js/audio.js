/* Bubbelviken – Ljud och musik (skapas i koden med WebAudio, inga ljudfiler). */
'use strict';

/* ---------------- Ljud (skapas i koden) ---------------- */
let soundUntil = 0;
let actx = null, sfxBus = null, musicBus = null, masterBus = null;
function audio(){
  try{
    if(!actx){
      const AC = window.AudioContext||window.webkitAudioContext;
      if(AC){ actx = new AC(); buildBuses(actx); }
    }
    if(actx && actx.state==='suspended'){ const p = actx.resume(); if(p && p.catch) p.catch(()=>{}); }
  }catch(e){ actx = null; }
  return actx;
}
// Mjuk ekobuss så att ljuden låter "under vattnet" och rundare
function buildBuses(a){
  try{
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    masterBus = a.createGain(); masterBus.gain.value = save.sound ? 1 : 0;
    comp.connect(masterBus); masterBus.connect(a.destination);
    const dry = a.createGain(); dry.gain.value = 1; dry.connect(comp);
    const delay = a.createDelay(1); delay.delayTime.value = 0.19;
    const fb = a.createGain(); fb.gain.value = 0.28;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const wet = a.createGain(); wet.gain.value = 0.22;
    delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(wet); wet.connect(comp);
    sfxBus = a.createGain(); sfxBus.connect(dry); sfxBus.connect(delay);
    musicBus = a.createGain(); musicBus.gain.value = musicOn() ? MUSIC_VOL : 0; musicBus.connect(dry); musicBus.connect(delay);
  }catch(e){ sfxBus = musicBus = masterBus = null; }
}
function tone(freq, dur, type='sine', vol=0.15, delay=0, slide=0, bus){
  if(!save.sound && bus !== 'music') return; const a = audio(); if(!a) return;
  soundUntil = Math.max(soundUntil, Date.now() + (delay + dur) * 1000 + 2500);
  try{
  const t = a.currentTime + delay; const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq+slide), t+dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.01); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect((bus === 'music' ? musicBus : sfxBus) || a.destination); o.start(t); o.stop(t+dur+0.02);
  }catch(e){}
}
// Pentatonisk skala: allt som spelas låter bra tillsammans
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.5, 1174.7, 1318.5, 1568.0, 1760.0];
function blop(freq, vol=0.12, delay=0){ tone(freq, 0.13, 'sine', vol, delay, freq*0.9); }
const sfx = {
  swap(){ tone(380,.09,'triangle',.07,0,140); },
  bad(){ tone(220,.12,'triangle',.07,0,-60); tone(180,.14,'triangle',.05,.08,-40); },
  match(n){ const k = Math.min(n, 6); blop(PENTA[k]*0.5, .14); tone(PENTA[k+2], .18, 'sine', .08, .04); tone(PENTA[k+4], .22, 'triangle', .04, .08); },
  chain(n){ const k = Math.min(n, 5); [0,2,4].forEach((d,i) => tone(PENTA[k+d], .2, 'triangle', .06, i*.06)); },
  special(){ tone(260,.3,'sawtooth',.035,0,900); tone(520,.25,'sine',.06,.03,700); },
  create(){ [0,2,4,5].forEach((d,i) => tone(PENTA[d]*1.5, .16, 'sine', .07, i*.045)); },
  win(){ [0,2,4,5,7,9].forEach((d,i)=>{ tone(PENTA[d],.32,'triangle',.11,i*.11); tone(PENTA[d]*0.5,.4,'sine',.06,i*.11); }); tone(PENTA[9]*1.5,.6,'sine',.05,.75); },
  lose(){ [392,349.2,329.6,261.6].forEach((f,i)=>tone(f,.32,'sine',.1,i*.17)); },
  buy(){ tone(880,.1,'sine',.12); tone(1320,.16,'sine',.1,.08); tone(1760,.2,'triangle',.05,.16); },
  boom(){ tone(150,.5,'sawtooth',.1,0,-105); tone(75,.6,'sine',.24,0,-32); tone(900,.18,'triangle',.05,0,-700); },
  stone(){ tone(140,.14,'triangle',.14,0,-50); tone(95,.12,'square',.035,.02,-20); },
  net(){ tone(300,.08,'triangle',.08,0,-120); tone(450,.1,'triangle',.06,.05,-150); },
  algae(){ tone(170,.22,'sine',.09,0,70); tone(230,.18,'triangle',.04,.08,60); },
  sting(){ tone(520,.12,'square',.05,0,-260); tone(260,.28,'sawtooth',.06,.08,-140); },
  chest(){ [0,2,4,7].forEach((d,i)=>tone(PENTA[d]*1.5,.22,'triangle',.08,i*.07)); tone(120,.2,'sine',.14,0,-30); },
  combo(){ [0,2,4,7,9].forEach((d,i)=>tone(PENTA[d],.18,'square',.035,i*.045)); tone(110,.5,'sine',.15,0,-50); },
  fest(){ blop(1100 + Math.random()*500, .08); },
  tick(){ tone(1400 + Math.random()*300, .05, 'sine', .035); },
  cheer(){ [0,4,7].forEach((d,i)=>blop(PENTA[d+2], .07, i*.07)); },
  blub(){ blop(600 + Math.random()*250, .09); },
};

/* ---------------- Bakgrundsmusik: lugn, genererad i koden ---------------- */
// Ackordföljd (Cmaj7 – Am7 – Fmaj7 – G6), spelas som mjuka mattor och ett stilla arpeggio.
const MUSIC_CHORDS = [
  [130.81, 164.81, 196.00, 246.94],
  [110.00, 130.81, 164.81, 196.00],
  [87.31, 130.81, 174.61, 220.00],
  [98.00, 146.83, 196.00, 246.94],
];
const MUSIC_VOL = 0.55;
let musicTimer = null, musicStep = 0, musicNext = 0;
function musicOn(){ return save.sound && save.music !== false; }
function startMusic(){
  if(musicTimer || !musicOn() || document.visibilityState === 'hidden') return;
  const a = audio(); if(!a || !musicBus) return;
  musicNext = a.currentTime + 0.2;
  musicTimer = setInterval(musicTick, 150);
}
function stopMusic(){ clearInterval(musicTimer); musicTimer = null; }
function musicTick(){
  const a = actx; if(!a || !musicOn()){ stopMusic(); return; }
  while(musicNext < a.currentTime + 0.5){
    const beat = 0.42;
    const ch = MUSIC_CHORDS[Math.floor(musicStep / 8) % MUSIC_CHORDS.length];
    const i = musicStep % 8;
    const delay = Math.max(0, musicNext - a.currentTime);
    if(i === 0){
      // matta: två lätt förstämda toner per ackordton, lång och mjuk
      ch.forEach(f => { pad(f, beat*8, delay); });
    }
    if(i !== 3 && i !== 7 && Math.random() < 0.8){
      const f = ch[(i * 3 + Math.floor(Math.random()*2)) % 4] * 4;
      tone(f, 0.9, 'sine', 0.035, delay, 0, 'music');
    }
    musicNext += beat; musicStep++;
  }
}
function pad(f, dur, delay){
  const a = actx; if(!a || !musicBus) return;
  try{
    const t = a.currentTime + delay;
    [-4, 4].forEach(det => {
      const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
      lp.type = 'lowpass'; lp.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + dur*0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
    });
  }catch(e){}
}
// Ljud av/på. Toner som redan är inlagda tystas direkt via bussarna, annars klingar musikmattan i flera sekunder.
function syncSound(){
  if(actx){
    const t = actx.currentTime;
    if(masterBus) masterBus.gain.setTargetAtTime(save.sound ? 1 : 0, t, 0.02);
    if(musicBus) musicBus.gain.setTargetAtTime(musicOn() ? MUSIC_VOL : 0, t, 0.02);
  }
  if(!musicOn()) stopMusic();
  $$('[data-sound]').forEach(b => {
    b.textContent = save.sound ? '🔊' : '🔇';
    b.classList.toggle('off', !save.sound);
    b.setAttribute('aria-label', save.sound ? 'Stäng av ljudet' : 'Sätt på ljudet');
  });
}
function setSound(on){
  save.sound = on; persist(); syncSound();
  if(on){ startMusic(); sfx.blub(); }
}
// Musiken får bara starta efter en användarberöring (krav i Safari)
document.addEventListener('pointerdown', () => { if(musicOn()) startMusic(); }, {passive:true});
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') stopMusic(); });
// Stäng av ljudmotorn när inget spelas (annars räknar den på i tysthet) och när appen ligger i bakgrunden. audio() väcker den igen.
function audioSleep(){ try{ if(actx && actx.state === 'running'){ const p = actx.suspend(); if(p && p.catch) p.catch(()=>{}); } }catch(e){} }
setInterval(() => { if(!musicTimer && Date.now() > soundUntil && Date.now() - lastTouch > 3000) audioSleep(); }, 3000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') audioSleep(); });
