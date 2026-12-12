import React from 'react';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

export type CounterState = { phrase: string; count: number; target: number; total: number };

export const COUNTER_PHRASES = ['subhan', 'hamd', 'akbar', 'tahlil'] as const;

// The three at the top of the counter: the two he asked for after the prayer, and the one he
// added when there was room. They set the phrase and its target in one tap.
const PRESETS: { id: string; target: number }[] = [
    { id: 'istighfar', target: 3 },
    { id: 'subhanBihamdih', target: 100 },
    { id: 'hawla', target: 33 },
];

type Props = {
    s: Strings;
    lang: Lang;
    state: CounterState;
    ready: boolean;
    onTap: () => void;
    onPhrase: (phrase: string) => void;
    onTarget: (target: number) => void;
    onPreset: (phrase: string, target: number) => void;
    onReset: () => void;
};

const num = (lang: Lang, value: number) => (lang === 'ar' ? arabicNumber(value) : String(value));

// A free tasbih counter: pick a phrase, pick a target, and tap the big ring. The count, the
// phrase and the target live in the platform store, and the running total only ever grows.
export function Counter({ s, lang, state, ready, onTap, onPhrase, onTarget, onPreset, onReset }: Props) {
    const phrases: { id: string; label: string }[] = [
        { id: 'subhan', label: s.tasbihSubhan },
        { id: 'hamd', label: s.tasbihHamd },
        { id: 'akbar', label: s.tasbihAkbar },
        { id: 'tahlil', label: s.counterTahlil },
    ];
    const target = Math.max(1, state.target);
    const count = Math.max(0, state.count);
    const done = count >= target;
    const pct = Math.min(100, Math.round((count / target) * 100));

    return (
        <div className="cnt">
            {/* Three presets of this same counter: أستغفر الله three times, سبحان الله وبحمده a
                hundred, and لا حول ولا قوة إلا بالله. Nothing is counted twice. */}
            <div className="cnt-preset">
                <span className="cnt-preset-label">{s.tasbihHeading}</span>
                <div className="cnt-preset-row">
                    {PRESETS.map((preset) => {
                        const item = {
                            phrase: preset.id,
                            target: preset.target,
                            label:
                                preset.id === 'istighfar'
                                    ? s.counterIstighfar
                                    : preset.id === 'subhanBihamdih'
                                      ? s.counterSubhanBihamdih
                                      : s.counterHawla,
                        };
                        return (
                        <button
                            key={item.phrase}
                            type="button"
                            className={
                                state.phrase === item.phrase && state.target === item.target
                                    ? 'cnt-preset-chip is-on'
                                    : 'cnt-preset-chip'
                            }
                            onClick={() => onPreset(item.phrase, item.target)}
                        >
                            <span>{item.label}</span>
                            <bdi dir="ltr">{num(lang, item.target)}</bdi>
                        </button>
                        );
                    })}
                </div>
            </div>
            <div className="cnt-phrases">
                {phrases.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={state.phrase === item.id ? 'cnt-chip is-on' : 'cnt-chip'}
                        onClick={() => onPhrase(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
            <button
                type="button"
                className={done ? 'cnt-ring is-done' : 'cnt-ring'}
                onClick={onTap}
                disabled={!ready}
                aria-label={`${phrases.find((p) => p.id === state.phrase)?.label ?? (state.phrase === 'istighfar' ? s.counterIstighfar : state.phrase === 'subhanBihamdih' ? s.counterSubhanBihamdih : state.phrase === 'hawla' ? s.counterHawla : '')} ${count} / ${target}`}
            >
                <span className="cnt-count">{num(lang, count)}</span>
                <span className="cnt-target">
                    {s.ofWord} {num(lang, target)}
                </span>
                <span className="cnt-bar" aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                </span>
                {done ? <span className="cnt-done">{s.counterDone}</span> : null}
            </button>
            <div className="cnt-targets">
                {[33, 100].map((n) => (
                    <button
                        key={n}
                        type="button"
                        className={target === n ? 'cnt-chip is-on' : 'cnt-chip'}
                        onClick={() => onTarget(n)}
                    >
                        {num(lang, n)}
                    </button>
                ))}
                <button type="button" className="cnt-chip" onClick={() => onTarget(Math.max(10, target - 10))}>
                    −
                </button>
                <button type="button" className={target !== 33 && target !== 100 ? 'cnt-chip is-on' : 'cnt-chip'} onClick={() => onTarget(Math.min(1000, target + 10))}>
                    +
                </button>
                <button type="button" className="cnt-chip" onClick={onReset}>
                    {s.counterReset}
                </button>
            </div>
            <p className="sal-note">
                {s.counterTotal}: <bdi dir="ltr">{num(lang, state.total)}</bdi>
            </p>
        </div>
    );
}
