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

/* Ångra ord som telefonen har rättat. iPhones egen ångra-bubbla går inte alltid att få fram i spelet, så rutan har en egen:
   rättade ord stryks under, och ett tryck på ordet visar det man skrev i en bubbla ovanför.
   Telefonen berättar inte säkert att den rättar, men då byts ett helt ord ut på en gång. Det händer aldrig när man skriver en bokstav i taget. */
const FB_SETTLE = 60; // ms: telefonen kan ta bort och skriva ordet i flera steg
const FB_WORD = /[\p{L}\p{N}]/u;
// Vad som ändrades mellan två texter: a[at..aEnd] blev b[at..bEnd].
function fbDiff(a, b){
  let s = 0, e = 0;
  while(s < a.length && s < b.length && a[s] === b[s]) s++;
  while(e < a.length - s && e < b.length - s && a[a.length-1-e] === b[b.length-1-e]) e++;
  return { at: s, aEnd: a.length - e, bEnd: b.length - e };
}
// Byttes ett helt ord ut? told = telefonen sa själv att det var en ersättning.
function fbWordSwap(a, b, d, told){
  let s = d.at, e = a.length - d.aEnd;
  while(s > 0 && !/\s/.test(a[s-1])) s--;
  while(e > 0 && !/\s/.test(a[a.length-e])) e--;
  const trim = t => t.replace(/[\s.,!?;:]+$/, '');
  const from = trim(a.slice(s, a.length - e)), to = trim(b.slice(s, b.length - e));
  if(from === to || from.length < 2 || to.length < 2 || from.length > 40 || to.length > 40) return null;
  if(!told && (from.startsWith(to) || to.startsWith(from))) return null; // vanligt skrivande eller suddande
  return { at: s, from, to };
}
function fbWatchFixes(text, mirror, bubble){
  let last = text.value, fixes = [], kept = [], open = null, told = false, timer = 0, down = null;
  // Spegeln ligger bakom rutan med samma text, osynlig. Den ritar strecken och vet var orden står.
  const render = () => {
    mirror.textContent = '';
    let p = 0;
    fixes.forEach(f => {
      f.el = document.createElement('span'); f.el.textContent = f.to; f.el.className = 'fb-fix' + (f === open ? ' on' : '');
      mirror.append(last.slice(p, f.at), f.el); p = f.at + f.to.length;
    });
    mirror.append(last.slice(p) + '\n');
    mirror.scrollTop = text.scrollTop;
    bubble.hidden = !open;
    if(!open) return;
    bubble.textContent = open.from;
    const box = mirror.getBoundingClientRect(), r = open.el.getClientRects()[0];
    bubble.style.left = clamp(r.left - box.left + r.width / 2 - bubble.offsetWidth / 2, 0, Math.max(0, box.width - bubble.offsetWidth)) + 'px';
    bubble.style.top = (r.top - box.top - bubble.offsetHeight - 5) + 'px';
  };
  // Flytta med ord som står efter en ändring, och glöm ord som inte finns kvar.
  const move = (list, d, now, key) => list.filter(f => {
    if(f.at >= d.aEnd) f.at += d.bEnd - d.aEnd;
    const end = f.at + f[key].length;
    return now.slice(f.at, end) === f[key] && !FB_WORD.test(now[f.at-1] || ' ') && !FB_WORD.test(now[end] || ' ');
  });
  const put = f => { // sätt tillbaka det spelaren skrev
    const end = f.at + f.to.length, delta = f.from.length - f.to.length, pos = text.selectionStart;
    const caret = pos >= end ? pos + delta : Math.min(pos, f.at + f.from.length);
    const now = last.slice(0, f.at) + f.from + last.slice(end), d = { at: f.at, aEnd: end, bEnd: end + delta };
    fixes = move(fixes.filter(x => x !== f), d, now, 'to');
    kept = move(kept, d, now, 'from'); kept.push({ at: f.at, from: f.from, to: f.to });
    text.value = last = now;
    text.setSelectionRange(caret, caret);
    fb.draft = now; fbStore();
  };
  const settle = () => {
    clearTimeout(timer);
    const now = text.value;
    if(now === last) return;
    const d = fbDiff(last, now), found = fbWordSwap(last, now, d, told);
    told = false;
    // Rättar telefonen samma ord en gång till fast spelaren har ångrat det? Då gäller spelarens ord.
    const again = found && kept.some(k => k.at === found.at && k.from === found.from);
    fixes = move(fixes, d, now, 'to'); kept = move(kept, d, now, 'from');
    last = now; open = null;
    if(found){ fixes = fixes.filter(f => f.at !== found.at); fixes.push(found); fixes.sort((a, b) => a.at - b.at); }
    if(again) put(found);
    render();
  };
  const tap = (x, y) => {
    settle();
    const hit = fixes.find(f => [...f.el.getClientRects()].some(r => x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 4 && y <= r.bottom + 6));
    if(hit !== open && (hit || open)){ open = hit || null; render(); }
  };
  text.addEventListener('input', e => { if(e.inputType === 'insertReplacementText') told = true; clearTimeout(timer); timer = setTimeout(settle, FB_SETTLE); });
  text.addEventListener('scroll', () => { mirror.scrollTop = text.scrollTop; if(open){ open = null; render(); } });
  text.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  text.addEventListener('pointerup', e => { if(down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10) tap(e.clientX, e.clientY); down = null; });
  text.addEventListener('click', e => { if(e.detail) tap(e.clientX, e.clientY); }); // om iPhone avbryter pekningen men ändå räknar den som ett tryck
  window.addEventListener('resize', function again(){ if(!text.isConnected) window.removeEventListener('resize', again); else render(); });
  bubble.addEventListener('pointerdown', e => e.preventDefault()); // behåll tangentbordet
  bubble.addEventListener('click', () => {
    const f = open; settle();
    if(!f || !fixes.includes(f)) return;
    open = null; put(f); render(); text.focus();
  });
  render();
}

