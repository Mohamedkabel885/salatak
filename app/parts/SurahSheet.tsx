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

export function SurahSheet({ lang, open, onClose, page, onGoPage }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const [tab, setTab] = useState<'surah' | 'juz'>('surah');
    const [query, setQuery] = useState('');
    const JUZ_START = useMemo(juzStarts, []);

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
                if (event.target === ref.current) onClose();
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
                    <input
                        className="sh-search"
                        type="search"
                        inputMode="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={lang === 'ar' ? 'ابحث عن سورة' : 'Search a surah'}
                        aria-label={lang === 'ar' ? 'ابحث عن سورة' : 'Search a surah'}
                    />
                ) : null}

                <div className="sh-list">
                    {tab === 'surah'
                        ? rows.map((item) => {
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
        </dialog>
    );
}
