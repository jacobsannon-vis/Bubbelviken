/* Bubbelviken – Topplista: frivillig, delad lista i Cloud Firestore. Spelet anropar den bara när spelaren öppnar eller använder listan. */
'use strict';

/* ---------------- Topplista ---------------- */
// Värdena är publika (de identifierar bara projektet). Skyddet ligger i firestore.rules, så lägg aldrig hemliga nycklar här.
// Tomma värden = topplistan är avstängd och knappen döljs.
const LB_CONFIG = { projectId: 'bubbelviken', apiKey: 'AIzaSyDLVOK4C0iAwkoH35Ocy6TB0rXd4Lbk-0E' };
const LB_MAX = 50;       // samma gräns som i firestore.rules
const LB_NAME_MAX = 16;  // reglerna tillåter 32, eftersom en emoji kan räknas som två tecken
// Egen nyckel, utanför spelkoden och framstegsfilen: den som får en spelkod ska inte ta över någons plats på listan.
const LB_KEY = 'bubbelviken_topplista_v1';

function lbLoad(){
  try{ const o = JSON.parse(localStorage.getItem(LB_KEY)); if(o && typeof o === 'object') return o; }catch(e){}
  return {};
}
let lb = lbLoad(); // {name, uid, refreshToken, sent: {level, stars, sudoku, at}, rows, rowsAt}
let lbBusy = false;
let lbStatus = '';
let lbToken = null; // {value, until}
function lbStore(){ try{ localStorage.setItem(LB_KEY, JSON.stringify(lb)); }catch(e){} }
function lbEnabled(){ return !!(LB_CONFIG.projectId && LB_CONFIG.apiKey); }

function lbCleanName(s){
  const t = String(s || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, LB_NAME_MAX).join('').trim();
}
function lbMine(){
  return {
    level: Math.min(save.unlocked, LEVEL_COUNT),
    stars: Object.values(save.stars).reduce((a, b) => a + (+b || 0), 0),
    sudoku: Math.max(0, Math.floor(+save.sudokuSolved || 0))
  };
}

/* Nätverk. Tjänstens REST-gränssnitt används direkt, så inget bibliotek behöver laddas. */
async function lbFetch(url, opts){
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try{
    const res = await fetch(url, Object.assign({ signal: ctl.signal, cache: 'no-store' }, opts));
    const body = await res.json().catch(() => null);
    if(!res.ok){ const e = new Error('Topplistan svarade ' + res.status); e.status = res.status; throw e; }
    return body;
  } finally { clearTimeout(timer); }
}
const lbDocs = () => 'projects/' + LB_CONFIG.projectId + '/databases/(default)/documents';
function lbPost(path, body, token){
  const headers = { 'Content-Type': 'application/json' };
  if(token) headers.Authorization = 'Bearer ' + token;
  return lbFetch('https://firestore.googleapis.com/v1/' + lbDocs() + path + '?key=' + LB_CONFIG.apiKey, { method: 'POST', headers, body: JSON.stringify(body) });
}
// Anonym inloggning: ger enheten ett eget id, så att bara den kan ändra eller ta bort sin rad.
async function lbSignIn(mayCreate){
  if(lbToken && lbToken.until > Date.now()) return lbToken.value;
  if(lb.refreshToken){
    try{
      const r = await lbFetch('https://securetoken.googleapis.com/v1/token?key=' + LB_CONFIG.apiKey, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(lb.refreshToken)
      });
      lb.refreshToken = r.refresh_token; lb.uid = r.user_id; lbStore();
      lbToken = { value: r.id_token, until: Date.now() + (+r.expires_in - 60) * 1000 };
      return lbToken.value;
    }catch(e){
      // 400 = kontot finns inte längre. Andra fel (t.ex. inget nät) får inte skapa ett nytt konto.
      if(e.status !== 400 || !mayCreate) throw e;
    }
  }
  const r = await lbFetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + LB_CONFIG.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true })
  });
  lb.refreshToken = r.refreshToken; lb.uid = r.localId; lbStore();
  lbToken = { value: r.idToken, until: Date.now() + (+r.expiresIn - 60) * 1000 };
  return lbToken.value;
}
async function lbFetchRows(){
  const res = await lbPost(':runQuery', { structuredQuery: {
    from: [{ collectionId: 'topplista' }],
    orderBy: [{ field: { fieldPath: 'level' }, direction: 'DESCENDING' }],
    limit: LB_MAX
  } });
  const rows = (res || []).filter(r => r.document).map(r => {
    const f = r.document.fields || {}, int = k => +(f[k] && f[k].integerValue) || 0;
    return { id: r.document.name.split('/').pop(), name: lbCleanName(f.name && f.name.stringValue), level: int('level'), stars: int('stars'), sudoku: int('sudoku'), at: Date.parse(f.at && f.at.timestampValue) || 0 };
  });
  rows.sort((a, b) => b.level - a.level || b.stars - a.stars || a.at - b.at);
  lb.rows = rows; lb.rowsAt = Date.now(); lbStore();
}

