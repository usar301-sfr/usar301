/* USAR 301 – saved copy of the app for no-signal use (offline mode). Built by build.py → sw.js at the site root.
   One copy serves the live app (/usar301/), the sandbox (/usar301/sandbox/) and the FOG pages (/usar301/fog/).
   Pages + config.js: network first (4 s), saved copy if no signal.  Pictures/icons: saved copy first.
   Google Fonts: saved copy, refreshed in the background.  Apps Script (script.google.com) is never touched. */
const BUILD = '__BUILD__';
const CACHE = 'usar301-' + BUILD;
const PRE = __PRECACHE__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRE.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('usar301-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (ms, p) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
async function networkFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const r = await timeout(4000, fetch(req));
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (e) {
    return (await c.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? c.match(new URL('./', self.registration.scope).href) : undefined) || Response.error();
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, {ignoreSearch: req.url.includes('/fog/')});
  if (hit) return hit;
  try { const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; } catch (e) { return Response.error(); }
}
async function staleRefresh(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(staleRefresh(req));
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (url.searchParams.has('nc')) return;                       // the page's own "is there a newer build?" check
  const page = req.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  e.respondWith(page ? networkFirst(req) : cacheFirst(req));
});
