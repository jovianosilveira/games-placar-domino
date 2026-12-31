// Service worker do Dominó: não guarda nada em cache. Só deixa o app instalável
// e mostra um aviso simples quando a página é aberta sem internet.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (event) {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(function () {
    return new Response(
      '<!doctype html><html lang="pt-BR"><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>Dominó</title>' +
      '<body style="margin:0;padding:40px 24px;font:20px/1.5 system-ui,sans-serif">' +
      '<h1 style="font-size:26px">Sem internet</h1>' +
      '<p>Confira a conexão do celular e abra o app de novo. Os pontos já lançados estão salvos.</p>' +
      '</body></html>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }));
});
