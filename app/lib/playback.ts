// One recitation engine for the whole app.
//
// The player used to live inside the listening screen, so leaving that screen stopped the
// sound. It now lives here, in the app shell's module scope: switching to any other tab keeps
// the surah playing, and only an explicit stop stops it. Every surface (the player screen and
// the small bar above the tab strip) reads the same state and calls the same functions.
import { useEffect, useState } from 'react';
import { createPlayer, readDiag, unlockAudio, type AudioPlayer } from './audioEngine';
import { SURAHS } from '../data/quran';
import { arabicNumber } from './arabic';
import { ayahAudioUrl, isStreamReciter, surahFileUrl, surahReciterOf } from './surahReciters';
import { createStream, type StreamHooks, type StreamPlayer } from './surahStream';
import { readStored, writeStored } from './store';
import {
    nativeAudioAvailable,
    nativeStatus,
    nativeStop,
    nativeToggle,
    onNativeAudio,
    playNativeQueue,
} from './nativeAudio';

export type PlaybackState = {
    playing: boolean;
    loading: boolean;
    error: boolean;
    surah: number;
    reciterId: string;
    ayah: number;
    pos: number;
    length: number;
    /** seconds of the surah that come before the current ayah */
    offset: number;
    /** the whole surah in seconds, or 0 while it is still being measured */
    total: number;
    /** how many ayahs of this surah have a known length so far */
    measured: number;
    /** how many times the chosen run should be repeated, and how many passes are done */
    repeatTotal: number;
    repeatDone: number;
    diag: string[];
};

let player: AudioPlayer | null = null;
// A reciter served as one file per surah (إسلام صبحي) runs on its own engine: ranges read from
// the network, decoded chunk by chunk, chained so they sound like one recording.
let stream: StreamPlayer | null = null;
// True while the sound is the phone service's, not this page's.
let nativeOn = false;

// Ayah-by-ayah on the phone's service. The queue is a list of everyayah files, one per ayah, and
// the service reports which one is playing; the ayah number comes back out of the file name, so a
// page reloaded while the queue runs still knows where it is.
function ayahOfUrl(url: string): number {
    const found = /(\d{3})(\d{3})\.mp3(?:\?|$)/.exec(url || '');
    return found ? Number(found[2]) : 0;
}

function nativeAyahQueue(surah: number, reciterId: string, from: number, to: number, repeats: number) {
    const reciter = surahReciterOf(reciterId);
    const name = SURAHS[surah - 1]?.name ?? '';
    const tracks: { url: string; title: string; subtitle: string }[] = [];
    const runs = Math.min(20, Math.max(1, repeats));
    for (let run = 0; run < runs; run += 1) {
        for (let n = from; n <= to; n += 1) {
            tracks.push({ url: ayahAudioUrl(reciter, surah, n), title: `${name} · ${arabicNumber(n)}`, subtitle: reciter.ar });
        }
    }
    return tracks;
}

/** The state the service reports, put on the page: ayah number, progress, playing. */
function applyNative(info: { playing: boolean; index: number; length: number; url: string; positionMs: number; durationMs: number }) {
    if (!nativeOn) return;
    if (!info.length) {
        nativeOn = false;
        set({ playing: false, pos: 0 });
        return;
    }
    if (isStreamReciter(state.reciterId)) {
        set({ playing: info.playing, pos: info.positionMs / 1000, length: info.durationMs / 1000 });
        return;
    }
    const ayah = ayahOfUrl(info.url);
    set({
        playing: info.playing,
        ayah: ayah > 0 ? ayah : state.ayah,
        pos: info.positionMs / 1000,
        length: info.durationMs / 1000,
    });
}

function streamOf(): StreamPlayer {
    if (!stream) stream = createStream();
    return stream;
}

