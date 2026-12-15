// The new APK, downloaded by us instead of by the phone wrapper's own downloader.
//
// The point is that a download survives a lost connection: the bytes are written to the device as
// they arrive, and the next request asks only for what is still missing with `Range`. Nothing here
// talks to Android directly except through the four small calls the wrapper exposes, so the same
// code is what the browser test exercises.

export type PartialStore = {
    /** How many bytes are already on the device. */
    size: () => Promise<number>;
    /** Write one more piece at the end of what is there. */
    append: (bytes: Uint8Array) => Promise<void>;
    /** Throw away everything that was written. */
    reset: () => Promise<void>;
};

export type DownloadStage = 'downloading' | 'paused' | 'restarted' | 'checking';

export type DownloadReport = {
    stage: DownloadStage;
    /** Bytes on the device, counting the ones from before the connection dropped. */
    bytes: number;
    /** The whole file, once the server has said how big it is. */
    total: number;
};

export type DownloadResult = { bytes: number; total: number };

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array): string {
    let out = '';
    let i = 0;
    for (; i + 2 < bytes.length; i += 3) {
        const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
        out += BASE64[(n >> 18) & 63] + BASE64[(n >> 12) & 63] + BASE64[(n >> 6) & 63] + BASE64[n & 63];
    }
    const rest = bytes.length - i;
    if (rest === 1) {
        const n = bytes[i] << 16;
        out += BASE64[(n >> 18) & 63] + BASE64[(n >> 12) & 63] + '==';
    } else if (rest === 2) {
        const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
        out += BASE64[(n >> 18) & 63] + BASE64[(n >> 12) & 63] + BASE64[(n >> 6) & 63] + '=';
    }
    return out;
}

/** The total size, from `Content-Range` when the answer is partial, otherwise from the length. */
export function totalFromHeaders(headers: Headers, offset: number): number {
    const range = headers.get('content-range');
    if (range) {
        const after = range.split('/')[1];
        const parsed = after ? Number(after.trim()) : NaN;
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    const length = headers.get('content-length');
    if (length) {
        const parsed = Number(length);
        if (Number.isFinite(parsed) && parsed > 0) return parsed + offset;
    }
    return 0;
}

/** SHA-256, fed a piece at a time, so a 20 MB file is never held in memory whole. */
export function sha256() {
    const K = new Uint32Array([
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ]);
    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;
    let buffer = new Uint8Array(64);
    let buffered = 0;
    let length = 0;

    const block = (p: Uint8Array) => {
        const w = new Uint32Array(64);
        for (let i = 0; i < 16; i += 1) {
            w[i] = (p[i * 4] << 24) | (p[i * 4 + 1] << 16) | (p[i * 4 + 2] << 8) | p[i * 4 + 3];
        }
        for (let i = 16; i < 64; i += 1) {
            const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
            const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;
        for (let i = 0; i < 64; i += 1) {
            const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            const ch = (e & f) ^ (~e & g);
            const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
            const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const t2 = (S0 + maj) >>> 0;
            h = g;
            g = f;
            f = e;
            e = (d + t1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (t1 + t2) >>> 0;
        }
        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
    };

    return {
        update(chunk: Uint8Array) {
            length += chunk.length;
            let i = 0;
            if (buffered > 0) {
                while (buffered < 64 && i < chunk.length) {
                    buffer[buffered] = chunk[i];
                    buffered += 1;
                    i += 1;
                }
                if (buffered === 64) {
                    block(buffer);
                    buffered = 0;
                }
            }
            while (i + 64 <= chunk.length) {
                block(chunk.subarray(i, i + 64));
                i += 64;
            }
            while (i < chunk.length) {
                buffer[buffered] = chunk[i];
                buffered += 1;
                i += 1;
            }
        },
        hex() {
            const bits = length * 8;
            const tail = new Uint8Array(buffered < 56 ? 64 : 128);
            tail.set(buffer.subarray(0, buffered));
            tail[buffered] = 0x80;
            const view = new DataView(tail.buffer);
            view.setUint32(tail.length - 8, Math.floor(bits / 0x100000000));
            view.setUint32(tail.length - 4, bits >>> 0);
            for (let i = 0; i < tail.length; i += 64) block(tail.subarray(i, i + 64));
            return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, '0')).join('');
        },
    };
}

/** Waits for the connection to come back, and gives up waiting after a while so the retry loop
 *  still tries on its own even when the browser never says anything. */
function waitForNetwork(ms: number): Promise<void> {
    return new Promise((resolve) => {
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            window.removeEventListener('online', finish);
            resolve();
        };
        window.addEventListener('online', finish);
        setTimeout(finish, ms);
    });
}

