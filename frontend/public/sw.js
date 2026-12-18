/* BrickHouse service worker: offline app shell, cached catalog and images. Hand-written, no build step. */
const VERSION = 'bh-v1'
const SHELL = `${VERSION}-shell`
const RUNTIME = `${VERSION}-runtime`
const IMAGES = `${VERSION}-images`
const SHELL_FILES = ['/', '/index.html', '/brick.svg', '/manifest.webmanifest', '/icons/icon-192.png']
// public, non-personal API reads that are safe to show from cache when offline
const API_CACHEABLE = /\/api\/v1\/(sets|themes|shop\/config)(\/|\?|$)/

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // pages: network first, the cached shell when offline (the SPA router takes it from there)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone()
        caches.open(SHELL).then((c) => c.put('/index.html', copy))
        return res
      }).catch(() => caches.match('/index.html')),
    )
    return
  }

  // hashed build assets and fonts never change: cache first
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(req, RUNTIME))
    return
  }

  // set photos (own uploads and the Rebrickable CDN): show cached, refresh in the background
  if (url.pathname.startsWith('/api/v1/files/') || url.hostname === 'cdn.rebrickable.com') {
    event.respondWith(staleWhileRevalidate(req, IMAGES))
    return
  }

  // catalog data: fresh when online, last known copy when offline
  if (url.origin === self.location.origin && API_CACHEABLE.test(url.pathname + url.search)) {
    event.respondWith(networkFirst(req, RUNTIME))
  }
})

async function cacheFirst(req, cacheName) {
  const cached = await caches.match(req)
  if (cached) return cached
  const res = await fetch(req)
  if (res.ok) (await caches.open(cacheName)).put(req, res.clone())
  return res
}

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName)
  try {
    const res = await fetch(req)
    if (res.ok) cache.put(req, res.clone())
    return res
  } catch (e) {
    const cached = await cache.match(req)
    if (cached) return cached
    throw e
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(req)
  const network = fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') cache.put(req, res.clone())
    return res
  }).catch(() => cached)
  return cached || network
}