const streamHooks: StreamHooks = {
    onProgress: (position, duration) => set({ pos: position, length: duration, total: duration, offset: 0 }),
    onLoading: (busy) => set({ loading: busy }),
    onEnded: () => set({ playing: false, pos: 0 }),
    onError: () => set({ playing: false, error: true, loading: false }),
};
// When he listens to a chosen run of ayahs, the queue ends at the last one he picked instead of
// running on through the surah.
let rangeEnd: number | null = null;
// Where the repeated run starts, so a repeat can jump back to it without re-reading the ayah.
let rangeStart: number | null = null;
let ticker: number | null = null;
let selectionWatcher: ((surah: number, reciterId: string) => void) | null = null;

let state: PlaybackState = {
    playing: false,
    loading: false,
    error: false,
    surah: 1,
    reciterId: 'maher-muaiqly-r1',
    ayah: 1,
    pos: 0,
    length: 0,
    offset: 0,
    total: 0,
    measured: 0,
    repeatTotal: 0,
    repeatDone: 0,
    diag: [],
};

const subs = new Set<() => void>();

function set(patch: Partial<PlaybackState>) {
    state = { ...state, ...patch };
    subs.forEach((fn) => fn());
}

export function getPlayback(): PlaybackState {
    return state;
}

export function subscribePlayback(fn: () => void) {
    subs.add(fn);
    return () => {
        subs.delete(fn);
    };
}

/** The app shell registers this to keep the chosen surah and reciter in the saved settings. */
export function watchSelection(fn: (surah: number, reciterId: string) => void) {
    selectionWatcher = fn;
}

function announce() {
    selectionWatcher?.(state.surah, state.reciterId);
}

export function usePlayback(): PlaybackState {
    const [snap, setSnap] = useState<PlaybackState>(getPlayback);
    useEffect(() => subscribePlayback(() => setSnap(getPlayback())), []);
    return snap;
}

// The line runs across the whole surah, so the surah's length has to be known before the end.
// everyayah publishes each ayah as a constant-bitrate mp3, so a HEAD request's content-length
// gives that ayah's exact length; the sizes are summed once per surah and reciter, in the
// background, and the first ayah starts while they are still arriving.
//
// Two things make this hold for all 114 surahs and not just a seven-ayah one: the sizes are
// measured in ayah order with several requests in flight, so the offset of the ayah he is on
// becomes exact early instead of at the end; and a finished surah is written to the device, so
// opening it a second time does not measure anything at all. A single request that fails is
// retried on its own and no longer throws away the whole surah.
const timingsCache = new Map<string, number[]>();
const TIMINGS_STORE = 'timings.v2';
let persisted: Record<string, number[]> | null = null;

function cacheKey(reciterId: string, surah: number) {
    return `${reciterId}:${surah}`;
}

function storedTimings(): Record<string, number[]> {
    if (persisted) return persisted;
    const saved = readStored<Record<string, number[]>>(TIMINGS_STORE);
    persisted = saved && typeof saved === 'object' ? saved : {};
    return persisted;
}

/** Durations are kept as deciseconds so a whole surah stays small in the device store. */
function fromStored(values: number[]): number[] {
    return values.map((value) => value / 10);
}

function toStored(list: number[]): number[] {
    return list.map((value) => Math.round(value * 10));
}

function bytesPerSecond(folder: string) {
    const match = /_(\d+)kbps/i.exec(folder);
    const kbps = match ? Number(match[1]) : 128;
    return (kbps * 1000) / 8;
}

function syncTiming() {
    // The one-file reciters measure themselves as they stream, so there is nothing to sweep.
    if (isStreamReciter(state.reciterId)) return;
    const list = timingsCache.get(cacheKey(state.reciterId, state.surah));
    if (!list) {
        set({ offset: 0, total: 0, measured: 0 });
        return;
    }
    let offset = 0;
    let prefixKnown = true;
    for (let i = 0; i < state.ayah - 1 && i < list.length; i += 1) {
        if (!(list[i] > 0)) {
            prefixKnown = false;
            break;
        }
        offset += list[i];
    }
    const known = list.filter((value) => value > 0).length;
    const complete = list.length > 0 && known === list.length;
    const total = complete ? list.reduce((sum, value) => sum + value, 0) : 0;
    set({ offset: prefixKnown ? offset : 0, total, measured: known });
}

