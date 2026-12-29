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
    sudoku: Math.max(0, Math.floor(+save.sudokuSolved || 0)),
    ...lbTank()
  };
}
// Akvariepoäng: 10 + en tiondel av priset för varje fisk och dekoration, plus 50 för varje olika sort. Variation lönar sig alltså.
function lbTank(){
  let aq = 0, fish = 0, deco = 0;
  const add = (it, n) => { n = clamp(Math.floor(+n || 0), 0, maxOf(it)); if(n) aq += 50 + n * (10 + Math.round(it.price / 10)); return n; };
  openTanks().forEach(k => { // varje akvarium räknas för sig och läggs ihop
    FISH.forEach(f => { fish += add(f, k.fish[f.id]); });
    DECO.forEach(d => { deco += add(d, k.deco[d.id]); });
  });
  return { aq: Math.min(aq, 100000), fish: Math.min(fish, 2000), deco: Math.min(deco, 2000) }; // gränserna i firestore.rules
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
// Topplistan och Tyck till delar konto. Bara en inloggning åt gången, annars kan två konton skapas samtidigt.
let lbSigning = Promise.resolve();
function lbSignIn(mayCreate){
  const job = lbSigning.catch(() => {}).then(() => lbDoSignIn(mayCreate));
  lbSigning = job.catch(() => {});
  return job;
}
async function lbDoSignIn(mayCreate){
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
let lbTab = 'level'; // 'level' = banor, 'aq' = akvarier
async function lbFetchRows(){
  const tab = lbTab;
  const res = await lbPost(':runQuery', { structuredQuery: {
    from: [{ collectionId: 'topplista' }],
    orderBy: [{ field: { fieldPath: tab }, direction: 'DESCENDING' }],
    limit: LB_MAX
  } });
  const rows = (res || []).filter(r => r.document).map(r => {
    const f = r.document.fields || {}, int = k => +(f[k] && f[k].integerValue) || 0;
    return { id: r.document.name.split('/').pop(), name: lbCleanName(f.name && f.name.stringValue), level: int('level'), stars: int('stars'), sudoku: int('sudoku'), aq: int('aq'), fish: int('fish'), deco: int('deco'), at: Date.parse(f.at && f.at.timestampValue) || 0 };
  });
  if(tab === 'aq'){ rows.sort((a, b) => b.aq - a.aq || a.at - b.at); lb.aqRows = rows; lb.aqRowsAt = Date.now(); }
  else { rows.sort((a, b) => b.level - a.level || b.stars - a.stars || a.at - b.at); lb.rows = rows; lb.rowsAt = Date.now(); }
  lbStore();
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
    let m = lbMine();
    const put = keys => lbPost(':commit', { writes: [{
      update: { name: lbDocs() + '/topplista/' + lb.uid, fields:
        keys.reduce((o, k) => { o[k] = { integerValue: String(m[k]) }; return o; }, { name: { stringValue: name } }) },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }]
    }] }, token);
    let tank = true;
    const all = ['level', 'stars', 'sudoku', 'aq', 'fish', 'deco'];
    try{
      try{ await put(all); }
      catch(e){
        // 403 kan bero på att reglerna i Firebase har kvar de lägre gränserna från före v3.16. Prova då med dem.
        const low = Object.assign({}, m, { aq: Math.min(m.aq, 5000), fish: Math.min(m.fish, 100), deco: Math.min(m.deco, 100) });
        if(e.status !== 403 || (low.aq === m.aq && low.fish === m.fish && low.deco === m.deco)) throw e;
        m = low; await put(all);
      }
    }
    catch(e){
      // 403 = reglerna i Firebase saknar akvariefälten. Ladda då upp resten, så att banlistan fungerar ändå.
      if(e.status !== 403) throw e;
      await put(['level', 'stars', 'sudoku']); tank = false;
    }
    lb.sent = Object.assign(m, { at: Date.now(), tank }); lbStore();
    // Raden är uppe även om listan inte går att hämta direkt efteråt.
    try{ await lbFetchRows(); }catch(e){ return 'Du är med på listan, men den gick inte att hämta just nu.'; }
    return tank ? 'Klart, du är med på listan!' : 'Klart! Akvarietävlingen är inte öppen än, men dina banor är med.';
  });
}
function lbRemove(){
  return lbRun('Tar bort dig…', async () => {
    const token = await lbSignIn(false);
    await lbPost(':commit', { writes: [{ delete: lbDocs() + '/topplista/' + lb.uid }] }, token);
    delete lb.sent;
    lb.rows = (lb.rows || []).filter(r => r.id !== lb.uid);
    lb.aqRows = (lb.aqRows || []).filter(r => r.id !== lb.uid); lbStore();
    return 'Du är borttagen från listan.';
  });
}

