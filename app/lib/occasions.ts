// Hijri occasions, worked out from the same Umm al-Qura calendar the page shows at the top.
// Each occasion is the next one to come, with the number of days left.
import { addDays, instantOf, zoneOffsetMinutes, type LocalDate } from './prayer';

export type HijriDate = { y: number; m: number; d: number };

const HIJRI_AR = [
    'محرم',
    'صفر',
    'ربيع الأول',
    'ربيع الآخر',
    'جمادى الأولى',
    'جمادى الآخرة',
    'رجب',
    'شعبان',
    'رمضان',
    'شوال',
    'ذو القعدة',
    'ذو الحجة',
];

const HIJRI_EN = [
    'Muharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Jumada al-Ula',
    'Jumada al-Akhira',
    'Rajab',
    'Shaban',
    'Ramadan',
    'Shawwal',
    'Dhul Qadah',
    'Dhul Hijjah',
];

let formatter: Intl.DateTimeFormat | null = null;

function hijriFormatter() {
    if (!formatter) {
        formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
            timeZone: 'UTC',
            day: 'numeric',
            month: 'numeric',
            year: 'numeric',
        });
    }
    return formatter;
}

/** The Hijri date of an instant, or null where the platform has no such calendar. */
export function hijriParts(instant: number): HijriDate | null {
    try {
        const parts = hijriFormatter().formatToParts(new Date(instant));
        const pick = (type: string) => Number((parts.find((part) => part.type === type) ?? { value: '0' }).value);
        const y = pick('year');
        const m = pick('month');
        const d = pick('day');
        if (!y || !m || !d) return null;
        return { y, m, d };
    } catch {
        return null;
    }
}

export function hijriMonthName(month: number, lang: 'ar' | 'en') {
    const list = lang === 'ar' ? HIJRI_AR : HIJRI_EN;
    return list[month - 1] ?? '';
}

// The four sacred months, named in the Quran (التوبة ٣٦): ذو القعدة، ذو الحجة، محرم، رجب.
const SACRED = [11, 12, 1, 7];

// What the month is known for, only where there is something real to say.
const MONTH_NOTE_AR: Record<number, string> = {
    1: 'محرم: فيه يوم عاشوراء (١٠ محرم)، وصيامه يكفّر سنة فاتت.',
    2: 'صفر: مفيش فيه مناسبة محددة، بس هو شهر من السنة الهجرية زي باقي الشهور.',
    3: 'ربيع الأول: فيه مولد النبي ﷺ (١٢ ربيع الأول) عند أهل السنة.',
    4: 'ربيع الآخر: مفيش فيه مناسبة محددة.',
    5: 'جمادى الأولى: مفيش فيه مناسبة محددة.',
    6: 'جمادى الآخرة: مفيش فيه مناسبة محددة.',
    7: 'رجب: من الأشهر الحُرُم، وفيه الإسراء والمعراج (٢٧ رجب).',
    8: 'شعبان: شهر التهيئة لرمضان، والنبي ﷺ كان بيصوم أكتر ما يصوم فيه بعد رمضان.',
    9: 'رمضان: شهر الصيام والقرآن، وفيه ليلة القدر في العشر الأواخر.',
    10: 'شوال: فيه صيام الست من شوال بعد العيد.',
    11: 'ذو القعدة: من الأشهر الحُرُم، ومن أشهر الحج.',
    12: 'ذو الحجة: فيه الحج ويوم عرفة (٩) والعيد (١٠).',
};
const MONTH_NOTE_EN: Record<number, string> = {
    1: 'Muharram: Ashura falls on the 10th, and fasting it wipes out the previous year.',
    2: 'Safar: no specific occasion, an ordinary month of the Hijri year.',
    3: 'Rabi al-Awwal: the Prophet\'s birthday is marked on the 12th.',
    4: 'Rabi al-Thani: no specific occasion.',
    5: 'Jumada al-Ula: no specific occasion.',
    6: 'Jumada al-Akhira: no specific occasion.',
    7: 'Rajab: one of the sacred months, and the night journey (Isra) is on the 27th.',
    8: "Sha'ban: the month of preparing for Ramadan, when the Prophet fasted most after Ramadan.",
    9: 'Ramadan: the month of fasting and the Quran, with Laylat al-Qadr in the last ten nights.',
    10: 'Shawwal: the six voluntary fasts of Shawwal follow the Eid.',
    11: 'Dhul Qa\'dah: one of the sacred months and one of the months of Hajj.',
    12: 'Dhul Hijjah: Hajj, the day of Arafah (9th) and Eid (10th).',
};

