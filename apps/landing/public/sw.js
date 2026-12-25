// Keeps the front page and its two doors opening without internet. Only this page's own files are stored.
const NAME = 'sanad-landing-__VERSION__'
const FILES = ['/', '/_landing/style.css', '/_landing/light.js', '/_landing/main.js', '/_landing/icon-192.png', '/_landing/fonts/kufam-arabic-wght-normal.woff2', '/_landing/fonts/plex-arabic-400.woff2', '/_landing/fonts/plex-arabic-600.woff2']
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('sanad-landing-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !(url.pathname === '/' || url.pathname.startsWith('/_landing/'))) return
  e.respondWith(fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(NAME)).put(url.pathname, r.clone()); return r }).catch(async () => (await caches.match(url.pathname)) ?? Response.error()))
})
