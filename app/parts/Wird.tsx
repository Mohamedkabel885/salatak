import React from 'react';
import { NavLink } from '@instinct/files';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

export type WirdCell = { id: string; name: string; note: string; done: boolean };
export type WirdBox = { to?: string; onClick?: () => void; icon: React.ReactNode; label: string; value: string };

type Props = {
    s: Strings;
    lang: Lang;
    items: WirdCell[];
    onToggle: (id: string) => void;
    ready: boolean;
    /** Two boxes under the grid: the prayers and the tasbih, the same card حصيلتي uses. */
    pair?: WirdBox[];
};

// The wird, ticked each day. The ticks live under today's date, so they clear at midnight
// the same way the five prayers do.
export function Wird({ s, lang, items, onToggle, ready, pair }: Props) {
    const num = (value: number) => (lang === 'ar' ? arabicNumber(value) : String(value));
    const done = items.filter((item) => item.done).length;
    return (
        <div className="sal-awrad">
            <div className="sal-prayer-grid">
                {items.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={`sal-prayer sal-wird${item.done ? ' is-done' : ''}`}
                        aria-pressed={item.done}
                        disabled={!ready}
                        onClick={() => onToggle(item.id)}
                    >
                        <span className="sal-prayer-mark" aria-hidden="true">
                            {item.done ? '✓' : ''}
                        </span>
                        <span className="sal-prayer-name">{item.name}</span>
                        <span className="sal-wird-note">{item.note}</span>
                    </button>
                ))}
            </div>
            <p className="sal-track-count">
                <bdi dir="ltr">{num(done)}</bdi> {s.ofLabel} <bdi dir="ltr">{num(items.length)}</bdi>
            </p>
            {pair && pair.length > 0 ? (
                <div className="sal-wird-pair">
                    {pair.map((box) => {
                        const inner = (
                            <>
                                <span className="sal-wird-box-top">
                                    <span className="sal-wird-box-icon" aria-hidden="true">
                                        {box.icon}
                                    </span>
                                    <span className="sal-wird-box-label">{box.label}</span>
                                </span>
                                <span className="sal-wird-box-value">{box.value}</span>
                            </>
                        );
                        return box.onClick ? (
                            <button key={box.label} type="button" className="sal-wird-box" onClick={box.onClick}>
                                {inner}
                            </button>
                        ) : (
                            <NavLink key={box.to} to={box.to ?? '/'} className="sal-wird-box">
                                {inner}
                            </NavLink>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
}