export type DownloadOptions = {
    store: PartialStore;
    onReport?: (report: DownloadReport) => void;
    /** Called after every piece, for the checksum. */
    onChunk?: (chunk: Uint8Array) => void;
    signal?: { aborted: boolean };
    /** The size the site published, used until the response says its own. */
    knownTotal?: number;
};

/**
 * Downloads `url` into the store, continuing from whatever is already there. Returns when the file
 * is whole. A dropped connection pauses it and it carries on by itself when the network returns.
 */
export async function downloadApk(url: string, options: DownloadOptions): Promise<DownloadResult> {
    const { store, onReport, onChunk, signal, knownTotal } = options;
    let bytes = await store.size();
    // The size the site published is a usable total from the first frame; the response's own
    // length replaces it as soon as it arrives, because that is the file actually being sent.
    let total = Number(knownTotal) > 0 ? Number(knownTotal) : 0;
    let attempt = 0;

    const report = (stage: DownloadStage) => onReport?.({ stage, bytes, total });

    for (;;) {
        if (signal?.aborted) throw new Error('cancelled');
        const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
        if (bytes > 0) headers.Range = `bytes=${bytes}-`;

        let response: Response;
        try {
            response = await fetch(url, { headers, cache: 'no-store' });
        } catch {
            report('paused');
            attempt += 1;
            await waitForNetwork(Math.min(30000, 1000 * 2 ** Math.min(attempt, 5)));
            continue;
        }

        // The server ignored the range and started from the beginning: what is on the device is
        // useless, so it goes and the download starts clean, saying so.
        if (bytes > 0 && response.status === 200) {
            await store.reset();
            bytes = 0;
            total = 0;
            report('restarted');
            continue;
        }
        if (!response.ok && response.status !== 206) {
            throw new Error(`update download failed: ${response.status}`);
        }

        const fromHeaders = totalFromHeaders(response.headers, bytes);
        if (fromHeaders > 0) total = fromHeaders;
        report('downloading');

        if (!response.body) {
            // No streaming surface: take the whole body in one piece.
            const buffer = new Uint8Array(await response.arrayBuffer());
            await store.append(buffer);
            onChunk?.(buffer);
            bytes += buffer.length;
            report('downloading');
        } else {
            const reader = response.body.getReader();
            try {
                for (;;) {
                    const piece = await reader.read();
                    if (piece.done) break;
                    if (piece.value && piece.value.length) {
                        await store.append(piece.value);
                        onChunk?.(piece.value);
                        bytes += piece.value.length;
                        report('downloading');
                    }
                }
            } catch {
                // The connection went while the body was arriving. What is written stays written,
                // and the next request asks for the rest.
                report('paused');
                attempt += 1;
                await waitForNetwork(Math.min(30000, 1000 * 2 ** Math.min(attempt, 5)));
                continue;
            }
        }

        attempt = 0;
        if (total > 0 && bytes >= total) return { bytes, total };
        if (total === 0) return { bytes, total: bytes };
        // The body ended before the file did, which is the same as a cut connection.
        report('paused');
        await waitForNetwork(2000);
    }
}
