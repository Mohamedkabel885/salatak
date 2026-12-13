// The back press, one step at a time.
//
// On Android the wrapper asks this module before it does anything: the native side calls
// window.__salatakBack() on every back press and the app keeps the press only when it answers
// true. So a press closes the sheet in front of him, then leaves the reader, then walks the
// screens back one by one, and only when there is nothing left does the wrapper step out of the
// way. In a browser nothing ever calls it, so the site behaves exactly as it did.

type Closer = { close: () => boolean };

const closers: Closer[] = [];

// How many screens of ours are behind this one. It is counted here rather than read off
// history.length, because that number never goes down and a second press at the first screen
// would look like there was still somewhere to go.
let depth = 0;
let steppingBack = false;

/** Called on every route change, so the depth follows the screens he actually visits. */
export function noteRoute(): void {
    if (steppingBack) {
        steppingBack = false;
        return;
    }
    depth += 1;
}

/** One step back inside the app. False when this is the first screen and there is nowhere to go. */
export function appBack(): boolean {
    if (depth <= 0) return false;
    steppingBack = true;
    depth -= 1;
    window.history.back();
    return true;
}

/**
 * Something on screen that can be dismissed (a sheet the back press should close, the reader
 * that should be left). The last one registered wins, which is the one on top.
 */
export function registerBack(close: () => boolean): () => void {
    const entry: Closer = { close };
    closers.push(entry);
    return () => {
        const at = closers.indexOf(entry);
        if (at >= 0) closers.splice(at, 1);
    };
}

function topDialog(): HTMLDialogElement | null {
    const open = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]'));
    return open.length ? open[open.length - 1] : null;
}

/** The whole back press, in the order the screens sit on top of each other. */
export function handleBack(): boolean {
    // A page that took the whole screen gives it back first, the way the system does it.
    if (document.fullscreenElement) {
        const left = document.exitFullscreen?.();
        if (left && typeof left.catch === 'function') left.catch(() => undefined);
        return true;
    }
    // A sheet over everything closes first. Every sheet in the app is a native dialog that
    // answers cancel, so the same press that closes it with a keyboard closes it here.
    const dialog = topDialog();
    if (dialog) {
        dialog.dispatchEvent(new Event('cancel'));
        return true;
    }
    for (let i = closers.length - 1; i >= 0; i -= 1) {
        if (closers[i].close()) return true;
    }
    return appBack();
}

// The wrapper looks for this name. It is defined as soon as the bundle runs, so a press during
// start-up is answered too.
declare global {
    interface Window {
        __salatakBack?: () => boolean;
    }
}

if (typeof window !== 'undefined') {
    window.__salatakBack = handleBack;
}
