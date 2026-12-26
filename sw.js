// Guarda la página para usarla sin internet.
// Con conexión siempre pide la versión nueva; la copia guardada se usa solo si no hay red o tarda mucho.
// Al agregar un archivo a la página, sumarlo a FILES.
const CACHE = 'guitarreando-1';
const FILES = [
  './', 'index.html', 'app.html', 'styles.css', 'landing.css', 'pua.svg', 'manifest.webmanifest',
  'js/version.js', 'js/data.js', 'js/chords.js', 'js/audio.js', 'js/ui.js', 'js/tuner.js', 'js/songs.js', 'js/listen.js', 'js/play.js', 'js/app.js', 'js/landing.js', 'js/qrcode.js',
  'fonts/asap-latin-wght-normal.woff2', 'fonts/grenze-latin-700-normal.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];
const PATIENCE = 4000;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('guitarreando-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const saved = () => caches.match(request, { ignoreSearch: true });
  const fresh = fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async response => {
    if (response.ok) {
      const copy = response.clone();
      const cache = await caches.open(CACHE);
      await cache.put(request.url.split(/[?#]/)[0], copy);
    }
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith((async () => {
    const slow = new Promise(resolve => setTimeout(resolve, PATIENCE));
    try {
      return await Promise.race([fresh, slow]) || await saved() || await fresh;
    } catch {
      return await saved() || Response.error();
    }
  })());
});
