// The surah playing from the phone's own media service, so it keeps going when the app is put
// away. In a browser there is no such service and every call here does nothing: the page player
// stays exactly as it was.

export type NativeTrack = { url: string; title: string; subtitle: string };

export type NativeAudioState = {
    playing: boolean;
    index: number;
    length: number;
    title: string;
    subtitle: string;
    url: string;
    positionMs: number;
    durationMs: number;
};

type Api = {
    audioPlay: (options: { queue: NativeTrack[]; index: number }) => Promise<void>;
    audioToggle: () => Promise<void>;
    audioStop: () => Promise<void>;
    audioNext: () => Promise<void>;
    audioPrev: () => Promise<void>;
    audioStatus: () => Promise<NativeAudioState>;
    addListener?: (event: string, callback: (state: NativeAudioState) => void) => Promise<{ remove: () => void }> | void;
};

function api(): Api | null {
    const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, Api> } }).Capacitor;
    const found = cap?.Plugins?.Salatak;
    return found && typeof found.audioPlay === 'function' ? found : null;
}

/** Whether this build plays through the phone's media service at all. */
export function nativeAudioAvailable(): boolean {
    return api() !== null;
}

export function playNativeQueue(queue: NativeTrack[], index = 0): boolean {
    const found = api();
    if (!found) return false;
    void found.audioPlay({ queue, index }).catch(() => undefined);
    return true;
}

export function nativeToggle(): void {
    const found = api();
    if (!found) return;
    void found.audioToggle().catch(() => undefined);
}

export function nativeStop(): void {
    const found = api();
    if (!found) return;
    void found.audioStop().catch(() => undefined);
}

export function nativeNext(): void {
    const found = api();
    if (!found) return;
    void found.audioNext().catch(() => undefined);
}

export function nativePrev(): void {
    const found = api();
    if (!found) return;
    void found.audioPrev().catch(() => undefined);
}

export async function nativeStatus(): Promise<NativeAudioState | null> {
    const found = api();
    if (!found) return null;
    try {
        return await found.audioStatus();
    } catch {
        return null;
    }
}

/** The service telling the page what changed: play, pause, the next surah, the end. */
export function onNativeAudio(handler: (state: NativeAudioState) => void): () => void {
    const found = api();
    if (!found || !found.addListener) return () => undefined;
    const started = found.addListener('audioState', handler);
    if (started && typeof started.then === 'function') {
        started.then((handle) => {
            if (handle && typeof handle.remove === 'function') handle.remove();
        }).catch(() => undefined);
    }
    return () => undefined;
}
