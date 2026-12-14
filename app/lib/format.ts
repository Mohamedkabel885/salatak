import type { Lang } from './i18n';

const LOCALE: Record<Lang, string> = { ar: 'ar-EG', en: 'en-US' };

// Building a formatter is the expensive part of printing a time, and the phone was building a new
// one for every clock on the page, on every render. They are made once and kept: there are only a
// handful of shapes, and each one is fixed to its own zone.
const FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: string, options: Intl.DateTimeFormatOptions) {
    const key = `${locale}|${JSON.stringify(options)}`;
    const kept = FORMATTERS.get(key);
    if (kept) return kept;
    const made = new Intl.DateTimeFormat(locale, options);
    FORMATTERS.set(key, made);
    return made;
}

export function clockIn(instant: number, timeZone: string, lang: Lang) {
    return formatter(LOCALE[lang], {
        timeZone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).format(new Date(instant));
}

export function dateIn(instant: number, timeZone: string, lang: Lang) {
    return formatter(LOCALE[lang], {
        timeZone,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(instant));
}

export function hijriIn(instant: number, timeZone: string, lang: Lang) {
    try {
        return formatter(lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura', {
            timeZone,
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(new Date(instant));
    } catch {
        return '';
    }
}

export function weekdayShort(instant: number, timeZone: string, lang: Lang) {
    try {
        return formatter(LOCALE[lang], { timeZone, weekday: 'short' }).format(new Date(instant));
    } catch {
        return '';
    }
}

// Hours east of UTC for a named zone at a given instant, so two zones can be compared.
export function zoneOffsetHours(zone: string, at: number) {
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: zone,
            hour12: false,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        }).formatToParts(new Date(at));
        const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
        const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'));
        return (asUtc - at) / 3600000;
    } catch {
        return 0;
    }
}