async function measureAyah(url: string, bytesPerSecondValue: number): Promise<number> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            const response = await fetch(url, { method: 'HEAD' });
            const length = Number(response.headers.get('content-length') || 0);
            if (response.ok && length > 0) return length / bytesPerSecondValue;
        } catch {
            // a size that does not answer is tried again, then left out
        }
        await new Promise((resolve) => window.setTimeout(resolve, 60 + attempt * 120));
    }
    return 0;
}

async function loadTimings(reciterId: string, surah: number) {
    const key = cacheKey(reciterId, surah);
    if (timingsCache.has(key)) {
        syncTiming();
        return;
    }
    const reciter = surahReciterOf(reciterId);
    const count = SURAHS[surah - 1]?.count ?? 0;
    if (!count) return;
    const saved = storedTimings()[key];
    if (Array.isArray(saved) && saved.length === count && saved.every((value) => value > 0)) {
        timingsCache.set(key, fromStored(saved));
        syncTiming();
        return;
    }
    const list = new Array<number>(count).fill(0);
    // The list goes into the cache straight away, so the offset of the ayah he is on is exact
    // as soon as the ayahs before it are measured, without waiting for the whole surah.
    timingsCache.set(key, list);
    syncTiming();
    const perSecond = bytesPerSecond(reciter.folder);
    let next = 0;
    let done = 0;
    const worker = async () => {
        while (next < count) {
            const index = next;
            next += 1;
            const seconds = await measureAyah(ayahAudioUrl(reciter, surah, index + 1), perSecond);
            if (seconds > 0) list[index] = seconds;
            done += 1;
            if (index < 12 || done % 4 === 0) syncTiming();
        }
    };
    const workers = Math.min(8, count);
    await Promise.all(Array.from({ length: workers }, () => worker()));
    if (list.every((value) => value > 0)) {
        storedTimings()[key] = toStored(list);
        writeStored(TIMINGS_STORE, storedTimings());
    }
    if (state.reciterId === reciterId && state.surah === surah) syncTiming();
}

/** The surah's lengths with any gap filled by the average of the ones that answered, so a drag
 *  still lands on the right ayah while the measurement is running. */
function timingList(reciterId: string, surah: number): number[] | null {
    const list = timingsCache.get(cacheKey(reciterId, surah));
    if (!list) return null;
    if (list.every((value) => value > 0)) return list;
    const known = list.filter((value) => value > 0);
    if (!known.length) return null;
    const average = known.reduce((sum, value) => sum + value, 0) / known.length;
    return list.map((value) => (value > 0 ? value : average));
}

/** Jump anywhere in the surah, moving to another ayah when the target lands in it. */
export async function seekToSurah(seconds: number) {
    if (isStreamReciter(state.reciterId)) {
        seekTo(seconds);
        return;
    }
    const list = timingList(state.reciterId, state.surah);
    const target = Math.max(0, seconds);
    if (!list) {
        seekTo(Math.max(0, target - state.offset));
        return;
    }
    let acc = 0;
    let index = 0;
    for (let i = 0; i < list.length; i += 1) {
        if (target < acc + list[i]) {
            index = i;
            break;
        }
        acc += list[i];
        index = i + 1;
    }
    if (index >= list.length) {
        index = list.length - 1;
        acc = list.slice(0, index).reduce((sum, value) => sum + value, 0);
    }
    const within = Math.max(0, Math.min(list[index] - 0.05, target - acc));
    if (index + 1 !== state.ayah) {
        set({ ayah: index + 1, pos: 0 });
        syncTiming();
        await loadCurrent(state.playing);
        player?.seek(within);
        set({ pos: within });
        return;
    }
    set({ pos: within });
    player?.seek(within);
}

function ensure(): AudioPlayer {
    if (player) return player;
    const created = createPlayer();
    created.onEnded = () => {
        if (state.playing) void advance();
    };
    created.onError = () => set({ playing: false, error: true, diag: readDiag() });
    player = created;
    return created;
}

