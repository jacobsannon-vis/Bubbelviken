/* Kör spelets riktiga logik utan skärm, med en bot som spelar ungefär som en van spelare.
   Används av balansera.js för att mäta hur svåra banorna är. Ingår inte i själva spelet. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

function loadGame(root = path.join(__dirname, '..')){
  const noop = () => {};
  const any = new Proxy(function(){}, {get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k === 'length' ? 0 : any, set: () => true, apply: () => any});
  const ctx = vm.createContext({console, document: {addEventListener: noop, querySelector: () => any, querySelectorAll: () => [], createElement: () => any}, window: any, setTimeout: noop, clearTimeout: noop, setInterval: noop, requestAnimationFrame: noop,
    sfx: new Proxy({}, {get: () => noop}), save: {stars: {}, seenTips: {}}, persist: noop, show: noop, modal: noop, toast: noop, audio: noop, clearActiveGame: noop,
    fxBurstCell: noop, fxShake: noop, fxBlast: noop, fxSpecialCell: noop, flyToGoal: noop, fxCellXY: () => [0, 0], fxAdd: noop, gameBgCheer: noop, logError: e => { throw e; }});
  const files = ['util', 'pieces', 'balans', 'levels', 'engine', 'hinder', 'board', 'moves'];
  for(const f of files){
    const p = path.join(root, 'js', f + '.js'); if(!fs.existsSync(p)) continue;
    let src = fs.readFileSync(p, 'utf8');
    if(f === 'util') src = src.replace(/const sleep = .*/, 'const sleep = () => undefined;');
    vm.runInContext(src, ctx, {filename: f + '.js'});
  }
  vm.runInContext(`
    for(const n of ['renderAll','renderHUD','renderGoals','drawBackground','layoutBoard','refreshPieceEl','scoreText','floatText','banner','comboFlash','showLevelStart','saveActiveGame','popPiece','pos','checkEnd','mineTip','clearHint'])
      globalThis[n] = () => {};
    levelIntro = () => true;
    makePieceEl = () => ({style: {}, classList: {add(){}, remove(){}}});
  `, ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8'), ctx, {filename: 'bot.js'});
  return ctx;
}
module.exports = {loadGame};
