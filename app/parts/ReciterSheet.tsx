import React, { useEffect, useMemo, useRef } from 'react';
import { RECITERS } from '../lib/reciters';
import type { Lang, Strings } from '../lib/i18n';

type Props = {
    s: Strings;
    lang: Lang;
    open: boolean;
    value: string;
    onClose: () => void;
    onPick: (id: string) => void;
};

// The eleven reciters that were each checked to return a playable mp3, grouped by the country
// the source gives them. The sheet is a dialog so it sits on the screen in this frame.
export function ReciterSheet({ s, lang, open, value, onClose, onPick }: Props) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) el.showModal();
        else if (!open && el.open) el.close();
    }, [open]);

    const groups = useMemo(() => {
        const order: string[] = [];
        const map = new Map<string, typeof RECITERS>();
        RECITERS.forEach((item) => {
            const country = lang === 'ar' ? item.country_ar : item.country_en;
            if (!map.has(country)) {
                map.set(country, []);
                order.push(country);
            }
            map.get(country)!.push(item);
        });
        return order.map((country) => ({ country, items: map.get(country)! }));
    }, [lang]);

    return (
        <dialog
            ref={ref}
            className="sh-sheet"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === ref.current) onClose();
            }}
        >
            <div className="sh-in">
                <div className="sh-grip" aria-hidden="true" />
                <p className="rc-head">{s.reciterLabel}</p>
                <div className="sh-list">
                    {groups.map((group) => (
                        <div key={group.country} className="rc-group">
                            <p className="rc-country">{group.country}</p>
                            {group.items.map((item) => {
                                const on = item.id === value;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={on ? 'rc-row is-on' : 'rc-row'}
                                        aria-pressed={on}
                                        onClick={() => {
                                            onPick(item.id);
                                            onClose();
                                        }}
                                    >
                                        <span className="rc-name">{lang === 'ar' ? item.ar : item.en}</span>
                                        {on ? (
                                            <span className="rc-check" aria-hidden="true">
                                                <svg viewBox="0 0 14 14" focusable="false">
                                                    <path d="M2.8 7.4 5.6 10.2 11.2 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            </span>
                                        ) : null}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </div>
                <p className="rc-foot">{s.reciterCredit}</p>
            </div>
        </dialog>
    );
}