function startTicker() {
    if (ticker !== null) return;
    ticker = window.setInterval(() => {
        if (nativeOn) {
            // The service is the one playing, so it is the one that says where the sound is: the
            // ayah number, the position and whether it is still going.
            if (!state.playing) return;
            void nativeStatus().then((info) => {
                if (!info || !nativeOn) return;
                applyNative(info);
            });
            return;
        }
        if (isStreamReciter(state.reciterId)) {
            if (!state.playing) return;
            set({ pos: streamOf().position() });
            return;
        }
        const current = player;
        if (!current) return;
        const patch: Partial<PlaybackState> = { diag: readDiag().concat(current.probe()) };
        if (state.playing) patch.pos = current.position();
        set(patch);
    }, 250);
}

onNativeAudio((info) => {
    applyNative(info);
});

let loadSeq = 0;

async function loadCurrent(autoplay: boolean) {
    if (nativeOn) return;
    if (isStreamReciter(state.reciterId)) return;
    const seq = (loadSeq += 1);
    const active = ensure();
    const url = ayahAudioUrl(surahReciterOf(state.reciterId), state.surah, state.ayah);
    // A surah already measured on this device answers from the store right here, with no
    // request at all; one that is not stays a dash until its sweep finishes.
    syncTiming();
    set({ loading: true, error: false, pos: 0, length: 0 });
    try {
        const seconds = await active.load(url);
        // A newer jump arrived while this file was loading: it owns the sound now, so this one
        // stops here instead of starting a second voice over it.
        if (seq !== loadSeq) return;
        set({ loading: false, length: seconds, diag: readDiag() });
        // He may have pressed pause while the file was still arriving: a paused player never
        // starts itself.
        if (autoplay && state.playing && seconds > 0) {
            await active.play();
            if (seq !== loadSeq) return;
            set({ playing: true, diag: readDiag() });
        }
        // Only now does the surah get measured: the sound is already on its way, so the sweep
        // can never sit in front of the first ayah or hold the screen in a loading state.
        void loadTimings(state.reciterId, state.surah);
        if (state.playing) void armNext();
    } catch {
        set({ loading: false, error: true, playing: false, diag: readDiag() });
    }
}

// Gapless ayah to ayah: while the current ayah plays, the next one is fetched and decoded, then
// handed to the engine to start on the audio clock at the exact moment this one ends. The state
// moves at that same moment, so the ayah number and the line follow the sound with no gap.
async function armNext() {
    const active = player;
    if (nativeOn) return;
    if (isStreamReciter(state.reciterId)) return;
    if (!active || !state.playing) return;
    const surah = state.surah;
    const reciterId = state.reciterId;
    const count = SURAHS[surah - 1]?.count ?? 0;
    const next = state.ayah + 1;
    // A repeated run wraps back to its first ayah instead of ending, and keeps the sound gapless
    // across the wrap the same way it does between two ayahs inside the run.
    const wraps =
        rangeEnd !== null && rangeStart !== null && next > rangeEnd && state.repeatDone + 1 < state.repeatTotal;
    const target = wraps ? rangeStart : next;
    if (!wraps) {
        if (next > count) return;
        if (rangeEnd !== null && next > rangeEnd) return;
    }
    const url = ayahAudioUrl(surahReciterOf(reciterId), surah, target);
    const seconds = await active.preload(url);
    if (!(seconds > 0)) return;
    if (!state.playing || state.surah !== surah || state.reciterId !== reciterId || state.ayah + 1 !== next) return;
    const currentLength = state.length;
    active.scheduleNext(url, () => {
        set(
            wraps
                ? { ayah: target, pos: 0, length: seconds, offset: 0, repeatDone: state.repeatDone + 1, diag: readDiag() }
                : { ayah: next, pos: 0, length: seconds, offset: state.offset + currentLength, diag: readDiag() },
        );
        syncTiming();
        void armNext();
    });
}

