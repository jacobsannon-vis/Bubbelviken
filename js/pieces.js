/* Bubbelviken – Pjäsernas grafik (original-SVG). */
'use strict';

/* ---------------- Pjäser (original-SVG) ---------------- */
const PIECES = [
  {id:'bubbla', name:'Bubblor', svg:'<defs><radialGradient id="gBub" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bdeeff"/><stop offset="1" stop-color="#2aa6e0"/></radialGradient></defs><circle cx="50" cy="52" r="36" fill="url(#gBub)" stroke="#1376ad" stroke-width="3"/><ellipse cx="37" cy="37" rx="10" ry="6" fill="#fff" opacity=".9" transform="rotate(-35 37 37)"/><circle cx="66" cy="66" r="4" fill="#fff" opacity=".5"/>'},
  {id:'snäcka', name:'Snäckor', svg:'<path d="M50 88 C20 84 10 58 22 36 C32 18 62 12 78 28 C90 40 86 60 72 66 C60 71 48 64 50 54 C52 46 62 44 66 50" fill="#ff9fc4" stroke="#b83b6f" stroke-width="3" stroke-linejoin="round"/><path d="M50 88 C20 84 10 58 22 36 C32 18 62 12 78 28" fill="none" stroke="#ffd3e4" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M30 50 C40 44 50 50 50 60 M40 30 C52 30 62 40 62 52" fill="none" stroke="#d4578a" stroke-width="2.5" stroke-linecap="round"/><path d="M22 36 L14 26 M30 26 L27 14 M44 20 L46 9" stroke="#b83b6f" stroke-width="3" stroke-linecap="round"/>'},
  {id:'sjöstjärna', name:'Sjöstjärnor', svg:(()=>{let p='';for(let i=0;i<10;i++){const r=i%2?19:40;const a=-Math.PI/2+i*Math.PI/5;p+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(52+r*Math.sin(a)).toFixed(1);}return '<path d="'+p+'Z" fill="#ff9f2e" stroke="#b85c06" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="52" r="6" fill="#ffd28a"/><circle cx="50" cy="36" r="2.5" fill="#c9660a"/><circle cx="36" cy="58" r="2.5" fill="#c9660a"/><circle cx="64" cy="58" r="2.5" fill="#c9660a"/>';})()},
  {id:'pärla', name:'Pärlor', svg:'<defs><radialGradient id="gPearl" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#f3e6ff"/><stop offset="1" stop-color="#b48bd6"/></radialGradient></defs><circle cx="50" cy="52" r="35" fill="url(#gPearl)" stroke="#7b52a3" stroke-width="3"/><ellipse cx="38" cy="38" rx="9" ry="6" fill="#fff" transform="rotate(-40 38 38)"/><path d="M62 70 A24 24 0 0 0 74 52" fill="none" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>'},
  {id:'tång', name:'Sjötång', svg:'<path d="M50 90 C30 76 26 60 40 48 C52 38 36 26 48 10 C56 24 70 30 62 46 C56 58 72 62 66 76 C62 84 56 88 50 90Z" fill="#4cc46a" stroke="#1f7a3a" stroke-width="3" stroke-linejoin="round"/><path d="M50 86 C44 70 54 60 50 46 C47 36 52 28 50 16" fill="none" stroke="#9be8a8" stroke-width="3" stroke-linecap="round"/><path d="M30 90 L70 90" stroke="#1f7a3a" stroke-width="4" stroke-linecap="round"/>'},
  {id:'korall', name:'Koraller', svg:'<path d="M44 90 L44 64 C44 56 34 54 32 44 C30 34 36 30 34 20 M44 64 C52 60 56 52 56 44 M56 90 L56 70 C56 60 66 58 68 48 C70 38 64 34 68 22 M56 70 C50 66 48 60 48 56" fill="none" stroke="#e8404f" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 86 L44 66 M57 86 L57 72" stroke="#ff8b95" stroke-width="3" stroke-linecap="round" opacity=".8"/><ellipse cx="50" cy="91" rx="22" ry="5" fill="#8a5a3a"/>'},
];
const NP = PIECES.length;
function pieceSVG(t, sp, tick){
  // Specialbrickor (v2.7): mjuk aura bakom pjäsen + rena, rundade pilar vid kanterna
  let back = '', front = '';
  const chev = (d) => '<path d="'+d+'" fill="#fff" stroke="#e07800" stroke-width="4" stroke-linejoin="round"/>';
  if(sp === 'h'){
    back = '<g class="sp-glow"><rect x="3" y="24" width="94" height="56" rx="28" fill="#ffd84a" opacity=".6"/><rect x="10" y="32" width="80" height="40" rx="20" fill="#fff7cf" opacity=".6"/></g>';
    front = '<g class="sp-pulse">'+chev('M3 52 L21 36 L21 68 Z')+chev('M97 52 L79 36 L79 68 Z')+'</g>';
  } else if(sp === 'v'){
    back = '<g class="sp-glow"><rect x="22" y="3" width="56" height="94" rx="28" fill="#ffd84a" opacity=".6"/><rect x="30" y="10" width="40" height="80" rx="20" fill="#fff7cf" opacity=".6"/></g>';
    front = '<g class="sp-pulse">'+chev('M50 3 L34 21 L66 21 Z')+chev('M50 99 L34 81 L66 81 Z')+'</g>';
  } else if(sp === 'b'){
    back = '<g class="sp-glow"><circle cx="50" cy="51" r="46" fill="#ffd7f0" opacity=".5"/><circle cx="50" cy="51" r="38" fill="#fff4fb" opacity=".55"/></g>';
    const star = (x,y) => '<path d="M'+x+' '+(y-8)+' L'+(x+2.5)+' '+(y-2.5)+' L'+(x+8)+' '+y+' L'+(x+2.5)+' '+(y+2.5)+' L'+x+' '+(y+8)+' L'+(x-2.5)+' '+(y+2.5)+' L'+(x-8)+' '+y+' L'+(x-2.5)+' '+(y-2.5)+' Z" fill="#fff" stroke="#d63c8f" stroke-width="2" stroke-linejoin="round"/>';
    front = '<g class="sp-pulse"><circle cx="50" cy="51" r="45" fill="none" stroke="#ff6fb5" stroke-width="3.5" opacity=".85"/>'+star(12,12)+star(88,12)+star(12,90)+star(88,90)+'</g>';
  }
  return '<svg viewBox="0 0 100 100" aria-hidden="true">'+back+'<g class="pb pb'+t+'">'+PIECES[t].svg+'</g>'+front+(tick ? urchinOverlay(tick) : '')+'</svg>';
}
function bombSVG(){
  let rays = '';
  for(let i=0;i<8;i++){ const a=i*Math.PI/4; rays += '<circle cx="'+(50+30*Math.cos(a)).toFixed(1)+'" cy="'+(51+30*Math.sin(a)).toFixed(1)+'" r="7" fill="'+['#7fdcff','#ff9fc4','#ffb347','#e2c6ff','#7fe096','#ff7b86','#fff27a','#9fd0ff'][i]+'"/>'; }
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="gBomb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#5a6a8a"/><stop offset="1" stop-color="#10182a"/></radialGradient></defs><circle cx="50" cy="51" r="40" fill="url(#gBomb)" stroke="#fff" stroke-width="3"/>'+rays+'<circle cx="50" cy="51" r="12" fill="#fff"/><ellipse cx="36" cy="34" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-40 36 34)"/></svg>';
}
// Sprängbomben (v3.6): röd bomb med taggar, stubin och gnista
function mineSVG(){
  let spikes = '';
  for(let i=0;i<8;i++) spikes += '<path d="M43 24 L50 9 L57 24 Z" transform="rotate(' + (i*45 + 22.5) + ' 50 55)"/>';
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="gMine" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#ff9a7a"/><stop offset=".45" stop-color="#ee3b32"/><stop offset="1" stop-color="#8f1220"/></radialGradient></defs>' +
    '<g fill="#ffd45e" stroke="#7a3d00" stroke-width="3" stroke-linejoin="round">' + spikes + '</g>' +
    '<path d="M54 26 Q58 10 74 13" stroke="#5a3a1c" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="50" cy="55" r="33" fill="url(#gMine)" stroke="#fff" stroke-width="3.5"/>' +
    '<path d="M54 34 L38 58 L49 58 L45 77 L63 51 L52 51 Z" fill="#fff27a" stroke="#7a3d00" stroke-width="3" stroke-linejoin="round"/>' +
    '<ellipse cx="35" cy="41" rx="8" ry="5" fill="#fff" opacity=".6" transform="rotate(-40 35 41)"/>' +
    '<g class="sp-pulse"><path d="M77 1 L80 9 L88 7 L83 14 L89 20 L81 19 L78 27 L74 19 L66 19 L72 13 L68 6 L75 8 Z" fill="#fff27a" stroke="#ff8a1f" stroke-width="2.5" stroke-linejoin="round"/></g></svg>';
}
// Stenblock (v3.0): grå sten, sprickor när den har ett lager kvar. Tre lager = järnband (v3.8).
function stoneSVG(hp){
  const cracked = hp < 2;
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gStone'+hp+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+(cracked?'#b9c4cc':'#9aa8b4')+'"/><stop offset="1" stop-color="'+(cracked?'#7f8d98':'#5d6b78')+'"/></linearGradient></defs>' +
    '<path d="M14 30 Q12 12 32 10 L70 8 Q90 10 90 30 L92 70 Q90 90 70 92 L30 92 Q10 90 10 70 Z" fill="url(#gStone'+hp+')" stroke="#3f4a55" stroke-width="3.5" stroke-linejoin="round"/>' +
    '<path d="M22 26 Q30 18 44 18" stroke="#fff" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>' +
    (hp >= 2 ? '<circle cx="66" cy="34" r="5" fill="#4d5a66" opacity=".55"/><circle cx="34" cy="66" r="6" fill="#4d5a66" opacity=".5"/><circle cx="70" cy="70" r="3.5" fill="#4d5a66" opacity=".5"/><path d="M28 80 Q50 86 74 80" stroke="#5fae5a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>'
             : '<path d="M50 12 L44 34 L56 46 L46 64 L54 90 M56 46 L76 52 M44 34 L24 40" stroke="#3f4a55" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>') +
    (hp >= 3 ? '<path d="M11 38 H89 M11 64 H89" stroke="#2b333b" stroke-width="13"/><path d="M12 35 H88 M12 61 H88" stroke="#8fa0ae" stroke-width="3"/>' + [[24,38],[50,38],[76,38],[24,64],[50,64],[76,64]].map(([x,y]) => '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#d5dee5" stroke="#2b333b" stroke-width="1.5"/>').join('') : '') +
    '</svg>';
}
// Alger (v3.8): grön, bubblig matta med små ögon
function algaeSVG(){
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="gAlg" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#d4f56b"/><stop offset=".55" stop-color="#86c52c"/><stop offset="1" stop-color="#3f7a14"/></radialGradient></defs>' +
    '<path d="M18 24 Q26 6 42 14 Q54 2 66 14 Q84 10 86 28 Q100 40 90 54 Q98 72 82 80 Q74 96 58 88 Q44 100 34 87 Q14 90 14 72 Q0 58 11 46 Q4 32 18 24 Z" fill="url(#gAlg)" stroke="#2f5c0d" stroke-width="3.5" stroke-linejoin="round"/>' +
    '<circle cx="26" cy="32" r="6" fill="#efffb8" opacity=".75"/><circle cx="76" cy="70" r="7" fill="#efffb8" opacity=".45"/><circle cx="28" cy="74" r="4.5" fill="#2f5c0d" opacity=".35"/><circle cx="74" cy="26" r="4" fill="#2f5c0d" opacity=".35"/>' +
    '<circle cx="39" cy="46" r="9" fill="#fff" stroke="#2f5c0d" stroke-width="2"/><circle cx="62" cy="46" r="9" fill="#fff" stroke="#2f5c0d" stroke-width="2"/><circle cx="41" cy="48" r="4.2" fill="#18300a"/><circle cx="60" cy="48" r="4.2" fill="#18300a"/>' +
    '<path d="M40 65 Q50 73 61 64" stroke="#2f5c0d" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
}
// Skattkista (v3.8)
function chestSVG(){
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gChest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98142"/><stop offset="1" stop-color="#7a4218"/></linearGradient></defs>' +
    '<path d="M10 46 Q10 16 34 16 H66 Q90 16 90 46 Z" fill="url(#gChest)" stroke="#43220a" stroke-width="3.5" stroke-linejoin="round"/>' +
    '<path d="M16 44 Q26 32 36 42 Q46 30 56 41 Q68 31 84 44 L84 52 H16 Z" fill="#ffd84a" stroke="#b57a00" stroke-width="2.5"/>' +
    '<rect x="10" y="50" width="80" height="36" rx="5" fill="url(#gChest)" stroke="#43220a" stroke-width="3.5"/><path d="M13 68 H87" stroke="#43220a" stroke-width="2" opacity=".5"/>' +
    '<path d="M25 18 V42 M75 18 V42 M25 51 V86 M75 51 V86" stroke="#ffc93c" stroke-width="7"/><rect x="41" y="46" width="18" height="21" rx="4" fill="#ffe07a" stroke="#8a5a00" stroke-width="3"/><circle cx="50" cy="54" r="3.4" fill="#43220a"/><path d="M50 55 V61" stroke="#43220a" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M22 27 Q28 20 40 20" stroke="#fff" stroke-width="3.5" fill="none" opacity=".45" stroke-linecap="round"/></svg>';
}
// Sjöborre (v3.8): taggig ring runt pjäsen och en siffra som räknar ner
function urchinSpikes(){
  let s = '';
  for(let i=0;i<16;i++) s += '<path d="M45 15 L50 0 L55 15 Z" transform="rotate(' + (i*22.5) + ' 50 51)"/>';
  return '<g fill="#6a35a8" stroke="#35135e" stroke-width="1.5" stroke-linejoin="round">' + s + '</g><circle cx="50" cy="51" r="37" fill="none" stroke="#35135e" stroke-width="8"/><circle cx="50" cy="51" r="37" fill="none" stroke="#9a5fe0" stroke-width="4.5"/>';
}
function urchinOverlay(n){
  const hot = n <= 3;
  return urchinSpikes() + '<g class="tick' + (hot ? ' hot' : '') + '"><circle cx="74" cy="76" r="22" fill="' + (hot ? '#e3262e' : '#35135e') + '" stroke="#fff" stroke-width="4"/><text x="74" y="86" text-anchor="middle" font-size="29" font-weight="900" fill="#fff">' + n + '</text></g>';
}
function urchinGoalSVG(){ return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="51" r="36" fill="#7d46bd"/>' + urchinSpikes() + '<circle cx="39" cy="47" r="7" fill="#fff"/><circle cx="61" cy="47" r="7" fill="#fff"/><circle cx="40" cy="49" r="3.4" fill="#1d0a35"/><circle cx="60" cy="49" r="3.4" fill="#1d0a35"/><path d="M41 65 Q50 59 59 65" stroke="#1d0a35" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>'; }
// Fisknät (v3.0): rep i rutmönster över pjäsen
function netOverlay(){
  let d = '';
  for(let k=0;k<4;k++){ const o = 14 + k*24; d += 'M'+o+' 4 L'+o+' 96 M4 '+o+' L96 '+o+' '; }
  return '<g class="net"><path d="'+d+'" stroke="#7a4a1c" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/><path d="'+d+'" stroke="#e8c48c" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    [14,38,62,86].map(x => [14,38,62,86].map(y => '<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="#b07a3c"/>').join('')).join('') + '</g>';
}
function tileSVG(p){
  if(p.t === STONE) return stoneSVG(p.hp || 1);
  if(p.t === MINE) return mineSVG();
  if(p.t === ALGAE) return algaeSVG();
  if(p.t === CHEST) return chestSVG();
  if(p.t === HOLE) return '';
  let svg = p.t === BOMB ? bombSVG() : pieceSVG(p.t, p.sp, p.tick);
  if(p.net) svg = svg.replace(/<\/svg>$/, netOverlay() + '</svg>');
  return svg;
}
