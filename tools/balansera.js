/* Räknar fram antalet drag för bana 11–1000 och skriver js/balans.js.
   Kör:  node tools/balansera.js [antal spel per bana] [från bana] [till bana]
   Boten spelar varje bana många gånger. Dragen sätts så att boten klarar banan lagom ofta (targetWin).
   Varianter som kräver orimligt få eller många drag byts mot en annan variant av samma bana. */
'use strict';
const {Worker, isMainThread, parentPort, workerData} = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os');
const {loadGame} = require('./simulera.js');
const FROM = 10, TO = 1000, LO = 15, HI = 34, CAP = 60;

// Hur ofta boten ska klara banan. En människa som tänker efter klarar den oftare:
// gamla bana 33 klarade boten 57 % av gångerna, och den tyckte Jacob var lätt.
function targetWin(i, tier){
  const nr = i + 1;
  if(nr <= 20) return 0.72 - (nr - 11) * 0.015;
  const ramp = Math.min(1, (nr - 21) / 60);
  if(nr === 35) return 0.75;                              // här fastnade Jacob
  if(nr <= 26 || nr === 34 || nr === 36) return 0.65;     // nya hinder för första gången
  if(tier === 2) return 0.32 - 0.07 * ramp;
  if(tier === 1) return 0.45 - 0.07 * ramp;
  if(nr % 10 === 1 && nr > 30) return 0.55 - 0.05 * ramp; // andrum efter en supersvår bana
  return 0.5 - 0.1 * ramp;
}
async function measure(g, i, variant, games){
  g.levelCache_set(i, variant);
  const used = [];
  for(let k=0;k<games;k++) used.push((await g.botPlay(i, CAP)).used);
  used.sort((a, b) => a - b);
  return used[Math.min(games - 1, Math.max(0, Math.ceil(games * targetWin(i, g.levelTier(i))) - 1))];
}
async function work({start, end, stride, games}){
  const g = loadGame();
  require('vm').runInContext('globalThis.levelCache_set = (i, v) => levelCache.set(i, buildLevel(i, v, 0));', g);
  for(let i=start;i<end;i+=stride){
    let best = null;
    for(let v=0; v < (i < 20 ? 1 : 12); v++){
      const rough = i < 20 ? 0 : await measure(g, i, v, Math.ceil(games / 5));
      if(best && (rough < LO || rough > HI)) continue;
      const m = await measure(g, i, v, games);
      const off = Math.max(0, LO - m, m - HI);
      if(!best || off < best.off) best = {i, v, m, off};
      if(!off) break;
    }
    parentPort.postMessage(best);
  }
}
if(!isMainThread) work(workerData);
else {
  const games = +process.argv[2] || 100, out = [], n = os.cpus().length;
  const first = (+process.argv[3] || FROM + 1) - 1, last = +process.argv[4] || TO;
  let left = n;
  for(let k=0;k<n;k++) new Worker(__filename, {workerData: {start: first + k, end: last, stride: n, games}})
    .on('message', b => { out[b.i - FROM] = b; })
    .on('error', e => { console.error(e); process.exit(1); })
    .on('exit', () => { if(--left) return;
      const old = require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../js/balans.js'), 'utf8') + ';BALANS');
      let code = '';
      for(let i=FROM;i<TO;i++){ const b = out[i - FROM]; code += b ? b.m.toString(36).padStart(2, '0') + b.v.toString(36) : old.substr((i - FROM) * 3, 3); }
      fs.writeFileSync(path.join(__dirname, '../js/balans.js'), "/* Bubbelviken – Antal drag och variant för bana 11–1000. Skapas av tools/balansera.js, ändra inte för hand. */\n'use strict';\nconst BALANS = '" + code + "';\n");
      const ms = out.filter(Boolean).map(b => b.m).sort((a, b) => a - b);
      console.log('Drag: min', ms[0], 'median', ms[ms.length >> 1], 'max', ms[ms.length - 1], '· utanför gränserna:', out.filter(b => b.off).map(b => b.i + 1 + ':' + b.m).join(' ') || 'inga');
    });
}
