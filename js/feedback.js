/* Bubbelviken – Tyck till: spelarens önskemål. Skrivs även offline, ligger i en utkorg på telefonen och skickas när det finns internet. */
'use strict';

/* ---------------- Tyck till ---------------- */
// Egen nyckel, utanför spelkoden: utkorgen hör till telefonen, inte till framstegen.
const FB_KEY = 'bubbelviken_feedback_v1';
const FB_TEXT_MAX = 600;   // reglerna i firestore.rules tillåter 1200, eftersom en emoji kan räknas som flera tecken
const FB_QUEUE_MAX = 20;
const FB_ID_MAX = 999;     // högsta löpnumret som reglerna tillåter
const FB_INVITE_PLAYS = 6; // så många banor ska man ha spelat innan spelet frågar
const FB_INVITE_DAYS = 30;
const FB_KINDS = [['ide', '💡 Idé'], ['problem', '🔧 Något strular'], ['berom', '💙 Det här är bra']];

function fbLoad(){
  let o = null;
  try{ o = JSON.parse(localStorage.getItem(FB_KEY)); }catch(e){}
  if(!o || typeof o !== 'object') o = {};
  if(!Array.isArray(o.queue)) o.queue = [];
  o.n = Math.max(0, Math.floor(+o.n || 0));
  return o;
}
let fb = fbLoad(); // {n: nästa löpnummer, queue: [{n, kind, text, version, level}], draft, kind, askedAt}
function fbStore(){ try{ localStorage.setItem(FB_KEY, JSON.stringify(fb)); return true; }catch(e){ return false; } }

/* Skicka. Varje önskemål har ett fast id (enhet + löpnummer), så att ett nytt försök aldrig ger dubbletter. */
async function fbSendOne(item){
  const token = await lbSignIn(true);
  const path = '/feedback/' + lb.uid + '_' + item.n;
  try{
    await lbPost(':commit', { writes: [{
      update: { name: lbDocs() + path, fields: {
        kind: { stringValue: item.kind }, text: { stringValue: item.text },
        version: { stringValue: item.version }, level: { integerValue: String(item.level) }
      } },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false }
    }] }, token);
  }catch(e){
    if(e.status !== 403 && e.status !== 409) throw e;
    // Kom det fram förra gången, fast svaret försvann? Då finns det redan. Annars ligger det kvar i utkorgen.
    await lbFetch('https://firestore.googleapis.com/v1/' + lbDocs() + path + '?key=' + LB_CONFIG.apiKey, { headers: { Authorization: 'Bearer ' + token } });
  }
}
let fbSending = null;
function fbFlush(){
  if(fbSending) return fbSending;
  if(!lbEnabled() || !fb.queue.length || !navigator.onLine) return Promise.resolve(!fb.queue.length);
  fbSending = (async () => {
    try{
      while(fb.queue.length){ await fbSendOne(fb.queue[0]); fb.queue.shift(); fbStore(); }
      return true;
    }catch(e){ return false; } // försöker igen nästa gång spelet öppnas eller får internet
    finally{ fbSending = null; }
  })();
  return fbSending;
}

/* Ångra ett ord som telefonen har rättat. iPhones egen ångra-bubbla går inte alltid att få fram i spelet.
   Telefonen berättar inte att den rättar, men då byts ett helt ord ut på en gång. Det händer aldrig när man skriver en bokstav i taget. */
const FB_SETTLE = 60; // ms: telefonen kan ta bort och skriva ordet i flera steg
function fbWordSwap(a, b){
  if(a === b) return null;
  let s = 0, e = 0;
  while(s < a.length && s < b.length && a[s] === b[s]) s++;
  while(e < a.length - s && e < b.length - s && a[a.length-1-e] === b[b.length-1-e]) e++;
  while(s > 0 && !/\s/.test(a[s-1])) s--;
  while(e > 0 && !/\s/.test(a[a.length-e])) e--;
  const from = a.slice(s, a.length - e).trimEnd(), to = b.slice(s, b.length - e).trimEnd();
  if(from.length < 2 || to.length < 2 || from.length > 40 || to.length > 40) return null;
  if(from.startsWith(to) || to.startsWith(from)) return null; // vanligt skrivande eller suddande
  return { at: s, from, to };
}
function fbWatchFixes(text, btn){
  let last = text.value, swap = null, timer = 0;
  const update = () => { btn.hidden = !swap; if(swap) btn.textContent = '↩ ' + swap.from; };
  const settle = () => {
    const now = text.value, found = fbWordSwap(last, now);
    last = now;
    if(found) swap = found;
    else if(swap && now.substr(swap.at, swap.to.length) !== swap.to) swap = null;
    update();
  };
  text.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(settle, FB_SETTLE); });
  btn.addEventListener('pointerdown', e => e.preventDefault()); // behåll tangentbordet
  btn.addEventListener('click', () => {
    clearTimeout(timer); settle();
    if(!swap) return;
    const pos = text.selectionStart, end = swap.at + swap.to.length, moved = swap.from.length - swap.to.length;
    text.value = text.value.slice(0, swap.at) + swap.from + text.value.slice(end);
    text.focus();
    const caret = pos >= end ? pos + moved : swap.at + swap.from.length;
    text.setSelectionRange(caret, caret);
    last = text.value; swap = null; update();
    fb.draft = text.value; fbStore();
  });
}

