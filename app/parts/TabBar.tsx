import React from 'react';
import { NavLink } from '@instinct/files';
import type { Lang } from '../lib/i18n';

// The five sections of the app. One list, so the top bar and the bottom bar can never drift.
export const TABS = [
    { to: '/', ar: 'الرئيسية', en: 'Home', icon: 'home' },
    { to: '/quran', ar: 'القرآن', en: 'Quran', icon: 'book' },
    { to: '/adhkar', ar: 'الأذكار', en: 'Adhkar', icon: 'beads' },
    { to: '/stats', ar: 'حصيلتي', en: 'Mine', icon: 'chart' },
    { to: '/settings', ar: 'الإعدادات', en: 'Settings', icon: 'gear' },
] as const;

export type TabIconName = (typeof TABS)[number]['icon'];

export function TabIcon({ name }: { name: TabIconName }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {name === 'home' ? (
                <>
                    <path d="M4.5 11 12 4.5 19.5 11" />
                    <path d="M6.8 12.6v6.9h10.4v-6.9" />
                </>
            ) : null}
            {name === 'book' ? (
                <>
                    <path d="M4.5 5.5c2.6-.9 5.2-.9 7.5.6 2.3-1.5 4.9-1.5 7.5-.6v12c-2.6-.9-5.2-.9-7.5.6-2.3-1.5-4.9-1.5-7.5-.6z" />
                    <path d="M12 6.1v12" />
                </>
            ) : null}
            {name === 'beads' ? (
                <>
                    <circle cx="12" cy="7" r="2.6" />
                    <circle cx="7" cy="15.5" r="2.6" />
                    <circle cx="17" cy="15.5" r="2.6" />
                </>
            ) : null}
            {name === 'chart' ? (
                <>
                    <path d="M5 19V9" />
                    <path d="M12 19V5" />
                    <path d="M19 19v-6" />
                </>
            ) : null}
            {name === 'gear' ? (
                <>
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18" />
                </>
            ) : null}
        </svg>
    );
}

export function isTabOn(to: string, path: string) {
    if (to === '/quran') return path.startsWith('/quran');
    if (to === '/adhkar') return path.startsWith('/adhkar');
    if (to === '/settings') return path.startsWith('/settings');
    return path === to;
}

type Props = {
    path: string;
    lang: Lang;
    hidden: boolean;
    onTab?: () => void;
};

// The five sections as a bar along the bottom of the screen: within thumb reach, and off the top
// of the page where the prayer card lives. It slides away while he reads down and comes back the
// moment he scrolls up or stops.
export function BottomTabs({ path, lang, hidden, onTab }: Props) {
    const reader = path.startsWith('/quran/read');
    return (
        <nav
            className={`sal-tabbar${hidden ? ' is-hidden' : ''}${reader ? ' is-reader' : ''}`}
            aria-label={lang === 'ar' ? 'أقسام التطبيق' : 'App sections'}
        >
            {TABS.map((tab) => (
                <NavLink
                    key={tab.to}
                    to={tab.to}
                    className={isTabOn(tab.to, path) ? 'sal-tab is-on' : 'sal-tab'}
                    aria-current={isTabOn(tab.to, path) ? 'page' : undefined}
                    onClick={onTab}
                >
                    <TabIcon name={tab.icon} />
                    <span>{lang === 'ar' ? tab.ar : tab.en}</span>
                </NavLink>
            ))}
        </nav>
    );
}
