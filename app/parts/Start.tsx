import React, { useEffect, useRef } from 'react';
import type { Lang, Strings } from '../lib/i18n';

type Props = {
    s: Strings;
    lang: Lang;
    open: boolean;
    onDone: () => void;
};

// Shown once, the first time the app opens. It says plainly what keeps running when the phone
// is locked and what does not, instead of asking for permissions the viewer refuses anyway.
export function Start({ s, open, onDone }: Props) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) el.showModal();
        else if (!open && el.open) el.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            className="sh-sheet start-sheet"
            onCancel={(event) => {
                event.preventDefault();
                onDone();
            }}
        >
            <div className="sh-in">
                <div className="sh-grip" aria-hidden="true" />
                <p className="start-title">{s.startTitle}</p>
                <p className="start-line">{s.startLineOne}</p>
                <button type="button" className="ay-close" onClick={onDone}>
                    {s.startGo}
                </button>
            </div>
        </dialog>
    );
}
