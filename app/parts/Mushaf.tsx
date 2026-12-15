import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PAGES } from '../data/pages';
import { BASMALA, SURAHS } from '../data/quran';
import { AYAHS } from '../lib/ayahs';
import { PAGE_INFO, TOTAL_PAGES, juzName } from '../lib/quran';
import type { Lang, Strings } from '../lib/i18n';

export { arabicNumber } from '../lib/arabic';
import { arabicNumber } from '../lib/arabic';

// The ayah number: one thin ring with the number inside, sized in the stylesheet by how many
// digits the number has (data-digits), because a fixed ring only has room for so much ink.
export function AyahMark({ n }: { n: number }) {
    return (
        <span className="ms-mark" aria-hidden="true" data-digits={String(n).length}>
            <span className="ms-mark-num">{arabicNumber(n)}</span>
        </span>
    );
}

type Token =
    | { kind: 'word'; text: string; surah: number; ayah: number }
    | { kind: 'end'; n: number; surah: number };

type Line = { kind: 'band'; surah: number } | { kind: 'basmala'; surah: number } | { kind: 'line'; tokens: Token[] };

function layout(page: number): Line[] {
    const lines = PAGES[page - 1].l;
    let firstEnd: number | null = null;
    for (const line of lines) {
        for (const token of line) {
            if (typeof token === 'number') {
                firstEnd = token;
                break;
            }
        }
        if (firstEnd !== null) break;
    }
    let surah = PAGE_INFO[page - 1].surah;
    let ayah = (firstEnd ?? 1) - 1;
    // A word opens an ayah only right after that ayah's marker or at the top of the page; the
    // flag belongs to the page, not to a line, or every line that starts inside the same ayah
    // would mark it again.
    let opens = true;
    return lines.map((line) => {
        const head = typeof line[0] === 'string' ? (line[0] as string) : '';
        if (head.charCodeAt(0) === 35) {
            const n = Number(head.slice(2));
            if (head[1] === 'h') {
                surah = n;
                ayah = 0;
                opens = true;
                return { kind: 'band', surah: n };
            }
            // A surah that starts part-way down the page numbers its ayahs from one again.
            surah = n;
            ayah = 0;
            opens = true;
            return { kind: 'basmala', surah: n };
        }
        const tokens: Token[] = [];
        line.forEach((token) => {
            if (typeof token === 'number') {
                tokens.push({ kind: 'end', n: token, surah });
                ayah = token;
                opens = true;
                return;
            }
            // The source carries its own ۞ inside some words, but only at 199 of the 240
            // quarters. Those are dropped and the quarter is drawn from the Tanzil table instead,
            // at the word that actually opens it.
            const text = token.replace(/\u06de\s*/g, '').trim();
            if (!text) return;
            const n = ayah + 1;
            tokens.push({ kind: 'word', text, surah, ayah: n });
            opens = false;
        });
        return { kind: 'line', tokens };
    });
}

type PageProps = {
    s: Strings;
    lang: Lang;
    page: number;
    active: { surah: number; from: number; to: number } | null;
    onAyah: (surah: number, ayah: number) => void;
    /** A long press: marks the place instead of opening the ayah options. */
    onHold?: (surah: number, ayah: number) => void;
    /** Opens the surah index from the page itself; the head name is the door to it. */
    onIndex?: () => void;
    /** The ayah search, opened from the page head where the reader can reach it. */
    onSearch?: () => void;
    /** A short tap, on the ayah or off it: the selection goes away. */
    onClear?: () => void;
};

// The size each page needs at a given width, worked out once and kept. A page measured before it
// is shown opens at the size it will keep, instead of growing into it while he is looking at it.
const fitSizes = new Map<string, number>();
const fitKey = (page: number, width: number) => `${page}:${Math.round(width)}`;
let lastFit = 19;
// The width the last fit was taken at, and whether the face has arrived. A page that already has
// a size for this width does not measure itself again: measuring means laying out a second copy of
// all fifteen lines, and on a page turn that copy was being built for a page nobody was reading.
let lastAvail = 0;
let fontsReady = false;
let widthDirty = true;