/* Visning */
function fbOpen(){
  const kind = FB_KINDS.some(k => k[0] === fb.kind) ? fb.kind : 'ide';
  modal('<h2>Tyck till!</h2><p>Vad skulle göra Bubbelviken ännu roligare? Alla förslag läses, och de bästa hamnar i spelet.</p>' +
    '<div class="fb-kinds" role="group" aria-label="Vad gäller det?">' + FB_KINDS.map(k => '<button type="button" class="fb-kind" data-fbkind="' + k[0] + '">' + k[1] + '</button>').join('') + '</div>' +
    '<div class="fb-box"><div class="fb-text fb-mirror" id="fbMirror" aria-hidden="true"></div><textarea id="fbText" class="fb-text" maxlength="' + FB_TEXT_MAX + '" aria-label="Ditt förslag" placeholder="Jag skulle vilja att…"></textarea><button type="button" class="fb-undo" id="fbUndo" hidden></button></div>' +
    '<p class="fb-note">Bara vi som gör spelet kan läsa det. Skriv inga personuppgifter. Spelets version och din bana skickas med.</p>' +
    '<div class="row"><button type="button" class="btn" id="fbSend">Skicka</button><button type="button" class="btn gray" data-m="close">Stäng</button></div>');
  const text = $('#fbText');
  const pick = k => { fb.kind = k; $$('.fb-kind').forEach(b => { const on = b.dataset.fbkind === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  pick(kind);
  text.value = fb.draft || '';
  $$('.fb-kind').forEach(b => b.addEventListener('click', () => { pick(b.dataset.fbkind); fbStore(); }));
  text.addEventListener('input', () => { fb.draft = text.value; fbStore(); });
  fbWatchFixes(text, $('#fbMirror'), $('#fbUndo'));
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
