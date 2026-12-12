import React, { useEffect, useMemo, useRef, useState } from 'react';

import type { Lang, Strings } from '../lib/i18n';
import { NavLink } from '@instinct/files';
import { PAGE_INFO, firstPageOfSurah, pageOfAyah } from '../data/pageIndex';
import { SURAHS } from '../data/quran';
import { arabicNumber } from '../lib/arabic';

export const TOTAL_PAGES = 604;

export type KhatmaUnit = 'juz' | 'page' | 'surah';

export type KhatmaPlan = {
    start: string;
    days: number;
    done: string[];
    name?: string;
    unit?: KhatmaUnit;
    from?: number;
    to?: number;
    /** 0 = Sunday … 6 = Saturday */
    readDays?: number[];
    /** how much of the unit he reads on a reading day */
    per?: number;
    id?: string;
    /** the reminder that belongs to this khatma, kept with it when another one is added */
    remind?: { on: boolean; time: string };
    /** the ayah he marked as his place in this khatma */
    pos?: { s: number; a: number };
};

export const UNIT_RANGE: Record<KhatmaUnit, { min: number; max: number }> = {
    juz: { min: 1, max: 30 },
    page: { min: 1, max: 604 },
    surah: { min: 1, max: 114 },
};

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WORKDAYS = [0, 1, 2, 3, 4];
const WEEKEND = [5, 6];
/** Saturday first, the way the week is written here. */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

const num = (lang: Lang, value: number) => (lang === 'ar' ? arabicNumber(value) : String(value));

function dayOf(key: string) {
    const at = Date.parse(`${key}T00:00:00Z`);
    return Number.isFinite(at) ? new Date(at).getUTCDay() : -1;
}

function addDays(key: string, n: number) {
    const at = Date.parse(`${key}T00:00:00Z`);
    if (!Number.isFinite(at)) return key;
    return new Date(at + n * 86400000).toISOString().slice(0, 10);
}

/** The first `count` dates from `start` that fall on one of the reading days. */
export function readingDates(start: string, count: number, readDays: number[]) {
    const days = readDays.length ? readDays : ALL_DAYS;
    const out: string[] = [];
    if (!start) return out;
    let key = start;
    for (let guard = 0; guard < 3650 && out.length < count; guard += 1) {
        if (days.includes(dayOf(key))) out.push(key);
        key = addDays(key, 1);
    }
    return out;
}

/** How many of the next `days` days from `start` are reading days. */
export function readingDaysWithin(start: string, days: number, readDays: number[]) {
    const picked = readDays.length ? readDays : ALL_DAYS;
    let count = 0;
    for (let i = 0; i < Math.max(1, days); i += 1) {
        if (picked.includes(dayOf(addDays(start, i)))) count += 1;
    }
    return Math.max(1, count);
}

export function planShape(plan: KhatmaPlan) {
    const unit: KhatmaUnit = plan.unit ?? 'page';
    const from = plan.from ?? 1;
    const to = Math.max(from, plan.to ?? UNIT_RANGE[unit].max);
    const total = to - from + 1;
    const readDays = plan.readDays && plan.readDays.length ? plan.readDays : ALL_DAYS;
    const per = Math.min(total, Math.max(1, plan.per ?? Math.ceil(TOTAL_PAGES / Math.max(1, plan.days))));
    return { unit, from, to, total, readDays, per };
}

export function khatmaSchedule(plan: KhatmaPlan) {
    const shape = planShape(plan);
    const need = Math.ceil(shape.total / shape.per);
    const dates = readingDates(plan.start, need, shape.readDays);
    const finish = dates.length ? dates[dates.length - 1] : plan.start;
    const doneCount = Math.min(plan.done.length, need);
    const unitsDone = Math.min(shape.total, doneCount * shape.per);
    return { ...shape, need, dates, finish, doneCount, unitsDone };
}