// The page is fitted by measuring a copy of its own lines off to the side at 100px, never by
// resizing the page he is looking at. Resizing the live page is what emptied the screen between
// two pages: for a frame the box held type far wider than the phone, and the paper under it had
// nothing on it.
function fitWidth(wrap: HTMLElement, width: number): number | null {
    wrap.style.width = `${width}px`;
    let widest = 0;
    wrap.querySelectorAll<HTMLElement>('.ms-line').forEach((el) => {
        widest = Math.max(widest, el.scrollWidth);
    });
    if (!widest) return null;
    return Math.min(120, Math.max(10, (100 * width) / widest));
}

/** The printed lines of one page, at whatever size it is given. */
function MushafLines({
    s,
    page,
    active,
    size,
    linesRef,
    tapAyah,
    startHold,
    moveHold,
    endHold,
    clearHold,
    probe,
}: {
    s: Strings;
    page: number;
    active: { surah: number; from: number; to: number } | null;
    size: number;
    linesRef?: React.Ref<HTMLDivElement>;
    tapAyah: (surah: number, ayah: number) => void;
    startHold: (surah: number, ayah: number, event?: React.PointerEvent) => void;
    moveHold: (event: React.PointerEvent) => void;
    endHold: () => void;
    clearHold: () => void;
    probe?: boolean;
}) {
    const lines = useMemo(() => layout(page), [page]);
    // One press handler for the whole page instead of six on every word: the ayah under the finger
    // is read off the word itself, and the page keeps a single set of listeners. A page is around
    // two hundred and fifty words, so this is fifteen hundred closures that are not made on every
    // draw of it, and one listener that runs instead of six.
    const wordAt = (event: React.SyntheticEvent): { surah: number; ayah: number } | null => {
        const target = event.target as HTMLElement | null;
        const el = target && target.closest ? (target.closest('[data-ayah]') as HTMLElement | null) : null;
        const raw = el?.dataset.ayah;
        if (!raw) return null;
        const [surah, ayah] = raw.split(':').map(Number);
        if (!surah || !ayah) return null;
        return { surah, ayah };
    };
    // Al-Fatihah and Al-Baqarah's opening page are drawn the way the printed sheet is: every line
    // runs the full width of the page, edge to edge, and the short last line sits centred where
    // the print ends it.
    const centredLast = page === 1 || page === 2;
    return (
            <div
                className="ms-lines"
                ref={linesRef}
                style={{ fontSize: `${size}px` }}
                onClick={(event) => {
                    if (probe) return;
                    const word = wordAt(event);
                    if (word) tapAyah(word.surah, word.ayah);
                }}
                onPointerDown={(event) => {
                    if (probe) return;
                    const word = wordAt(event);
                    if (word) startHold(word.surah, word.ayah, event);
                }}
                onPointerMove={probe ? undefined : moveHold}
                onPointerUp={probe ? undefined : endHold}
                onPointerCancel={probe ? undefined : endHold}
                onContextMenu={probe ? undefined : (event) => event.preventDefault()}
            >
                {lines.map((line, index) => {
                    if (line.kind === 'band') {
                        return (
                            <div className="ms-line is-band" key={`b${index}`}>
                                <span className="ms-band">
                                    {s.surahPrefix} {SURAHS[line.surah - 1].name}
                                </span>
                            </div>
                        );
                    }
                    if (line.kind === 'basmala') {
                        return (
                            <div className="ms-line is-basmala" key={`m${index}`}>
                                <span className="ms-basmala">{BASMALA}</span>
                            </div>
                        );
                    }
                    // A line stops where its words end only when a surah band or a basmala comes
                    // after it. The page's own last line is stretched like every other line, so
                    // the printed page ends flush instead of leaving a gap at its foot.
                    const tail = lines[index + 1] !== undefined && lines[index + 1].kind !== 'line';
                    const last = index === lines.length - 1;
                    return (
                        <div
                            className={`ms-line${tail ? ' is-short' : ''}${centredLast && last ? ' is-last' : ''}`}
                            key={`l${index}`}
                        >
                            {line.tokens.map((token, i) => {
                                // The ayah number: one thin gold ring, sitting on the text line, and
                                // the only thing that marks where a verse ends.
                                if (token.kind === 'end') {
                                    const endOn = Boolean(
                                        active &&
                                            active.surah === token.surah &&
                                            token.n >= active.from &&
                                            token.n <= active.to,
                                    );
                                    return (
                                        <button
                                            key={i}
                                            type="button"
                                            className={`ms-end${endOn ? ' is-active' : ''}`}
                                            data-ayah={`${token.surah}:${token.n}`}
                                            aria-label={`${s.tafsirLabel} ${arabicNumber(token.n)}`}
                                        >
                                            <AyahMark n={token.n} />
                                        </button>
                                    );
                                }
                                // A selected ayah is tinted as one band across the line, spaces included.
                                const on = Boolean(
                                    active &&
                                        active.surah === token.surah &&
                                        token.ayah >= active.from &&
                                        token.ayah <= active.to,
                                );
                                return (
                                    <span
                                        key={i}
                                        className={`ms-w${on ? ' is-active' : ''}`}
                                        data-ayah={`${token.surah}:${token.ayah}`}
                                    >
                                        {token.text}
                                    </span>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
    );
}

function MushafPageBody({ s, lang, page, active, onAyah, onHold, onClear, onIndex, onSearch }: PageProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const probeRef = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState(lastFit);
    const [ready, setReady] = useState(fontsReady);
    const [tick, setTick] = useState(0);
    const info = PAGE_INFO[page - 1];
    // A page whose size is already known at this width is drawn without the measuring copy.
    const needProbe = widthDirty || !ready || !lastAvail || !fitSizes.has(fitKey(page, lastAvail));

    // Holding an ayah opens its options, and a plain tap does nothing at all, the same as the
    // ayah-by-ayah list. A phone fires its click when the finger lifts, after the hold already
    // opened the sheet, so the press that opened it has to swallow that click.
    const holdRef = useRef<{ timer: number | null; fired: boolean }>({ timer: null, fired: false });
    // A finger never stays perfectly still for two seconds. The press keeps its word while it drifts
    // a few pixels and only becomes a scroll when it travels; without that the phone cancelled the
    // hold the moment the finger left the little box of the word, which is why nothing ever opened
    // on the device while it opened every time in a browser driven by script.
    const holdAt = useRef<{ x: number; y: number; id: number } | null>(null);
    const HOLD_SLIP = 16;

    const clearHold = () => {
        if (holdRef.current.timer !== null) {
            window.clearTimeout(holdRef.current.timer);
            holdRef.current.timer = null;
        }
    };

    const moveHold = (event: React.PointerEvent) => {
        const at = holdAt.current;
        if (!at || at.id !== event.pointerId) return;
        const dx = event.clientX - at.x;
        const dy = event.clientY - at.y;
        if (dx * dx + dy * dy > HOLD_SLIP * HOLD_SLIP) clearHold();
    };

    const endHold = () => {
        clearHold();
        holdAt.current = null;
    };

    useEffect(() => clearHold, []);

    // Just under half a second: long enough that a tap is not a hold, short enough that the sheet
    // does not feel like a wait. It is one constant on purpose: the wrapper keeps the same number
    // in MainActivity.HOLD_MS, and the two change together.
    const HOLD_MS = 430;
    const startHold = (surah: number, ayah: number, event?: React.PointerEvent) => {
        clearHold();
        holdRef.current.fired = false;
        // The page saw the press, so it knows which ayah is under the finger even if the rest of
        // the gesture never reaches it: the wrapper asks for this by name when its own timer ends.
        (window as unknown as { __salatakPressed?: { surah: number; ayah: number } }).__salatakPressed = {
            surah,
            ayah,
        };
        if (event) {
            holdAt.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
            try {
                (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
            } catch {
                // a browser that will not capture still gets the timer
            }
        }
        holdRef.current.timer = window.setTimeout(() => {
            holdRef.current.timer = null;
            holdRef.current.fired = true;
            (onHold ?? onAyah)(surah, ayah);
        }, HOLD_MS);
    };

    const tapAyah = () => {
        // The click that follows a hold belongs to that hold, however long he kept his
        // finger down; the next press resets the flag, so no later tap is ever swallowed.
        if (holdRef.current.fired) {
            holdRef.current.fired = false;
            return;
        }
        // A short tap does not open anything: it puts the selection away, on the ayah or off it.
        onClear?.();
    };

    useEffect(() => {
        const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
        if (!fonts) {
            setReady(true);
            return undefined;
        }
        let alive = true;
        fonts.ready.then(() => {
            fontsReady = true;
            widthDirty = true;
            if (alive) setReady(true);
        });
        return () => {
            alive = false;
        };
    }, []);

    // Refit whenever the page box changes width: rotation to landscape, a resized window,
    // or the font-size control widening the page.
    useEffect(() => {
        const onResize = () => {
            widthDirty = true;
            setTick((value) => value + 1);
        };
        window.addEventListener('resize', onResize);
        window.addEventListener('orientationchange', onResize);
        const box = boxRef.current;
        const Observer = (window as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
        const observer = Observer && box ? new Observer(onResize) : null;
        if (observer && box) observer.observe(box);
        return () => {
            window.removeEventListener('resize', onResize);
            window.removeEventListener('orientationchange', onResize);
            if (observer) observer.disconnect();
        };
    }, []);

    // The Uthmanic face can settle a moment after the first paint on a phone, so the fit is run
    // again once the fonts have had time to arrive. Without it a line can end up wider than the
    // page, and a line that overflows cannot be spread to the full width. Once they have arrived
    // there is nothing left to wait for, and re-measuring would only cost a layout per turn.
    useEffect(() => {
        if (ready) return undefined;
        const timers = [300, 1200].map((delay) => window.setTimeout(() => setTick((value) => value + 1), delay));
        return () => timers.forEach((timer) => window.clearTimeout(timer));
    }, [page, ready]);

    // Fit from the copy, then hand the size to the page: the visible page only ever jumps
    // straight to the size it will keep, so there is no frame with the wrong type on it. A page
    // already measured at this width keeps that size: the turn only has to draw it, and measuring
    // again meant a layout of every line on the page twice on the way in.
    useLayoutEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        if (!widthDirty && ready && lastAvail) {
            const kept = fitSizes.get(fitKey(page, lastAvail));
            if (kept !== undefined) {
                lastFit = kept;
                setSize((prev) => (Math.abs(prev - kept) < 0.05 ? prev : kept));
                return;
            }
        }
        const probe = probeRef.current;
        if (!probe) return;
        const avail = box.clientWidth;
        if (!avail) return;
        const next = fitWidth(probe, avail);
        if (next === null) {
            // Nothing to measure against: ask for a render with the copy in place.
            widthDirty = true;
            setTick((value) => value + 1);
            return;
        }
        lastAvail = avail;
        widthDirty = false;
        // A size measured before the face arrived is the fallback font's, so it is not kept.
        if (ready) fitSizes.set(fitKey(page, avail), next);
        lastFit = next;
        setSize((prev) => (Math.abs(prev - next) < 0.05 ? prev : next));
    }, [page, ready, tick]);

    // The ayah marks keep their own size, so a line can still spill a few pixels past the box
    // the fit measured. One more pass, measured on the real render, takes that back.
    useLayoutEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const over = box.scrollWidth - box.clientWidth;
        if (over <= 1 || size <= 10) return;
        const shrunk = Math.max(10, (size * box.clientWidth) / box.scrollWidth - 0.4);
        if (shrunk < size - 0.1) setSize(shrunk);
    }, [size, page, ready]);

    return (
        <div className="ms-page">
            <div className="ms-head">
                <span className="ms-juz">{juzName(info.juz, lang)}</span>
                <span className="ms-head-end">
                {onSearch ? (
                    <button type="button" className="ms-search-btn" onClick={onSearch} aria-label={s.searchQuran}>
                        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                            <circle cx="7" cy="7" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                            <path d="M10.3 10.3 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                        </svg>
                    </button>
                ) : null}
                {onIndex ? (
                    <button type="button" className="ms-surah ms-surah-btn" onClick={onIndex} aria-label={s.surahList}>
                        {SURAHS[info.surah - 1].name}
                        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="ms-surah-chev">
                            <path
                                d="M6 3.5 10.5 8 6 12.5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                ) : (
                    <span className="ms-surah">{SURAHS[info.surah - 1].name}</span>
                )}
                </span>
            </div>
            <MushafLines
                s={s}
                page={page}
                active={active}
                size={size}
                linesRef={boxRef}
                tapAyah={tapAyah}
                startHold={startHold}
                moveHold={moveHold}
                endHold={endHold}
                clearHold={clearHold}
            />
            <div className="ms-foot">
                <span className="ms-num">{arabicNumber(page)}</span>
            </div>
            <div className="ms-probe" aria-hidden="true">
                <div ref={probeRef}>
                    {needProbe ? <MushafLines
                        s={s}
                        page={page}
                        active={null}
                        size={100}
                        probe
                        tapAyah={() => undefined}
                        startHold={() => undefined}
                        moveHold={() => undefined}
                        endHold={() => undefined}
                        clearHold={() => undefined}
                    /> : null}
                </div>
            </div>
        </div>
    );
}

// The page only redraws when the page itself, its selection or the theme changes. Everything above
// it (the clock, the bar over a held ayah, the chrome that hides while he reads) redraws far more
// often than the printed page needs to, and laying out a page of Uthmanic text is the expensive
// thing in this screen.
export const MushafPage = React.memo(MushafPageBody, (prev, next) => {
    if (prev.page !== next.page || prev.lang !== next.lang || prev.s !== next.s) return false;
    const a = prev.active;
    const b = next.active;
    if (!a || !b) return a === b;
    return a.surah === b.surah && a.from === b.from && a.to === b.to;
});

type NavProps = {
    s: Strings;
    lang: Lang;
    page: number;
    onPage: (n: number) => void;
};

export function PageNav({ s, lang, page, onPage }: NavProps) {
    const [jump, setJump] = useState('');

    const go = () => {
        const n = Number(jump);
        if (n >= 1 && n <= TOTAL_PAGES) {
            onPage(n);
            setJump('');
        }
    };

    return (
        <div className="ms-nav">
            <button
                type="button"
                className="ms-nav-btn"
                onClick={() => onPage(page - 1)}
                disabled={page <= 1}
                aria-label={s.prevPage}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M14 5 7.5 12 14 19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{s.prevPage}</span>
            </button>
            <div className="ms-nav-mid">
                <p className="ms-nav-count">
                    {s.pageWord} {lang === 'ar' ? arabicNumber(page) : page} {s.ofWord} {lang === 'ar' ? arabicNumber(TOTAL_PAGES) : TOTAL_PAGES}
                </p>
                <div className="ms-jump">
                    <input
                        type="text"
                        inputMode="numeric"
                        value={jump}
                        onChange={(event) => setJump(event.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') go();
                        }}
                        placeholder={s.jumpPage}
                        aria-label={s.jumpPage}
                    />
                    <button type="button" onClick={go} disabled={!jump}>
                        {s.goButton}
                    </button>
                </div>
            </div>
            <button
                type="button"
                className="ms-nav-btn is-next"
                onClick={() => onPage(page + 1)}
                disabled={page >= TOTAL_PAGES}
                aria-label={s.nextPage}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M10 5 16.5 12 10 19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{s.nextPage}</span>
            </button>
        </div>
    );
}

type TafsirProps = {
    s: Strings;
    surah: number;
    ayah: number;
    tafsir: string[][] | null;
    busy: boolean;
    onClose: () => void;
    onListen?: () => void;
    listening?: boolean;
};

// The tafsir opens over the page, never under it: a sheet that fills the screen with the ayah on
// top and the tafsir in its own panel below, the page dimmed behind it. It closes on the close
// button, on a tap outside, or on a downward swipe.
export function TafsirPanel({ s, surah, ayah, tafsir, busy, onClose, onListen, listening }: TafsirProps) {
    const text = tafsir && tafsir[surah - 1] ? tafsir[surah - 1][ayah - 1] : null;
    const ref = useRef<HTMLDialogElement>(null);
    const scroller = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    close.current = onClose;

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (!el.open) {
            el.showModal();
            // The dialog itself takes the focus, so the close button does not come up ringed
            // as if it had just been pressed.
            el.focus();
        }
        // The swipe is read from the browser itself, not from React: a passive listener cannot
        // hold the drag back, and the sheet would scroll instead of following the finger.
        let startY = 0;
        let dy = 0;
        let dragging = false;
        const reset = () => {
            el.style.transition = 'transform 160ms ease-out';
            el.style.transform = '';
        };
        const down = (event: TouchEvent) => {
            // Inside the body a downward drag scrolls the tafsir back up instead of moving the sheet.
            if ((scroller.current?.scrollTop ?? 0) > 0) return;
            dragging = true;
            startY = event.touches[0].clientY;
            dy = 0;
        };
        const move = (event: TouchEvent) => {
            if (!dragging) return;
            dy = Math.max(0, event.touches[0].clientY - startY);
            if (dy <= 0) return;
            event.preventDefault();
            el.style.transition = 'none';
            el.style.transform = `translateY(${dy}px)`;
        };
        const up = () => {
            if (!dragging) return;
            dragging = false;
            const moved = dy;
            dy = 0;
            reset();
            if (moved > 90) close.current();
        };
        el.addEventListener('touchstart', down, { passive: true });
        el.addEventListener('touchmove', move, { passive: false });
        el.addEventListener('touchend', up);
        el.addEventListener('touchcancel', up);
        return () => {
            el.removeEventListener('touchstart', down);
            el.removeEventListener('touchmove', move);
            el.removeEventListener('touchend', up);
            el.removeEventListener('touchcancel', up);
        };
    }, []);

    return (
        <dialog
            ref={ref}
            tabIndex={-1}
            className="sh-sheet tf-sheet"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === ref.current) onClose();
            }}
        >
            <div className="sh-in tf-in">
                <div className="sh-grip" aria-hidden="true" />
                <div className="tf-head">
                    <span className="tf-ref">
                        {SURAHS[surah - 1].name}
                        <span className="tf-ref-num">{arabicNumber(ayah)}</span>
                    </span>
                    <span className="tf-actions">
                        {onListen ? (
                            <button
                                type="button"
                                className={listening ? 'tf-btn is-on' : 'tf-btn'}
                                onClick={onListen}
                                aria-pressed={Boolean(listening)}
                            >
                                {listening ? s.stopAyah : s.playAyah}
                            </button>
                        ) : null}
                        <button type="button" className="tf-btn tf-x" onClick={onClose} aria-label={s.dismiss}>
                            <span aria-hidden="true">×</span>
                        </button>
                    </span>
                </div>
                <div className="tf-scroll" ref={scroller}>
                    <p className="tf-ayah" dir="rtl" lang="ar">
                        {AYAHS[surah - 1][ayah - 1]}
                        <AyahMark n={ayah} />
                    </p>
                    <div className="tf-card">
                        <p className="tf-source">{`${s.tafsirSourceLabel}: ${s.tafsirSource}`}</p>
                        <p className="tf-card-body">{text ?? (busy ? s.tafsirLoading : s.tafsirFailed)}</p>
                    </div>
                </div>
            </div>
        </dialog>
    );
}
