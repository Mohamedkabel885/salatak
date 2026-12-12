import React from 'react';
import { NavLink } from '@instinct/files';
import { arabicNumber } from '../lib/arabic';
import type { Lang } from '../lib/i18n';

// The tasbih count in one small box: beside صلاتي on the home screen and at the top of
// أوراد وتسبيح. One box, one live number, one way into the counter.
export function TasbihBox({
    to,
    count,
    target,
    lang,
    label,
    onHero,
}: {
    to: string;
    count: number;
    target: number;
    lang: Lang;
    label: string;
    onHero?: boolean;
}) {
    return (
        <NavLink to={to} className={onHero ? 'sal-tasbih-box is-onhero' : 'sal-tasbih-box'} aria-label={label}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="5" r="1.7" />
                <circle cx="17.6" cy="9" r="1.7" />
                <circle cx="17.6" cy="15" r="1.7" />
                <circle cx="12" cy="19" r="1.7" />
                <circle cx="6.4" cy="15" r="1.7" />
                <circle cx="6.4" cy="9" r="1.7" />
            </svg>
            <bdi>
                {lang === 'ar' ? arabicNumber(count) : count}
                <span className="sal-tasbih-sep">/</span>
                {lang === 'ar' ? arabicNumber(target) : target}
            </bdi>
        </NavLink>
    );
}