/* Visning */
function lbDate(t){ return t ? new Date(t).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
function lbRender(){
  const m = lbMine(), aqTab = lbTab === 'aq';
  const tankTxt = r => r.fish + (r.fish === 1 ? ' fisk' : ' fiskar') + ' · ' + r.deco + (r.deco === 1 ? ' dekoration' : ' dekorationer');
  $$('.lb-tab').forEach(b => { const on = b.dataset.lbtab === lbTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#lbMine').textContent = aqTab ? 'Akvarier: ' + m.aq + ' poäng · ' + tankTxt(m) : 'Bana ' + m.level + ' · ★ ' + m.stars + ' · ' + m.sudoku + ' sudoku';
  $('#lbSend').textContent = lb.sent ? 'Uppdatera mitt resultat' : 'Ladda upp mitt resultat';
  $('#lbSend').disabled = lbBusy;
  $('#lbRemove').style.display = lb.sent ? '' : 'none';
  $('#lbRemove').disabled = lbBusy;
  $('#lbStatus').textContent = lbStatus;
  const list = $('#lbList'), rows = (aqTab ? lb.aqRows : lb.rows) || [], rowsAt = aqTab ? lb.aqRowsAt : lb.rowsAt;
  list.textContent = '';
  if(!rows.length && !lbBusy){
    const p = document.createElement('p'); p.className = 'lb-empty';
    p.textContent = rowsAt ? (aqTab ? 'Inget akvarium är med än. Ladda upp ditt och bli först!' : 'Ingen är med på listan än. Bli först!') : 'Listan visas här när du har internet.';
    list.appendChild(p);
  }
  rows.forEach((r, i) => {
    const el = document.createElement('div'); el.className = 'lb-row' + (r.id === lb.uid ? ' me' : '');
    const add = (cls, txt) => { const s = document.createElement('span'); s.className = cls; s.textContent = txt; el.appendChild(s); };
    add('lb-pos', i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1));
    add('lb-nm', r.name || 'Utan namn');
    add('lb-lvl', aqTab ? r.aq + ' p' : 'Bana ' + r.level);
    add('lb-ds', aqTab ? tankTxt(r) : '★ ' + r.stars + ' · ' + r.sudoku + ' sudoku');
    add('lb-dt', lbDate(r.at));
    list.appendChild(el);
  });
  $('#lbAge').textContent = (aqTab ? 'Fiskar och dekorationer i alla dina akvarier ger poäng. Dyrare ger mer, och varje ny sort i ett akvarium ger 50 extra. ' : '') + (rowsAt && rows.length ? 'Listan hämtades ' + new Date(rowsAt).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
}
// Inbjudan i vinstrutan. Visas bara när det finns något nytt att ladda upp och telefonen har internet.
function lbInvite(){
  if(!lbEnabled() || !navigator.onLine) return '';
  const m = lbMine(), s = lb.sent;
  if(s && m.level <= s.level && m.stars <= s.stars) return '';
  return '<button type="button" class="lb-invite" data-m="topplista"><span aria-hidden="true">🏆</span><span>' +
    (s ? 'Du har kommit längre!' : 'Visa hur långt du kommit!') +
    '<small>' + (s ? 'Uppdatera på topplistan' : 'Ladda upp på topplistan') + '</small></span></button>';
}
function lbOpen(){
  $('#lbName').value = lb.name || '';
  lbStatus = '';
  lbRender();
  lbRefresh();
}
$('#lbName').maxLength = LB_NAME_MAX;
$('#lbName').addEventListener('keydown', e => { if(e.key === 'Enter') e.target.blur(); });
$$('.lb-tab').forEach(b => b.addEventListener('click', () => { if(lbBusy || lbTab === b.dataset.lbtab) return; lbTab = b.dataset.lbtab; lbStatus = ''; $('.lb-scroll').scrollTop = 0; lbRender(); lbRefresh(); }));
$('#lbSend').addEventListener('click', lbUpload);
$('#lbRemove').addEventListener('click', lbRemove);
if(lbEnabled()) $('#btnTop').classList.remove('ph');
