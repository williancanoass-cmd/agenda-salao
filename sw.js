// Service worker: guarda o app no celular para abrir mesmo sem internet.
// Os DADOS do salão não passam por aqui (ficam no próprio aparelho).
const CACHE = 'agenda-salao-mx6dv4d3';
const ARQUIVOS = ["./","assets/index-DPBV6MSv.css","assets/index-AQEWLQEw.js","assets/p-CRcc_AVn-C1ya9MR5.js","assets/p-LIYB2NaM-DkfljG3d.js","assets/p-du4WR5yd-Bqj2m-Up.js","assets/p-DlwWvSZ--Be0cPS16.js","assets/esm-4ZzPpUC8.js","assets/p-BXR3hJaT-B1XrUiKu.js","assets/p-DZmhtKIM-B0NgoxGx.js","assets/web-CzevGzVi.js","assets/web-CJvBTrPb.js","assets/web-CZ4z4vBx.js","assets/esm-DS2DaPiZ.js","assets/browser-Bnq2vRY1.js","assets/web-B_RV4Wv0.js","manifest.webmanifest","icons/apple-touch-icon.png","icons/favicon-32.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('agenda-salao-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Página: tenta a internet (para pegar atualizações) e, sem rede, usa a cópia guardada
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone();
          caches.open(CACHE).then((c) => c.put('./', copia));
          return r;
        })
        .catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true })),
    );
    return;
  }
  // Demais arquivos: usa a cópia guardada; se não tiver, busca e guarda
  e.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
      (salvo) =>
        salvo ||
        fetch(req).then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return r;
        }),
    ),
  );
});
