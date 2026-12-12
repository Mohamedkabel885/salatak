// Matching what he types against Arabic names. Diacritics, the different hamza forms and the
// two shapes of alef and ya all fold to one letter, Arabic-Indic digits fold to Latin ones, so
// "كوثر", "الكوثر" and "ٱلْكَوْثَر" all find the same surah, and "2" or "٢" find البقرة.
const DIACRITICS = /[\u0617-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g;
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function foldArabic(input: string) {
    return input
        .replace(DIACRITICS, '')
        .replace(/[إأآٱا]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ئ/g, 'ي')
        .replace(/ؤ/g, 'و')
        .replace(/ة/g, 'ه')
        .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
        .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

export function matchesQuery(query: string, fields: (string | number)[]) {
    const wanted = foldArabic(query);
    if (!wanted) return true;
    return fields.some((field) => foldArabic(String(field)).indexOf(wanted) >= 0);
}

/** A surah answers to its name or to its number, in either digit shape. */
export function matchesSurah(query: string, name: string, english: string, n: number) {
    const wanted = foldArabic(query);
    if (!wanted) return true;
    if (wanted === String(n)) return true;
    return foldArabic(name).indexOf(wanted) >= 0 || foldArabic(english).indexOf(wanted) >= 0;
}
