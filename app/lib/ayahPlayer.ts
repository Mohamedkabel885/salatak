// One ayah, one sheikh, played from the reader itself.
//
// It goes through lib/audioEngine's playClip, the same decode path the adhkar use, so a second
// tap replaces the first ayah instead of talking over it, and nothing depends on an <audio>
// element the phone can refuse. The eleven sheikhs and their two sources live in lib/reciters.
import { useEffect, useState } from 'react';
import { playClip, stopClip } from './audioEngine';
import { nativeAudioAvailable, nativeStop, onNativeAudio, playNativeQueue } from './nativeAudio';
import { RECITERS, ayahUrl, hasAnotherSource, type Reciter } from './reciters';
import { SURAHS } from '../data/quran';
import { arabicNumber } from './arabic';

export type AyahPlayback = { playing: boolean; reciterId: string; surah: number; ayah: number };

let state: AyahPlayback = { playing: false, reciterId: 'husary_murattal', surah: 1, ayah: 1 };
let nativeOn = false;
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
    // Inside the phone the ayah goes to the media service as well: one track, the same
    // notification, and the same controls on the lock screen as a whole surah.
    if (nativeAudioAvailable()) {
        const url = ayahUrl(reciter, surah, ayah, 0);
        const name = SURAHS[surah - 1]?.name ?? '';
        if (url && playNativeQueue([{ url, title: `${name} · ${arabicNumber(ayah)}`, subtitle: reciter.ar }], 0)) {
            nativeOn = true;
            return true;
        }
    }
    for (let attempt = 0; attempt < reciter.sources.length; attempt += 1) {
        const started = await playClip(ayahUrl(reciter, surah, ayah, attempt), () => set({ playing: false }));
        if (started) return true;
        if (!hasAnotherSource(reciter, attempt)) break;
    }
    set({ playing: false });
    return false;
}

export function stopAyah() {
    if (nativeOn) nativeStop();
    nativeOn = false;
    stopClip();
    set({ playing: false });
}

// The service says when the single ayah has finished, so the button goes back to play by itself.
onNativeAudio((info) => {
    if (!nativeOn) return;
    if (!info.length || !info.playing) {
        nativeOn = false;
        set({ playing: false });
    }
});
