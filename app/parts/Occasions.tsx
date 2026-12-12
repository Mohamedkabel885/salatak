import React from 'react';
import type { Lang, Strings } from '../lib/i18n';
import { daysAway, hijriLabel, hijriMonthName, type MonthSummary, type Occasion } from '../lib/occasions';
import { arabicNumber } from '../lib/arabic';

type Props = {
    s: Strings;
    lang: Lang;
    items: Occasion[];
    month: MonthSummary | null;
};

function nameOf(id: Occasion['id'], s: Strings) {
    if (id === 'white') return s.occWhite;
    if (id === 'ashura') return s.occAshura;
    if (id === 'arafah') return s.occArafah;
    if (id === 'ramadan') return s.occRamadan;
    if (id === 'fitr') return s.occFitr;
    return s.occAdha;
}

// The Hijri date under the name: a single day, or the three white days as a range.
function dateOf(item: Occasion, lang: Lang) {
    if (item.id === 'white') {
        const from = `${item.hijri.d}–${item.hijri.d + 2}`;
        return `${from} ${hijriMonthName(item.hijri.m, lang)} ${item.hijri.y}`;
    }
    return hijriLabel(item.hijri, lang);
}

export function Occasions({ s, lang, items, month }: Props) {
    const num = (value: number | string) => (lang === 'ar' ? arabicNumber(value) : String(value));
    // Nothing left this Hijri month: show the month itself instead of an empty list.
    if (!items.length) {
        if (!month) return <p className="sal-hint sal-occ-empty">{s.occEmpty}</p>;
        const left =
            month.daysLeft === 0
                ? s.monthLastDay
                : `${lang === 'ar' ? arabicNumber(month.daysLeft) : month.daysLeft} ${month.daysLeft === 1 ? s.monthDayOne : s.monthDays} ${s.monthLeft}`;
        return (
            <div className="sal-occ">
                <div className="sal-month">
                    <p className="sal-month-name">
                        {hijriMonthName(month.hijri.m, lang)}
                        <span className="sal-month-num">
                            {s.monthWord} {lang === 'ar' ? arabicNumber(month.hijri.m) : month.hijri.m} {s.monthOfWord} {lang === 'ar' ? '١٢' : '12'}
                        </span>
                    </p>
                    <p className="sal-month-line">{left}</p>
                    {month.sacred ? <p className="sal-month-line is-sacred">{s.monthSacred}</p> : null}
                    <p className="sal-month-note">{month.note}</p>
                </div>
            </div>
        );
    }
    return (
        <div className="sal-occ">
            <ul className="sal-occ-list">
                {items.map((item) => (
                    <li key={item.id} className={item.days === 0 ? 'sal-occ-row is-today' : 'sal-occ-row'}>
                        <span className="sal-occ-text">
                            <span className="sal-occ-name">{nameOf(item.id, s)}</span>
                            <span className="sal-occ-date">{num(dateOf(item, lang))}</span>
                        </span>
                        <span className="sal-occ-when">{num(daysAway(item.days, lang))}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