/** Start a surah from its first ayah, or restart the current one. */
export async function playSurah(surah = state.surah, reciterId = state.reciterId) {
    unlockAudio();
    rangeEnd = null;
    rangeStart = null;
    const safeSurah = Math.min(114, Math.max(1, Math.round(surah) || 1));
    set({ surah: safeSurah, reciterId, ayah: 1, playing: true, error: false, repeatTotal: 0, repeatDone: 0 });
    announce();
    startTicker();
    if (isStreamReciter(reciterId)) {
        player?.pause();
        set({ pos: 0, offset: 0, length: 0, total: 0, loading: true });
        // Inside the phone the surah goes to the media service: it keeps playing with the app
        // closed, and the notification can pause it. In a browser this is false and nothing below
        // changes.
        if (nativeAudioAvailable()) {
            const reciter = surahReciterOf(reciterId);
            const started = playNativeQueue(
                [
                    {
                        url: surahFileUrl(reciter, safeSurah),
                        title: SURAHS[safeSurah - 1].name,
                        subtitle: reciter.ar,
                    },
                ],
                0,
            );
            if (started) {
                nativeOn = true;
                set({ loading: false, playing: true });
                startTicker();
                return;
            }
        }
        nativeOn = false;
        try {
            await streamOf().play(surahFileUrl(surahReciterOf(reciterId), safeSurah), 0, streamHooks);
            set({ loading: false });
        } catch {
            set({ playing: false, loading: false, error: true });
        }
        return;
    }
    // Ayah by ayah goes to the same service: a queue of the surah's ayah files, so the sound and
    // the notification keep going with the app closed, and the page follows the service's index.
    if (nativeAudioAvailable()) {
        const count = SURAHS[safeSurah - 1]?.count ?? 0;
        const tracks = count > 0 ? nativeAyahQueue(safeSurah, reciterId, 1, count, 1) : [];
        if (tracks.length > 0 && playNativeQueue(tracks, 0)) {
            nativeOn = true;
            set({ loading: false, playing: true, pos: 0, length: 0 });
            startTicker();
            return;
        }
    }
    syncTiming();
    await loadCurrent(true);
}

/** Resume exactly where it stopped: the buffer keeps its offset, so this is not a restart. */
export async function resume() {
    unlockAudio();
    if (nativeOn) {
        startTicker();
        set({ playing: true, error: false });
        nativeToggle();
        return;
    }
    if (isStreamReciter(state.reciterId)) {
        if (nativeOn) {
            // The service still holds the file; the press only tells it to carry on.
            startTicker();
            set({ playing: true, error: false });
            nativeToggle();
            return;
        }
        // A first press opens the file; a later one picks the sound up where it stopped.
        if (!streamOf().hasSource()) {
            await playSurah(state.surah, state.reciterId);
            return;
        }
        startTicker();
        set({ playing: true, error: false });
        streamOf().resume();
        return;
    }
    // Inside the phone the first press starts the service from the ayah he is on, so the sound
    // survives the app being put away and the notification appears with it.
    if (nativeAudioAvailable()) {
        const count = SURAHS[state.surah - 1]?.count ?? 0;
        const from = Math.min(Math.max(1, state.ayah), Math.max(1, count));
        const tracks = count > 0 ? nativeAyahQueue(state.surah, state.reciterId, from, count, 1) : [];
        if (tracks.length > 0 && playNativeQueue(tracks, 0)) {
            nativeOn = true;
            startTicker();
            set({ playing: true, error: false, loading: false });
            return;
        }
    }
    const active = ensure();
    startTicker();
    set({ playing: true, error: false });
    if (state.length > 0) {
        try {
            await active.play();
            set({ diag: readDiag() });
            void armNext();
        } catch {
            set({ playing: false, error: true, diag: readDiag() });
        }
        return;
    }
    await loadCurrent(true);
}

export function pausePlayback() {
    set({ playing: false });
    if (nativeOn) nativeToggle();
    else if (isStreamReciter(state.reciterId)) streamOf().pause();
    else player?.pause();
}

/** The only thing that ends the sound: his own press. It holds the exact spot, so the next
 *  press continues from there rather than restarting the ayah. */
export function stopPlayback() {
    rangeEnd = null;
    rangeStart = null;
    set({ playing: false, diag: readDiag() });
    if (nativeOn) nativeStop();
    else if (isStreamReciter(state.reciterId)) streamOf().pause();
    else player?.pause();
}

