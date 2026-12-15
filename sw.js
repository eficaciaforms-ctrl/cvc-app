/* CVC · Service Worker — cachea el "shell" para que la app abra sin señal.
   Los datos siempre se piden en vivo al servidor (Apps Script), no se cachean. */
const CACHE = 'cvc-shell-v3';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  // Nunca interceptar llamadas al backend (Apps Script) ni a la CDN de datos
  if (url.includes('script.google.com') || url.includes('googleusercontent.com') || e.request.method !== 'GET') {
    return; // va directo a la red
  }
  // Shell/estáticos: cache-first con respaldo de red
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      if (res.ok && (url.includes('cdnjs') || SHELL.some(s => url.endsWith(s.replace('./',''))))) {
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
