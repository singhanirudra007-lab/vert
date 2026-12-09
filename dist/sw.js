const engineCache = 'vert-office-2.7.2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const {request} = event;
  if(new URL(request.url).origin !== location.origin || request.method !== 'GET') return;
  event.respondWith((async () => {
    const cached = new URL(request.url).pathname.includes('/office-engine/') && await (await caches.open(engineCache)).match(request);
    const response = cached || await fetch(request);
    if(!response.ok || response.type === 'opaque') return response;
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Opener-Policy','same-origin');
    headers.set('Cross-Origin-Embedder-Policy','require-corp');
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  })());
});
