const CACHE = 'mapa-viagens-v4';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // A página (HTML): rede primeiro — assim cada abertura busca a versão nova.
  // Sem internet, cai no cache e o app continua funcionando offline.
  const ehPagina = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');
  if (ehPagina) {
    e.respondWith(
      fetch(req).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put('./index.html', clone));
        return resp;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Demais arquivos (ícones, cdn...): cache primeiro, rápido e offline
  e.respondWith(
    caches.match(req).then(cached => cached ||
      fetch(req).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(req, clone));
        return resp;
      })
    )
  );
});
