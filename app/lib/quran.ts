// Everything about where an ayah sits, taken from the page index: page numbers, juz, surah starts.
// The ayah text itself is in lib/ayahs, which pulls the 1.5 MB of page layout, and this file must
// never do that: the home screen asks which page an ayah is on, and it should not pay for the text.
import { AYAH_PAGE, PAGE_INFO, TOTAL_PAGES, firstPageOfSurah, pageOfAyah } from '../data/pageIndex';

export type { PageInfo } from '../data/pageIndex';
export { AYAH_PAGE, PAGE_INFO, TOTAL_PAGES, firstPageOfSurah, pageOfAyah };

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
