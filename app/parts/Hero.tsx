import React from 'react';
import { NavLink } from '@instinct/files';
import type { Lang, Strings } from '../lib/i18n';
import { clockIn } from '../lib/format';
import { formatCountdown, type PrayerKey } from '../lib/prayer';
import { arabicNumber } from '../lib/arabic';

export type HeroTime = {
    key: string;
    label: string;
    at: number;
    note: string;
};

type Props = {
    s: Strings;
    lang: Lang;
    tz: string;
    now: number;
    next: { key: PrayerKey; at: number; tomorrow: boolean };
    times: HeroTime[];
    progress: number;
    placeLine: string;
    dateLine: string;
    methodLine: string;
    doneKeys: string[];
    /** Today's count of the five, kept to one small line that opens the tracker. */
    logLine?: { to: string; text: string };
    more?: { to: string; label: string; open?: boolean; onToggle?: () => void };
};

// The home screen's anchor: the coming prayer, how long is left, and the day's line of prayers
// with the ones already prayed ticked. Every value comes from props, so a change to the times,
// the wording or the marks is one edit here rather than a hunt through the page.
export function Hero({ s, lang, tz, now, next, times, progress, placeLine, dateLine, methodLine, doneKeys, more, logLine }: Props) {
    const marks = times.map((item) => {
        const isNext = item.key === next.key && !next.tomorrow;
        const done = doneKeys.includes(item.key);
        const past = item.at <= now;
        const cls = ['sal-hero-mark'];
        if (item.key === 'sunrise') cls.push('is-minor');
        if (isNext) cls.push('is-next');
        if (done) cls.push('is-done');
        if (past && !isNext && !done) cls.push('is-past');
        return { ...item, isNext, done, cls: cls.join(' ') };
    });

    return (
        <section className="sal-hero" aria-label={s.heroNext}>
            <div className="sal-hero-top">
                <span className="sal-hero-kicker">{s.heroNext}</span>
                <span className="sal-hero-date">{dateLine}</span>
            </div>

            <div className="sal-hero-main">
                <div className="sal-hero-next">
                    <p className="sal-hero-name">{marks.find((m) => m.isNext)?.label ?? ''}</p>
                    <p className="sal-hero-at">
                        <bdi dir="ltr">{clockIn(next.at, tz, lang)}</bdi>
                    </p>
                </div>
                {logLine ? (
                    <NavLink to={logLine.to} className="sal-hero-log">
                        {logLine.text}
                    </NavLink>
                ) : null}
                <div className="sal-hero-count">
                    <span className="sal-hero-count-label">{s.heroIn}</span>
                    <b className="sal-hero-count-value">
                        <bdi dir="ltr">{lang === 'ar' ? arabicNumber(formatCountdown(next.at - now)) : formatCountdown(next.at - now)}</bdi>
                    </b>
                </div>
            </div>

            <div className="sal-hero-track" aria-hidden="true">
                <span className="sal-hero-rail">
                    <span className="sal-hero-rail-fill" style={{ width: `${progress}%` }} />
                </span>
                <ul className="sal-hero-marks">
                    {marks.map((mark) => (
                        <li key={mark.key} className={mark.cls}>
                            <span className="sal-hero-dot">{mark.done ? <Check /> : null}</span>
                            <span className="sal-hero-mark-time">{clockIn(mark.at, tz, lang)}</span>
                            <span className="sal-hero-mark-name">{mark.label}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="sal-hero-foot">
                <span className="sal-hero-meta">
                    <span className="sal-hero-place">{placeLine}</span>
                    <span className="sal-hero-dot-sep" aria-hidden="true">·</span>
                    <span className="sal-hero-method">{methodLine}</span>
                </span>
                {more && more.onToggle ? (
                    <button
                        type="button"
                        className={more.open ? 'sal-hero-more is-open' : 'sal-hero-more'}
                        aria-expanded={!!more.open}
                        onClick={more.onToggle}
                    >
                        {more.label}
                        <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                            <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                ) : more ? (
                    <NavLink className="sal-hero-more" to={more.to}>
                        {more.label}
                        <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                            <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </NavLink>
                ) : null}
            </div>
        </section>
    );
}

function Check() {
    return (
        <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
            <path d="M2.6 6.3 5 8.6l4.4-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