export function seekTo(seconds: number) {
    if (isStreamReciter(state.reciterId)) {
        set({ pos: Math.max(0, seconds) });
        streamOf().seek(Math.max(0, seconds));
        return;
    }
    set({ pos: seconds });
    player?.seek(seconds);
}

/** Play a chosen run of ayahs, then stop. */
export async function playRange(
    surah: number,
    from: number,
    to: number,
    reciterId = state.reciterId,
    repeats = 1,
) {
    unlockAudio();
    const safeSurah = Math.min(114, Math.max(1, Math.round(surah) || 1));
    const count = SURAHS[safeSurah - 1]?.count ?? 1;
    const start = Math.min(Math.max(1, Math.round(from) || 1), count);
    const end = Math.min(Math.max(start, Math.round(to) || start), count);
    rangeEnd = end;
    rangeStart = start;
    const total = Math.min(20, Math.max(1, Math.round(repeats) || 1));
    set({ surah: safeSurah, reciterId, ayah: start, playing: true, error: false, repeatTotal: total, repeatDone: 0 });
    announce();
    startTicker();
    // The run and its repeats are laid out in the queue itself, so the service plays exactly what
    // the page would have played and the ayah number comes back with every track.
    if (nativeAudioAvailable()) {
        const tracks = nativeAyahQueue(safeSurah, reciterId, start, end, total);
        if (tracks.length > 0 && playNativeQueue(tracks, 0)) {
            nativeOn = true;
            set({ loading: false, playing: true, pos: 0, length: 0 });
            startTicker();
            return;
        }
    }
    syncTiming();
    await loadCurrent(true);
}

async function advance() {
    const count = SURAHS[state.surah - 1]?.count ?? 0;
    if (rangeEnd !== null && state.ayah >= rangeEnd) {
        if (rangeStart !== null && state.repeatDone + 1 < state.repeatTotal) {
            set({ ayah: rangeStart, repeatDone: state.repeatDone + 1 });
            syncTiming();
            await loadCurrent(true);
            return;
        }
        rangeEnd = null;
        rangeStart = null;
        set({ playing: false, pos: 0 });
        player?.stop();
        return;
    }
    if (state.ayah < count) {
        const from = state.ayah;
        set({ ayah: state.ayah + 1 });
        syncTiming();
        await loadCurrent(true);
        // A pause that landed during the step must not be undone by this queued advance.
        if (!state.playing && state.ayah === from + 1) return;
        return;
    }
    set({ playing: false, ayah: 1, pos: 0 });
    player?.stop();
}

/** Load a surah or a reciter at its first ayah, paused. Nothing but his press on play starts
 *  the sound: choosing what to listen to is not the same as asking for it to start. */
export async function selectSurah(surah = state.surah, reciterId = state.reciterId) {
    rangeEnd = null;
    const safeSurah = Math.min(114, Math.max(1, Math.round(surah) || 1));
    player?.stop();
    // A new choice forgets the open file, so the next press plays the surah he picked and not
    // the one that happened to be loaded before.
    streamOf().reset();
    set({ surah: safeSurah, reciterId, ayah: 1, playing: false, error: false, pos: 0, offset: 0, length: 0, total: 0 });
    announce();
    syncTiming();
    // With the service in play the file is fetched when he presses play, not while choosing.
    if (!nativeAudioAvailable()) await loadCurrent(false);
}

export async function nextSurah() {
    if (state.surah >= 114) return;
    if (state.playing) await playSurah(state.surah + 1);
    else await selectSurah(state.surah + 1);
}

export async function prevSurah() {
    if (state.surah <= 1) return;
    if (state.playing) await playSurah(state.surah - 1);
    else await selectSurah(state.surah - 1);
}

export async function pickSurah(n: number) {
    await selectSurah(n);
}

export async function pickReciter(id: string) {
    await selectSurah(state.surah, id);
}

/** Seed the engine from the saved pick without starting anything. */
export function initSelection(surah: number, reciterId: string) {
    if (state.playing) return;
    set({ surah: Math.min(114, Math.max(1, Math.round(surah) || 1)), reciterId });
}
