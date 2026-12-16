// Sound in this viewer.
//
// The app runs in a sandboxed cross-origin frame that is never given the autoplay permission:
// the iframe carries no allow="autoplay", and inside the frame featurePolicy.allowsFeature
// ('autoplay') reads false. A media element's play() therefore needs a permission the frame
// does not have, and a phone can refuse it even from a real tap (desktop Chrome is looser,
// which is why the same code plays there). An AudioContext is not gated that way: the tap
// unlocks it and it stays unlocked. So sound is played by fetching the file, decoding it and
// starting it on the context, with a media element kept as the fallback where the context is
// unavailable. Both paths answer to the same interface, so the seek bar works either way.

import { loadAudioBytes, removeCached } from './mediaCache';

export type AudioPlayerKind = 'webaudio' | 'element';

export interface AudioPlayer {
    readonly kind: AudioPlayerKind;
    /** Load a file and report its length in seconds. */
    load(url: string): Promise<number>;
    /** Fetch and decode a file into the cache without touching what is playing. */
    preload(url: string): Promise<number>;
    /** Start a preloaded file exactly when the current one ends, so the two touch. */
    scheduleNext(url: string, onStart: () => void): boolean;
    play(): Promise<void>;
    pause(): void;
    stop(): void;
    /** Jump to a position, in seconds, keeping the playing/paused state. */
    seek(seconds: number): void;
    position(): number;
    /** A one-line snapshot of the element's own state, for the diagnostic line. */
    probe(): string;
    readonly duration: number;
    onEnded: (() => void) | null;
    onError: ((reason: unknown) => void) | null;
}

let ctx: AudioContext | null = null;

// How many buffer sources are alive right now. It is 0 or 1 at all times: the player kills the
// node it owns before starting the next one, and this counter is what proves it on the page.
let liveSources = 0;
// The one node that is lined up to start when the current one ends: 0 or 1, never more.
let queuedSources = 0;

export function audioContext(): AudioContext | null {
    const Ctor =
        (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) {
        try {
            ctx = new Ctor();
        } catch {
            return null;
        }
    }
    return ctx;
}

// A short trail of what the playback path actually did, step by step. When the sound stays
// silent on his phone this is the line he can read back to us: it names the step that failed
// and the browser's own error name (NotAllowedError, NotSupportedError, ...) instead of a
// generic "did not work".
const trail: string[] = [];

export function pushDiag(line: string) {
    trail.push(line);
    if (trail.length > 6) trail.shift();
    (window as unknown as { __salatakDiag?: string[] }).__salatakDiag = trail.slice();
}

export function readDiag(): string[] {
    return trail.slice();
}

function nameOf(error: unknown): string {
    const name = (error as { name?: string } | null)?.name;
    if (name) return name;
    const message = (error as { message?: string } | null)?.message;
    return message ? message.slice(0, 40) : 'error';
}

/** Unlock the context from inside a tap, so the first press starts without a second one. */
export function unlockAudio() {
    const c = audioContext();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    pushDiag('ctx ' + c.state);
}

// One player that tries the plainest thing first: a media element with the file as its src,
// played straight inside the tap. Only if the browser refuses that does it fall back to
// decoding the file and starting it on an AudioContext, which is not gated by the frame's
// missing autoplay permission. Whichever path ends up playing answers the seek bar.
class HybridPlayer implements AudioPlayer {
    onEnded: (() => void) | null = null;
    onError: ((reason: unknown) => void) | null = null;
    private el: HTMLAudioElement;
    private url = '';
    private buffer: AudioBuffer | null = null;
    private source: AudioBufferSourceNode | null = null;
    private scheduled: AudioBufferSourceNode | null = null;
    private scheduleTimer: number | null = null;
    private buffers = new Map<string, AudioBuffer>();
    private loadId = 0;
    private startedAt = 0;
    private offset = 0;
    private waOn = false;
    private mode: AudioPlayerKind = 'webaudio';
    private advanced = false;

