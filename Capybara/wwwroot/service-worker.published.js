// Caution! Be sure you understand the caveats before publishing an application with
// offline support. See https://aka.ms/blazor-offline-considerations

self.importScripts('./service-worker-assets.js');
self.addEventListener('install', event => event.waitUntil(onInstall(event)));
self.addEventListener('activate', event => event.waitUntil(onActivate(event)));
self.addEventListener('fetch', event => event.respondWith(onFetch(event)));

const cacheNamePrefix = 'offline-cache-';
const cacheName = `${cacheNamePrefix}${self.assetsManifest.version}`;
// Runtime cache: stores successfully fetched responses that are NOT part of the
// fingerprinted manifest (e.g. README/docs pulled from raw.githubusercontent.com,
// or same-origin JSON), so repeat visits do not hit the network again.
const runtimeCacheName = `${cacheNamePrefix}runtime-${self.assetsManifest.version}`;
const offlineAssetsInclude = [ /\.dll$/, /\.pdb$/, /\.wasm/, /\.html/, /\.js$/, /\.json$/, /\.css$/, /\.woff2?$/, /\.png$/, /\.jpe?g$/, /\.gif$/, /\.ico$/, /\.blat$/, /\.dat$/ ];
// ApexCharts ships ~1.6 MB of JS/CSS/locales (full.min.js alone is 1.36 MB) under
// _content/Blazor-ApexCharts. The chart component dynamic-imports them only when a
// chart renders, and the runtime cache below picks them up on first online use — so
// they are excluded from the install-time precache burst instead of delaying SW
// activation for visitors who never open a chart page.
const offlineAssetsExclude = [ /^service-worker\.js$/, /_content\/Blazor-ApexCharts\// ];

async function onInstall(event) {
    console.info('Service worker: Install');

    // Fetch and cache all matching items from the assets manifest
    const assetsRequests = self.assetsManifest.assets
        .filter(asset => offlineAssetsInclude.some(pattern => pattern.test(asset.url)))
        .filter(asset => !offlineAssetsExclude.some(pattern => pattern.test(asset.url)))
        .map(asset => new Request(asset.url, { integrity: asset.hash }));
    await caches.open(cacheName).then(cache => cache.addAll(assetsRequests));
}

async function onActivate(event) {
    console.info('Service worker: Activate');

    // Delete unused caches
    const cacheKeys = await caches.keys();
    await Promise.all(cacheKeys
        .filter(key => key.startsWith(cacheNamePrefix) && key !== cacheName)
        .map(key => caches.delete(key)));
}

async function onFetch(event) {
    if (event.request.method !== 'GET') {
        return fetch(event.request);
    }

    // For all navigation requests, try to serve index.html from cache
    // If you need some URLs to be server-rendered, edit the following check to exclude those URLs
    const shouldServeIndexHtml = event.request.mode === 'navigate';
    const request = shouldServeIndexHtml ? 'index.html' : event.request;

    // 1) Fingerprinted manifest assets first (same URLs, new content = new cache).
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
        return cachedResponse;
    }

    // 2) Runtime cache for everything else fetched successfully (cross-origin
    //    README/docs, etc.). Navigation requests are not stored here: they all
    //    resolve to index.html, which the manifest cache already covers.
    if (!shouldServeIndexHtml) {
        const runtimeCache = await caches.open(runtimeCacheName);
        const runtimeCached = await runtimeCache.match(event.request);
        if (runtimeCached) {
            return runtimeCached;
        }
    }

    // Note: source maps (.js.map) are deliberately NOT precached — the include
    // list above never matches them — but they stay on disk for real-user
    // debugging via the runtime cache.
    let response;
    try {
        response = await fetch(event.request);
    } catch (err) {
        // Offline navigation to a route whose baked page missed the manifest
        // cache: serve the app shell instead of the browser error page.
        if (shouldServeIndexHtml) {
            const shell = await caches.open(cacheName).then(cache => cache.match('index.html'));
            if (shell) {
                return shell;
            }
        }
        throw err;
    }

    if (!shouldServeIndexHtml && response.ok && response.type !== 'opaque') {
        const runtimeCache = await caches.open(runtimeCacheName);
        runtimeCache.put(event.request, response.clone()).catch(() => { /* quota */ });
    }

    return response;
}

self.addEventListener('push', event => {
    let payload = {};
    try {
        payload = event.data ? event.data.json() : {};
    } catch {
        // Malformed push payload: notify with defaults instead of an unhandled rejection.
    }
    event.waitUntil(
        self.registration.showNotification('Service Monitor', {
            body: payload.message,
            icon: 'img/icon-512.png',
            vibrate: [100, 50, 100],
            data: { url: payload.url }
        })
    );
});
self.addEventListener('message', event => {
    if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(clients.openWindow(event.notification.data.url));
});
