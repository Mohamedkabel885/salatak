import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Caption, FileButton, NavLink } from '@instinct/files';
import { SURAHS } from '../data/quran';
import { AYAHS, PAGE_INFO, TOTAL_PAGES, firstPageOfSurah, pageOfAyah } from '../lib/quran';
import type { Lang, Strings } from '../lib/i18n';
import { MushafPage, PageNav, PagePrewarm, TafsirPanel, arabicNumber } from './Mushaf';
import { SurahSheet } from './SurahSheet';
import { AyahSheet, MarksSheet } from './AyahSheet';
import { ReciterSheet } from './ReciterSheet';
import { useStored } from '../lib/store';
import { registerBack } from '../lib/backStack';
import { playAyah, reciterOf, stopAyah, useAyahPlayback } from '../lib/ayahPlayer';

// Ayah mode is a plain list, so its type is one comfortable size. The printed page fits
// itself to the screen width instead, which is why there is no size control any more.
const SIZES = [21, 25, 29, 34, 40];

function fold(text: string) {
    return text
        .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
        // The Uthmani spelling leaves out the long alef in many words (ٱلصَّٰبِرِينَ is written
        // with a superscript alef), so a word typed the normal way never matched. Drop the alef
        // from both sides and what he types lines up with what the page prints.
        .replace(/[\u0623\u0625\u0622\u0671\u0627]/g, '')
        .replace(/\u0649/g, '\u064a')
        .replace(/\u0629/g, '\u0647')
        .replace(/[\u0624\u0626]/g, '\u0621')
        .trim()
        .toLowerCase();
}

type Hit = { s: number; a: number; t: string };

let HITS: Hit[] | null = null;

// The whole Quran folded once, the first time he searches. 6236 verses, a few milliseconds.
function ayahIndex() {
    if (HITS) return HITS;
    const out: Hit[] = [];
    AYAHS.forEach((surah, si) => {
        surah.forEach((text, ai) => {
            out.push({ s: si + 1, a: ai + 1, t: fold(text || '') });
        });
    });
    HITS = out;
    return out;
}

type ListProps = {
    s: Strings;
    lang: Lang;
    page: number;
    onOpen: (surah: number) => void;
    onOpenAyah: (surah: number, ayah: number) => void;
};