/* Visning */
function fbOpen(){
  const kind = FB_KINDS.some(k => k[0] === fb.kind) ? fb.kind : 'ide';
  modal('<h2>Tyck till!</h2><p>Vad skulle göra Bubbelviken ännu roligare? Alla förslag läses, och de bästa hamnar i spelet.</p>' +
    '<div class="fb-kinds" role="group" aria-label="Vad gäller det?">' + FB_KINDS.map(k => '<button type="button" class="fb-kind" data-fbkind="' + k[0] + '">' + k[1] + '</button>').join('') + '</div>' +
    '<div class="fb-box"><textarea id="fbText" class="fb-text" maxlength="' + FB_TEXT_MAX + '" aria-label="Ditt förslag" placeholder="Jag skulle vilja att…"></textarea><button type="button" class="fb-undo" id="fbUndo" aria-label="Ångra rättningen" hidden></button></div>' +
    '<p class="fb-note">Bara vi som gör spelet kan läsa det. Skriv inga personuppgifter. Spelets version och din bana skickas med.</p>' +
    '<div class="row"><button type="button" class="btn" id="fbSend">Skicka</button><button type="button" class="btn gray" data-m="close">Stäng</button></div>');
  const text = $('#fbText');
  const pick = k => { fb.kind = k; $$('.fb-kind').forEach(b => { const on = b.dataset.fbkind === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  pick(kind);
  text.value = fb.draft || '';
  $$('.fb-kind').forEach(b => b.addEventListener('click', () => { pick(b.dataset.fbkind); fbStore(); }));
  text.addEventListener('input', () => { fb.draft = text.value; fbStore(); });
  fbWatchFixes(text, $('#fbUndo'));
  text.addEventListener('blur', () => window.scrollTo(0, 0)); // iOS lämnar annars sidan förskjuten efter tangentbordet
  $('#fbSend').addEventListener('click', fbSubmit);
}
async function fbSubmit(){
  const text = $('#fbText').value.trim();
  if(text.length < 3){ toast('Skriv några ord först'); return; }
  if(fb.queue.length >= FB_QUEUE_MAX || fb.n > FB_ID_MAX){ toast('Utkorgen är full. Öppna spelet med internet så skickas det som väntar.'); return; }
  const before = JSON.stringify(fb);
  fb.queue.push({ n: fb.n++, kind: fb.kind, text, version: APP_VERSION, level: Math.min(save.unlocked, LEVEL_COUNT) });
  delete fb.draft;
  fb.askedAt = Date.now();
  if(!fbStore()){ fb = JSON.parse(before); toast('Det gick inte att spara. Försök igen.'); return; }
  $('#fbSend').disabled = true;
  const sent = await Promise.race([fbFlush(), sleep(4000).then(() => false)]);
  if(!$('#fbSend')) return; // spelaren har redan gått vidare
  modal('<h2>Tack!</h2><p class="fb-thanks">' + (sent ? 'Ditt förslag är skickat. Håll utkik bland nyheterna när spelet uppdateras.' : 'Ditt förslag är sparat och skickas av sig självt när det går, nästa gång du spelar med internet.') + '</p>' +
    '<div class="row"><button class="btn" data-m="close">Tillbaka till spelet</button></div>');
}
// Fråga vänligt på startsidan, sällan: först efter några banor och sedan högst en gång i månaden.
function fbInvite(){
  if(!lbEnabled() || current !== 'home' || $('#modalBg').classList.contains('show')) return false;
  if((save.plays || 0) < FB_INVITE_PLAYS || Date.now() - (fb.askedAt || 0) < FB_INVITE_DAYS * 864e5) return false;
  fb.askedAt = Date.now(); fbStore();
  modal('<div class="fb-fish" aria-hidden="true">' + $('.logo-fish').outerHTML + '</div><h2>Vad önskar du dig?</h2>' +
    '<p>En ny fisk, en roligare bana eller något som stör? Berätta, så kan din idé hamna i spelet.</p>' +
    '<div class="row"><button class="btn" data-m="feedback">💡 Tyck till</button><button class="btn gray" data-m="close">Inte nu</button></div>');
  return true;
}
$('#btnFeedback').addEventListener('click', fbOpen);
if(lbEnabled()) $('#btnFeedback').hidden = false;
window.addEventListener('online', fbFlush);
window.addEventListener('load', () => setTimeout(fbFlush, 3000));
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') fbFlush(); });
