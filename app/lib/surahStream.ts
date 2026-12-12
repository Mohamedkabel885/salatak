// A surah that arrives as one long file instead of one file per ayah (mp3quran serves these).
// The phone cannot hold a two-hour surah in memory, so the file is read in ranges: one chunk is
// decoded and playing while the next one is fetched and scheduled to start exactly where the
// first ends. A seek drops everything and reads again from the byte that matches the moment he
// released the bar. Everything is streamed from the network; nothing is stored on the device.
import { audioContext } from './audioEngine';
import { readCachedSlice } from './mediaCache';

const CHUNK_BYTES = 1_600_000; // about 100 seconds at 128 kbps
const PREFETCH_AT = 25; // seconds before a chunk ends when the next one is asked for
const SEEK_MARGIN = 2; // seconds kept before the target, so the frame lands after it

export type StreamHooks = {
    onProgress: (position: number, duration: number) => void;
    onLoading: (busy: boolean) => void;
    onEnded: () => void;
    onError: () => void;
};

export type StreamPlayer = {
    play: (url: string, at: number, hooks: StreamHooks) => Promise<void>;
    pause: () => void;
    resume: () => void;
    seek: (seconds: number) => void;
    position: () => number;
    duration: () => number;
    /** true once a file has been opened, so a fresh press plays instead of resuming nothing */
    hasSource: () => boolean;
    /** forget the open file, for a new surah or reciter */
    reset: () => void;
};

type Piece = { source: AudioBufferSourceNode; startAt: number; base: number; buffer: AudioBuffer };

const BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];

function id3Size(bytes: Uint8Array) {
    if (bytes.length < 10) return 0;
    if (!(bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33)) return 0;
    const size = (bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9];
    const footer = bytes[5] & 0x10 ? 10 : 0;
    return 10 + size + footer;
}

// The first real frame header carries the bitrate, which is what turns a byte offset into a
// moment in the surah. These files are constant bitrate, so one header holds for the whole file.
function frameAt(bytes: Uint8Array, from: number) {
    for (let i = from; i < bytes.length - 4; i += 1) {
        if (bytes[i] !== 0xff) continue;
        const b1 = bytes[i + 1];
        if ((b1 & 0xe0) !== 0xe0) continue;
        const version = (b1 >> 3) & 3;
        const layer = (b1 >> 1) & 3;
        const bitrate = (bytes[i + 2] >> 4) & 0xf;
        const rate = (bytes[i + 2] >> 2) & 3;
        if (version !== 3 || layer !== 1 || bitrate === 0 || bitrate === 15 || rate === 3) continue;
        return { offset: i, bytesPerSecond: (BITRATES[bitrate] * 1000) / 8 };
    }
    return null;
}

async function readRange(url: string, from: number, to: number) {
    // A surah he downloaded is read from the shelf: same ranges, no network at all.
    const stored = await readCachedSlice(url, from, to);
    if (stored && stored.byteLength) return new Uint8Array(stored);
    const response = await fetch(url, { headers: { Range: `bytes=${from}-${to}` } });
    if (!response.ok) throw new Error('range ' + response.status);
    return new Uint8Array(await response.arrayBuffer());
}

async function readSize(url: string) {
    const response = await fetch(url, { method: 'HEAD' });
    if (!response.ok) throw new Error('head ' + response.status);
    return Number(response.headers.get('content-length') || 0);
}

