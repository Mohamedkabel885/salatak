// The audio shelf on the device.
//
// Every recording the app plays (Quran ayahs, adhkar) is fetched as bytes and decoded, so the
// bytes themselves are what has to be kept if a recording is to work with no connection. This
// module is the one place that reads and writes those bytes:
//
//   loadAudioBytes(url)  - the shelf first, the network second, and whatever the network hands
//                          back is put on the shelf for next time.
//   cacheProbe()         - whether this page can keep anything at all.
//
// The File viewer runs in a sandboxed frame where the storage APIs throw SecurityError, so the
// probe answers false there and every call degrades to plain fetch. Nothing in the app breaks;
// there is simply no shelf. The installed app is where the shelf exists, and it is what makes
// a surah keep playing after the connection is gone.

const CACHE_NAME = 'salatak-audio-v1';
/** How much audio the shelf may hold before the oldest recordings are dropped. */
const MAX_BYTES = 320 * 1024 * 1024;

export type LoadedAudio = { bytes: ArrayBuffer; note: string };

let probe: Promise<boolean> | null = null;
let trimming = false;

function cacheApi(): CacheStorage | null {
    try {
        if (typeof caches === 'undefined' || !caches || typeof caches.open !== 'function') return null;
        return caches;
    } catch {
        return null;
    }
}

async function openShelf(): Promise<Cache | null> {
    const api = cacheApi();
    if (!api) return null;
    try {
        return await api.open(CACHE_NAME);
    } catch {
        return null;
    }
}

/** Whether this page can keep audio between visits. Cheap after the first call. */
export function cacheProbe(): Promise<boolean> {
    if (!probe) {
        probe = (async () => {
            const shelf = await openShelf();
            if (!shelf) return false;
            // A real write is the only honest test: a frame can hand back a Cache object and
            // still refuse the write.
            try {
                await shelf.put('/__salatak-probe', new Response('ok'));
                await shelf.delete('/__salatak-probe');
                return true;
            } catch {
                return false;
            }
        })();
    }
    return probe;
}

export function isOffline() {
    try {
        return typeof navigator !== 'undefined' && navigator.onLine === false;
    } catch {
        return false;
    }
}

export async function readCached(url: string): Promise<ArrayBuffer | null> {
    const shelf = await openShelf();
    if (!shelf) return null;
    try {
        const hit = await shelf.match(url);
        if (!hit) return null;
        return await hit.arrayBuffer();
    } catch {
        return null;
    }
}

export async function hasCached(url: string): Promise<boolean> {
    const shelf = await openShelf();
    if (!shelf) return false;
    try {
        return !!(await shelf.match(url));
    } catch {
        return false;
    }
}

/** Put bytes on the shelf. Never throws: a full or forbidden shelf must not stop the sound. */
export async function writeCached(url: string, bytes: ArrayBuffer) {
    const shelf = await openShelf();
    if (!shelf) return;
    try {
        const headers = new Headers({ 'content-type': 'audio/mpeg', 'x-salatak-bytes': String(bytes.byteLength) });
        await shelf.put(url, new Response(bytes, { headers }));
        void trimShelf(shelf);
    } catch {
        // quota, private mode, or a frame that refuses storage
    }
}

export async function removeCached(url: string) {
    const shelf = await openShelf();
    if (!shelf) return;
    try {
        await shelf.delete(url);
    } catch {
        // nothing to undo
    }
}

/** Everything on the shelf: how many recordings, and how many bytes they take. */
export async function shelfUsage(): Promise<{ count: number; bytes: number }> {
    const shelf = await openShelf();
    if (!shelf) return { count: 0, bytes: 0 };
    try {
        const keys = await shelf.keys();
        let bytes = 0;
        for (const request of keys) {
            const hit = await shelf.match(request);
            if (!hit) continue;
            bytes += Number(hit.headers.get('x-salatak-bytes') || 0);
        }
        return { count: keys.length, bytes };
    } catch {
        return { count: 0, bytes: 0 };
    }
}

// Oldest first: cache.keys() answers in insertion order, so dropping from the front keeps the
// surah he is listening to now and drops the ones he finished weeks ago.
async function trimShelf(shelf: Cache) {
    if (trimming) return;
    trimming = true;
    try {
        const keys = await shelf.keys();
        const sizes: number[] = [];
        let total = 0;
        for (const request of keys) {
            const hit = await shelf.match(request);
            const size = Number(hit?.headers.get('x-salatak-bytes') || 0);
            sizes.push(size);
            total += size;
        }
        for (let i = 0; i < keys.length && total > MAX_BYTES; i += 1) {
            await shelf.delete(keys[i]);
            total -= sizes[i];
        }
    } catch {
        // a shelf that cannot be walked is left as it is
    } finally {
        trimming = false;
    }
}

/**
 * The bytes for one recording: the shelf if it has them, otherwise the network, and anything
 * the network returns is kept. The note says which of the two answered, for the diagnostic line.
 */
