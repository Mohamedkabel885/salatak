import { PAGES, SURAH_PAGES } from '../data/pages';

export const TOTAL_PAGES = PAGES.length;

export type PageInfo = {
    /** 1-based page number */
    n: number;
    /** juz this page belongs to */
    juz: number;
    /** the surah the page opens with */
    surah: number;
    /** every surah that starts on this page */
    surahs: number[];
};

const ayahs: string[][] = Array.from({ length: 114 }, () => []);
const ayahPage: number[][] = Array.from({ length: 114 }, () => []);
const pageInfo: PageInfo[] = [];

let surah = 1;
let buffer: string[] = [];

PAGES.forEach((page, index) => {
    const n = index + 1;
    const opening = surah;
    const surahs: number[] = [];
    page.l.forEach((line) => {
        line.forEach((token) => {
            if (typeof token === 'string') {
                if (token.charCodeAt(0) === 35) {
                    // "#hN" opens a surah at the top of a page; "#bN" is the basmala band that
                    // opens a surah part-way down a page. Both set the surah the next ayah
                    // belongs to, otherwise a mid-page surah's ayahs land in the one before it.
                    if (token[1] === 'h') {
                        surah = Number(token.slice(2));
                        surahs.push(surah);
                    } else if (token[1] === 'b') {
                        surah = Number(token.slice(2));
                    }
                    return;
                }
                buffer.push(token);
                return;
            }
            ayahs[surah - 1][token - 1] = buffer.join(' ');
            ayahPage[surah - 1][token - 1] = n;
            buffer = [];
        });
    });
    pageInfo.push({ n, juz: page.j, surah: surahs[0] ?? opening, surahs });
});

export const AYAHS = ayahs;
export const AYAH_PAGE = ayahPage;
export const PAGE_INFO = pageInfo;
export const SURAH_PAGE = SURAH_PAGES;

export function pageOfAyah(s: number, a: number) {
    return (AYAH_PAGE[s - 1] && AYAH_PAGE[s - 1][a - 1]) || 1;
}

// First page of a surah, read off the page table itself: the page whose header opens with that
// surah. SURAH_PAGES in data/pages is only a rough juz-start index and is not used for this.
const surahStartPage: Record<number, number> = {};
PAGE_INFO.forEach((info) => {
    info.surahs.forEach((s) => {
        if (!surahStartPage[s]) surahStartPage[s] = info.n;
    });
});

export function firstPageOfSurah(s: number) {
    return surahStartPage[s] || pageOfAyah(s, 1) || SURAH_PAGE[s] || 1;
}

export const JUZ_AR = [
    'الأول',
    'الثاني',
    'الثالث',
    'الرابع',
    'الخامس',
    'السادس',
    'السابع',
    'الثامن',
    'التاسع',
    'العاشر',
    'الحادي عشر',
    'الثاني عشر',
    'الثالث عشر',
    'الرابع عشر',
    'الخامس عشر',
    'السادس عشر',
    'السابع عشر',
    'الثامن عشر',
    'التاسع عشر',
    'العشرون',
    'الحادي والعشرون',
    'الثاني والعشرون',
    'الثالث والعشرون',
    'الرابع والعشرون',
    'الخامس والعشرون',
    'السادس والعشرون',
    'السابع والعشرون',
    'الثامن والعشرون',
    'التاسع والعشرون',
    'الثلاثون',
];

export function juzName(juz: number, lang: 'ar' | 'en') {
    if (lang === 'en') return `Juz ${juz}`;
    return `الجزء ${JUZ_AR[juz - 1] ?? juz}`;
}
