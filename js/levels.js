/* Bubbelviken – Banorna (LEVELS). */
'use strict';

/* ---------------- Banor ---------------- */
const ROWS = 8, COLS = 8, BOMB = -1;
// Mål: bit = samla pjäser av en sort, sand = tvätta bort sand på botten.
// Sand: '1111' betyder sand på de fyra mittersta kolumnerna, varje tecken = antal lager (0–2).
const LEVELS = [
  {moves:20, goals:[{bit:0,n:14}]},
  {moves:20, goals:[{bit:1,n:16},{bit:4,n:12}]},
  {moves:26, goals:[{sand:1}], sand:['00111100','00111100']},
  {moves:22, goals:[{bit:2,n:18},{bit:3,n:18}]},
  {moves:24, goals:[{bit:5,n:20}], sand:['01000010','01000010']},
  {moves:24, goals:[{bit:0,n:20},{bit:1,n:20},{bit:2,n:16}]},
  {moves:30, goals:[{sand:1}], sand:['01111110','01111110']},
  {moves:24, goals:[{bit:3,n:22},{bit:4,n:22}]},
  {moves:26, goals:[{bit:5,n:18},{sand:1}], sand:['00011000','00111100','01111110']},
  {moves:26, goals:[{bit:0,n:24},{bit:2,n:24},{bit:4,n:20}]},
  {moves:32, goals:[{sand:1}], sand:['01111110','01111110']},
  {moves:25, goals:[{bit:1,n:24},{bit:3,n:24}]},
  {moves:32, goals:[{bit:0,n:22},{bit:5,n:22},{sand:1}], sand:['01000010','01100110']},
  {moves:27, goals:[{bit:2,n:26},{bit:4,n:26},{bit:1,n:20}]},
  {moves:32, goals:[{sand:1},{bit:3,n:20}], sand:['01111110','01111110','00111100']},
  {moves:28, goals:[{bit:0,n:28},{bit:1,n:28},{bit:2,n:24},{bit:5,n:24}]},
  {moves:34, goals:[{sand:1}], sand:['02111120','01111110','02111120']},
  {moves:30, goals:[{bit:0,n:26},{bit:3,n:26},{bit:4,n:26},{sand:1}], sand:['00111100','01111110','00111100']},
  {moves:30, goals:[{bit:1,n:30},{bit:2,n:30},{bit:5,n:30}]},
  {moves:36, goals:[{sand:1},{bit:0,n:24},{bit:4,n:24}], sand:['02111120','01111110','01111110']},
];