export async function loadAudioBytes(url: string): Promise<LoadedAudio> {
    const cached = await readCached(url);
    if (cached) return { bytes: cached, note: 'cache' };
    if (isOffline()) throw new Error('offline');
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) throw new Error('http ' + response.status);
    const bytes = await response.arrayBuffer();
    void writeCached(url, bytes.slice(0));
    return { bytes, note: 'http ' + response.status };
}

/** A byte range of a file that is already on the shelf, or null when it is not there. */
export async function readCachedSlice(url: string, from: number, to: number): Promise<ArrayBuffer | null> {
    const shelf = await openShelf();
    if (!shelf) return null;
    try {
        const hit = await shelf.match(url);
        if (!hit) return null;
        const blob = await hit.blob();
        const end = Math.min(to + 1, blob.size);
        if (from >= end) return null;
        return await blob.slice(from, end).arrayBuffer();
    } catch {
        return null;
    }
}

/**
 * Put one whole file on the shelf, reporting the bytes as they arrive. The body is streamed
 * straight into the cache instead of being held in memory first, because one of these files is a
 * whole surah and can be a hundred megabytes.
 */
export async function downloadFile(
    url: string,
    onProgress?: (bytes: number, total: number) => void,
    shouldStop?: () => boolean,
): Promise<{ ok: boolean; bytes: number }> {
    const api = cacheApi();
    if (!api) return { ok: false, bytes: 0 };
    let shelf: Cache | null = null;
    try {
        shelf = await api.open(CACHE_NAME);
        const response = await fetch(url);
        if (!response.ok || !response.body) return { ok: false, bytes: 0 };
        const total = Number(response.headers.get('content-length') || 0);
        // The bytes are collected first and stored only once the stream has finished: a file put
        // on the shelf as it arrives can be left half-written when the connection drops, and a
        // half-written file plays as silence for ever after, under a "downloaded" tick.
        const chunks: Uint8Array[] = [];
        const reader = response.body.getReader();
        let bytes = 0;
        for (;;) {
            const chunk = await reader.read();
            if (chunk.done) break;
            if (chunk.value) {
                chunks.push(chunk.value);
                bytes += chunk.value.byteLength;
            }
            onProgress?.(bytes, total);
            if (shouldStop?.()) {
                try {
                    await reader.cancel();
                } catch {
                    // the stream was already gone
                }
                await shelf.delete(url);
                return { ok: false, bytes };
            }
        }
        if (total > 0 && bytes !== total) {
            // The answer said how big it was and it is not that big: nothing goes on the shelf.
            await shelf.delete(url);
            return { ok: false, bytes };
        }
        await shelf.put(url, new Response(new Blob(chunks), {
            headers: { 'Content-Type': response.headers.get('content-type') || 'audio/mpeg' },
        }));
        void trimShelf(shelf);
        return { ok: true, bytes };
    } catch {
        if (shelf) await shelf.delete(url).catch(() => undefined);
        return { ok: false, bytes: 0 };
    }
}

/** The size of one file, in bytes, without downloading it. 0 when it cannot be measured. */
export async function measureBytes(url: string): Promise<number> {
    if (isOffline()) return 0;
    try {
        const response = await fetch(url, { method: 'HEAD', mode: 'cors', credentials: 'omit' });
        if (!response.ok) return 0;
        return Number(response.headers.get('content-length') || 0);
    } catch {
        return 0;
    }
}

export type DownloadProgress = { done: number; total: number; bytes: number; failed: number };

/**
 * Put a list of recordings on the shelf, in order, reporting as it goes. A file that is already
 * there is counted and skipped, so a stopped download can be started again and carries on.
 */
export async function downloadAll(
    urls: string[],
    onProgress?: (progress: DownloadProgress) => void,
    shouldStop?: () => boolean,
): Promise<DownloadProgress> {
    const progress: DownloadProgress = { done: 0, total: urls.length, bytes: 0, failed: 0 };
    for (const url of urls) {
        if (shouldStop && shouldStop()) break;
        if (await hasCached(url)) {
            progress.done += 1;
            onProgress?.({ ...progress });
            continue;
        }
        try {
            const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
            if (!response.ok) throw new Error('http ' + response.status);
            const bytes = await response.arrayBuffer();
            progress.bytes += bytes.byteLength;
            await writeCached(url, bytes);
            progress.done += 1;
        } catch {
            progress.failed += 1;
        }
        onProgress?.({ ...progress });
    }
    return progress;
}

/** How many of these recordings are already on the shelf. */
/** Every recording already on the shelf, so a list can say what plays with no connection. */
export async function cachedUrls(): Promise<Set<string>> {
    const shelf = await openShelf();
    if (!shelf) return new Set<string>();
    try {
        const keys = await shelf.keys();
        return new Set(keys.map((request) => request.url));
    } catch {
        return new Set<string>();
    }
}

export async function countCached(urls: string[]): Promise<number> {
    let hit = 0;
    for (const url of urls) {
        if (await hasCached(url)) hit += 1;
    }
    return hit;
}