export function createStream(): StreamPlayer {
    let url = '';
    let hooks: StreamHooks | null = null;
    let bytesPerSecond = 16000;
    let headerBytes = 0;
    let totalBytes = 0;
    let total = 0;
    let pieces: Piece[] = [];
    let playing = false;
    let pausedAt = 0;
    let loading = 0;
    let run = 0;
    let timer: number | null = null;

    const now = () => {
        const c = audioContext();
        return c ? c.currentTime : 0;
    };

    const stopPieces = () => {
        pieces.forEach((piece) => {
            try {
                piece.source.onended = null;
                piece.source.stop();
                piece.source.disconnect();
            } catch {
                // already stopped
            }
        });
        pieces = [];
        if (timer !== null) {
            window.clearTimeout(timer);
            timer = null;
        }
    };

    // The clock reads from whichever piece is actually sounding right now, so a scheduled next
    // chunk never pulls the bar forward before it starts.
    const position = () => {
        if (!playing) return pausedAt;
        const at = now();
        let live: Piece | null = null;
        pieces.forEach((piece) => {
            if (piece.startAt <= at + 0.02) live = piece;
        });
        if (!live) return pausedAt;
        const spot = (live as Piece).base + (at - (live as Piece).startAt);
        return Math.max(0, Math.min(total, spot));
    };

    const setLoading = (busy: boolean) => {
        loading = Math.max(0, loading + (busy ? 1 : -1));
        hooks?.onLoading(loading > 0);
    };

    const decode = async (bytes: Uint8Array) => {
        const c = audioContext();
        if (!c) throw new Error('no ctx');
        return c.decodeAudioData(bytes.slice().buffer);
    };

    // Read the chunk that covers this moment of the surah and hand it back ready to schedule.
    const loadChunk = async (at: number) => {
        const from = Math.max(0, Math.floor(headerBytes + Math.max(0, at - SEEK_MARGIN) * bytesPerSecond));
        const to = Math.min(totalBytes - 1, from + CHUNK_BYTES);
        const bytes = await readRange(url, from, to);
        const sync = frameAt(bytes, 0);
        const buffer = await decode(sync ? bytes.subarray(sync.offset) : bytes);
        return { buffer, base: sync ? Math.max(0, at - SEEK_MARGIN) : Math.max(0, at) };
    };

    const chain = (piece: Piece, mine: number) => {
        piece.source.onended = () => {
            if (mine !== run) return;
            if (pieces.indexOf(piece) !== pieces.length - 1) return;
            const reached = piece.base + piece.buffer.duration;
            if (reached >= total - 0.5) {
                playing = false;
                pausedAt = total;
                pieces = [];
                hooks?.onProgress(total, total);
                hooks?.onEnded();
            }
        };
        const wait = Math.max(0, piece.startAt + piece.buffer.duration - now() - PREFETCH_AT);
        timer = window.setTimeout(async () => {
            timer = null;
            if (mine !== run || pieces.indexOf(piece) === -1) return;
            const base = piece.base + piece.buffer.duration;
            if (base >= total - 0.5) return;
            try {
                const next = await loadChunk(base);
                if (mine !== run || pieces.indexOf(piece) === -1) return;
                const c = audioContext();
                if (!c) return;
                const source = c.createBufferSource();
                source.buffer = next.buffer;
                source.connect(c.destination);
                const startAt = piece.startAt + piece.buffer.duration;
                source.start(Math.max(c.currentTime + 0.02, startAt));
                const following: Piece = { source, startAt, base, buffer: next.buffer };
                pieces = [...pieces, following];
                chain(following, mine);
            } catch {
                if (mine === run) {
                    playing = false;
                    hooks?.onError();
                }
            }
        }, wait * 1000);
    };

    const startAt = async (at: number, mine: number) => {
        const c = audioContext();
        if (!c) return;
        setLoading(true);
        try {
            const chunk = await loadChunk(at);
            if (mine !== run) return;
            const source = c.createBufferSource();
            source.buffer = chunk.buffer;
            source.connect(c.destination);
            const when = c.currentTime + 0.08;
            source.start(when);
            const piece: Piece = { source, startAt: when, base: chunk.base, buffer: chunk.buffer };
            pieces = [piece];
            playing = true;
            pausedAt = chunk.base;
            hooks?.onProgress(piece.base, total);
            chain(piece, mine);
        } catch {
            if (mine === run) {
                playing = false;
                hooks?.onError();
            }
        } finally {
            setLoading(false);
        }
    };

    return {
        async play(nextUrl, at, nextHooks) {
            hooks = nextHooks;
            run += 1;
            const mine = run;
            stopPieces();
            url = nextUrl;
            playing = false;
            pausedAt = Math.max(0, at);
            setLoading(true);
            try {
                totalBytes = await readSize(url);
                const head = await readRange(url, 0, 65535);
                if (mine !== run) return;
                const tag = id3Size(head);
                const sync = frameAt(head, tag);
                headerBytes = sync ? sync.offset : tag;
                bytesPerSecond = sync ? sync.bytesPerSecond : 16000;
                total = Math.max(0, (totalBytes - headerBytes) / bytesPerSecond);
                hooks?.onProgress(pausedAt, total);
            } catch {
                if (mine === run) hooks?.onError();
                return;
            } finally {
                setLoading(false);
            }
            await startAt(pausedAt, mine);
        },

        pause() {
            if (!playing) return;
            pausedAt = position();
            playing = false;
            stopPieces();
        },

        resume() {
            if (playing || !url) return;
            run += 1;
            const mine = run;
            stopPieces();
            void startAt(pausedAt, mine);
        },

        seek(seconds) {
            if (!url) return;
            const target = Math.max(0, Math.min(total, seconds));
            pausedAt = target;
            run += 1;
            const mine = run;
            stopPieces();
            void startAt(target, mine);
        },

        position() {
            return position();
        },

        duration() {
            return total;
        },

        hasSource() {
            return url !== '';
        },

        reset() {
            run += 1;
            stopPieces();
            url = '';
            total = 0;
            pausedAt = 0;
            playing = false;
        },
    };
}
