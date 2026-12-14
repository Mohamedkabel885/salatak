// The ayah text, cut out of the page layout the reader uses. It is the whole Quran, so it lives
// apart from everything else: only the screens that actually print an ayah load it.
import { PAGES } from '../data/pages';

const ayahs: string[][] = Array.from({ length: 114 }, () => []);

let surah = 1;
let buffer: string[] = [];

PAGES.forEach((page) => {
    page.l.forEach((line) => {
        line.forEach((token) => {
            if (typeof token === 'string') {
                if (token.charCodeAt(0) === 35) {
                    // "#hN" opens a surah at the top of a page; "#bN" is the basmala band that
                    // opens a surah part-way down a page. Both set the surah the next ayah
                    // belongs to, otherwise a mid-page surah's ayahs land in the one before it.
                    if (token[1] === 'h' || token[1] === 'b') surah = Number(token.slice(2));
                    return;
                }
                buffer.push(token);
                return;
            }
            ayahs[surah - 1][token - 1] = buffer.join(' ');
            buffer = [];
        });
    });
});

export const AYAHS = ayahs;
