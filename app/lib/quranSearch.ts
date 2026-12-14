// Searching the whole Quran: every ayah, already folded at build time (scripts/gen-quran-fold.mjs),
// so typing costs a scan and nothing else. The folded table is its own chunk, fetched when he starts
// typing; the printed text is not needed here, which keeps the 1.5 MB page layout out of it.
import { QURAN_FOLD } from '../data/quranFold';
import { pageOfAyah } from './quran';
import { SURAHS } from '../data/quran';

export type Hit = { surah: number; ayah: number; page: number };

const DIACRITICS = /[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;

/** The same word typed with or without its marks has to come out the same. */
export function foldArabic(text: string) {
    return text
        .replace(DIACRITICS, '')
        .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
        .replace(/\u0649/g, '\u064a')
        .replace(/\u0629/g, '\u0647')
        .replace(/\u0624/g, '\u0648')
        .replace(/\u0626/g, '\u064a')
        .replace(/\s+/g, ' ')
        .trim();
}

export function searchReady() {
    return true;
}

/** Kept so the caller can warm the module the same way whatever the index does. */
export function prepareSearch() {
    // the table is a constant: there is nothing to build
}

/**
 * One pass over the table: the first `limit` hits, and how many there are in all, so the list can
 * say it is showing only some of them without walking the whole Quran a second time.
 */
export function search(query: string, limit = 20): { hits: Hit[]; total: number } {
    const needle = foldArabic(query);
    if (needle.length < 2) return { hits: [], total: 0 };
    const hits: Hit[] = [];
    let total = 0;
    for (let i = 0; i < QURAN_FOLD.length; i += 1) {
        const row = QURAN_FOLD[i];
        if (!row[0].includes(needle)) continue;
        total += 1;
        if (hits.length < limit) hits.push({ surah: row[1], ayah: row[2], page: pageOfAyah(row[1], row[2]) });
    }
    return { hits, total };
}

export function surahName(n: number) {
    return SURAHS[n - 1]?.name ?? '';
}
