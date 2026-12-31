// Casa em Dia — service worker (versão dc6c22b230). Só guarda as telas; os dados vêm sempre da API.
const PREFIXO = 'casaemdia-', CACHE = PREFIXO + 'app-dc6c22b230';
const ARQS = ['./', 'index.html', 'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'figtree.woff2'];
// Ou guarda todos os arquivos, ou falha e a versão anterior continua valendo. A versão no endereço evita receber cópia velha.
self.addEventListener('install', e => e.waitUntil((async () => {
  const rs = await Promise.all(ARQS.map(async u => {
    const r = await fetch(u + '?v=dc6c22b230', { cache: 'no-store' });
    if (!r.ok) throw new Error(u + ': ' + r.status);
    return new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') } });
  }));
  const c = await caches.open(CACHE);
  await Promise.all(rs.map((r, i) => c.put(ARQS[i], r)));
  // as versões até 31/12/2026 (cópia sem "app-" no nome) não sabem pedir a troca: nesse caso, entra sozinha
  if ((await caches.keys()).some(k => k.startsWith(PREFIXO) && !k.startsWith(PREFIXO + 'app-'))) self.skipWaiting();
})()));
// a versão nova espera a pessoa tocar em "Atualizar" (ou a próxima abertura do app)
self.addEventListener('message', e => { if (e.data === 'trocar') self.skipWaiting(); });
// o endereço é dividido com Séries e Família em Dia: apaga só as cópias antigas da Casa
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // API: direto na rede
  // abre na hora com a cópia guardada; ela só muda quando a versão inteira é trocada
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true }))
    || fetch(e.request).catch(async () => (e.request.mode === 'navigate' && await c.match('index.html')) || Response.error())));
});
