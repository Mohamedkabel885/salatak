// One player for a whole adhkar collection.
//
// It lives in the app shell, not in the adhkar screen, for the same reason the surah player does:
// the recordings run one after another and keep running while he scrolls or walks to another
// screen. A dhikr with no recording of its own is read by the device voice, so the collection is
// never silent in the middle.
import { useEffect, useState } from 'react';
import { playClip, stopClip } from './audioEngine';
import { speakDhikr, stopSpeech } from './speech';

export type AdhkarItem = { id: string; audio?: string; text: string };
export type AdhkarPlayback = {
    playing: boolean;
    categoryId: string;
    categoryLabel: string;
    index: number;
    total: number;
    trackId: string | null;
};

let items: AdhkarItem[] = [];
let label = '';
let categoryId = '';

let state: AdhkarPlayback = { playing: false, categoryId: '', categoryLabel: '', index: 0, total: 0, trackId: null };
const subs = new Set<() => void>();

function set(patch: Partial<AdhkarPlayback>) {
    state = { ...state, ...patch };
    subs.forEach((fn) => fn());
}

export function useAdhkarPlayback(): AdhkarPlayback {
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

/** What the screen is showing right now, so the bar's play button knows what to read. */
export function setCollection(id: string, name: string, list: AdhkarItem[]) {
    categoryId = id;
    label = name;
    items = list;
    if (!state.playing) set({ categoryId: id, categoryLabel: name, total: list.length, index: 0, trackId: null });
}

function stopSound() {
    stopClip();
    stopSpeech();
}

function advance() {
    if (!state.playing) return;
    const next = state.index + 1;
    if (next >= items.length) {
        set({ playing: false, trackId: null });
        return;
    }
    void playAt(next);
}

async function playAt(index: number) {
    const item = items[index];
    if (!item) {
        set({ playing: false, trackId: null });
        return;
    }
    set({ index, trackId: item.id });
    if (item.audio) {
        const started = await playClip(item.audio, advance);
        if (started) return;
    }
    if (speakDhikr(item.text, advance)) return;
    advance();
}

export function startCollection(from = 0) {
    if (!items.length) return;
    stopSound();
    set({ playing: true, categoryId, categoryLabel: label, index: from, total: items.length, trackId: items[from]?.id ?? null });
    void playAt(from);
}

export function stopCollection() {
    stopSound();
    set({ playing: false, trackId: null });
}

export function toggleCollection() {
    if (state.playing) stopCollection();
    else startCollection(state.index < items.length ? state.index : 0);
}
