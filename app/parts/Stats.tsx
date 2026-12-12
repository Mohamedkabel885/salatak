import React from 'react';
import { addDays, dayKey, instantOf, zoneOffsetMinutes, type LocalDate } from '../lib/prayer';
import { weekdayShort } from '../lib/format';
import type { Lang, Strings } from '../lib/i18n';
import { planShape, type KhatmaPlan } from './Khatma';
import { arabicCount, arabicNumber } from '../lib/arabic';

type Log = Record<string, string[]>;

type Props = {
    s: Strings;
    lang: Lang;
    today: LocalDate;
    tz: string;
    log: Log;
    wird: Log;
    khatma: KhatmaPlan;
    wirdTotal: number;
};

// The last seven days, read straight from what the page saved on this device.
export function Stats({ s, lang, today, tz, log, wird, khatma, wirdTotal }: Props) {
    const days: { key: string; label: string }[] = [];
    for (let back = 6; back >= 0; back -= 1) {
        const date = addDays(today, -back);
        const offset = zoneOffsetMinutes(tz, Date.UTC(date.y, date.m - 1, date.d, 12, 0, 0));
        days.push({ key: dayKey(date), label: weekdayShort(instantOf(date, 12, offset), tz, lang) });
    }

    const per = khatma.start ? planShape(khatma).per : 0;
    const num = (value: number | string) => (lang === 'ar' ? arabicNumber(Number(value)) : String(value));
    const rows = days.map((day) => {
        const prayers = (log[day.key] ?? []).filter((key) => key !== 'sunrise').length;
        const awrad = (wird[day.key] ?? []).length;
        const pages = khatma.start && day.key >= khatma.start && khatma.done.includes(day.key) ? per : 0;
        return { ...day, prayers, awrad, pages };
    });

    const prayersTotal = rows.reduce((sum, row) => sum + row.prayers, 0);
    const wirdDone = rows.reduce((sum, row) => sum + row.awrad, 0);
    const pagesTotal = Math.min(604, rows.reduce((sum, row) => sum + row.pages, 0));
    const empty = prayersTotal === 0 && wirdDone === 0 && pagesTotal === 0;

    return (
        <div className="sal-stats">
            <div className="sal-stat-grid">
                <div className="sal-stat">
                    <span className="sal-stat-num">{num(prayersTotal)}</span>
                    <span className="sal-stat-label">{arabicCount(prayersTotal, { one: s.statsPrayerOne, two: s.statsPrayerTwo, few: s.statsPrayers, many: s.statsPrayers })}</span>
                    <span className="sal-stat-of">
                        {s.ofLabel} {num(7 * 5)}
                    </span>
                </div>
                <div className="sal-stat">
                    <span className="sal-stat-num">{num(wirdDone)}</span>
                    <span className="sal-stat-label">{s.statsWird}</span>
                    <span className="sal-stat-of">
                        {s.ofLabel} {num(7 * wirdTotal)}
                    </span>
                </div>
                <div className="sal-stat">
                    <span className="sal-stat-num">{num(pagesTotal)}</span>
                    <span className="sal-stat-label">{s.statsPages}</span>
                    <span className="sal-stat-of">{s.khatmaHeading}</span>
                </div>
            </div>

            <div className="sal-stat-table">
                <div className="sal-stat-head">
                    <span />
                    <span>{s.statsPrayers}</span>
                    <span>{s.statsWird}</span>
                    <span>{s.statsPages}</span>
                </div>
                {rows.map((row, index) => (
                    <div className={index === rows.length - 1 ? 'sal-stat-row is-today' : 'sal-stat-row'} key={row.key}>
                        <span className="sal-stat-day">{row.label}</span>
                        <span><bdi dir="ltr">{`${num(row.prayers)}/${num(5)}`}</bdi></span>
                        <span><bdi dir="ltr">{num(row.awrad)}</bdi></span>
                        <span><bdi dir="ltr">{row.pages ? num(row.pages) : '—'}</bdi></span>
                    </div>
                ))}
            </div>

            {empty ? <p className="sal-note">{s.statsEmpty}</p> : null}
        </div>
    );
}
