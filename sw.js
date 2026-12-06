/* USAR 301 – saved copy of the app for no-signal use (offline mode). Built by build.py → sw.js at the site root.
   One copy serves the live app (/usar301/), the sandbox (/usar301/sandbox/) and the FOG pages (/usar301/fog/).
   Pages + config.js: network first (4 s), saved copy if no signal.  Pictures/icons: saved copy first.
   Google Fonts: saved copy, refreshed in the background.  Apps Script (script.google.com) is never touched. */
const BUILD = '1796590565';
const CACHE = 'usar301-' + BUILD;
const PRE = ["./", "index.html", "config.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "sandbox/", "sandbox/index.html", "sandbox/manifest.webmanifest", "fog/", "fog/index.html", "fog/2-16.png", "fog/2-17.png", "fog/2-18.png", "fog/2-19.png", "fog/2-20.png", "fog/2-21.png", "fog/2-22.png", "fog/2-23.png", "fog/2-24.png", "fog/2-26.png", "fog/2-27.png", "fog/2-28.png", "fog/2-30.png", "fog/2-31.png", "fog/2-32.png", "fog/2-34.png", "fog/2-35.png", "fog/2-36.png", "fog/2-37.png", "fog/2-38.png", "fog/2-39.png", "fog/2-40.png", "fog/2-41.png", "fog/2-42.png", "fog/2-44.png", "fog/2-45.png", "fog/2-47.png", "fog/2-48.png", "fog/2-49.png", "fog/2-50.png", "fog/2-51.png", "fog/2-53.png", "fog/2-54.png", "fog/3-10.png", "fog/3-12.png", "fog/3-13.png", "fog/3-14.png", "fog/3-15.png", "fog/3-16.png", "fog/3-17.png", "fog/3-18.png", "fog/3-19.png", "fog/3-2.png", "fog/3-20.png", "fog/3-21.png", "fog/3-22.png", "fog/3-23.png", "fog/3-24.png", "fog/3-25.png", "fog/3-26.png", "fog/3-27.png", "fog/3-28.png", "fog/3-3.png", "fog/3-4.png", "fog/3-5.png", "fog/3-6.png", "fog/3-7.png", "fog/3-8.png", "fog/3-9.png", "fog/4-23.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRE.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('usar301-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (ms, p) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
async function networkFirst(req, ev) {
  const c = await caches.open(CACHE);
  // The page's own update load (?v=<newer build>) waits for the new version instead of falling back after 4 s
  const u = new URL(req.url), wait = u.searchParams.has('v') ? 25000 : 4000;
  u.search = ''; const key = u.href;                              // one saved copy per page, whatever ?v=… it was loaded with
  const net = fetch(req).then(r => { if (r && r.ok) return c.put(key, r.clone()).then(() => r); return r; });
  if (ev) ev.waitUntil(net.catch(() => null));                   // a slow download still finishes and is saved for next time
  try {
    return await timeout(wait, net);
  } catch (e) {
    return (await c.match(key)) || (req.mode === 'navigate' ? c.match(new URL('./', self.registration.scope).href) : undefined) || Response.error();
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
  e.respondWith(page ? networkFirst(req, e) : cacheFirst(req));
});
