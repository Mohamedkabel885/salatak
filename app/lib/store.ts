import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalState } from '@instinct/files';

// Two stores, in this order of trust:
//
// 1. The platform store (useLocalState). It is the only store that survives closing the page
//    and opening the link again: the page runs in a sandboxed frame where localStorage,
//    sessionStorage, cookies and IndexedDB all throw SecurityError, so there is nothing else
//    on the device to write to.
// 2. window.name, mirrored on every write. It keeps the current tab consistent even before the
//    platform store is ready, and it holds the counts made by older builds so they can be
//    migrated into the platform store instead of being lost.
const KEY = '__salatak';

type Bag = Record<string, unknown>;

function readBag(): Bag {
    try {
        const raw = window.name;
        if (!raw || raw.charAt(0) !== '{') return {};
        const parsed = JSON.parse(raw) as { [KEY]?: Bag };
        return parsed[KEY] ?? {};
    } catch {
        return {};
    }
}

const bag: Bag = readBag();

function writeBag(key: string, value: unknown) {
    bag[key] = value;
    try {
        window.name = JSON.stringify({ [KEY]: bag });
    } catch {
        // nothing else to fall back on; the in-memory copy still serves this session
    }
}

function legacyValue<T>(key: string): T | undefined {
    return Object.prototype.hasOwnProperty.call(bag, key) ? (bag[key] as T) : undefined;
}

/** A plain read of a mirrored value, for data that is not a React state (the surah lengths). */
export function readStored<T>(key: string): T | undefined {
    return legacyValue<T>(key);
}

export function writeStored(key: string, value: unknown) {
    writeBag(key, value);
}

// `ready` says the platform store answered; `loaded` says this value has been reconciled with it,
// which is what a caller must wait for before seeding anything from the stored number.
type Saved = { ready?: boolean; loaded?: boolean; message?: string };

export function useStored<T>(key: string, initial: T) {
    const legacy = legacyValue<T>(key);
    const [remote, setRemote, saved] = useLocalState<T>(key, legacy !== undefined ? legacy : initial);
    // A store that can answer on the first render (the installed app reads the device store
    // synchronously) must win from that first render: starting on the default made the screen
    // open on الفاتحة or page ١ for a frame, and anything seeding itself from that default stayed
    // there for good.
    const [value, setLocal] = useState<T>(() => {
        const start = legacy !== undefined ? legacy : initial;
        if (remote === undefined || remote === null) return start;
        return JSON.stringify(remote) === JSON.stringify(start) ? start : (remote as T);
    });
    const [loaded, setLoaded] = useState(false);
    const valueRef = useRef<T>(value);
    const dirty = useRef(false);
    const adopted = useRef(false);

    valueRef.current = value;

    // Once the platform store is ready it is the truth. On the first ready pass, a value he
    // already has in window.name (from an older build) is pushed up into it, so nothing he
    // counted is lost in the move.
    useEffect(() => {
        if (adopted.current) return;
        if (!saved || saved.ready === false) return;
        adopted.current = true;
        if (remote === undefined || remote === null) {
            if (legacy !== undefined) setRemote(legacy as T);
            return;
        }
        if (!dirty.current) {
            valueRef.current = remote as T;
            setLocal(remote as T);
            writeBag(key, remote);
        } else {
            setRemote(valueRef.current as T);
        }
    }, [saved, remote, key, legacy, setRemote]);

    // A value that arrives from the platform after the first pass still wins, unless he has
    // already changed this setting in this session.
    useEffect(() => {
        if (!adopted.current || dirty.current) return;
        if (remote === undefined || remote === null) return;
        if (JSON.stringify(remote) === JSON.stringify(valueRef.current)) return;
        valueRef.current = remote as T;
        setLocal(remote as T);
        writeBag(key, remote);
    }, [remote, key]);

    const setValue = useCallback(
        (next: T | ((prev: T) => T)) => {
            const resolved =
                typeof next === 'function' ? (next as (prev: T) => T)(valueRef.current) : next;
            valueRef.current = resolved;
            dirty.current = true;
            writeBag(key, resolved);
            setLocal(resolved);
            setRemote(resolved);
        },
        [key, setRemote],
    );

    // One pass after the adopt effect above, the value is the store's answer, not the default.
    useEffect(() => {
        if (loaded) return;
        if (!saved || saved.ready === false) return;
        setLoaded(true);
    }, [saved, loaded, remote]);

    return [value, setValue, { ...(saved as Saved), loaded } as Saved] as const;
}
