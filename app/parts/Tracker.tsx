import React from 'react';
import type { Strings } from '../lib/i18n';
import type { Lang } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

export type PrayerCell = { key: string; label: string; time: string; done: boolean; passed: boolean };
export type DayCell = { label: string; count: number; today: boolean };

type Props = {
    s: Strings;
    lang: Lang;
    prayers: PrayerCell[];
    doneCount: number;
    onToggle: (key: string) => void;
    days: DayCell[];
    ready: boolean;
};

const FIVE = [0, 1, 2, 3, 4];

export function Tracker({ s, lang, prayers, doneCount, onToggle, days, ready }: Props) {
    return (
        <div className="sal-track">
            <div className="sal-prayer-grid">
                {prayers.map((prayer) => (
                    <button
                        key={prayer.key}
                        type="button"
                        className={`sal-prayer${prayer.done ? ' is-done' : ''}${prayer.passed && !prayer.done && prayer.key !== 'sunrise' ? ' is-missed' : ''}`}
                        aria-pressed={prayer.done}
                        disabled={!ready}
                        onClick={() => onToggle(prayer.key)}
                    >
                        <span className="sal-prayer-mark" aria-hidden="true">
                            {prayer.done ? '✓' : ''}
                        </span>
                        <span className="sal-prayer-name">{prayer.label}</span>
                        <span className="sal-prayer-time">{prayer.time}</span>
                    </button>
                ))}
            </div>
            <p className="sal-track-count">
                <bdi dir="ltr">{lang === 'ar' ? arabicNumber(doneCount) : doneCount}</bdi> {s.ofLabel}{' '}
                <bdi dir="ltr">{lang === 'ar' ? arabicNumber(5) : 5}</bdi>
            </p>
            <div className="sal-week">
                {days.map((day, index) => (
                    <div key={index} className={`sal-day${day.today ? ' is-today' : ''}`}>
                        <span className="sal-day-label">{day.label}</span>
                        <span className="sal-day-dots">
                            {FIVE.map((i) => (
                                <i key={i} className={i < day.count ? 'on' : ''} />
                            ))}
                        </span>
                    </div>
                ))}
            </div>
            <p className="sal-note">{s.trackNote}</p>
        </div>
    );
}


type FastProps = {
    s: Strings;
    lang: Lang;
    fasted: boolean;
    days: DayCell[];
    count: number;
    onToggle: () => void;
    ready: boolean;
};

// Fasting is one decision a day, so it gets one card and the same seven-day strip the prayers
// use, with a single mark per day instead of five.
export function FastTracker({ s, lang, fasted, days, count, onToggle, ready }: FastProps) {
    return (
        <div className="sal-track">
            <div className="sal-prayer-grid is-one">
                <button
                    type="button"
                    className={`sal-prayer${fasted ? ' is-done' : ''}`}
                    aria-pressed={fasted}
                    disabled={!ready}
                    onClick={onToggle}
                >
                    <span className="sal-prayer-mark" aria-hidden="true">
                        {fasted ? '✓' : ''}
                    </span>
                    <span className="sal-prayer-name">{s.fastToday}</span>
                </button>
            </div>
            <p className="sal-track-count">
                <bdi dir="ltr">{lang === 'ar' ? arabicNumber(count) : count}</bdi> {s.ofLabel}{' '}
                <bdi dir="ltr">{lang === 'ar' ? arabicNumber(7) : 7}</bdi>
            </p>
            <div className="sal-week">
                {days.map((day, index) => (
                    <div key={index} className={`sal-day${day.today ? ' is-today' : ''}`}>
                        <span className="sal-day-label">{day.label}</span>
                        <span className="sal-day-dots">
                            <i className={day.count > 0 ? 'on' : ''} />
                        </span>
                    </div>
                ))}
            </div>
            <p className="sal-note">{s.fastNote}</p>
        </div>
    );
}