export function todayPortion(plan: KhatmaPlan, today: string) {
    const schedule = khatmaSchedule(plan);
    const index = schedule.dates.indexOf(today);
    if (index < 0) return null;
    const first = schedule.from + index * schedule.per;
    const last = Math.min(schedule.to, first + schedule.per - 1);
    return { index, first, last, done: plan.done.includes(today) };
}

/** The mushaf page a unit number starts on. */
export function pageOfUnit(unit: KhatmaUnit, n: number) {
    if (unit === 'page') return Math.min(TOTAL_PAGES, Math.max(1, n));
    if (unit === 'juz') return n <= 1 ? 1 : Math.min(TOTAL_PAGES, 20 * n - 18);
    return firstPageOfSurah(n);
}

export function unitLabel(s: Strings, lang: Lang, unit: KhatmaUnit, from: number, to: number) {
    if (unit === 'surah') {
        const first = SURAHS[Math.min(113, Math.max(0, from - 1))];
        if (from === to) return `${s.surahPrefix} ${first.name}`;
        const last = SURAHS[Math.min(113, Math.max(0, to - 1))];
        return `${s.surahPrefix} ${first.name} – ${s.surahPrefix} ${last.name}`;
    }
    if (unit === 'juz') {
        if (from === to) return `${s.khatmaJuzWord} ${num(lang, from)}`;
        return `${s.khatmaJuzPlural} ${num(lang, from)}–${num(lang, to)}`;
    }
    if (from === to) return `${s.khatmaPageWord} ${num(lang, from)}`;
    return `${s.khatmaPagePlural} ${num(lang, from)}–${num(lang, to)}`;
}

function formatDay(key: string, lang: Lang) {
    const at = Date.parse(`${key}T00:00:00Z`);
    if (!Number.isFinite(at)) return key;
    try {
        return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
            day: 'numeric',
            month: 'long',
            timeZone: 'UTC',
        }).format(new Date(at));
    } catch {
        return key;
    }
}

type PlanProps = {
    s: Strings;
    lang: Lang;
    plan: KhatmaPlan;
    today: string;
    onTick: () => void;
    onNew: () => void;
    onOpen: () => void;
    ready: boolean;
};

// The running khatma: what is due today, what is done, and when it ends. The plan itself is
// built on the creation sheet; this only reads it and marks the day.
export function Khatma({ s, lang, plan, today, onTick, onNew, onOpen, ready }: PlanProps) {
    const schedule = useMemo(() => khatmaSchedule(plan), [plan]);
    const portion = todayPortion(plan, today);
    const pct = Math.min(100, Math.round((schedule.unitsDone / schedule.total) * 100));
    const doneToday = plan.done.includes(today);
    const complete = schedule.unitsDone >= schedule.total;
    // Only days that are over count as missed; today's portion is not late until the day ends.
    const due = schedule.dates.filter((d) => d < today).length;
    const ahead = schedule.doneCount - due;

    return (
        <div
            className="sal-khatma is-tappable"
            role="button"
            tabIndex={0}
            onClick={onOpen}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') onOpen();
            }}
        >
            <div className="sal-khatma-head">
                <span className="sal-khatma-today">{plan.name || s.khatmaHeading}</span>
                <span className="sal-khatma-range">{unitLabel(s, lang, schedule.unit, schedule.from, schedule.to)}</span>
            </div>
            <p className="sal-note">
                {portion
                    ? `${s.khatmaToday}: ${unitLabel(s, lang, schedule.unit, portion.first, portion.last)}`
                    : `${s.khatmaToday}: —`}
            </p>
            <button
                type="button"
                className={`sal-khatma-tick${doneToday ? ' is-done' : ''}`}
                onClick={(event) => {
                    event.stopPropagation();
                    onTick();
                }}
                disabled={!ready || complete || !portion}
                aria-pressed={doneToday}
            >
                <span className="sal-prayer-mark" aria-hidden="true">
                    {doneToday ? '✓' : ''}
                </span>
                {doneToday ? s.khatmaDoneToday : s.khatmaTickToday}
            </button>
            <div className="sal-khatma-bar" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
            </div>
            <p className="sal-khatma-line">
                <bdi dir="ltr">{num(lang, schedule.unitsDone)}</bdi> {s.ofWord} <bdi dir="ltr">{num(lang, schedule.total)}</bdi>
                {' · '}
                {ahead > 0 ? s.khatmaAhead : ahead < 0 ? s.khatmaBehind : s.khatmaOnTrack}
                {ahead !== 0 ? (
                    <>
                        {' '}
                        <bdi dir="ltr">{num(lang, Math.abs(ahead))}</bdi>
                    </>
                ) : null}
            </p>
            <p className="sal-note">
                {s.khatmaEnds} {formatDay(schedule.finish, lang)}
            </p>
            <button
                type="button"
                className="file-button is-compact"
                data-variant="secondary"
                onClick={(event) => {
                    event.stopPropagation();
                    onNew();
                }}
            >
                {s.khatmaNew}
            </button>
        </div>
    );
}

