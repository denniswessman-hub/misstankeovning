import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../dist/', import.meta.url);
const assets = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => './' + [relative(fileURLToPath(root), entry.parentPath).split(sep).join('/'), entry.name].filter(Boolean).join('/'))
  .sort();
const hash = createHash('sha256');
hash.update(await readFile(fileURLToPath(import.meta.url)));
for (const asset of assets) {
  hash.update(asset);
  hash.update(await readFile(new URL(asset, root)));
}
const buildId = hash.digest('hex').slice(0, 16);

await writeFile(new URL('sw.js', root), `
const scope = self.registration.scope;
const prefix = 'misstankeovning:' + scope + ':';
const updateAwarePrefix = prefix + 'update:';
const cacheName = updateAwarePrefix + '${buildId}';
const shell = new URL('./index.html', scope).href;
const assets = new Set(${JSON.stringify(assets)}.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  const requests = [...assets].map(url => new Request(url, { cache: 'reload' }));
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const cache = await caches.open(cacheName);
    await cache.addAll(requests);
    // The previous app has no update button. Activate the first build with one
    // so an ordinary reload can reach it even if other tabs are still open.
    if (keys.some(key => key.startsWith(prefix) && !key.startsWith(updateAwarePrefix))) {
      await self.skipWaiting();
    }
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') {
    event.waitUntil(self.skipWaiting());
  }
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(shell)) ?? fetch(request)));
  } else if (assets.has(request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(request.url, { ignoreVary: true })) ?? fetch(request)));
  }
});
`);
