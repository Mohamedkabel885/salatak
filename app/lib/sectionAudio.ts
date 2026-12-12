// One player for a section's recording, shared by the card that starts it and the bar that keeps
// it in reach on every screen. The bar used to read the adhkar one by one with the device voice;
// now the section has a single recording, so the bar plays that recording and the card whose time
// has come is the one that lights up. Nothing here decodes the file: it is 20 minutes long and
// streams from the archive, so it plays on a media element and is never held in memory.
import { useEffect, useState } from 'react';
import { SECTION_RECORDINGS, type SectionId, type SectionRecording } from './adhkarRecordings';
import { hasCached, readCached } from './mediaCache';

export type SectionAudioState = {
    section: SectionId | null;
    playing: boolean;
    /** seconds into the recording, already clamped to its end */
    pos: number;
    /** the card whose mark has passed, or null before the first mark */
    cardId: string | null;
    cardIndex: number;
    failed: boolean;
};

let state: SectionAudioState = { section: null, playing: false, pos: 0, cardId: null, cardIndex: -1, failed: false };
const subs = new Set<() => void>();
let el: HTMLAudioElement | null = null;
let loaded: string | null = null;
let blobUrl: string | null = null;

function set(patch: Partial<SectionAudioState>) {
    state = { ...state, ...patch };
    subs.forEach((fn) => fn());
}

export function recordingOf(section: SectionId): SectionRecording {
    return SECTION_RECORDINGS[section][0];
}

/** Where this recording stops being adhkar: the مساء file ends with an advert and a rights line. */
function endOf(rec: SectionRecording) {
    return rec.end ?? rec.seconds;
}

function cardAt(rec: SectionRecording, pos: number) {
    let cardId: string | null = null;
    let cardIndex = -1;
    rec.marks?.forEach((mark, i) => {
        if (pos >= mark.at) {
            cardId = mark.id;
            cardIndex = i;
        }
    });
    return { cardId, cardIndex };
}

function ensureElement(): HTMLAudioElement | null {
    if (typeof document === 'undefined') return null;
    if (el) return el;
    const node = document.createElement('audio');
    node.preload = 'metadata';
    node.setAttribute('playsinline', '');
    node.addEventListener('timeupdate', () => {
        const rec = state.section ? recordingOf(state.section) : null;
        if (!rec) return;
        const end = endOf(rec);
        if (node.currentTime >= end) {
            node.pause();
            node.currentTime = end;
            set({ playing: false, pos: end, ...cardAt(rec, end) });
            return;
        }
        const at = node.currentTime;
        set({ pos: at, ...cardAt(rec, at) });
    });
    node.addEventListener('ended', () => {
        const rec = state.section ? recordingOf(state.section) : null;
        set({ playing: false, pos: 0, cardId: null, cardIndex: -1 });
        if (rec) node.currentTime = 0;
    });
    node.addEventListener('error', () => set({ failed: true, playing: false }));
    el = node;
    return node;
}

export function useSectionAudio(): SectionAudioState {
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

/** Point the player at a section. The saved copy on the shelf is used when there is one. */
async function open(section: SectionId) {
    const node = ensureElement();
    if (!node) return;
    const rec = recordingOf(section);
    if (loaded === rec.id) {
        set({ section });
        return;
    }
    loaded = rec.id;
    node.pause();
    set({ section, playing: false, pos: 0, cardId: null, cardIndex: -1, failed: false });
    let src = rec.url;
    const bytes = await hasCached(rec.url) ? await readCached(rec.url) : null;
    if (bytes) {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
        src = blobUrl;
    }
    node.src = src;
    node.load();
}

export async function playSection(section: SectionId) {
    const node = ensureElement();
    if (!node) return;
    if (loaded !== recordingOf(section).id) await open(section);
    set({ failed: false });
    try {
        await node.play();
        set({ playing: true, section });
    } catch {
        set({ failed: true, playing: false });
    }
}

export function pauseSection() {
    el?.pause();
    set({ playing: false });
}

export function toggleSection(section: SectionId) {
    if (state.playing && state.section === section) pauseSection();
    else void playSection(section);
}

export function seekSection(section: SectionId, seconds: number) {
    const node = ensureElement();
    if (!node) return;
    const rec = recordingOf(section);
    const target = Math.max(0, Math.min(endOf(rec), seconds));
    node.currentTime = target;
    set({ pos: target, ...cardAt(rec, target) });
}

export function endOfSection(section: SectionId) {
    return endOf(recordingOf(section));
}