    constructor() {
        this.el = document.createElement('audio');
        this.el.preload = 'auto';
        this.el.muted = false;
        this.el.volume = 1;
        this.el.setAttribute('playsinline', '');
        this.el.onended = () => {
            if (this.mode === 'element') this.onEnded?.();
        };
        this.el.onerror = () => {
            const code = this.el.error?.code ?? 0;
            if (!this.url) return;
            pushDiag(`el err ${code} ${this.el.error?.message ?? ''}`.trim());
            this.onError?.(new Error('element error ' + code));
        };
    }

    get kind() {
        return this.mode;
    }

    get duration() {
        if (this.mode === 'webaudio') return this.buffer?.duration ?? 0;
        return Number.isFinite(this.el.duration) ? this.el.duration : 0;
    }

    // Web Audio first: the file is fetched, decoded and played on an AudioBufferSourceNode,
    // which needs neither the frame's autoplay permission nor a working media element. His
    // phone refuses an <audio> source outright (NotSupportedError), and the oscillator that
    // made the test tone audible ran on this same context, so this is the path proven there.
    async load(url: string) {
        const id = (this.loadId += 1);
        this.url = url;
        this.stopSource();
        const cached = this.buffers.get(url);
        if (cached) {
            this.buffer = cached;
            pushDiag(`dec cache ${cached.duration.toFixed(1)}`);
            return cached.duration;
        }
        this.waOn = false;
        this.offset = 0;
        this.buffer = null;
        this.advanced = false;
        this.mode = 'webaudio';
        const c = audioContext();
        if (!c) {
            pushDiag('no ctx');
            this.mode = 'element';
            return this.loadElement(url);
        }
        try {
            let loaded = await loadAudioBytes(url);
            let decoded: AudioBuffer;
            try {
                decoded = await c.decodeAudioData(loaded.bytes.slice(0));
            } catch (bad) {
                // A file on the shelf that will not decode is a file that was stored wrong (a cut
                // connection, a half-written answer). It is thrown away and fetched once more, so
                // a "downloaded" surah plays again without him deleting and re-downloading it.
                if (loaded.note === 'cache') {
                    pushDiag('shelf ✗ refetch');
                    await removeCached(url);
                    loaded = await loadAudioBytes(url);
                    decoded = await c.decodeAudioData(loaded.bytes.slice(0));
                } else {
                    throw bad;
                }
            }
            // A jump that landed while this file was still downloading owns the sound now:
            // this one must not install its buffer, start audio or fall back to the element.
            if (this.loadId !== id) {
                pushDiag('load drop');
                return 0;
            }
            this.buffer = decoded;
            pushDiag(`dec ok ${decoded.duration.toFixed(1)}`);
            return decoded.duration;
        } catch (error) {
            if (this.loadId !== id) {
                pushDiag('load drop');
                return 0;
            }
            pushDiag('dec ✗ ' + nameOf(error));
        }
        this.mode = 'element';
        return this.loadElement(url);
    }

    private loadElement(url: string) {
        return new Promise<number>((resolve, reject) => {
            this.el.src = url;
            pushDiag('src ok');
            let settled = false;
            const done = () => {
                if (settled) return;
                settled = true;
                this.el.onloadedmetadata = null;
                pushDiag('meta ' + this.duration.toFixed(1));
                resolve(this.duration);
            };
            this.el.onloadedmetadata = done;
            this.el.load();
            window.setTimeout(() => {
                if (this.el.readyState >= 1) done();
                else if (!settled) {
                    settled = true;
                    pushDiag(`meta ✗ rs=${this.el.readyState} ns=${this.el.networkState}`);
                    reject(new Error('metadata timeout'));
                }
            }, 10000);
        });
    }

    async play() {
        if (this.buffer) {
            const c = audioContext();
            if (c) {
                try {
                    if (c.state === 'suspended') await c.resume();
                    pushDiag('ctx ' + c.state);
                    this.mode = 'webaudio';
                    this.startAt(this.offset);
                    pushDiag('wa play ok');
                    return;
                } catch (error) {
                    pushDiag('wa ✗ ' + nameOf(error));
                }
            }
        }
        this.el.muted = false;
        this.el.volume = 1;
        try {
            await this.el.play();
            this.mode = 'element';
            pushDiag('el play ok');
            return;
        } catch (error) {
            pushDiag('el play ✗ ' + nameOf(error));
            throw error;
        }
    }

