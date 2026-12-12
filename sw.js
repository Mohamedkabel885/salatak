// The shell cache for the installed app: it opens with no network, and it takes a new build the
// first time it opens with one.
//
// Three rules, one per kind of file:
//   1. The page itself (a navigation, and index.html) is network-first: the network copy wins and
//      replaces the cached one, so a new deploy lands on the next open. The cache is only the
//      answer when the network fails.
//   2. Build files under assets/ carry a content hash in their name, so they never change under
//      the same name: cache-first, and a new build asks for new names.
//   3. Everything else on this origin (icons, manifest, fonts, the adhan files) is served from the
//      cache immediately and refreshed in the background, so an updated icon or font arrives one
//      open later without ever blocking the page.
//
// A new worker takes over at once (skipWaiting + clients.claim) instead of waiting for every tab
// to close, which on a phone can be days.
// Only this worker's own shell caches are ever deleted. The audio shelf the app fills when he
// downloads a surah lives in its own cache ('salatak-audio-v1', opened by lib/mediaCache) and must
// outlive every deploy: a new build never touches it.
const PREFIX = 'salatak-shell-';
const VERSION = PREFIX + 'v3';

const SHELL = [
    './',
    './index.html',
    './manifest.webmanifest',
    './favicon.ico',
    './icons/icon-16.png',
    './icons/icon-32.png',
    './icons/icon-180.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(VERSION)
            .then((cache) => cache.addAll(SHELL).catch(() => undefined))
            .then(() => self.skipWaiting()),
    );
});

// Old builds pile up inside the current cache: every deploy leaves the previous index-*.js and
// mushaf-data-*.js behind, so the phone ends up holding two copies of the app and two of the
// Quran. After taking over, the worker reads the index it just fetched, keeps only the asset
// names that index asks for, and deletes the rest. Offline it leaves everything alone.
function pruneOldAssets() {
    return fetch('./index.html', { cache: 'no-store' })
        .then((response) => (response.ok ? response.text() : Promise.reject(new Error('no index'))))
        .then((html) => {
            const keep = new Set((html.match(/assets\/[A-Za-z0-9._-]+/g) || []).map((name) => new URL(name, self.registration.scope).href));
            return caches.open(VERSION).then((cache) =>
                cache.keys().then((requests) =>
                    Promise.all(
                        requests
                            .filter((request) => request.url.indexOf('/assets/') !== -1 && !keep.has(request.url))
                            .map((request) => cache.delete(request)),
                    ),
                ),
            );
        })
        .catch(() => undefined);
}

// The page asks for the same cleanup once it is up, so a deploy that only changes an asset name
// still leaves the phone with one copy of the app.
self.addEventListener('message', (event) => {
    if (event.data === 'salatak:prune') event.waitUntil(pruneOldAssets());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key.indexOf(PREFIX) === 0 && key !== VERSION).map((key) => caches.delete(key))))
            .then(() => pruneOldAssets())
            .then(() => self.clients.claim()),
    );
});

function putInCache(request, response) {
    if (!response || response.status !== 200 || response.type !== 'basic') return;
    const copy = response.clone();
    caches.open(VERSION).then((cache) => cache.put(request, copy));
}

// The network answer, replaced in the cache; the cached page only when the network is gone.
function networkFirst(request, fallbackKey) {
    return fetch(request, { cache: 'no-store' })
        .then((response) => {
            putInCache(fallbackKey ? new Request(fallbackKey, { method: 'GET' }) : request, response);
            return response;
        })
        .catch(() => caches.match(fallbackKey || request).then((hit) => hit || caches.match('./index.html') || caches.match('./')));
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return; // recitation streams and the location lookup stay live

    // 1. The page: always ask the network first so a new build is picked up on open.
    if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
        event.respondWith(networkFirst(request, './index.html'));
        return;
    }

    // 2. Hashed build files: the name is the version, so the cache is the right answer.
    if (/\/assets\//.test(url.pathname)) {
        event.respondWith(
            caches.match(request).then(
                (hit) =>
                    hit ||
                    fetch(request).then((response) => {
                        putInCache(request, response);
                        return response;
                    }),
            ),
        );
        return;
    }

    // 3. Icons, manifest, fonts, adhan: cached now, refreshed in the background.
    event.respondWith(
        caches.match(request).then((hit) => {
            const refresh = fetch(request)
                .then((response) => {
                    putInCache(request, response);
                    return response;
                })
                .catch(() => hit);
            return hit || refresh;
        }),
    );
});

// The reminder's notification brings the app back when it is tapped: focus a tab that is already
// open, otherwise open the app at its start page.
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            for (const client of list) {
                if ('focus' in client) return client.focus();
            }
            return self.clients.openWindow('./');
        }),
    );
});
