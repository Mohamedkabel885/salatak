import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Caption, FileButton, NavLink } from '@instinct/files';
import { SURAHS } from '../data/quran';
import { AYAHS } from '../lib/ayahs';
import { AYAH_PAGE, PAGE_INFO, TOTAL_PAGES, firstPageOfSurah, pageOfAyah } from '../lib/quran';
import type { Lang, Strings } from '../lib/i18n';
import { MushafPage, PageNav, TafsirPanel } from './Mushaf';
import { arabicNumber } from '../lib/arabic';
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
    /** A short tap: the bar over a held ayah goes away with the selection. */
    onClearHold?: () => void;
    /** The bar that appears under the page after a long press. */
    holdBar?: React.ReactNode;
    lastRead?: { s: number; a: number } | null;
    /** Sets the ayah the reading carries on from, from the sheet over a selected ayah. */
    onSetLastRead?: (surah: number, ayah: number) => void;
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
    onClearHold,
    holdBar,
    lastRead,
    onSetLastRead,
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
    // A new sheikh never inherits the sound of the last one.
    useEffect(() => {
        stopAyah();
    }, [ayahReciter]);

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

    // Turning the page is a carousel: the page he is leaving slides its own width and the next one
    // comes in behind it, so the two are never drawn on top of each other and nothing shrinks. The
    // phone measures the drag itself and calls __salatakTurn and __salatakTurnRelease, because the
    // WebView takes a drag inside a scrolling page for a scroll and the page never hears the end of
    // it. In a browser the same engine is driven by the pointer and touch handlers below.
    const swipe = useRef<{ x: number; y: number } | null>(null);
    const lastTurn = useRef(0);
    const [under, setUnder] = useState<{ page: number; dir: 1 | -1 } | null>(null);
    const [settling, setSettling] = useState(false);
    const [dragging, setDragging] = useState(false);
    const turnTimer = useRef<number | null>(null);
    const settleTimer = useRef<number | null>(null);
    const turnRef = useRef<HTMLDivElement>(null);
    const liveRef = useRef<HTMLDivElement>(null);
    // A ring of pages stays mounted around the one he is reading: two behind and two ahead. They
    // are keyed by their page number, so turning the page changes which one is live and never
    // rebuilds the ones he already has - a turn only moves nodes that are already drawn. The page
    // that joins the far end is built after he has settled, in idle time, never inside the gesture.
    const ringAround = (p: number) =>
        [p - 2, p - 1, p, p + 1, p + 2].filter((n) => n >= 1 && n <= TOTAL_PAGES);
    const [ring, setRing] = useState<number[]>(() => ringAround(page));
    const sideEls = useRef(new Map<number, HTMLDivElement>());
    const sideOf = (dir: 1 | -1) => sideEls.current.get(page + dir) ?? null;
    const dragTurn = useRef<{
        dir: 1 | -1;
        page: number;
        width: number;
        p: number;
        live: boolean;
        x: number;
        y: number;
        at: number;
    } | null>(null);

    const clearTimers = () => {
        if (turnTimer.current !== null) {
            window.clearTimeout(turnTimer.current);
            turnTimer.current = null;
        }
        if (settleTimer.current !== null) {
            window.clearTimeout(settleTimer.current);
            settleTimer.current = null;
        }
    };
    useEffect(() => () => clearTimers(), []);

    // The ring is refilled once the turn is over: one page leaves at the far end, one joins it, and
    // that build happens while nothing is moving.
    useEffect(() => {
        // In idle time, so the page that joins the far end is built when nothing is moving.
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
            .requestIdleCallback;
        const fill = () => setRing(ringAround(page));
        const handle = idle ? idle(fill, { timeout: 1500 }) : window.setTimeout(fill, 600);
        return () => {
            const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
            if (cancel) cancel(handle);
            else window.clearTimeout(handle);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page]);

    const settleAfter = () => {
        setSettling(true);
        settleTimer.current = window.setTimeout(() => {
            settleTimer.current = null;
            setSettling(false);
        }, 420);
    };

    const paintTurn = (p: number, dir: 1 | -1) => {
        const live = liveRef.current;
        const lower = sideOf(dir);
        if (lower) lower.style.visibility = p > 0 ? 'visible' : 'hidden';
        if (live) {
            live.style.transform = `translate3d(${dir * p * 100}%, 0, 0)`;
            live.style.setProperty('--edge', String(Math.min(1, Math.abs(p) * 1.3)));
        }
        if (lower) {
            lower.style.transform = `translate3d(${(dir * p - dir) * 100}%, 0, 0)`;
        }
    };

    const clearPaint = () => {
        const live = liveRef.current;
        const sides = Array.from(sideEls.current.values());
        [live, ...sides].forEach((el) => {
            if (!el) return;
            el.style.transition = '';
            el.style.transform = '';
            if (el !== live) el.style.visibility = 'hidden';
        });
        if (live) live.style.removeProperty('--edge');
    };

    /** Starts a carousel turn in this direction, or answers false when it cannot turn. */
    const startTurn = (dir: 1 | -1): boolean => {
        if (turnTimer.current !== null) return false;
        const target = dir === 1 ? page + 1 : page - 1;
        if (target < 1 || target > TOTAL_PAGES) return false;
        // A zoomed page scrolls sideways instead; the drag belongs to it, not to the turn.
        const scroller = bodyRef.current?.querySelector('.ms-scroll') as HTMLElement | null;
        if (scroller && scroller.dataset.zoomed === '1') return false;
        const width = turnRef.current?.clientWidth || window.innerWidth || 360;
        dragTurn.current = { dir, page: target, width, p: 0, live: true, x: 0, y: 0, at: Date.now() };
        setUnder({ page: target, dir });
        setDragging(true);
        paintTurn(0, dir);
        // The page it is coming in from only exists after this render, so it is painted again on
        // the next frame, at whatever progress the finger has reached by then.
        window.requestAnimationFrame(() => {
            const current = dragTurn.current;
            if (current) paintTurn(current.p, current.dir);
        });
        return true;
    };

    /** p is how far the drag has got, 0 to 1, always positive: the direction is in the turn. */
    const moveTurn = (p: number) => {
        const d = dragTurn.current;
        if (!d || !d.live) return;
        d.p = Math.max(0, Math.min(1, p));
        paintTurn(d.p, d.dir);
    };

    /** Lets go: past half way, or thrown, the turn finishes; otherwise the page goes back. */
    const releaseTurn = (commit: boolean) => {
        const d = dragTurn.current;
        dragTurn.current = null;
        if (!d || !d.live) return;
        const live = liveRef.current;
        const lower = sideOf(d.dir);
        const easing = 'transform 260ms cubic-bezier(0.25, 0, 0.2, 1)';
        const p = commit ? 1 : 0;
        if (live) {
            live.style.transition = easing;
            live.style.transform = `translate3d(${d.dir * p * 100}%, 0, 0)`;
            live.style.setProperty('--edge', '0');
        }
        if (lower) {
            lower.style.transition = easing;
            lower.style.transform = `translate3d(${(d.dir * p - d.dir) * 100}%, 0, 0)`;
        }
        turnTimer.current = window.setTimeout(() => {
            turnTimer.current = null;
            setDragging(false);
            if (!commit) {
                clearPaint();
                setUnder(null);
                return;
            }
            // The page number changes here and not before: until the turn finishes he is still on
            // the page he was reading. The page that has just landed is left painted underneath
            // until the fresh one has had two frames to draw itself, so there is never a frame of
            // nothing between them.
            onPage(d.page);
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    clearPaint();
                    setUnder(null);
                    settleAfter();
                });
            });
        }, 270);
    };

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

    // The ayah list has no room for a two second hold: a press of half a second opens the sheet
    // there, and the page keeps the long hold because reading it is a slower thing.
    const startPress = (surahNumber: number, ayahNumber: number) => {
        clearPress();
        pressTimer.current = window.setTimeout(() => {
            pressTimer.current = null;
            setTap({ surah: surahNumber, from: ayahNumber, to: ayahNumber });
        }, 450);
    };

    const clearMark = () => {
        setTap(null);
        setPicked(null);
        onClearHold?.();
    };

    // The ayah he is working with, drawn as one band across its line while the sheet is up.
    const activeMark = tap;
    // An ayah he arrived at from a search result or a khatma: shown as a band for a moment, with no
    // sheet over the page, so he can see where he landed.
    const [flash, setFlash] = useState<{ surah: number; from: number; to: number } | null>(null);
    useEffect(() => {
        if (!focus) return undefined;
        setFlash({ surah: focus.surah, from: focus.ayah, to: focus.ayah });
        const timer = window.setTimeout(() => setFlash(null), 2000);
        return () => window.clearTimeout(timer);
    }, [focus]);
    const markOn = tap ?? flash;

    const swallowNextClick = () => {
        const swallow = (event: Event) => {
            event.stopPropagation();
            event.preventDefault();
            window.removeEventListener('click', swallow, true);
        };
        window.addEventListener('click', swallow, true);
        window.setTimeout(() => window.removeEventListener('click', swallow, true), 1200);
    };

    // The ayah he was pressing, as the page itself saw it. The wrapper asks for this by name, with
    // no coordinates and no hit test, so nothing depends on the page receiving the whole gesture.
    const openHeld = () => {
        const pressed = (window as unknown as { __salatakPressed?: { surah: number; ayah: number } })
            .__salatakPressed;
        if (!pressed || !pressed.surah || !pressed.ayah) return false;
        swallowNextClick();
        openAyah(pressed.surah, pressed.ayah);
        return true;
    };

    // The last resort: something always opens. The first ayah of the page he is on.
    const openPageAyah = () => {
        const info = PAGE_INFO[page - 1];
        let first = { surah: info?.surah ?? 1, ayah: 1 };
        for (let s = 0; s < AYAH_PAGE.length; s += 1) {
            const row = AYAH_PAGE[s];
            for (let a = 0; a < row.length; a += 1) {
                if (row[a] === page) {
                    first = { surah: s + 1, ayah: a + 1 };
                    s = AYAH_PAGE.length;
                    break;
                }
            }
        }
        swallowNextClick();
        openAyah(first.surah, first.ayah);
        return true;
    };

    useEffect(() => {
        const holder = window as unknown as Record<string, unknown>;
        holder.__salatakTurn = (progress: number) => {
            const signed = Number(progress) || 0;
            const d = dragTurn.current;
            if (!d) {
                if (Math.abs(signed) < 0.02) return;
                if (!startTurn(signed > 0 ? 1 : -1)) return;
                const started = dragTurn.current;
                if (!started) return;
                started.p = Math.min(1, Math.abs(signed));
                paintTurn(started.p, started.dir);
                return;
            }
            moveTurn(Math.abs(signed));
        };
        holder.__salatakTurnRelease = (commit: number) => releaseTurn(Boolean(commit));
        holder.__salatakOpenHeld = () => openHeld();
        holder.__salatakOpenPageAyah = () => openPageAyah();
        return () => {
            delete holder.__salatakTurn;
            delete holder.__salatakTurnRelease;
            delete holder.__salatakOpenHeld;
            delete holder.__salatakOpenPageAyah;
        };
        // The openers read the page he is on, so they are registered again when it changes.
    }, [page]);

    const surfaceDown = (event: React.PointerEvent) => {
        if (dragTurn.current) return;
        swipe.current = { x: event.clientX, y: event.clientY };
        lastTurn.current = Date.now();
    };
    const surfaceMove = (x: number, y: number) => {
        const d = dragTurn.current;
        const start = swipe.current;
        if (d && d.live) {
            moveTurn(Math.abs(x - d.x) / d.width);
            return;
        }
        if (!start) return;
        const dx = x - start.x;
        const dy = y - start.y;
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) {
            swipe.current = null;
            return;
        }
        if (!startTurn(dx > 0 ? 1 : -1)) {
            swipe.current = null;
            return;
        }
        const active = dragTurn.current;
        if (!active) return;
        active.x = start.x;
        active.y = start.y;
        active.at = Date.now();
        moveTurn(Math.abs(dx) / active.width);
    };
    const surfaceUp = (x: number, y: number) => {
        const start = swipe.current;
        swipe.current = null;
        showChrome();
        const d = dragTurn.current;
        if (d && d.live) {
            const travelled = Math.abs(x - d.x);
            const speed = travelled / Math.max(1, Date.now() - d.at);
            releaseTurn(d.p > 0.45 || (speed > 0.35 && travelled > 24));
            return;
        }
        if (!start) return;
        // A flick that never reached this side as movement: one clean page either way.
        const dx = x - start.x;
        const dy = y - start.y;
        if (Math.abs(dx) < 70 || Math.abs(dy) > 40) return;
        if (Date.now() - lastTurn.current < 350) return;
        if (dx > 0 && page < TOTAL_PAGES) {
            lastTurn.current = Date.now();
            if (startTurn(1)) releaseTurn(true);
        } else if (dx < 0 && page > 1) {
            lastTurn.current = Date.now();
            if (startTurn(-1)) releaseTurn(true);
        }
    };
    const surfaceTouchStart = (event: React.TouchEvent) => {
        if (dragTurn.current) return;
        const touch = event.touches[0];
        if (!touch) return;
        swipe.current = { x: touch.clientX, y: touch.clientY };
        lastTurn.current = Date.now();
    };
    const surfaceTouchMove = (event: React.TouchEvent) => {
        const touch = event.touches[0];
        if (touch) surfaceMove(touch.clientX, touch.clientY);
    };
    const surfaceTouchEnd = (event: React.TouchEvent) => {
        const touch = event.changedTouches[0];
        if (!touch) {
            swipe.current = null;
            return;
        }
        surfaceUp(touch.clientX, touch.clientY);
    };

    // A tap anywhere off the ayah puts the selection away; a tap on another ayah replaces it.
    const clearOutside = (event: React.MouseEvent) => {
        const target = event.target as HTMLElement | null;
        if (!target) return;
        if (target.closest('dialog')) return;
        // The ayah handles its own tap: it puts the selection away there, and the click that
        // follows a long press belongs to the panel that press opened.
        if (target.closest('.ms-w, .ms-end')) return;
        setPicked(null);
        setTap(null);
    };

    return (
        <div
            className={immersive ? 'qur-read is-immersive' : 'qur-read'}
            onClick={clearOutside} onPointerDown={surfaceDown} onPointerUp={(event) => surfaceUp(event.clientX, event.clientY)}
            onPointerMove={(event) => surfaceMove(event.clientX, event.clientY)} onPointerCancel={(event) => surfaceUp(event.clientX, event.clientY)}
            onTouchStart={surfaceTouchStart} onTouchMove={surfaceTouchMove} onTouchEnd={surfaceTouchEnd}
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
                        className={`ms-turn${dragging ? ' is-dragging' : ''}${settling ? ' is-settling' : ''}`}
                        data-dir={under ? (under.dir > 0 ? 'next' : 'prev') : undefined}
                    >
                        {/* Every page in the ring is one child of this list, keyed by its number.
                            The live page is the same element as the one that was its neighbour a
                            moment ago, so turning only swaps a class - nothing is built. */}
                        {ring.map((n) => {
                            const live = n === page;
                            return (
                                <div
                                    className={
                                        live
                                            ? 'ms-turn-live'
                                            : `ms-turn-under${n < page ? ' is-prev' : ' is-next'}`
                                    }
                                    key={n}
                                    ref={
                                        live
                                            ? liveRef
                                            : (el) => {
                                                  if (el) sideEls.current.set(n, el);
                                                  else sideEls.current.delete(n);
                                              }
                                    }
                                    aria-hidden={live ? undefined : 'true'}
                                >
                                    <MushafPage
                                        s={s}
                                        lang={lang}
                                        page={n}
                                        active={live ? markOn : null}
                                        onAyah={openAyah}
                                        onHold={openAyah}
                                        onClear={clearMark}
                                        onIndex={() => setSheet(true)}
                                    />
                                </div>
                            );
                        })}
                        <div className="ms-turn-shade" aria-hidden="true" />
                    </div>
                    </div>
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
                isLastRead={Boolean(tap && lastRead && lastRead.s === tap.surah && lastRead.a === tap.from)}
                onSetLastRead={() => {
                    if (tap) onSetLastRead?.(tap.surah, tap.from);
                }}
                onClose={() => {
                    // However the sheet goes away - the close button, the back key, a tap outside it -
                    // the ayah that was playing goes with it. Leaving a voice talking over a sheet
                    // that is no longer there is the worst of both.
                    stopAyah();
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
                    // The sheikh who was reading stops first: the new voice is the one he asked for,
                    // and two reciters never run over each other.
                    stopAyah();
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
                    setTap({ surah: surahNumber, from: ayahNumber, to: ayahNumber });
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