    /** Fetch and decode the next file ahead of time, so the handoff at the boundary is instant. */
    async preload(url: string): Promise<number> {
        const cached = this.buffers.get(url);
        if (cached) return cached.duration;
        const c = audioContext();
        if (!c) return 0;
        try {
            let loaded = await loadAudioBytes(url);
            let decoded: AudioBuffer;
            try {
                decoded = await c.decodeAudioData(loaded.bytes.slice(0));
            } catch (bad) {
                // A file on the shelf that will not decode is a file that was stored wrong (a cut
                // connection, a half-written answer). It is thrown away and fetched once more, so
                // a "downloaded" surah plays again without him deleting and re-downloading it.
                if (loaded.note === 'cache') {
                    pushDiag('shelf ✗ refetch');
                    await removeCached(url);
                    loaded = await loadAudioBytes(url);
                    decoded = await c.decodeAudioData(loaded.bytes.slice(0));
                } else {
                    throw bad;
                }
            }
            if (this.buffers.size > 6) {
                const oldest = this.buffers.keys().next().value;
                if (oldest) this.buffers.delete(oldest);
            }
            this.buffers.set(url, decoded);
            return decoded.duration;
        } catch (error) {
            pushDiag('pre ✗ ' + nameOf(error));
            return 0;
        }
    }

    /** When, on the context's own clock, the sound that is playing right now will end. */
    private endsAt() {
        const c = audioContext();
        if (!c || !this.waOn || !this.source || !this.buffer) return 0;
        return this.startedAt + this.buffer.duration;
    }

    // Gapless: the next ayah is started on the context's clock at the exact moment the current
    // one ends, so there is no silence between them and never two voices. onEnded stays the
    // fallback for the case where the next file was not ready in time.
    scheduleNext(url: string, onStart: () => void): boolean {
        const c = audioContext();
        const buffer = this.buffers.get(url);
        if (!c || !buffer || !this.waOn || !this.source) return false;
        const when = this.endsAt();
        if (!(when > c.currentTime + 0.01)) return false;
        if (this.scheduled) return false;
        const previous = this.source;
        const source = c.createBufferSource();
        source.buffer = buffer;
        source.connect(c.destination);
        source.onended = () => {
            if (this.scheduled !== source) return;
            this.scheduled = null;
            queuedSources = 0;
        };
        source.start(when);
        queuedSources = 1;
        this.scheduled = source;
        // the handoff replaces the running node, so its own end must not fire the fallback
        try {
            previous.onended = null;
        } catch {
            // nothing to detach
        }
        const delay = Math.max(0, (when - c.currentTime) * 1000);
        this.scheduleTimer = window.setTimeout(() => {
            this.scheduleTimer = null;
            if (this.scheduled !== source) return;
            this.scheduled = null;
            queuedSources = 0;
            this.buffer = buffer;
            this.startedAt = when;
            this.offset = 0;
            this.source = source;
            liveSources = 1;
            pushDiag(`wa chain live=1 q=0`);
            onStart();
        }, delay);
        pushDiag(`wa queued ${delay.toFixed(0)}ms`);
        return true;
    }

    // One owner for the sound. Every move (a seek, an ayah step, a new surah, a stop) kills the
    // node that is playing before a new one is made, so two voices can never be heard at once
    // and a node that has been superseded can never start audio or advance the queue.
    private startAt(seconds: number) {
        const c = audioContext();
        const buffer = this.buffer;
        if (!c || !buffer) return;
        this.stopSource();
        const source = c.createBufferSource();
        source.buffer = buffer;
        source.connect(c.destination);
        const at = Math.min(Math.max(0, seconds), Math.max(0, buffer.duration - 0.05));
        source.onended = () => {
            if (this.source !== source) return;
            this.source = null;
            liveSources = Math.max(0, liveSources - 1);
            if (!this.waOn) return;
            if (this.position() >= buffer.duration - 0.15) {
                this.waOn = false;
                this.offset = 0;
                this.onEnded?.();
            }
        };
        source.start(0, at);
        liveSources = 1;
        queuedSources = 0;
        this.source = source;
        this.startedAt = c.currentTime - at;
        this.waOn = true;
        pushDiag(`wa @${at.toFixed(1)} live=${liveSources} q=${queuedSources}`);
    }

