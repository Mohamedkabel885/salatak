import React from 'react';
import { FileButton } from '@instinct/files';
import { arabicNumber } from '../lib/arabic';
import { setCollection, useAdhkarPlayback } from '../lib/adhkarPlayer';
import type { Strings } from '../lib/i18n';
import { AdhkarRecording } from './AdhkarRecording';
import { useSectionAudio } from '../lib/sectionAudio';

export type DhikrCell = { id: string; name?: string; text: string; target: number; count: number; fadl?: string; source?: string; audio?: string };

type Props = {
    s: Strings;
    cats: { id: string; label: string }[];
    activeId: string;
    onPick: (id: string) => void;
    items: DhikrCell[];
    onTap: (item: DhikrCell) => void;
    ready: boolean;
    complete: number;
    lang: 'ar' | 'en';
};

const dg = (lang: 'ar' | 'en', v: string) => (lang === 'ar' ? arabicNumber(v) : v);

export function Adhkar({ s, cats, activeId, onPick, items, onTap, ready, complete, lang }: Props) {
    const [openSrc, setOpenSrc] = React.useState<Record<string, boolean>>({});
    // The whole section plays from one bar above the tab strip, so the screen only has to say
    // what it is showing; the sound itself lives in the app shell.
    const pb = useAdhkarPlayback();
    // The section recording plays in the shell; the card whose mark has passed is the current one.
    const audio = useSectionAudio();
    const following = audio.section === activeId && audio.playing ? audio.cardId : null;
    React.useEffect(() => {
        const cat = cats.find((item) => item.id === activeId);
        setCollection(activeId, cat ? cat.label : '', items.map((item) => ({ id: item.id, audio: item.audio, text: item.text })));
    }, [activeId, cats, items]);
    // Follow along: the dhikr being read is brought into view as the collection moves on.
    React.useEffect(() => {
        const id = following ?? (pb.playing ? pb.trackId : null);
        if (!id) return;
        const el = document.getElementById(`dhikr-${id}`);
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, [following, pb.trackId, pb.playing]);
    return (
        <div className="sal-adhkar">
            {cats.length ? (
            <div className="sal-tiles sal-cats">
                {cats.map((cat) => {
                    const on = cat.id === activeId;
                    return (
                        <button
                            key={cat.id}
                            type="button"
                            className={on ? 'sal-tile sal-cat is-on' : 'sal-tile sal-cat'}
                            aria-pressed={on}
                            onClick={() => onPick(cat.id)}
                        >
                            <span className="sal-tile-text">
                                <span className="sal-tile-label">{cat.label}</span>
                            </span>
                            <span className="sal-cat-mark" aria-hidden="true">
                                <svg viewBox="0 0 16 16" focusable="false">
                                    <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                        </button>
                    );
                })}
            </div>
            ) : null}
            {activeId === 'sabah' || activeId === 'masaa' ? (
                <AdhkarRecording key={activeId} s={s} lang={lang} section={activeId === 'sabah' ? 'sabah' : 'masaa'} />
            ) : null}
            <div className="sal-dhikr-list">
                {items.map((item) => {
                    const done = item.count >= item.target;
                    const pct = Math.min(100, Math.round((item.count / item.target) * 100));
                    const srcOpen = !!openSrc[item.id];
                    return (
                        <div key={item.id} id={`dhikr-${item.id}`} className={`sal-dhikr${done ? ' is-done' : ''}${(pb.playing && pb.trackId === item.id) || following === item.id ? ' is-playing' : ''}`}>
                            <button
                                type="button"
                                className="sal-dhikr-tap"
                                disabled={!ready}
                                onClick={() => onTap(item)}
                                aria-label={`${item.name ?? item.text.slice(0, 24)} — ${lang === 'ar' ? arabicNumber(item.count) : item.count} / ${lang === 'ar' ? arabicNumber(item.target) : item.target}`}
                            >
                                <span className="sal-dhikr-head">
                                    {item.name ? <span className="sal-dhikr-name">{item.name}</span> : <span />}
                                    <span className="sal-dhikr-count">
                                        <bdi dir="ltr">
                                            {lang === 'ar' ? arabicNumber(item.count) : item.count} / {lang === 'ar' ? arabicNumber(item.target) : item.target}
                                        </bdi>
                                    </span>
                                </span>
                                <span className="sal-dhikr-text">{dg(lang, item.text)}</span>
                                {item.fadl ? <span className="sal-dhikr-fadl">{dg(lang, item.fadl)}</span> : null}
                                <span className="sal-dhikr-bar" aria-hidden="true">
                                    <span style={{ width: `${pct}%` }} />
                                </span>
                                {done ? <span className="sal-dhikr-done">{s.doneLabel}</span> : null}
                            </button>
                            <div className="sal-dhikr-foot">
                                {item.source ? (
                                    <button
                                        type="button"
                                        className="sal-dhikr-srcbtn"
                                        aria-expanded={srcOpen}
                                        onClick={() => setOpenSrc((v) => ({ ...v, [item.id]: !v[item.id] }))}
                                    >
                                        {s.takhrijLabel}
                                    </button>
                                ) : (
                                    <span />
                                )}
                            </div>
                            {srcOpen && item.source ? <p className="sal-dhikr-src">{dg(lang, item.source)}</p> : null}
                        </div>
                    );
                })}
            </div>
            <div className="sal-adhkar-foot">
                <span className="sal-muted">
                    <bdi dir="ltr">{dg(lang, String(complete))}</bdi> {s.ofLabel} <bdi dir="ltr">{dg(lang, String(items.length))}</bdi>
                </span>
            </div>
        </div>
    );
}
