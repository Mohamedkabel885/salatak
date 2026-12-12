// One ayah, one sheikh, played from the reader itself.
//
// It goes through lib/audioEngine's playClip, the same decode path the adhkar use, so a second
// tap replaces the first ayah instead of talking over it, and nothing depends on an <audio>
// element the phone can refuse. The eleven sheikhs and their two sources live in lib/reciters.
import { useEffect, useState } from 'react';
import { playClip, stopClip } from './audioEngine';
import { RECITERS, ayahUrl, hasAnotherSource, type Reciter } from './reciters';

export type AyahPlayback = { playing: boolean; reciterId: string; surah: number; ayah: number };

let state: AyahPlayback = { playing: false, reciterId: 'husary_murattal', surah: 1, ayah: 1 };
const subs = new Set<() => void>();

function set(patch: Partial<AyahPlayback>) {
    state = { ...state, ...patch };
    subs.forEach((fn) => fn());
}

export function reciterOf(id: string): Reciter {
    return RECITERS.find((item) => item.id === id) ?? RECITERS[0];
}

export function useAyahPlayback(): AyahPlayback {
    const [value, setValue] = useState(state);
    useEffect(() => {
        const fn = () => setValue(state);
        subs.add(fn);
        fn();
        return () => {
            subs.delete(fn);
        };
    }, []);
    return value;
}

/** Play one ayah. A refused source falls through to the reciter's second one before giving up. */
export async function playAyah(reciterId: string, surah: number, ayah: number): Promise<boolean> {
    const reciter = reciterOf(reciterId);
    set({ playing: true, reciterId: reciter.id, surah, ayah });
    for (let attempt = 0; attempt < reciter.sources.length; attempt += 1) {
        const started = await playClip(ayahUrl(reciter, surah, ayah, attempt), () => set({ playing: false }));
        if (started) return true;
        if (!hasAnotherSource(reciter, attempt)) break;
    }
    set({ playing: false });
    return false;
}

export function stopAyah() {
    stopClip();
    set({ playing: false });
}
