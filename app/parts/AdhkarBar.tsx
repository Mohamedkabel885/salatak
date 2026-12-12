import React from 'react';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';
import { recordingOf, toggleSection, useSectionAudio } from '../lib/sectionAudio';
import type { SectionId } from '../lib/adhkarRecordings';

type Props = {
    s: Strings;
    lang: Lang;
    /** the adhkar screen is on show, so the bar waits there ready to start */
    ready: boolean;
    /** which section the screen is showing: the bar plays that section's recording */
    section: SectionId | null;
};

// The adhkar bar: one row that rides just above the sections, the same way the listening bar
// does, so it never sits over the navigation. It plays the section's recording, and its counter
// is the card the reciter has reached.
export function AdhkarBar({ s, lang, ready, section }: Props) {
    const audio = useSectionAudio();
    const mine = !!section && audio.section === section;
    const playing = mine && audio.playing;
    if (!playing && !ready) return null;
    if (!section) return null;
    const total = recordingOf(section).marks?.length ?? 0;
    const num = (value: number) => (lang === 'ar' ? arabicNumber(value) : String(value));
    const title = playing ? s.recListen === 'استماع' ? 'الأذكار' : 'Adhkar' : lang === 'ar' ? 'الأذكار' : 'Adhkar';
    const sub = playing && audio.cardIndex >= 0 ? `${num(audio.cardIndex + 1)} / ${num(total)}` : '';
    return (
        <div className="pb-bar adh-bar">
            <span className="pb-open">
                <span className="pb-name">{title}</span>
                <span className="pb-sub">{sub}</span>
            </span>
            <button
                type="button"
                className={playing ? 'pb-btn is-main' : 'pb-btn'}
                onClick={() => toggleSection(section)}
                aria-label={playing ? s.stopDhikr : s.playDhikr}
            >
                {playing ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />
                    </svg>
                ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M8.4 5.4v13.2L19.2 12z" fill="currentColor" />
                    </svg>
                )}
            </button>
        </div>
    );
}