type SheetProps = {
    s: Strings;
    lang: Lang;
    defaultName: string;
    today: string;
    plan: KhatmaPlan;
    remind: { on: boolean; time: string };
    onCreate: (plan: KhatmaPlan, remind: { on: boolean; time: string }) => void;
};

const DURATIONS = [7, 15, 30, 60, 90, 180, 365];

// One panel: the name, the range and its slider, the length, the reading days, the daily
// portion, the reminder time, and one button that writes the plan.
export function KhatmaSheet({ s, lang, defaultName, today, plan, remind, onCreate }: SheetProps) {
    const startUnit: KhatmaUnit = plan.unit ?? 'juz';
    const [name, setName] = useState(plan.name || defaultName);
    const [unit, setUnit] = useState<KhatmaUnit>(startUnit);
    const [from, setFrom] = useState(plan.unit === startUnit && plan.from ? plan.from : UNIT_RANGE[startUnit].min);
    const [to, setTo] = useState(plan.unit === startUnit && plan.to ? plan.to : UNIT_RANGE[startUnit].max);
    const [days, setDays] = useState(plan.days || 30);
    const [dayMode, setDayMode] = useState<'every' | 'work' | 'weekend' | 'pick'>(
        plan.readDays && plan.readDays.length === WORKDAYS.length && WORKDAYS.every((d) => plan.readDays?.includes(d))
            ? 'work'
            : plan.readDays && plan.readDays.length === WEEKEND.length && WEEKEND.every((d) => plan.readDays?.includes(d))
              ? 'weekend'
              : plan.readDays && plan.readDays.length < 7
                ? 'pick'
                : 'every',
    );
    const [picked, setPicked] = useState<number[]>(plan.readDays && plan.readDays.length ? plan.readDays : ALL_DAYS);
    const [per, setPer] = useState(plan.per ?? 1);
    const [perManual, setPerManual] = useState(false);
    const [remindOn, setRemindOn] = useState(remind.on);
    const [remindTime, setRemindTime] = useState(remind.time || '20:00');

    const range = UNIT_RANGE[unit];
    const readDays = dayMode === 'every' ? ALL_DAYS : dayMode === 'work' ? WORKDAYS : dayMode === 'weekend' ? WEEKEND : picked;
    const total = to - from + 1;

    // The daily portion follows the length and the reading days until he sets it by hand.
    useEffect(() => {
        if (perManual) return;
        const readingDays = readingDaysWithin(today, days, readDays);
        setPer(Math.max(1, Math.ceil(total / readingDays)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [unit, from, to, days, dayMode, picked.join(','), perManual]);

    useEffect(() => {
        if (per > total) setPer(total);
    }, [total, per]);

    const switchUnit = (next: KhatmaUnit) => {
        setUnit(next);
        setFrom(UNIT_RANGE[next].min);
        setTo(UNIT_RANGE[next].max);
        setPerManual(false);
    };

    const create = () => {
        onCreate(
            {
                start: today,
                days,
                done: [],
                name: name.trim() || defaultName,
                unit,
                from,
                to,
                readDays,
                per: Math.min(total, Math.max(1, per)),
            },
            { on: remindOn, time: remindTime },
        );
    };

    const spanLeft = ((Math.min(from, to) - range.min) / Math.max(1, range.max - range.min)) * 100;
    const spanRight = 100 - ((Math.max(from, to) - range.min) / Math.max(1, range.max - range.min)) * 100;

    return (
        <div className="kh-panel">
            <label className="kh-field">
                <span className="kh-field-label">{s.khatmaName}</span>
                <input type="text" className="kh-input" value={name} onChange={(event) => setName(event.target.value)} />
            </label>

            <div className="kh-field">
                <span className="kh-field-label">{s.khatmaScope}</span>
                <div className="kh-tabs" role="group" aria-label={s.khatmaScope}>
                    {(['juz', 'page', 'surah'] as KhatmaUnit[]).map((item) => (
                        <button
                            key={item}
                            type="button"
                            className={unit === item ? 'kh-tab is-on' : 'kh-tab'}
                            aria-pressed={unit === item}
                            onClick={() => switchUnit(item)}
                        >
                            {item === 'juz' ? s.khatmaUnitJuz : item === 'page' ? s.khatmaUnitPage : s.khatmaUnitSurah}
                        </button>
                    ))}
                </div>
            </div>

            <div className="kh-slider">
                <div className="kh-track" aria-hidden="true">
                    <span style={{ insetInlineStart: `${spanLeft}%`, insetInlineEnd: `${spanRight}%` }} />
                </div>
                <input
                    type="range"
                    className="kh-range"
                    min={range.min}
                    max={range.max}
                    value={from}
                    aria-label={s.khatmaFrom}
                    onChange={(event) => {
                        const next = Math.min(Number(event.target.value), to);
                        setFrom(next);
                    }}
                />
                <input
                    type="range"
                    className="kh-range"
                    min={range.min}
                    max={range.max}
                    value={to}
                    aria-label={s.khatmaTo}
                    onChange={(event) => {
                        const next = Math.max(Number(event.target.value), from);
                        setTo(next);
                    }}
                />
            </div>
            <div className="kh-ends">
                <span>
                    {s.khatmaFrom}: {unitLabel(s, lang, unit, from, from)}
                </span>
                <span>
                    {s.khatmaTo}: {unitLabel(s, lang, unit, to, to)}
                </span>
            </div>

            <div className="sal-per-row">
                <span className="sal-per-name">{s.khatmaDays}</span>
                <div className="sal-per-lead">
                    <button type="button" className="file-button is-compact" data-variant="secondary" onClick={() => setDays(Math.max(1, days - 1))}>
                        −
                    </button>
                    <bdi className="sal-per-min">{num(lang, days)}</bdi>
                    <button type="button" className="file-button is-compact" data-variant="secondary" onClick={() => setDays(Math.min(365, days + 1))}>
                        +
                    </button>
                </div>
            </div>

            <div className="kh-field">
                <span className="kh-field-label">{s.khatmaReadDays}</span>
                <div className="kh-tabs" role="group" aria-label={s.khatmaReadDays}>
                    {(
                        [
                            ['every', s.khatmaEveryDay],
                            ['work', s.khatmaWorkdays],
                            ['weekend', s.khatmaWeekend],
                            ['pick', s.khatmaPickDays],
                        ] as ['every' | 'work' | 'weekend' | 'pick', string][]
                    ).map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            className={dayMode === id ? 'kh-tab is-on' : 'kh-tab'}
                            aria-pressed={dayMode === id}
                            onClick={() => {
                                setDayMode(id);
                                setPerManual(false);
                            }}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {dayMode === 'pick' ? (
                    <div className="kh-days">
                        {WEEK_ORDER.map((d, i) => (
                            <button
                                key={d}
                                type="button"
                                className={picked.includes(d) ? 'kh-day is-on' : 'kh-day'}
                                aria-pressed={picked.includes(d)}
                                onClick={() => {
                                    const next = picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d];
                                    setPicked(next.length ? next : [d]);
                                    setPerManual(false);
                                }}
                            >
                                {s.khatmaDaysShort[i]}
                            </button>
                        ))}
                    </div>
                ) : null}
            </div>

            <div className="sal-per-row">
                <span className="sal-per-name">{s.khatmaWird}</span>
                <div className="sal-per-lead">
                    <button
                        type="button"
                        className="file-button is-compact"
                        data-variant="secondary"
                        onClick={() => {
                            setPerManual(true);
                            setPer(Math.max(1, per - 1));
                        }}
                    >
                        −
                    </button>
                    <bdi className="sal-per-min">{unitLabel(s, lang, unit, per, per)}</bdi>
                    <button
                        type="button"
                        className="file-button is-compact"
                        data-variant="secondary"
                        onClick={() => {
                            setPerManual(true);
                            setPer(Math.min(total, per + 1));
                        }}
                    >
                        +
                    </button>
                </div>
            </div>

            <div className="sal-per-row">
                <span className="sal-per-name">{s.khatmaRemindAt}</span>
                <input
                    type="time"
                    className="sal-time-input"
                    value={remindTime}
                    onChange={(event) => setRemindTime(event.target.value || remindTime)}
                />
                <button
                    type="button"
                    className="file-button is-compact"
                    data-variant="secondary"
                    aria-pressed={remindOn}
                    onClick={() => setRemindOn(!remindOn)}
                >
                    {remindOn ? s.on : s.off}
                </button>
            </div>
            <p className="sal-note">{s.remindShort}</p>

            <button type="button" className="file-button kh-create" data-variant="primary" onClick={create}>
                {s.khatmaCreateBtn}
            </button>
        </div>
    );
}

type DetailProps = {
    s: Strings;
    lang: Lang;
    plan: KhatmaPlan;
    plans: KhatmaPlan[];
    today: string;
    onTick: () => void;
    onBack: () => void;
    onAdd: () => void;
    onSelect: (id: string) => void;
    ready: boolean;
    /** Opens the mushaf on the ayah he marked as his place. */
    onOpenPos: (surah: number, ayah: number) => void;
};

// The khatma as its own screen: the range, how far he is, today's portion and the one tap that
// finishes it. It opens on its own after the sheet creates the plan.
export function KhatmaDetail({ s, lang, plan, plans, today, onTick, onAdd, onSelect, ready, onOpenPos }: DetailProps) {
    const schedule = useMemo(() => khatmaSchedule(plan), [plan]);
    const portion = todayPortion(plan, today);
    const pct = Math.min(100, Math.round((schedule.unitsDone / Math.max(1, schedule.total)) * 100));
    const due = schedule.dates.filter((day) => day < today).length;
    const ahead = schedule.doneCount - due;
    const state = ahead > 0 ? `${s.khatmaAhead} ${num(lang, ahead)}` : ahead < 0 ? `${s.khatmaBehind} ${num(lang, Math.abs(ahead))}` : s.khatmaOnTrack;
    const doneToday = portion ? portion.done : false;
    const first = portion ? portion.first : schedule.from;
    const last = portion ? portion.last : schedule.to;
    const here = doneToday ? last : first;

    // Where he actually is: the ayah he marked, read in this khatma's own measure. A pages
    // khatma moves the marker page by page, an ajzaa khatma to the juz that ayah sits in, and
    // a surahs khatma to its surah. The chip names the exact ayah in every case.
    const pos = plan.pos ?? null;
    const posPage = pos ? pageOfAyah(pos.s, pos.a) : 0;
    const posUnit = pos
        ? schedule.unit === 'page'
            ? posPage
            : schedule.unit === 'juz'
              ? PAGE_INFO[Math.min(PAGE_INFO.length - 1, Math.max(0, posPage - 1))]?.juz ?? 1
              : pos.s
        : 0;
    // +1 so that being inside the first unit shows he has reached it, instead of sitting on
    // zero and looking like nothing was marked.
    const posPct = pos
        ? Math.min(100, Math.max(0, ((posUnit - schedule.from + 1) / Math.max(1, schedule.total)) * 100))
        : 0;
    const posLabel = pos ? `${SURAHS[Math.min(113, Math.max(0, pos.s - 1))]?.name ?? ''}: ${num(lang, pos.a)}` : '';
    const fill = doneToday ? 100 : posPct;
    const ring = 2 * Math.PI * 20;

    return (
        <div className="khd">
            <div className="khd-head">
                <h2 className="khd-name">{plan.name || s.khatmaHeading}</h2>
                <button type="button" className="khd-add" onClick={onAdd} aria-label={s.khatmaCreate}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                </button>
            </div>

            {plans.length > 1 ? (
                <div className="khd-tabs">
                    {plans.map((item) => (
                        <button
                            key={item.id ?? `${item.unit}-${item.from}-${item.to}`}
                            type="button"
                            className={item.id === plan.id ? 'khd-chip is-on' : 'khd-chip'}
                            aria-pressed={item.id === plan.id}
                            onClick={() => onSelect(item.id ?? '')}
                        >
                            {unitLabel(s, lang, item.unit ?? 'page', item.from ?? 1, item.to ?? UNIT_RANGE[item.unit ?? 'page'].max)}
                        </button>
                    ))}
                </div>
            ) : null}

            <div className="khd-row">
                <span className="khd-label">{s.khatmaScope}</span>
                <span className="khd-value">{unitLabel(s, lang, schedule.unit, schedule.from, schedule.to)}</span>
            </div>

            <div className="khd-row">
                <span className="khd-label">{s.khatmaCommitment}</span>
                <div className="khd-ring">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                        <circle cx="24" cy="24" r="20" className="khd-ring-track" />
                        <circle
                            cx="24"
                            cy="24"
                            r="20"
                            className="khd-ring-fill"
                            strokeDasharray={`${(pct / 100) * ring} ${ring}`}
                            transform="rotate(-90 24 24)"
                        />
                    </svg>
                    <span className="khd-ring-pct">
                        {num(lang, pct)}
                        {lang === 'ar' ? '٪' : '%'}
                    </span>
                </div>
                <span className="khd-state">{state}</span>
            </div>

            <p className="khd-sub">
                {s.khatmaCurrentWird} ({num(lang, portion ? portion.index + 1 : schedule.doneCount + 1)})
            </p>

            {pos ? (
                <NavLink to="/quran/read" className="khd-pos" onClick={() => onOpenPos(pos.s, pos.a)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
                    </svg>
                    <bdi>{posLabel}</bdi>
                </NavLink>
            ) : null}

            <div className="khd-bar">
                {pos ? null : <span className="khd-mark-label">{unitLabel(s, lang, schedule.unit, here, here)}</span>}
                <div className="khd-track">
                    <span className="khd-fill" style={{ width: `${fill}%` }} />
                    <span
                        className={`khd-mark${doneToday ? ' is-end' : pos ? ' is-pos' : ' is-start'}`}
                        style={pos && !doneToday ? { insetInlineStart: `${posPct}%` } : undefined}
                    />
                </div>
                <div className="khd-ends">
                    <span>{unitLabel(s, lang, schedule.unit, first, first)}</span>
                    <span>{unitLabel(s, lang, schedule.unit, last, last)}</span>
                </div>
            </div>

            <p className="sal-note">
                {s.khatmaEnds} {formatDay(schedule.finish, lang)}
            </p>

            <button
                type="button"
                className={`file-button khd-done${doneToday ? ' is-done' : ''}`}
                data-variant="primary"
                onClick={onTick}
                disabled={!ready || !portion || doneToday || schedule.unitsDone >= schedule.total}
            >
                <span className="sal-prayer-mark" aria-hidden="true">
                    ✓
                </span>
                {doneToday ? s.khatmaDoneToday : s.khatmaTickDone}
            </button>
        </div>
    );
}
