import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SURAHS } from '../data/quran';
import { PAGE_INFO, TOTAL_PAGES, firstPageOfSurah } from '../lib/quran';
import type { Lang } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

type Props = {
    lang: Lang;
    open: boolean;
    onClose: () => void;
    page: number;
    onGoPage: (page: number) => void;
    /** A result in the Quran text: land on that ayah, not just its page. */
    onGoAyah?: (surah: number, ayah: number) => void;
};

// First page of each of the 30 ajza', read straight off the page table so nothing is invented.
function juzStarts() {
    const out: number[] = [];
    let seen = 0;
    for (let p = 1; p <= TOTAL_PAGES; p += 1) {
        const juz = PAGE_INFO[p - 1].juz;
        if (juz !== seen) {
            out[juz - 1] = p;
            seen = juz;
        }
    }
    return out;
}

// Fold the Arabic so a name typed without hamza or diacritics still matches the printed one.
function fold(text: string) {
    return text
        .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
        .replace(/[\u0623\u0625\u0622\u0671\u0627]/g, '')
        .replace(/\u0649/g, '\u064a')
        .replace(/\u0629/g, '\u0647')
        .trim()
        .toLowerCase();
}

/**
 * The field types to itself: the list under it is a hundred rows, and re-drawing them for every
 * letter is what made typing feel heavy. It reports the text once he pauses.
 */
function SearchField({
    placeholder,
    onSettled,
    onFocus,
    onBlur,
}: {
    placeholder: string;
    onSettled: (text: string) => void;
    onFocus: () => void;
    onBlur: () => void;
}) {
    const [text, setText] = useState('');
    useEffect(() => {
        const id = window.setTimeout(() => onSettled(text), 140);
        return () => window.clearTimeout(id);
    }, [text, onSettled]);
    return (
        <input
            className="sh-search"
            type="search"
            inputMode="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onFocus={onFocus}
            onBlur={onBlur}
            placeholder={placeholder}
            aria-label={placeholder}
        />
    );
}

