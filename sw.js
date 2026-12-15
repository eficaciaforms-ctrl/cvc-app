/* CVC · Service Worker — actualización automática (red primero).
   El link no cambia nunca. Cada vez que subes archivos nuevos a GitHub,
   la app instalada toma la última versión sola al reabrirse (si hay internet).
   Sin señal, abre con la última copia guardada. Los datos siempre van en vivo
   al servidor (Apps Script), nunca se cachean. */
const CACHE = 'cvc-shell';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = req.url;
  // Nunca interceptar el backend ni peticiones que no sean GET
  if (req.method !== 'GET' || url.includes('script.google.com') || url.includes('googleusercontent.com')) return;

  const esHTML = req.mode === 'navigate' || url.endsWith('/') || url.endsWith('index.html');

  if (esHTML) {
    // RED PRIMERO: siempre trae la última versión; si no hay señal, usa la guardada.
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')).then(r => r || caches.match('./')))
    );
    return;
  }

  // Recursos estáticos (íconos, manifest, librerías): usa caché y refresca en segundo plano.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