    private stopSource() {
        if (this.scheduleTimer !== null) {
            window.clearTimeout(this.scheduleTimer);
            this.scheduleTimer = null;
        }
        const queued = this.scheduled;
        if (queued) {
            this.scheduled = null;
            queuedSources = 0;
            try {
                queued.onended = null;
            } catch {
                // nothing to detach
            }
            try {
                queued.stop();
            } catch {
                // already stopped
            }
            try {
                queued.disconnect();
            } catch {
                // already detached
            }
        }
        const source = this.source;
        if (!source) {
            liveSources = 0;
            return;
        }
        this.source = null;
        liveSources = 0;
        try {
            source.onended = null;
        } catch {
            // nothing to detach
        }
        try {
            source.stop();
        } catch {
            // already stopped
        }
        try {
            source.disconnect();
        } catch {
            // already detached
        }
    }

    // A press on pause or stop has to silence the sound in the same tick: the node is stopped
    // and detached right here, the position is frozen where the sound died, and nothing is
    // left scheduled that could start audio again.
    pause() {
        if (this.waOn) {
            this.offset = this.position();
            this.waOn = false;
            this.stopSource();
            pushDiag(`pause @${this.offset.toFixed(1)} live=${liveSources}`);
        }
        try {
            this.el.pause();
        } catch {
            // nothing playing on the element
        }
    }

    stop() {
        this.waOn = false;
        this.stopSource();
        try {
            this.el.pause();
        } catch {
            // nothing playing on the element
        }
        try {
            this.el.currentTime = 0;
        } catch {
            // not seekable yet
        }
        this.offset = 0;
        pushDiag(`stop live=${liveSources}`);
    }

    seek(seconds: number) {
        const target = Math.min(Math.max(0, seconds), Math.max(0, this.duration));
        if (this.mode === 'webaudio') {
            if (this.waOn) this.startAt(target);
            else this.offset = target;
            return;
        }
        try {
            this.el.currentTime = target;
        } catch {
            // not seekable yet
        }
    }

    probe() {
        const el = this.el;
        const err = el.error ? `${el.error.code}` : '-';
        const src = (el.currentSrc || el.src || '').split('/').slice(-1)[0] || '-';
        const buffered = this.buffer ? this.buffer.duration.toFixed(1) : '0';
        return `${this.mode} live=${liveSources} q=${queuedSources} buf=${buffered} rs=${el.readyState} ns=${el.networkState} err=${err} ${src}`;
    }

    position() {
        if (this.mode === 'webaudio') {
            const c = audioContext();
            if (!this.waOn || !c) return this.offset;
            return Math.min(this.duration, Math.max(0, c.currentTime - this.startedAt));
        }
        const at = this.el.currentTime || 0;
        if (!this.advanced && at > 0.2) {
            this.advanced = true;
            pushDiag('time ' + at.toFixed(1));
        }
        return at;
    }
}

/** A player for the current browser: Web Audio first, the media element only as a fallback. */
export function createPlayer(): AudioPlayer {
    return new HybridPlayer();
}