function lbErrorText(e){
  if(!navigator.onLine || !e.status) return 'Ingen kontakt med topplistan. Spelet fungerar som vanligt, försök igen när du har internet.';
  if(e.status === 429) return 'Topplistan har nått dagens gräns. Försök igen i morgon.';
  return 'Topplistan svarar inte som den ska just nu. Försök igen senare.';
}
async function lbRun(busyText, job){
  if(lbBusy) return;
  lbBusy = true; lbStatus = busyText; lbRender();
  try{ lbStatus = (await job()) || ''; }
  catch(e){ lbStatus = lbErrorText(e); }
  lbBusy = false; lbRender();
}
function lbRefresh(){ return lbRun('Hämtar listan…', () => lbFetchRows()); }
function lbUpload(){
  const name = lbCleanName($('#lbName').value);
  if(!name){ lbStatus = 'Skriv ett namn först.'; lbRender(); return; }
  lb.name = name; lbStore();
  $('#lbName').value = name;
  $('#lbName').blur();
  return lbRun('Laddar upp…', async () => {
    const token = await lbSignIn(true);
    const m = lbMine();
    await lbPost(':commit', { writes: [{
      update: { name: lbDocs() + '/topplista/' + lb.uid, fields: {
        name: { stringValue: name }, level: { integerValue: String(m.level) }, stars: { integerValue: String(m.stars) }, sudoku: { integerValue: String(m.sudoku) }
      } },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }]
    }] }, token);
    lb.sent = Object.assign(m, { at: Date.now() }); lbStore();
    // Raden är uppe även om listan inte går att hämta direkt efteråt.
    try{ await lbFetchRows(); }catch(e){ return 'Du är med på listan, men den gick inte att hämta just nu.'; }
    return 'Klart, du är med på listan!';
  });
}
function lbRemove(){
  return lbRun('Tar bort dig…', async () => {
    const token = await lbSignIn(false);
    await lbPost(':commit', { writes: [{ delete: lbDocs() + '/topplista/' + lb.uid }] }, token);
    delete lb.sent;
    lb.rows = (lb.rows || []).filter(r => r.id !== lb.uid); lbStore();
    return 'Du är borttagen från listan.';
  });
}

/* Visning */
function lbDate(t){ return t ? new Date(t).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
function lbRender(){
  const m = lbMine();
  $('#lbMine').textContent = 'Bana ' + m.level + ' · ★ ' + m.stars + ' · ' + m.sudoku + ' sudoku';
  $('#lbSend').textContent = lb.sent ? 'Uppdatera mitt resultat' : 'Ladda upp mitt resultat';
  $('#lbSend').disabled = lbBusy;
  $('#lbRemove').style.display = lb.sent ? '' : 'none';
  $('#lbRemove').disabled = lbBusy;
  $('#lbStatus').textContent = lbStatus;
  const list = $('#lbList'), rows = lb.rows || [];
  list.textContent = '';
  if(!rows.length && !lbBusy){
    const p = document.createElement('p'); p.className = 'lb-empty';
    p.textContent = lb.rowsAt ? 'Ingen är med på listan än. Bli först!' : 'Listan visas här när du har internet.';
    list.appendChild(p);
  }
  rows.forEach((r, i) => {
    const el = document.createElement('div'); el.className = 'lb-row' + (r.id === lb.uid ? ' me' : '');
    const add = (cls, txt) => { const s = document.createElement('span'); s.className = cls; s.textContent = txt; el.appendChild(s); };
    add('lb-pos', i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1));
    add('lb-nm', r.name || 'Utan namn');
    add('lb-lvl', 'Bana ' + r.level);
    add('lb-ds', '★ ' + r.stars + ' · ' + r.sudoku + ' sudoku');
    add('lb-dt', lbDate(r.at));
    list.appendChild(el);
  });
  $('#lbAge').textContent = lb.rowsAt && rows.length ? 'Listan hämtades ' + new Date(lb.rowsAt).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
}
function lbOpen(){
  $('#lbName').value = lb.name || '';
  lbStatus = '';
  lbRender();
  lbRefresh();
}
$('#lbName').maxLength = LB_NAME_MAX;
$('#lbName').addEventListener('keydown', e => { if(e.key === 'Enter') e.target.blur(); });
$('#lbSend').addEventListener('click', lbUpload);
$('#lbRemove').addEventListener('click', lbRemove);
if(lbEnabled()) $('#btnTop').classList.remove('ph');
