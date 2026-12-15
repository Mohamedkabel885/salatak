import React, { useEffect, useMemo, useRef, useState } from 'react';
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
    /** 'browse' picks a surah or a juz; 'search' looks for an ayah in the whole text. */
    mode?: 'browse' | 'search';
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

// Fold the Arabic so a word typed without hamza or diacritics still matches the printed one.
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
 * The field types to itself and reports the text once he pauses: the table under it is six
 * thousand ayahs, and redrawing the results for every letter is what makes typing feel heavy.
 */
function SearchField({ placeholder, onSettled }: { placeholder: string; onSettled: (text: string) => void }) {
    const [text, setText] = useState('');
    const settle = useRef(onSettled);
    settle.current = onSettled;
    useEffect(() => {
        const id = window.setTimeout(() => settle.current(text), 140);
        return () => window.clearTimeout(id);
    }, [text]);
    return (
        <input
            className="sh-search"
            type="search"
            inputMode="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
        />
    );
}

/**
 * Where he lands from the header: the surahs and the ajza', with no field over them. The ayah
 * search has its own button in the reader's bar and opens this same sheet in its search shape.
 */
export function SurahSheet({ lang, open, onClose, page, onGoPage, onGoAyah, mode = 'browse' }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const [tab, setTab] = useState<'surah' | 'juz'>('surah');
    const JUZ_START = useMemo(juzStarts, []);
    const searching = mode === 'search';
    const [query, setQuery] = useState('');
    // The Quran text is a separate chunk: fetched when the search sheet opens, never for the list.
    const [search, setSearch] = useState<typeof import('../lib/quranSearch') | null>(null);
    useEffect(() => {
        if (!open || !searching) return undefined;
        let live = true;
        void import('../lib/quranSearch').then((mod) => {
            if (!live) return;
            setSearch(mod);
            // Warm the table while he is still looking at the field, so the first letter he types
            // does not pay for it.
            const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
                .requestIdleCallback;
            const warm = () => {
                try {
                    mod.prepareSearch();
                    mod.search('الله', 1);
                } catch {
                    // a warm-up that fails changes nothing
                }
            };
            if (idle) idle(warm, { timeout: 1200 });
            else window.setTimeout(warm, 200);
        });
        return () => {
            live = false;
        };
    }, [open, searching]);
    const needle = fold(query);
    const found = useMemo(() => {
        if (!search || needle.length < 2) return { hits: [], total: 0, ms: 0 };
        return search.search(query, 20);
    }, [search, needle, query]);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) {
            el.showModal();
        } else if (!open && el.open) {
            el.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            className="sh-sheet"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === ref.current) onClose();
            }}
        >
            <div className="sh-in">
                <div className="sh-grip" aria-hidden="true" />
                {searching ? null : (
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
                )}

                {searching ? (
                    <SearchField placeholder={lang === 'ar' ? 'ابحث عن آية' : 'Search an ayah'} onSettled={setQuery} />
                ) : null}

                {searching ? (
                    <div className="sh-list is-long">
                        {found.hits.length ? (
                            <>
                                <p className="sh-section">{lang === 'ar' ? 'في الآيات' : 'In the ayahs'}</p>
                                {found.hits.map((hit) => (
                                    <div key={`a${hit.surah}:${hit.ayah}`} className="sh-row is-ayah">
                                        {/* The ayah number, not the surah: the name is on the line under it. */}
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
                            </>
                        ) : needle.length >= 2 ? (
                            <p className="sh-hint">{lang === 'ar' ? 'مفيش نتائج' : 'No results'}</p>
                        ) : null}
                    </div>
                ) : (
                    <div className="sh-list is-long">
                        {tab === 'surah'
                            ? SURAHS.map((item) => (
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
                              ))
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
                )}
            </div>
        </dialog>
    );
}
