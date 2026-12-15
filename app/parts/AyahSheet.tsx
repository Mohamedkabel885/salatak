import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SURAHS } from '../data/quran';
import { AYAHS } from '../lib/ayahs';
import { pageOfAyah } from '../lib/quran';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';
import { ShareAyah } from './ShareAyah';
import { reciterOf } from '../lib/ayahPlayer';

type AyahProps = {
    s: Strings;
    lang: Lang;
    open: boolean;
    surah: number | null;
    from: number;
    to: number;
    marked: boolean;
    onClose: () => void;
    onRange: (from: number, to: number) => void;
    onToggleMark: () => void;
    /** Puts this ayah where the reading carries on from. */
    onSetLastRead?: () => void;
    isLastRead?: boolean;
    onTafsir: () => void;
    reciterId: string;
    playing: boolean;
    onListen: () => void;
    onPickReciter: () => void;
};

function useDialog(open: boolean) {
    const ref = useRef<HTMLDialogElement>(null);
    // Layout, not effect: the sheet is put on the screen in the same frame as the tap that asked
    // for it. As an effect it waited for the frame after, which on a slow phone is a visible beat.
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) el.showModal();
        else if (!open && el.open) el.close();
    }, [open]);
    return ref;
}

const num = (lang: Lang, value: number) => (lang === 'ar' ? arabicNumber(value) : String(value));

// A long press on an ayah opens this: the ayah itself, then the few things he does with it -
// hear it from the sheikh he picked, save it, read its tafsir, or share it.
export function AyahSheet({ s, lang, open, surah, from, to, marked, onClose, onRange, onToggleMark, onSetLastRead, isLastRead, onTafsir, reciterId, playing, onListen, onPickReciter }: AyahProps) {
    const ref = useDialog(open);
    const [shareOpen, setShareOpen] = useState(false);
    // «تم» over the action he just used, then back to what the action is.
    const [ack, setAck] = useState(false);
    useEffect(() => {
        if (!ack) return undefined;
        const timer = window.setTimeout(() => setAck(false), 1400);
        return () => window.clearTimeout(timer);
    }, [ack]);
    useEffect(() => setAck(false), [surah, from, to]);
    // The sheet goes up on the frame of the press with its head alone; the ayah and the controls
    // are laid out on the next one. Filling it in the same frame is what kept the whole sheet off
    // the screen for a fifth of a second.
    const [filled, setFilled] = useState(false);
    useEffect(() => {
        if (!open) {
            setFilled(false);
            return undefined;
        }
        const frame = window.requestAnimationFrame(() => setFilled(true));
        return () => window.cancelAnimationFrame(frame);
    }, [open, surah, from, to]);
    const name = surah ? SURAHS[surah - 1].name : '';
    const count = surah ? SURAHS[surah - 1].count : 1;
    const verses = surah ? AYAHS[surah - 1] : [];
    const span = Math.max(1, to - from + 1);
    const range = Array.from({ length: span }, (_, i) => from + i);

    // Both ends stay inside the surah and the run never grows past five ayahs.
    const setFrom = (value: number) => onRange(Math.max(Math.min(Math.max(1, value), to), to - 4), to);
    const setTo = (value: number) => onRange(from, Math.min(Math.max(Math.max(from, value), 1), Math.min(count, from + 4)));

    return (
        <>
        <dialog
            ref={ref}
            className="sh-sheet ay-sheet"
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
                <div className="ay-head">
                    <span className="ay-surah">{name}</span>
                    <span className="ay-num">
                        {span > 1
                            ? `${s.ayahsWord} ${num(lang, from)}–${num(lang, to)}`
                            : `${s.ayahsWord} ${num(lang, from)}`}
                    </span>
                </div>

                {filled ? (
                <>
                <div className="ay-text-block">
                    {range.map((n) => (
                        <p key={n} className="ay-text" dir="rtl" lang="ar">
                            {verses[n - 1] ?? ''}
                            <span className="ay-text-num">{num(lang, n)}</span>
                        </p>
                    ))}
                </div>

                <div className="ay-range">
                    <div className="ay-range-side">
                        <span className="ay-range-label">{s.rangeFrom}</span>
                        <div className="ay-range-ctl">
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeFrom}
                                onClick={() => setFrom(from - 1)}
                                disabled={from <= 1 || span >= 5}
                            >
                                −
                            </button>
                            <bdi className="ay-range-value">{num(lang, from)}</bdi>
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeFrom}
                                onClick={() => setFrom(from + 1)}
                                disabled={from >= to}
                            >
                                +
                            </button>
                        </div>
                    </div>
                    <div className="ay-range-side">
                        <span className="ay-range-label">{s.rangeTo}</span>
                        <div className="ay-range-ctl">
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeTo}
                                onClick={() => setTo(to - 1)}
                                disabled={to <= from}
                            >
                                −
                            </button>
                            <bdi className="ay-range-value">{num(lang, to)}</bdi>
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeTo}
                                onClick={() => setTo(to + 1)}
                                disabled={to >= count || span >= 5}
                            >
                                +
                            </button>
                        </div>
                    </div>
                </div>

                <div className="ay-actions">
                    <button type="button" className={playing ? 'ay-action is-on' : 'ay-action'} onClick={onListen}>
                        <span className="ay-action-icon" aria-hidden="true">
                            {playing ? (
                                <svg viewBox="0 0 20 20" focusable="false">
                                    <rect x="5" y="5" width="10" height="10" rx="1.6" fill="currentColor" />
                                </svg>
                            ) : (
                                <svg viewBox="0 0 20 20" focusable="false">
                                    <path d="M4 8h2.4L10 4.8v10.4L6.4 12H4z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                                    <path d="M12.6 7.4a3.6 3.6 0 0 1 0 5.2M14.8 5.2a6.8 6.8 0 0 1 0 9.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                </svg>
                            )}
                        </span>
                        {playing ? s.stopAyah : s.listenAyah}
                    </button>
                    <button type="button" className={marked ? 'ay-action is-on' : 'ay-action'} onClick={onToggleMark}>
                        <span className="ay-action-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" focusable="false">
                                <path
                                    d="M6 3.5h8a1 1 0 0 1 1 1v12l-5-3.2-5 3.2v-12a1 1 0 0 1 1-1Z"
                                    fill={marked ? 'currentColor' : 'none'}
                                    stroke="currentColor"
                                    strokeWidth="1.4"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </span>
                        {marked ? s.markRemove : s.markSave}
                    </button>
                    <button
                        type="button"
                        className={isLastRead ? 'ay-action is-on' : 'ay-action'}
                        onClick={() => {
                            onSetLastRead?.();
                            setAck(true);
                        }}
                    >
                        <span className="ay-action-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" focusable="false">
                                <path d="M10 5.9C8.4 4.8 6.5 4.3 4 4.3v9c2.5 0 4.4.5 6 1.6 1.6-1.1 3.5-1.6 6-1.6v-9c-2.5 0-4.4.5-6 1.6Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                                <path d="M10 5.9v9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                            </svg>
                        </span>
                        {ack ? s.holdAck : s.lastReadLabel}
                    </button>
                    <button type="button" className="ay-action" onClick={onTafsir}>
                        <span className="ay-action-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" focusable="false">
                                <path d="M4.5 4.5h11v9h-6l-3 2.5v-2.5h-2z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                            </svg>
                        </span>
                        {s.tafsirLabel}
                    </button>
                    <button
                        type="button"
                        className="ay-action"
                        onClick={() => {
                            if (!surah) return;
                            setShareOpen(true);
                        }}
                    >
                        <span className="ay-action-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" focusable="false">
                                <rect x="3.2" y="4.5" width="13.6" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
                                <circle cx="7.4" cy="8.4" r="1.4" fill="currentColor" />
                                <path d="M4.6 14.2l4-4.2 3 3 2-1.8 2.4 2.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </span>
                        {s.shareAyah}
                    </button>
                </div>
                <button type="button" className="ay-reciter" onClick={onPickReciter}>
                    <span className="ay-reciter-label">{s.reciterLabel}</span>
                    <span className="ay-reciter-name">{reciterOf(reciterId)[lang === 'ar' ? 'ar' : 'en']}</span>
                </button>
                <button type="button" className="ay-close" onClick={onClose}>
                    {s.dismiss}
                </button>
                </>
                ) : null}
            </div>
        </dialog>
        {/* Made when he asks for it: the share card draws the ayah into a picture, and none of
            that work belongs to opening the sheet. */}
        {shareOpen ? (
            <ShareAyah
                s={s}
                lang={lang}
                open
                surah={surah}
                ayah={surah ? from : null}
                onClose={() => setShareOpen(false)}
            />
        ) : null}
        </>
    );
}

