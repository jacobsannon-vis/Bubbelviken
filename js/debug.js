/* Bubbelviken – Testkrokar (window.__bv). */
'use strict';

/* För testning */
window.__bv = {
  get G(){ return G; }, get save(){ return save; }, LEVELS, getLevel,
  startLevel, findHint: () => G && findHint(G.board), show,
  setCoins(n){ save.coins = n; persist(); updateCoins(); },
  swap: (a,b,c,d) => trySwap(a,b,c,d),
  cellInfo: () => ({cell, rect: boardEl.getBoundingClientRect().toJSON()}),
  swimmers: () => swimmers.length,
  swimmerStates: () => swimmers.map(s => ({ id: s.def.id, x: Math.round(s.x), y: Math.round(s.y), vx: +(s.vx||0).toFixed(1), vy: +(s.vy||0).toFixed(1), dir: s.dir, facing: +(s.facing||s.dir).toFixed(2) })),
  bits: () => bits.length,
  encodeSave, decodeSave, errCount: () => errCount,
  sdk: () => ({ save: {credits: save.sudokuCredits, solved: save.sudokuSolved, purchases: save.purchases}, sudoku: save.sudoku, sel: sdkSel }),
  sdkCount, sdkGenerate,
};
