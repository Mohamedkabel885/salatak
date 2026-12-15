// Service worker for the installed app.
//
// It is NOT part of the File build and nothing registers it today: the File viewer runs the page
// inside a sandboxed frame, and a service worker cannot be registered from there. It ships here,
// ready, so that the hosted build only has to serve it at the site root and register it.
//
// What it does:
//   * the shell (the page, its scripts, styles, fonts, bundled Quran text and tafsir) is
//     cache-first, so the app opens with no connection;
//   * audio is network-first with the cache behind it: a recording he already played still
//     plays offline, and a new one is fetched when there is a connection.
// The app itself keeps a second copy of played audio through the Cache API (src/lib/mediaCache.ts)
// because it decodes bytes rather than using a media element; both layers use separate cache
// names so neither can evict the other.

const SHELL_CACHE = 'salatak-shell-v1';
const MEDIA_CACHE = 'salatak-sw-audio-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(SHELL_CACHE);
            await cache.addAll(SHELL).catch(() => undefined);
            await self.skipWaiting();
        })(),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const names = await caches.keys();
            await Promise.all(
                names
                    .filter((name) => name.startsWith('salatak-') && name !== SHELL_CACHE && name !== MEDIA_CACHE && name !== 'salatak-audio-v1')
                    .map((name) => caches.delete(name)),
            );
            await self.clients.claim();
        })(),
    );
});

function isAudio(url) {
    return (
        /\.(mp3|ogg|m4a|wav)$/i.test(url.pathname) ||
        url.hostname.endsWith('everyayah.com') ||
        url.hostname.endsWith('hisnmuslim.com')
    );
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (isAudio(url)) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(MEDIA_CACHE);
                try {
                    const response = await fetch(request);
                    if (response && response.ok) cache.put(request, response.clone());
                    return response;
                } catch (error) {
                    const hit = await cache.match(request);
                    if (hit) return hit;
                    throw error;
                }
            })(),
        );
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            (async () => {
                const cache = await caches.open(SHELL_CACHE);
                try {
                    const response = await fetch(request);
                    if (response && response.ok) cache.put(request, response.clone());
                    return response;
                } catch (error) {
                    const hit = (await cache.match(request)) || (await cache.match('./index.html'));
                    if (hit) return hit;
                    throw error;
                }
            })(),
        );
        return;
    }

    if (url.origin === self.location.origin) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(SHELL_CACHE);
                const hit = await cache.match(request);
                if (hit) return hit;
                const response = await fetch(request);
                if (response && response.ok) cache.put(request, response.clone());
                return response;
            })(),
        );
    }
});
