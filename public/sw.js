// Service Worker minimalista (Network-Only) para habilitar instalação nativa PWA
// sem nunca armazenar cache antigo de sessões, cookies ou dados multi-tenant.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass-through direto para a rede: garante sessão sempre sincronizada e zero vazamento de cache.
});