export function SurahList({ s, lang, page, onOpen, onOpenAyah }: ListProps) {
    const [query, setQuery] = useState('');
    const needle = fold(query);
    const rows = useMemo(() => {
        if (!needle) return SURAHS;
        return SURAHS.filter((item) => {
            if (String(item.n) === needle) return true;
            if (fold(item.name).includes(needle)) return true;
            return item.en.toLowerCase().includes(needle);
        });
    }, [needle]);

    const hits = useMemo(() => {
        if (needle.length < 2) return [];
        const words = needle.split(' ').filter(Boolean);
        const out: Hit[] = [];
        for (const entry of ayahIndex()) {
            let all = true;
            for (const word of words) {
                if (entry.t.indexOf(word) === -1) {
                    all = false;
                    break;
                }
            }
            if (all) {
                out.push(entry);
                if (out.length >= 40) break;
            }
        }
        return out;
    }, [needle]);

    const last = SURAHS[PAGE_INFO[page - 1].surah - 1];

    return (
        <div className="qur-list">
            <NavLink to="/quran/read" className="qur-continue" onClick={() => onOpen(last.n)}>
                <span className="qur-continue-kicker">{s.continueReading}</span>
                <span className="qur-continue-row">
                    <span className="qur-continue-name">{last.name}</span>
                    <span className="qur-continue-meta">
                        {s.pageWord} {lang === 'ar' ? arabicNumber(page) : page}
                    </span>
                    <span className="qur-continue-go" aria-hidden="true">
                        <svg viewBox="0 0 16 16" focusable="false">
                            <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </span>
                </span>
            </NavLink>

            <label className="qur-search">
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="qur-search-icon">
                    <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M13.4 13.4 17 17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={s.searchQuran}
                    aria-label={s.searchQuran}
                />
            </label>
            {hits.length ? (
                <div className="qur-hits">
                    <p className="qur-hits-title">
                        {s.searchAyahs} · {hits.length}
                    </p>
                    <ul className="qur-hits-list">
                        {hits.map((hit) => (
                            <li key={`${hit.s}:${hit.a}`}>
                                <NavLink to="/quran/read" className="qur-hit" onClick={() => onOpenAyah(hit.s, hit.a)}>
                                    <span className="qur-hit-ref">
                                        {SURAHS[hit.s - 1].name} · {s.ayahsWord} {arabicNumber(hit.a)}
                                    </span>
                                    <span className="qur-hit-text">{AYAHS[hit.s - 1][hit.a - 1]}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : needle.length >= 2 ? (
                <p className="sal-hint">{s.searchNoAyahs}</p>
            ) : null}

            {rows.length ? (
                <ul className="qur-surahs">
                    {rows.map((item) => (
                        <li key={item.n}>
                            <NavLink to="/quran/read" className="qur-surah" onClick={() => onOpen(item.n)}>
                                <span className="qur-surah-num">{lang === 'ar' ? arabicNumber(item.n) : item.n}</span>
                                <span className="qur-surah-body">
                                    <span className="qur-surah-name">{item.name}</span>
                                    <span className="qur-surah-meta">
                                        {lang === 'ar' ? (item.place === 'makkah' ? s.makkah : s.madinah) : item.en}
                                        <span className="qur-dot">·</span>
                                        {lang === 'ar' ? arabicNumber(item.count) : item.count} {s.ayahsWord}
                                        <span className="qur-dot">·</span>
                                        {s.pageWord} {lang === 'ar' ? arabicNumber(firstPageOfSurah(item.n)) : firstPageOfSurah(item.n)}
                                    </span>
                                </span>
                                <span className="qur-surah-go" aria-hidden="true">
                                    <svg viewBox="0 0 16 16" focusable="false">
                                        <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="sal-hint">{s.noMatch}</p>
            )}

            <Caption>{s.quranSourceNote}</Caption>
        </div>
    );
}

type ReaderProps = {
    s: Strings;
    lang: Lang;
    page: number;
    mode: 'page' | 'ayah';
    onPage: (n: number) => void;
    onMode: (mode: 'page' | 'ayah') => void;
    tafsir: string[][] | null;
    tafsirBusy: boolean;
    onNeedTafsir: () => void;
    focus: { surah: number; ayah: number } | null;
    marks: string[];
    onToggleMark: (key: string) => void;
    /** Called when the back press leaves the reader: the page is left the same way. */
    onLeave?: () => void;
    /** A long press on an ayah, kept apart from the plain tap that opens its options. */
    onHold?: (surah: number, ayah: number) => void;
    /** The bar that appears under the page after a long press. */
    holdBar?: React.ReactNode;
};

export function QuranReader({
    s,
    lang,
    page,
    mode,
    onPage,
    onMode,
    tafsir,
    tafsirBusy,
    onNeedTafsir,
    focus,
    marks,
    onToggleMark,
    onHold,
    holdBar,
    onLeave,
}: ReaderProps) {
    const [selected, setSelected] = useState<{ surah: number; ayah: number } | null>(null);
    const [sheet, setSheet] = useState(false);
    const [marksOpen, setMarksOpen] = useState(false);
    const [tap, setTap] = useState<{ surah: number; from: number; to: number } | null>(null);
    // The ayah he picked keeps its band after the sheet closes, so the selection stays visible
    // on the page instead of vanishing with the sheet that opened it.
    const [picked, setPicked] = useState<{ surah: number; from: number; to: number } | null>(null);
    // Who reads the ayah he holds, and whether that ayah is sounding right now.
    const [ayahReciter, setAyahReciter] = useStored('ayahReciter.v1', 'husary_murattal');
    const [pickReciter, setPickReciter] = useState(false);
    const ayahPlaying = useAyahPlayback();
    const listeningHere = Boolean(tap && ayahPlaying.playing && ayahPlaying.surah === tap.surah && ayahPlaying.ayah === tap.from);
    useEffect(() => {
        setPicked(null);
    }, [page]);
    const pressTimer = useRef<number | null>(null);
    // The bar under the page can land past the fold on a long page, so it is brought into view
    // the moment it appears: a hold that seems to do nothing is worse than no bar at all.
    const barRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        if (!holdBar) return;
        barRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [holdBar]);

    const bodyRef = useRef<HTMLDivElement | null>(null);

    // The mushaf page reads on its own: the only thing of ours on screen is the way back, and
    // it steps aside while he reads. Fullscreen is asked for and refused in silence when the
    // frame does not allow it.
    const immersive = mode === 'page';
    const [chromeOn, setChromeOn] = useState(true);
    const chromeTimer = useRef<number | null>(null);
    const showChrome = () => {
        setChromeOn(true);
        if (chromeTimer.current !== null) window.clearTimeout(chromeTimer.current);
        chromeTimer.current = window.setTimeout(() => setChromeOn(false), 2600);
    };
    useEffect(() => {
        if (!immersive) return undefined;
        showChrome();
        return () => {
            if (chromeTimer.current !== null) window.clearTimeout(chromeTimer.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [immersive]);
    // The reading page takes the whole screen, status bar included. On Android the first back
    // press is spent leaving fullscreen, so that exit is read as the way out of the page: the
    // reader is left in the same press instead of swallowing it.
    useEffect(() => {
        if (!immersive) return undefined;
        const root = document.documentElement;
        // The reading page paints its own paper behind everything while it is open, so the window
        // colour never shows through it, not even between two pages.
        root.dataset.reader = 'page';
        let entered = false;
        let leaving = false;
        try {
            const started = root.requestFullscreen?.();
            if (started && typeof started.catch === 'function') started.catch(() => undefined);
        } catch {
            // a frame that refuses fullscreen keeps the page as it is
        }
        const onChange = () => {
            if (document.fullscreenElement) {
                entered = true;
                return;
            }
            if (!entered || leaving) return;
            entered = false;
            leaving = true;
            onLeave?.();
        };
        document.addEventListener('fullscreenchange', onChange);
        return () => {
            leaving = true;
            delete root.dataset.reader;
            document.removeEventListener('fullscreenchange', onChange);
            try {
                if (document.fullscreenElement) {
                    const left = document.exitFullscreen?.();
                    if (left && typeof left.catch === 'function') left.catch(() => undefined);
                }
            } catch {
                // nothing to leave
            }
        };
    }, [immersive, onLeave]);

    // The back press leaves the reading page before it leaves anything else: it is the way out of
    // the full page, not a way out of the app.
    const leftRef = useRef(false);
    useEffect(() => {
        if (!immersive) return undefined;
        leftRef.current = false;
        return registerBack(() => {
            if (leftRef.current) return false;
            leftRef.current = true;
            onLeave?.();
            return true;
        });
    }, [immersive, onLeave]);

    // Turning the page is a sideways swipe on the page itself, the way a paper mushaf turns.
    // While the page is zoomed in the same drag scrolls it instead, so the two never fight.
    // Turning the page is a sideways swipe on the page itself, the way a paper mushaf turns.
    // Both a mouse and a finger are wired: a phone reports touches, and the pointer events the
    // browser derives from them stop arriving the moment it takes the drag for a scroll.
    const swipe = useRef<{ x: number; y: number } | null>(null);
    const lastTurn = useRef(0);
    // The turn follows the finger, the way a printed page does: the page he is holding slides
    // with the drag and the page it is heading to sits painted underneath it, so the two are
    // connected the whole way and nothing empty ever shows between them. Letting go either
    // finishes the turn or puts the page back, whichever the drag was closer to.
    const turnRef = useRef<HTMLDivElement | null>(null);
    const liveRef = useRef<HTMLDivElement | null>(null);
    const underRef = useRef<HTMLDivElement | null>(null);
    const drag = useRef<{ x: number; y: number; dx: number; on: boolean; decided: boolean; t: number; lastX: number; v: number } | null>(null);
    const settleTimer = useRef<number | null>(null);
    const [under, setUnder] = useState<{ page: number; dir: 1 | -1 } | null>(null);
    const [armed, setArmed] = useState(false);
    const [settling, setSettling] = useState(false);
    const [pageWidth, setPageWidth] = useState(0);

    const clearSettle = () => {
        if (settleTimer.current !== null) {
            window.clearTimeout(settleTimer.current);
            settleTimer.current = null;
        }
    };
    useEffect(() => () => clearSettle(), []);

    // The drag itself: the page on screen moves with the finger, the page underneath gives a
    // little the other way so the two read as one sheet sliding over another.
    const moveDrag = (dx: number) => {
        const width = turnRef.current?.clientWidth || 0;
        const at = Math.max(-width, Math.min(width, dx));
        const live = liveRef.current;
        const below = underRef.current;
        if (live) {
            live.style.transform = `translate3d(${at}px, 0, 0)`;
            // The lifted sheet casts a shadow on the page under it, and the further it is lifted
            // the deeper the shadow. Only an opacity moves, so the phone never repaints the page.
            live.style.setProperty('--ms-edge', String(Math.min(1, Math.abs(at) / Math.max(1, width * 0.55))));
        }
        if (below) below.style.transform = `translate3d(${-at * 0.22}px, 0, 0)`;
    };

    const resetDrag = () => {
        const live = liveRef.current;
        const below = underRef.current;
        if (live) {
            live.style.transition = '';
            live.style.transform = '';
            live.style.removeProperty('--ms-edge');
        }
        if (below) {
            below.style.transition = '';
            below.style.transform = '';
        }
    };

    // Let go: either finish the turn from wherever the finger left the page, or put it back.
    const settle = (dir: 1 | -1, commit: boolean) => {
        const width = turnRef.current?.clientWidth || 0;
        const live = liveRef.current;
        clearSettle();
        if (!live || !width) {
            resetDrag();
            setUnder(null);
            setArmed(false);
            if (commit) onPage(page + dir);
            return;
        }
        // The rest of the way takes as long as it needs at the speed the finger was already
        // moving, with a floor and a ceiling, so a short finish never crawls and a long one never
        // snaps. The curve is the same one the drag was already following.
        const moved = Math.abs(Number((live.style.transform.match(/(-?[\d.]+)px/) || ['', '0'])[1]) || 0);
        const remain = commit ? Math.max(1, width - moved) : moved;
        const ms = Math.max(130, Math.min(240, Math.round(remain / 2.4)));
        live.style.transition = `transform ${ms}ms cubic-bezier(0.22, 0.61, 0.36, 1)`;
        live.style.transform = `translate3d(${commit ? dir * width : 0}px, 0, 0)`;
        settleTimer.current = window.setTimeout(() => {
            settleTimer.current = null;
            resetDrag();
            setUnder(null);
            setArmed(false);
            if (commit) {
                onPage(page + dir);
                // The page that just landed keeps a soft shadow for a moment, the way a sheet
                // dropped onto another does, and then it is gone.
                setSettling(true);
                settleTimer.current = window.setTimeout(() => {
                    settleTimer.current = null;
                    setSettling(false);
                }, 420);
            }
        }, ms + 16);
    };

    // A quick flick with no drag behind it (a mouse, or a very short flick) still turns.
    const turnTo = (n: number) => {
        if (n < 1 || n > TOTAL_PAGES || n === page) return;
        const dir: 1 | -1 = n > page ? 1 : -1;
        setUnder({ page: n, dir });
        window.requestAnimationFrame(() => settle(dir, true));
    };
    const tryTurn = (dx: number, dy: number) => {
        // A page turn is a mostly sideways drag; anything that leans vertical is a scroll.
        if (Math.abs(dx) < 70 || Math.abs(dy) > 40) return;
        const now = Date.now();
        if (now - lastTurn.current < 350) return;
        const scroller = bodyRef.current?.querySelector('.ms-scroll') as HTMLElement | null;
        if (scroller && scroller.scrollWidth > scroller.clientWidth + 4) return;
        // He asked for this direction twice and settled on it: dragging the page to the right
        // brings the next page in, and dragging it to the left goes back.
        if (dx > 0 && page < TOTAL_PAGES) {
            lastTurn.current = now;
            turnTo(page + 1);
        } else if (dx < 0 && page > 1) {
            lastTurn.current = now;
            turnTo(page - 1);
        }
    };
    const surfaceDown = (event: React.PointerEvent) => {
        swipe.current = { x: event.clientX, y: event.clientY };
    };
    const surfaceUp = (event: React.PointerEvent) => {
        const start = swipe.current;
        swipe.current = null;
        showChrome();
        if (!start) return;
        tryTurn(event.clientX - start.x, event.clientY - start.y);
    };
    const surfaceTouchStart = (event: React.TouchEvent) => {
        const touch = event.touches[0];
        if (!touch) return;
        swipe.current = { x: touch.clientX, y: touch.clientY };
        drag.current = { x: touch.clientX, y: touch.clientY, dx: 0, on: true, decided: false, t: Date.now(), lastX: touch.clientX, v: 0 };
    };
    const surfaceTouchMove = (event: React.TouchEvent) => {
        const held = drag.current;
        const touch = event.touches[0];
        if (!held || !held.on || !touch) return;
        const dx = touch.clientX - held.x;
        const dy = touch.clientY - held.y;
        if (!held.decided) {
            if (Math.abs(dx) < 4) return;
            // A drag that leans up or down belongs to the scroll, not to the page.
            if (Math.abs(dy) > Math.abs(dx)) {
                held.on = false;
                return;
            }
            const target = dx > 0 ? page + 1 : page - 1;
            if (target < 1 || target > TOTAL_PAGES) {
                held.on = false;
                return;
            }
            // The page it is heading to is put on the screen before the sheet moves at all, so the
            // work of drawing it is done while his finger is still on its way, not in the middle
            // of the turn.
            if (!under || under.page !== target) {
                setUnder({ page: target, dir: dx > 0 ? 1 : -1 });
                return;
            }
            if (Math.abs(dx) < 10) return;
            held.decided = true;
            setArmed(true);
        }
        // How fast the finger is going, so a quick flick finishes the turn even when it is short
        // and a slow drag that has not gone far enough puts the page back.
        const now = Date.now();
        const dt = now - held.t;
        if (dt > 0) held.v = (touch.clientX - held.lastX) / dt;
        held.t = now;
        held.lastX = touch.clientX;
        held.dx = dx;
        moveDrag(dx);
    };
    const surfaceTouchEnd = (event: React.TouchEvent) => {
        const start = swipe.current;
        const held = drag.current;
        swipe.current = null;
        drag.current = null;
        showChrome();
        const touch = event.changedTouches[0];
        if (!touch) return;
        if (held && held.decided) {
            const width = turnRef.current?.clientWidth || 1;
            const dir: 1 | -1 = held.dx > 0 ? 1 : -1;
            const far = Math.abs(held.dx) > width * 0.22;
            // A flick counts when it is going the same way as the drag; a flick back is a change
            // of mind and puts the page where it was.
            const flick = held.v * dir > 0.5;
            settle(dir, far || flick);
            return;
        }
        if (!start) return;
        tryTurn(touch.clientX - start.x, touch.clientY - start.y);
    };

    // The reader scrolls inside its own box so the playing bar above it stays in view; the
    // page itself never scrolls, which is what a phone app does.
    const scrollToAyah = (surahNumber: number, ayahNumber: number) => {
        const body = bodyRef.current;
        if (!body) return;
        const el = body.querySelector(`[data-ayah="${surahNumber}:${ayahNumber}"]`) as HTMLElement | null;
        if (!el) return;
        const top = el.offsetTop - body.clientHeight / 2 + el.offsetHeight / 2;
        body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    };

    // A verse picked from the search opens here, selected and scrolled to.
    useEffect(() => {
        if (!focus) return;
        setSelected({ surah: focus.surah, ayah: focus.ayah });
        window.setTimeout(() => scrollToAyah(focus.surah, focus.ayah), 60);
    }, [focus]);

    const surah = PAGE_INFO[page - 1].surah;
    const meta = SURAHS[surah - 1];
    const verses = AYAHS[surah - 1];

    // A long press opens the ayah sheet, and a single tap does nothing at all: he asked for the
    // hold, because a tap while reading kept opening options he did not want.
    const clearPress = () => {
        if (pressTimer.current !== null) {
            window.clearTimeout(pressTimer.current);
            pressTimer.current = null;
        }
    };

    const rangeKeys = (range: { surah: number; from: number; to: number }) =>
        Array.from({ length: range.to - range.from + 1 }, (_, i) => `${range.surah}:${range.from + i}`);

    const openAyah = (surahNumber: number, ayahNumber: number) => {
        setTap({ surah: surahNumber, from: ayahNumber, to: ayahNumber });
    };

    const startPress = (surahNumber: number, ayahNumber: number) => {
        clearPress();
        pressTimer.current = window.setTimeout(() => {
            pressTimer.current = null;
            setTap({ surah: surahNumber, ayah: ayahNumber });
        }, 450);
    };



    // A tap anywhere off the ayah puts the selection away; a tap on another ayah replaces it.
    const clearOutside = (event: React.MouseEvent) => {
        const target = event.target as HTMLElement | null;
        if (!target) return;
        if (target.closest('dialog')) return;
        if (target.closest('.ms-w, .ms-end')) return;
        setPicked(null);
    };

    return (
        <div
            className={immersive ? 'qur-read is-immersive' : 'qur-read'}
            onClick={clearOutside} onPointerDown={surfaceDown} onPointerUp={surfaceUp} onTouchStart={surfaceTouchStart} onTouchMove={surfaceTouchMove} onTouchEnd={surfaceTouchEnd}
        >
            <div className="qur-toolbar">
                <button type="button" className="qur-tool" onClick={() => setMarksOpen(true)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                        <path d="M5 2.8h6a.8.8 0 0 1 .8.8v9.6L8 10.6l-3.8 2.6V3.6a.8.8 0 0 1 .8-.8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    </svg>
                    {s.marksButton}
                </button>
                <button type="button" className="qur-tool" onClick={() => setSheet(true)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                        <path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {s.surahList}
                </button>

                <div className="qur-modes" role="group" aria-label={s.quranHeading}>
                    <button
                        type="button"
                        className={mode === 'page' ? 'qur-mode is-on' : 'qur-mode'}
                        onClick={() => onMode('page')}
                        aria-pressed={mode === 'page'}
                    >
                        {s.viewPage}
                    </button>
                    <button
                        type="button"
                        className={mode === 'ayah' ? 'qur-mode is-on' : 'qur-mode'}
                        onClick={() => onMode('ayah')}
                        aria-pressed={mode === 'ayah'}
                    >
                        {s.viewAyah}
                    </button>
                </div>

            </div>

            <div className="qur-body" ref={bodyRef}>
            {mode === 'page' ? (
                <>
                    <div className="ms-scroll">
                    <div
                        ref={turnRef}
                        className={`ms-turn${under ? ' is-turning' : ''}${settling ? ' is-settling' : ''}`}
                        data-dir={under ? (under.dir > 0 ? 'next' : 'prev') : undefined}
                    >
                        {under ? (
                            <div className={`ms-turn-under${armed ? ' is-armed' : ''}`} ref={underRef} key={`u${under.page}`} aria-hidden="true">
                                <MushafPage
                                    s={s}
                                    lang={lang}
                                    page={under.page}
                                    active={null}
                                    onAyah={() => undefined}
                                />
                            </div>
                        ) : null}
                        <div className="ms-turn-live" ref={liveRef} key={page}>
                            <MushafPage
                                s={s}
                                lang={lang}
                                page={page}
                                active={tap ?? picked ?? (selected ? { surah: selected.surah, from: selected.ayah, to: selected.ayah } : null)}
                                onAyah={openAyah}
                                onHold={onHold}
                                onIndex={() => setSheet(true)}
                                onWidth={setPageWidth}
                            />
                        </div>
                        <div className="ms-turn-shade" aria-hidden="true" />
                    </div>
                    </div>
                    {pageWidth > 0 ? (
                        <div className="ms-prewarm" aria-hidden="true">
                            {page < TOTAL_PAGES ? <PagePrewarm s={s} page={page + 1} width={pageWidth} /> : null}
                            {page > 1 ? <PagePrewarm s={s} page={page - 1} width={pageWidth} /> : null}
                        </div>
                    ) : null}
                    <div className="ayb-wrap" ref={barRef}>
                        {holdBar}
                    </div>
                    {null}
                </>
            ) : (
                <>
                    <div className="qur-head">
                        <p className="qur-head-name">{meta.name}</p>
                        <p className="qur-head-meta">
                            {lang === 'ar' ? (meta.place === 'makkah' ? s.makkah : s.madinah) : meta.en}
                            <span className="qur-dot">·</span>
                            {lang === 'ar' ? arabicNumber(meta.count) : meta.count} {s.ayahsWord}
                            <span className="qur-dot">·</span>
                            {s.pageWord} {lang === 'ar' ? arabicNumber(page) : page}
                        </p>
                        <NavLink to="/quran/read" className="qur-all" onClick={() => onMode('page')}>
                            {s.openPage}
                        </NavLink>
                    </div>

                    <ol className="qur-ayahs">
                        {verses.map((text, i) => {
                            const n = i + 1;
                            return (
                                <li key={n} className="qur-ayah" data-ayah={`${surah}:${n}`}>
                                    <p
                                        className="qur-ayah-text is-tappable"
                                        style={{ fontSize: `${SIZES[2]}px` }}
                                        role="button"
                                        tabIndex={0}
                                        onPointerDown={() => startPress(surah, n)}
                                        onPointerUp={clearPress}
                                        onPointerLeave={clearPress}
                                        onPointerCancel={clearPress}
                                        onContextMenu={(event) => event.preventDefault()}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                setTap({ surah, from: n, to: n });
                                            }
                                        }}
                                    >
                                        {text}
                                        <span className="qur-ayah-num" aria-label={`${s.ayahsWord} ${arabicNumber(n)}`}>
                                            {arabicNumber(n)}
                                        </span>
                                    </p>
                                    <div className="qur-ayah-actions">
                                    <button
                                        type="button"
                                        className="qur-ayah-btn"
                                        onClick={() => {
                                            onNeedTafsir();
                                            setSelected({ surah, ayah: n });
                                        }}
                                    >
                                        {s.tafsirLabel}
                                    </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>

                    <PageNav s={s} lang={lang} page={page} onPage={onPage} />
                </>
            )}
            {/* The tafsir opens over whichever reading mode asked for it, never under the page. */}
            {selected ? (
                <TafsirPanel
                    s={s}
                    surah={selected.surah}
                    ayah={selected.ayah}
                    tafsir={tafsir}
                    busy={tafsirBusy}
                    onClose={() => setSelected(null)}
                />
            ) : null}
            </div>

            <AyahSheet
                s={s}
                lang={lang}
                open={Boolean(tap)}
                surah={tap ? tap.surah : null}
                from={tap ? tap.from : 1}
                to={tap ? tap.to : 1}
                marked={Boolean(tap && rangeKeys(tap).every((key) => marks.includes(key)))}
                onClose={() => {
                    setPicked(tap);
                    setTap(null);
                }}
                onRange={(from, to) => setTap((current) => (current ? { ...current, from, to } : current))}
                onToggleMark={() => {
                    if (!tap) return;
                    const keys = rangeKeys(tap);
                    const all = keys.every((key) => marks.includes(key));
                    keys.forEach((key) => {
                        if (all || !marks.includes(key)) onToggleMark(key);
                    });
                }}
                onTafsir={() => {
                    if (!tap) return;
                    onNeedTafsir();
                    setSelected({ surah: tap.surah, ayah: tap.from });
                    setTap(null);
                }}
                reciterId={ayahReciter}
                playing={listeningHere}
                onListen={() => {
                    if (!tap) return;
                    if (listeningHere) {
                        stopAyah();
                        return;
                    }
                    void playAyah(ayahReciter, tap.surah, tap.from);
                }}
                onPickReciter={() => setPickReciter(true)}
            />
            <ReciterSheet
                s={s}
                lang={lang}
                open={pickReciter}
                value={ayahReciter}
                onClose={() => setPickReciter(false)}
                onPick={(id) => {
                    setAyahReciter(id);
                    setPickReciter(false);
                    if (tap) void playAyah(id, tap.surah, tap.from);
                }}
            />
            <MarksSheet
                s={s}
                lang={lang}
                open={marksOpen}
                keys={marks}
                onClose={() => setMarksOpen(false)}
                onOpenMark={(surahNumber, ayahNumber) => {
                    onPage(pageOfAyah(surahNumber, ayahNumber));
                    setMarksOpen(false);
                    setTap({ surah: surahNumber, ayah: ayahNumber });
                }}
                onRemove={onToggleMark}
            />
            <SurahSheet
                lang={lang}
                open={sheet}
                onClose={() => setSheet(false)}
                page={page}
                onGoPage={(target) => {
                    onPage(target);
                    setSheet(false);
                }}
            />

        </div>
    );
}
