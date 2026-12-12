import React from 'react';

import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

export type WirdPlan = { mode: 'pages' | 'minutes'; minutes: number; time: string };

type Props = {
    s: Strings;
    lang: Lang;
    plan: WirdPlan;
    /** today's portion from the khatma plan, or null when no khatma is running */
    portion: { text: string; done: boolean } | null;
    /** minutes counted today */
    minutesDone: number;
    /** the reminder time shown on the card, or null when no reminder is on */
    time?: string | null;
    ready: boolean;
    onAddMinutes: () => void;
    onTickPages: () => void;
    onCreate: () => void;
    onOpen: () => void;
};

const num = (lang: Lang, value: number) => (lang === 'ar' ? arabicNumber(value) : String(value));

// Today's wird, on the home screen: what is due, how much of it is done, and the one tap that
// marks it. Pages come from the khatma plan that already exists; minutes are counted here.
export function WirdCard({ s, lang, plan, portion, minutesDone, time, ready, onAddMinutes, onTickPages, onCreate, onOpen }: Props) {
    const target = Math.max(1, plan.minutes);
    const done = portion ? portion.done : minutesDone >= target;
    const value = portion ? (portion.done ? 1 : 0) : Math.min(minutesDone, target);
    const pct = portion ? (portion.done ? 100 : 0) : Math.min(100, Math.round((value / target) * 100));
    const unit = s.wirdMinutes;

    return (
        <div
            className={`${done ? 'wird-card is-done' : 'wird-card'}${portion ? ' is-tappable' : ''}`}
            role={portion ? 'button' : undefined}
            tabIndex={portion ? 0 : undefined}
            onClick={portion ? onOpen : undefined}
            onKeyDown={
                portion
                    ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') onOpen();
                      }
                    : undefined
            }
        >
            <div className="wird-head">
                <span className="wird-title">{s.wirdTitle}</span>
                {time === null ? null : <bdi className="wird-time">{time ?? plan.time}</bdi>}
            </div>
            <p className="wird-line">
                {portion ? portion.text : `${num(lang, value)} ${s.ofWord} ${num(lang, target)} ${unit}`}
            </p>
            <span className="wird-bar" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
            </span>
            <div className="wird-actions">
                {!portion ? (
                    <button type="button" className="file-button is-compact" data-variant="secondary" onClick={onCreate}>
                        {s.khatmaCreate}
                    </button>
                ) : (
                    <button
                        type="button"
                        className="file-button is-compact"
                        data-variant="secondary"
                        onClick={(event) => {
                            event.stopPropagation();
                            onTickPages();
                        }}
                        disabled={!ready}
                    >
                        {done ? s.wirdDone : s.wirdTick}
                    </button>
                )}
                {done ? <span className="wird-done">{s.wirdDoneMark}</span> : null}
            </div>
        </div>
    );
}
