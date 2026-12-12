import React from 'react';
import type { Strings, Lang } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

export type TasbihState = { date: string; step: number; count: number };

export const TASBIH_TARGETS = [33, 33, 34];

type Props = {
    s: Strings;
    lang: Lang;
    state: TasbihState;
    onTap: () => void;
    onReset: () => void;
    ready: boolean;
};

// The tasbih after the prayer: 33 subhan Allah, 33 al-hamdu lillah, 34 Allahu akbar,
// one step at a time, with the count carried to the next phrase by itself.
export function Tasbih({ s, lang, state, onTap, onReset, ready }: Props) {
    const step = Math.min(TASBIH_TARGETS.length - 1, Math.max(0, state.step));
    const target = TASBIH_TARGETS[step];
    const count = Math.min(target, Math.max(0, state.count));
    const finished = state.step >= TASBIH_TARGETS.length;
    const phrase = [s.tasbihSubhan, s.tasbihHamd, s.tasbihAkbar][step];
    const pct = finished ? 100 : Math.round((count / target) * 100);

    return (
        <div className="sal-tasbih">
            {finished ? (
                <>
                    <p className="sal-tasbih-phrase">{s.tasbihDone}</p>
                    <button type="button" className="file-button is-compact" data-variant="secondary" onClick={onReset} disabled={!ready}>
                        {s.tasbihAgain}
                    </button>
                </>
            ) : (
                <>
                    <button type="button" className="sal-tasbih-tap" onClick={onTap} disabled={!ready} aria-label={`${phrase} ${lang === 'ar' ? arabicNumber(count) : count} / ${lang === 'ar' ? arabicNumber(target) : target}`}>
                        <span className="sal-tasbih-phrase">{phrase}</span>
                        <span className="sal-tasbih-count">
                            <bdi dir="ltr">
                                {lang === 'ar' ? arabicNumber(count) : count} / {lang === 'ar' ? arabicNumber(target) : target}
                            </bdi>
                        </span>
                        <span className="sal-tasbih-bar" aria-hidden="true">
                            <span style={{ width: `${pct}%` }} />
                        </span>
                    </button>
                    <div className="sal-tasbih-foot">
                        <span className="sal-tasbih-step">
                            {s.tasbihStep} <bdi dir="ltr">{lang === 'ar' ? arabicNumber(step + 1) : step + 1}</bdi> / <bdi dir="ltr">{lang === 'ar' ? arabicNumber(TASBIH_TARGETS.length) : TASBIH_TARGETS.length}</bdi>
                        </span>
                        <button type="button" className="file-button is-compact" data-variant="secondary" onClick={onReset} disabled={!ready}>
                            {s.tasbihAgain}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