export function SurahSheet({ lang, open, onClose, page, onGoPage, onGoAyah }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const [tab, setTab] = useState<'surah' | 'juz'>('surah');
    const [query, setQuery] = useState('');
    const JUZ_START = useMemo(juzStarts, []);
    // The Quran text is a separate 1.5 MB chunk, so the search module is fetched when he starts
    // typing and never before. Until it lands the surah names still answer.
    const [search, setSearch] = useState<typeof import('../lib/quranSearch') | null>(null);
    const asked = useRef(false);
    const askForText = () => {
        if (asked.current) return;
        asked.current = true;
        void import('../lib/quranSearch').then((mod) => setSearch(mod));
    };
    // The table of folded ayahs is a big chunk. It is fetched while the sheet is opening, which is
    // already a transition, so that tapping the field and opening the keyboard costs nothing.
    useEffect(() => {
        if (!open || asked.current) return undefined;
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
            .requestIdleCallback;
        const go = () => askForText();
        const handle = idle ? idle(go, { timeout: 1200 }) : window.setTimeout(go, 250);
        return () => {
            const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
            if (cancel) cancel(handle);
            else window.clearTimeout(handle);
        };
    }, [open]);
    // The keyboard and the sheet. A box pinned to the height it had before the keyboard came up
    // pushed the field out of the visible area on the phone, and the system closed the keyboard
    // again the moment the field was not on screen. The sheet is left to size itself instead.
    // A field that loses the keyboard on the phone and not in a browser cannot be chased from
    // here. When the sheet is open and the field loses focus, the events that did it are shown in
    // a small panel over the screen, so the next report carries the real cause instead of a guess.
    const [diag, setDiag] = useState<string[] | null>(null);
    useEffect(() => {
        if (!open) return undefined;
        const el = ref.current;
        const input = el ? (el.querySelector('.sh-search') as HTMLInputElement | null) : null;
        if (!input) return undefined;
        const log: string[] = [];
        const t0 = performance.now();
        const at = () => String(Math.round(performance.now() - t0));
        const onIn = () => {
            log.push(`focus ${at()}`);
        };
        const onOut = () => {
            const vv = (window as Window & { visualViewport?: VisualViewport }).visualViewport;
            log.push(`blur ${at()}`);
            log.push(`vh ${window.innerHeight} vv ${vv ? Math.round(vv.height) : '-'}`);
            log.push(`active ${document.activeElement ? document.activeElement.tagName : '-'}`);
            setDiag([...log].slice(-8));
        };
        const onResize = () => {
            const vv = (window as Window & { visualViewport?: VisualViewport }).visualViewport;
            log.push(`resize ${at()} vh ${window.innerHeight} vv ${vv ? Math.round(vv.height) : '-'}`);
        };
        input.addEventListener('focus', onIn);
        input.addEventListener('blur', onOut);
        window.addEventListener('resize', onResize);
        const vv = (window as Window & { visualViewport?: VisualViewport }).visualViewport;
        if (vv) vv.addEventListener('resize', onResize);
        return () => {
            input.removeEventListener('focus', onIn);
            input.removeEventListener('blur', onOut);
            window.removeEventListener('resize', onResize);
            if (vv) vv.removeEventListener('resize', onResize);
        };
    }, [open, tab]);
    const settle = useCallback((text: string) => setQuery(text), []);
    const focusField = useCallback(() => undefined, []);
    const blurField = useCallback(() => undefined, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) {
            el.showModal();
        } else if (!open && el.open) {
            el.close();
        }
    }, [open]);

    const needle = fold(query);
    const found = useMemo(() => {
        if (!search || needle.length < 2) return { hits: [], total: 0, ms: 0 };
        return search.search(query, 20);
    }, [search, needle, query]);
    const rows = useMemo(() => {
        if (!needle) return SURAHS;
        return SURAHS.filter((item) => {
            if (String(item.n) === needle) return true;
            if (fold(item.name).includes(needle)) return true;
            return item.en.toLowerCase().includes(needle);
        });
    }, [needle]);

    return (
        <dialog
            ref={ref}
            className="sh-sheet"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target !== ref.current) return;
                // A tap that lands on the backdrop while the field has the keyboard up would close
                // the sheet and take the keyboard with it. The field keeps the sheet open.
                const active = document.activeElement;
                if (active && active.classList.contains('sh-search')) return;
                onClose();
            }}
        >
            <div className="sh-in">
                <div className="sh-grip" aria-hidden="true" />
                <div className="sh-tabs" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'surah'}
                        className={tab === 'surah' ? 'sh-tab is-on' : 'sh-tab'}
                        onClick={() => setTab('surah')}
                    >
                        {lang === 'ar' ? 'السور' : 'Surahs'}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'juz'}
                        className={tab === 'juz' ? 'sh-tab is-on' : 'sh-tab'}
                        onClick={() => setTab('juz')}
                    >
                        {lang === 'ar' ? 'الأجزاء' : 'Juz'}
                    </button>
                </div>

                {tab === 'surah' ? (
                    <SearchField
                        placeholder={lang === 'ar' ? 'ابحث عن آية أو سورة' : 'Search an ayah or surah'}
                        onSettled={settle}
                        onFocus={focusField}
                        onBlur={blurField}
                    />
                ) : null}

                <div className={rows.length > 60 && !needle ? 'sh-list is-long' : 'sh-list'}>
                    {tab === 'surah' && needle && found.hits.length ? (
                        <>
                            <p className="sh-section">{lang === 'ar' ? 'في الآيات' : 'In the ayahs'}</p>
                            {found.hits.map((hit) => (
                                <div key={`a${hit.surah}:${hit.ayah}`} className="sh-row is-ayah">
                                    {/* The ayah number, not the surah: the surah name is written
                                        on the line under it, and the number he wants to see here is
                                        where the ayah falls in it. */}
                                    <span className="sh-badge">{arabicNumber(hit.ayah)}</span>
                                    <button
                                        type="button"
                                        className="sh-main"
                                        onClick={() => {
                                            onGoAyah?.(hit.surah, hit.ayah);
                                        }}
                                    >
                                        <span className="sh-ayah-text" dir="rtl">
                                            {hit.text}
                                        </span>
                                        <span className="sh-meta">
                                            {search ? search.surahName(hit.surah) : ''}
                                            <span className="sh-dot">·</span>
                                            {lang === 'ar' ? 'آية' : 'ayah'} {arabicNumber(hit.ayah)}
                                            <span className="sh-dot">·</span>
                                            {lang === 'ar' ? 'صفحة' : 'page'} {arabicNumber(hit.page)}
                                        </span>
                                    </button>
                                </div>
                            ))}
                            {found.total > found.hits.length ? (
                                <p className="sh-hint">
                                    {lang === 'ar'
                                        ? `${arabicNumber(found.total)} نتيجة، بتظهر أول ${arabicNumber(found.hits.length)}`
                                        : `${found.total} results, first ${found.hits.length} shown`}
                                </p>
                            ) : null}
                            {rows.length && rows.length !== SURAHS.length ? (
                                <p className="sh-section">{lang === 'ar' ? 'السور' : 'Surahs'}</p>
                            ) : null}
                        </>
                    ) : null}
                    {tab === 'surah' && needle && !found.hits.length && !rows.length ? (
                        <p className="sh-hint">{lang === 'ar' ? 'مفيش نتائج' : 'No results'}</p>
                    ) : null}
                    {tab === 'surah'
                        ? (needle && !found.hits.length && !rows.length ? [] : rows).map((item) => {
                              return (
                                  <div key={item.n} className={page === firstPageOfSurah(item.n) ? 'sh-row is-here' : 'sh-row'}>
                                      <span className="sh-badge">{arabicNumber(item.n)}</span>
                                      <button type="button" className="sh-main" onClick={() => onGoPage(firstPageOfSurah(item.n))}>
                                          <span className="sh-name">{item.name}</span>
                                          <span className="sh-meta">
                                              {arabicNumber(item.count)} {lang === 'ar' ? 'آية' : 'ayahs'}
                                              <span className="sh-dot">·</span>
                                              {lang === 'ar' ? 'صفحة' : 'page'} {arabicNumber(firstPageOfSurah(item.n))}
                                          </span>
                                      </button>
                                  </div>
                              );
                          })
                        : JUZ_START.map((start, index) => (
                              <div key={index} className={page >= start && page < (JUZ_START[index + 1] ?? TOTAL_PAGES + 1) ? 'sh-row is-here' : 'sh-row'}>
                                  <span className="sh-badge">{arabicNumber(index + 1)}</span>
                                  <button type="button" className="sh-main" onClick={() => onGoPage(start)}>
                                      <span className="sh-name">{lang === 'ar' ? `الجزء ${arabicNumber(index + 1)}` : `Juz ${index + 1}`}</span>
                                      <span className="sh-meta">
                                          {lang === 'ar' ? 'صفحة' : 'page'} {arabicNumber(start)}
                                      </span>
                                  </button>
                              </div>
                          ))}
                </div>
            </div>
            {diag ? (
                <div className="sh-diag" onClick={() => setDiag(null)}>
                    {diag.map((line, index) => (
                        <span key={index}>{line}</span>
                    ))}
                </div>
            ) : null}
        </dialog>
    );
}
