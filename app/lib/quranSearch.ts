// Searching the whole Quran: every ayah, already folded at build time (scripts/gen-quran-fold.mjs),
// so typing costs a scan and nothing else. The table carries the printed text beside the folded
// one, so a result can show the ayah itself without loading the page layout.
import { QURAN_FOLD } from '../data/quranFold';
import { pageOfAyah } from './quran';
import { SURAHS } from '../data/quran';

export type Hit = { surah: number; ayah: number; page: number; text: string; distance: number };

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
        .replace(/\u0640/g, '')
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

// The words of every ayah, split once on the first search and kept: a scan that splits 6236 ayahs
// on every keystroke is the slow part, not the comparison.
let words: string[][] | null = null;
function wordsOf() {
    if (!words) words = QURAN_FOLD.map((row) => row[0].split(' '));
    return words;
}

/**
 * Levenshtein distance, stopped as soon as it passes `max`: a word that is already too far away
 * cannot come back, and most words in the Quran are far from the one he typed.
 */
export function within(word: string, target: string, max: number): number {
    const a = word;
    const b = target;
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let previous = new Array(b.length + 1);
    let current = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j += 1) previous[j] = j;
    for (let i = 1; i <= a.length; i += 1) {
        current[0] = i;
        let best = current[0];
        for (let j = 1; j <= b.length; j += 1) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
            if (current[j] < best) best = current[j];
        }
        if (best > max) return max + 1;
        const swap = previous;
        previous = current;
        current = swap;
    }
    const distance = previous[b.length];
    return distance > max ? max + 1 : distance;
}

/** How far a typed word is allowed to be from a printed one. Short words get no slack. */
function slackFor(token: string) {
    if (token.length <= 2) return 0;
    if (token.length <= 4) return 1;
    return 2;
}

/**
 * One pass over the table. A token that matches a word exactly costs nothing; a token that is one
 * letter off («وائل» for «واتل») still counts, at the distance it is away. Every token has to land
 * somewhere in the ayah, so extra words in the query narrow the result instead of widening it.
 */
export function search(query: string, limit = 20): { hits: Hit[]; total: number; ms: number } {
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const needle = foldArabic(query);
    if (needle.length < 2) return { hits: [], total: 0, ms: 0 };
    const tokens = needle.split(' ').filter(Boolean);
    const all = wordsOf();
    const hits: Hit[] = [];
    let total = 0;

    for (let i = 0; i < QURAN_FOLD.length; i += 1) {
        const row = QURAN_FOLD[i];
        const rowWords = all[i];
        let distance = 0;
        let matchedAll = true;
        for (let t = 0; t < tokens.length; t += 1) {
            const token = tokens[t];
            let best = Infinity;
            for (let w = 0; w < rowWords.length; w += 1) {
                const word = rowWords[w];
                if (word === token) {
                    best = 0;
                    break;
                }
                // A word can only be a near miss when it starts the same or is about as long.
                if (Math.abs(word.length - token.length) > slackFor(token)) continue;
                const d = within(word, token, slackFor(token));
                // Anything further than the slack is not this word: a distance that big is a
                // different word that happens to be the same length.
                if (d <= slackFor(token) && d < best) best = d;
            }
            if (!Number.isFinite(best)) {
                matchedAll = false;
                break;
            }
            distance += best;
        }
        if (!matchedAll) continue;
        // An exact phrase is a better answer than three separate words that happen to be in it.
        if (row[0].includes(needle)) distance = 0;
        total += 1;
        if (hits.length < limit) {
            hits.push({ surah: row[1], ayah: row[2], page: pageOfAyah(row[1], row[2]), text: row[3], distance });
        }
    }

    hits.sort((a, b) => a.distance - b.distance || a.surah - b.surah || a.ayah - b.ayah);
    const ended = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return { hits, total, ms: Math.round(ended - started) };
}

export function surahName(n: number) {
    return SURAHS[n - 1]?.name ?? '';
}