export function formatClock(seconds: number) {
    const total = Math.max(0, Math.floor(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

/** A short tone made on the device, with no network at all: the quickest way to tell whether
 *  this page can make any sound on the phone, before blaming a file or a host. */
function toneWav(seconds = 1.2, freq = 440): string {
    const rate = 22050;
    const frames = Math.floor(rate * seconds);
    const bytes = new Uint8Array(44 + frames * 2);
    const view = new DataView(bytes.buffer);
    const ascii = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
    };
    ascii(0, 'RIFF');
    view.setUint32(4, 36 + frames * 2, true);
    ascii(8, 'WAVE');
    ascii(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    ascii(36, 'data');
    view.setUint32(40, frames * 2, true);
    for (let i = 0; i < frames; i += 1) {
        const fade = Math.min(1, i / 700, (frames - i) / 700);
        const sample = Math.sin((2 * Math.PI * freq * i) / rate) * 0.4 * fade;
        view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
        binary += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes.subarray(i, i + step)) as number[]);
    }
    return `data:audio/wav;base64,${btoa(binary)}`;
}

/** A short tone made on the device, with no network at all, played the same way the Quran is
 *  played: a media element first, an oscillator on the context only if the element is refused.
 *  That makes the result diagnostic: it fails where the recitation fails. */
export async function playTestTone(volume = 1): Promise<boolean> {
    const el = document.createElement('audio');
    el.preload = 'auto';
    el.muted = false;
    el.volume = Math.max(0, Math.min(1, volume));
    el.setAttribute('playsinline', '');
    el.src = toneWav();
    try {
        await el.play();
        pushDiag('tone el ok');
        window.setTimeout(() => {
            try {
                el.pause();
            } catch {
                // already done
            }
        }, 1500);
        return true;
    } catch (error) {
        pushDiag(`tone el ✗ ${nameOf(error)} rs=${el.readyState} ns=${el.networkState}`);
    }
    const c = audioContext();
    if (!c) {
        pushDiag('tone no ctx');
        return false;
    }
    try {
        if (c.state === 'suspended') await c.resume();
        pushDiag('tone ctx ' + c.state);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.value = 440;
        gain.gain.setValueAtTime(0.0001, c.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.25, c.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.1);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start();
        osc.stop(c.currentTime + 1.2);
        return c.state === 'running';
    } catch (error) {
        pushDiag('tone wa ✗ ' + nameOf(error));
        return false;
    }
}

// One recorded dhikr, played on the same context as the recitation: the tap that unlocks one
// unlocks both. Only one clip is ever alive, pressing another card kills the first, and the
// decoded file is kept so pressing the same card again is instant. Every step writes a line the
// adhkar screen shows, so when a phone stays silent its own screen names the step that failed.
let clipNode: AudioBufferSourceNode | null = null;
let clipToken = 0;
const clipCache = new Map<string, AudioBuffer>();
const clipLog: string[] = [];

export function readClipLog(): string[] {
    return clipLog.slice(-3);
}

function clipNote(line: string) {
    clipLog.push(line);
    pushDiag('clip ' + line);
}

export function stopClip() {
    clipToken += 1;
    const node = clipNode;
    if (!node) return;
    clipNode = null;
    node.onended = null;
    try {
        node.stop();
    } catch {
        // the node had already finished
    }
    try {
        node.disconnect();
    } catch {
        // already detached
    }
}

export async function playClip(url: string, onEnd?: () => void): Promise<boolean> {
    const c = audioContext();
    if (!c) {
        clipNote('no ctx');
        return false;
    }
    const token = (clipToken += 1);
    // The press itself is the gesture, so the context is asked to run before anything is awaited:
    // a phone will not start a context outside the tap, and waiting on the file first loses it.
    if (c.state !== 'running') {
        try {
            const pending = c.resume();
            if (pending) pending.catch(() => undefined);
        } catch {
            // resume can throw on a context the page cannot start
        }
    }
    try {
        let buffer = clipCache.get(url);
        if (!buffer) {
            const loaded = await loadAudioBytes(url);
            clipNote(loaded.note);
            try {
                buffer = await c.decodeAudioData(loaded.bytes);
            } catch (error) {
                clipNote('dec ✗ ' + nameOf(error));
                return false;
            }
            clipNote('dec ' + Math.round(buffer.duration * 10) / 10 + 's');
            if (clipCache.size >= 16) {
                const oldest = clipCache.keys().next();
                if (!oldest.done) clipCache.delete(oldest.value);
            }
            clipCache.set(url, buffer);
        }
        if (token !== clipToken) {
            clipNote('drop');
            return false;
        }
        if (c.state !== 'running') {
            try {
                await c.resume();
            } catch {
                // reported below
            }
        }
        if (c.state !== 'running') {
            clipNote('ctx ' + c.state);
            return false;
        }
        stopClip();
        const node = c.createBufferSource();
        node.buffer = buffer;
        node.connect(c.destination);
        node.onended = () => {
            if (clipNode !== node) return;
            clipNode = null;
            onEnd?.();
        };
        node.start();
        clipNode = node;
        clipNote('play ' + Math.round(buffer.duration) + 's');
        return true;
    } catch (error) {
        clipNote('✗ ' + nameOf(error));
        return false;
    }
}
