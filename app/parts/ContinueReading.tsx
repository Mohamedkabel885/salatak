import { useEffect, useRef, useState } from 'react';
import { SURAHS } from '../data/quran';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

type Props = {
    s: Strings;
    lang: Lang;
    lastRead: { s: number; a: number } | null;
    savedCount: number;
    onLastRead: () => void;
    onSaved: () => void;
    onIndex: () => void;
    className?: string;
    /** When the box is already drawn somewhere else, only the sheet is rendered. */
    hideBox?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
};

/**
 * One box that leads back in. It is the only thing on the page that is not the page: tapping it
 * opens the three places he goes next — where he stopped, what he kept, and the surahs.
 */
export function ContinueReading({
    s,
    lang,
    lastRead,
    savedCount,
    onLastRead,
    onSaved,
    onIndex,
    className,
    hideBox,
    open: openProp,
    onOpenChange,
}: Props) {
    const [localOpen, setLocalOpen] = useState(false);
    const controlled = typeof openProp === 'boolean';
    const open = controlled ? Boolean(openProp) : localOpen;
    const setOpen = (next: boolean) => {
        if (controlled) onOpenChange?.(next);
        else setLocalOpen(next);
    };
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) el.showModal();
        else if (!open && el.open) el.close();
    }, [open]);

    const position = lastRead ? `${SURAHS[lastRead.s - 1].name} ${arabicNumber(lastRead.a)}` : s.lastReadLabel;

    return (
        <>
            {hideBox ? null : (
                <button
                    type="button"
                    className={className ? `qur-jump-box ${className}` : 'qur-jump-box'}
                    onClick={() => setOpen(true)}
                >
                    <span className="qur-jump-label">{s.continueReading}</span>
                    <span className="qur-jump-pos">{position}</span>
                </button>
            )}
            <dialog
                ref={ref}
                className="sh-sheet continue-sheet"
                onCancel={(event) => {
                    event.preventDefault();
                    setOpen(false);
                }}
                onClick={(event) => {
                    if (event.target === ref.current) setOpen(false);
                }}
            >
                <div className="sh-in">
                    <div className="sh-grip" aria-hidden="true" />
                    <p className="rc-head">{s.continueReading}</p>
                    <button
                        type="button"
                        className="cont-row"
                        onClick={() => {
                            setOpen(false);
                            onLastRead();
                        }}
                    >
                        <span className="cont-name">{s.lastReadLabel}</span>
                        <span className="cont-meta">{position}</span>
                    </button>
                    <button
                        type="button"
                        className="cont-row"
                        onClick={() => {
                            setOpen(false);
                            onSaved();
                        }}
                    >
                        <span className="cont-name">{s.savedLabel}</span>
                        <span className="cont-meta">
                            {lang === 'ar' ? arabicNumber(savedCount) : String(savedCount)}
                        </span>
                    </button>
                    <button
                        type="button"
                        className="cont-row"
                        onClick={() => {
                            setOpen(false);
                            onIndex();
                        }}
                    >
                        <span className="cont-name">{s.surahList}</span>
                        <span className="cont-meta">
                            {lang === 'ar' ? arabicNumber(SURAHS.length) : String(SURAHS.length)}
                        </span>
                    </button>
                </div>
            </dialog>
        </>
    );
}
