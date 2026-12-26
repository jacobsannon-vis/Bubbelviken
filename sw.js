/* Bubbelviken – offline-cache. Rör aldrig localStorage eller IndexedDB. */
// Höj versionen här samtidigt som APP_VERSION i js/pwa.js, annars får spelarna inte uppdateringen.
const CACHE_NAME = 'bubbelviken-v3.10.4';
// Allt spelet behöver för att fungera offline (flygplansläge). Lägg till nya filer här.
const PRECACHE = [
  './', './index.html', './manifest.webmanifest', './nyheter.json',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './css/bubbelviken.css',
  './js/util.js', './js/audio.js', './js/save.js', './js/pieces.js', './js/balans.js', './js/levels.js',
  './js/engine.js', './js/hinder.js', './js/board.js', './js/fx.js', './js/moves.js', './js/aquarium.js', './js/gamebg.js', './js/sudoku.js',
  './js/shop.js', './js/ui.js', './js/rewards.js', './js/extramoves.js', './js/leaderboard.js', './js/feedback.js', './js/main.js', './js/pwa.js', './js/debug.js'
];

self.addEventListener('install', event => {
  // Väntar tills användaren väljer "Uppdatera nu" (första installationen aktiveras direkt).
  // cache: 'reload' hämtar färska filer från servern (inte webbläsarens HTTP-cache), så alla filer kommer från samma version.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && k.indexOf('bubbelviken-') === 0).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  event.respondWith(cacheFirst(req));
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE_NAME);
  const isNav = req.mode === 'navigate';
  if (isNav) {
    const page = (await cache.match('./index.html')) || (await cache.match('./')) || (await cache.match(req, { ignoreSearch: true }));
    if (page) return page;
  } else {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
  }
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') {
      try { await cache.put(isNav ? './index.html' : req, res.clone()); } catch (e) {}
    }
    return res;
  } catch (e) {
    const page = (await cache.match('./index.html')) || (await cache.match('./'));
    if (isNav && page) return page;
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}