export type MonthSummary = { hijri: HijriDate; daysLeft: number; sacred: boolean; note: string };

// What is left of the Hijri month he is in right now: how many days remain, whether it is one
// of the sacred months, and the one real thing the month is known for.
export function monthSummary(today: LocalDate, timeZone: string, lang: 'ar' | 'en'): MonthSummary | null {
    const offset = zoneOffsetMinutes(timeZone, Date.UTC(today.y, today.m - 1, today.d, 12, 0, 0));
    const start = hijriParts(instantOf(today, 12, offset));
    if (!start) return null;
    let daysLeft = 0;
    for (let i = 1; i < 40; i += 1) {
        const next = hijriParts(instantOf(addDays(today, i), 12, offset));
        if (!next || next.m !== start.m || next.y !== start.y) break;
        daysLeft += 1;
    }
    return {
        hijri: start,
        daysLeft,
        sacred: SACRED.indexOf(start.m) !== -1,
        note: (lang === 'ar' ? MONTH_NOTE_AR : MONTH_NOTE_EN)[start.m] ?? '',
    };
}

export function hijriLabel(date: HijriDate, lang: 'ar' | 'en') {
    return `${date.d} ${hijriMonthName(date.m, lang)} ${date.y}`;
}

export type OccasionId = 'white' | 'ashura' | 'arafah' | 'ramadan' | 'fitr' | 'adha';

export type Occasion = {
    id: OccasionId;
    /** the Hijri day it falls on */
    hijri: HijriDate;
    /** whole days from today */
    days: number;
};

const WINDOW_DAYS = 420;

// The white days are 13, 14 and 15 of every Hijri month, so the row covers the three of them.
export function upcomingOccasions(today: LocalDate, timeZone: string): Occasion[] {
    const offset = zoneOffsetMinutes(timeZone, Date.UTC(today.y, today.m - 1, today.d, 12, 0, 0));
    const found = new Map<OccasionId, Occasion>();
    // Only this Hijri month. The list starts again with every new month, so what he sees is
    // what is still coming up before the month turns, not a year-long calendar.
    const thisMonth = hijriParts(instantOf(today, 12, offset));
    for (let i = 0; i < WINDOW_DAYS; i += 1) {
        const day = addDays(today, i);
        const hijri = hijriParts(instantOf(day, 12, offset));
        if (!hijri) continue;
        if (thisMonth && (hijri.m !== thisMonth.m || hijri.y !== thisMonth.y)) break;
        const mark = (id: OccasionId) => {
            if (!found.has(id)) found.set(id, { id, hijri, days: i });
        };
        if (hijri.m === 1 && hijri.d === 10) mark('ashura');
        if (hijri.m === 9 && hijri.d === 1) mark('ramadan');
        if (hijri.m === 10 && hijri.d === 1) mark('fitr');
        if (hijri.m === 12 && hijri.d === 9) mark('arafah');
        if (hijri.m === 12 && hijri.d === 10) mark('adha');
        if (hijri.d === 13) mark('white');
        if (found.size >= 6) break;
    }
    return Array.from(found.values()).sort((left, right) => left.days - right.days);
}

/** "بعد ٣ أيام" said the way an Egyptian would say it. */
export function daysAway(days: number, lang: 'ar' | 'en') {
    if (lang === 'en') {
        if (days === 0) return 'today';
        if (days === 1) return 'tomorrow';
        return `in ${days} days`;
    }
    if (days === 0) return 'النهاردة';
    if (days === 1) return 'بكرة';
    if (days === 2) return 'بعد يومين';
    if (days >= 3 && days <= 10) return `بعد ${days} أيام`;
    return `بعد ${days} يوم`;
}