type MarksProps = {
    s: Strings;
    lang: Lang;
    open: boolean;
    keys: string[];
    onClose: () => void;
    onOpenMark: (surah: number, ayah: number) => void;
    onRemove: (key: string) => void;
};

// Every saved ayah in one place, newest first, so a bookmark is reachable without hunting
// for the page it was made on.
export function MarksSheet({ s, lang, open, keys, onClose, onOpenMark, onRemove }: MarksProps) {
    const ref = useDialog(open);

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
                <p className="rc-head">{s.marksTitle}</p>
                {keys.length === 0 ? (
                    <p className="mk-empty">{s.marksEmpty}</p>
                ) : (
                    <div className="sh-list">
                        {keys.map((key) => {
                            const [surahRaw, ayahRaw] = key.split(':');
                            const surah = Number(surahRaw);
                            const ayah = Number(ayahRaw);
                            if (!surah || !ayah) return null;
                            return (
                                <div key={key} className="mk-row">
                                    <button type="button" className="mk-main" onClick={() => onOpenMark(surah, ayah)}>
                                        <span className="mk-name">{SURAHS[surah - 1].name}</span>
                                        <span className="mk-meta">
                                            {s.ayahsWord} {num(lang, ayah)}
                                            <span className="sh-dot">·</span>
                                            {s.pageWord} {num(lang, pageOfAyah(surah, ayah))}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        className="mk-remove"
                                        aria-label={s.markRemove}
                                        onClick={() => onRemove(key)}
                                    >
                                        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                                            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                                        </svg>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
                <button type="button" className="ay-close" onClick={onClose}>
                    {s.dismiss}
                </button>
            </div>
        </dialog>
    );
}
