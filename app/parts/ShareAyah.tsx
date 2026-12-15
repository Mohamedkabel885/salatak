import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SURAHS } from '../data/quran';
import { AYAHS } from '../lib/ayahs';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

type Props = {
    s: Strings;
    lang: Lang;
    open: boolean;
    surah: number | null;
    ayah: number | null;
    onClose: () => void;
};

const W = 1080;
const PAD = 88;

// Putting the words on the clipboard, in the order the platforms allow it: the async clipboard
// first, then the old selection command, and if both refuse the words are shown selected.
async function copyToClipboard(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // the frame refused it; the selection route is next
    }
    try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '0';
        area.style.left = '0';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        area.setSelectionRange(0, text.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        return ok;
    } catch {
        return false;
    }
}

// The ayah as a picture he can send: drawn on a canvas so nothing leaves the phone, and shown
// as a real image so a long press can save it even when the download is blocked in a frame.
type WrapperShare = { shareImage: (options: { base64: string; name: string; text: string }) => Promise<void> };

function wrapperShare(): WrapperShare | null {
    const api = (window as unknown as { Capacitor?: { Plugins?: { Salatak?: Partial<WrapperShare> } } })
        .Capacitor?.Plugins?.Salatak;
    return api && typeof api.shareImage === 'function' ? (api as WrapperShare) : null;
}

function nativeShareReady(): boolean {
    return wrapperShare() !== null;
}

export function ShareAyah({ s, lang, open, surah, ayah, onClose }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const [snapshot, setSnapshot] = useState<{ surah: number; ayah: number } | null>(null);
    const [src, setSrc] = useState<string>('');
    const [busy, setBusy] = useState(false);
    const [canShare, setCanShare] = useState(false);
    const [blobUrl, setBlobUrl] = useState('');
    // The head goes up on the frame of the tap; the frame, the picture and the buttons follow on
    // the next one. Filling it all in one frame kept the sheet off the screen for half a second.
    const [filled, setFilled] = useState(false);
    useLayoutEffect(() => {
        if (!open) {
            setFilled(false);
            return undefined;
        }
        const frame = window.requestAnimationFrame(() => setFilled(true));
        return () => window.cancelAnimationFrame(frame);
    }, [open]);
    const [copied, setCopied] = useState(false);
    const [showText, setShowText] = useState(false);
    const textRef = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open && !el.open) el.showModal();
        else if (!open && el.open) el.close();
    }, [open]);

    // Remember which verse was asked for: the sheet that opened this one clears its own props.
    useEffect(() => {
        if (open && surah && ayah) setSnapshot({ surah, ayah });
    }, [open, surah, ayah]);

    useEffect(() => {
        if (open) return;
        setCopied(false);
        setShowText(false);
    }, [open]);

    useEffect(() => {
        if (!open || !snapshot) return;
        let cancelled = false;
        const draw = async () => {
            setBusy(true);
            const text = AYAHS[snapshot.surah - 1][snapshot.ayah - 1] ?? '';
            const name = SURAHS[snapshot.surah - 1].name;
            const marker = ` ﴿${arabicNumber(snapshot.ayah)}﴾`;
            try {
                await document.fonts.load('56px "Amiri Quran"');
                await document.fonts.load('600 30px "Noto Naskh Arabic"');
                await document.fonts.ready;
            } catch {
                // the canvas still draws with the fallback face
            }
            const canvas = document.createElement('canvas');
            const measure = canvas.getContext('2d');
            if (!measure) {
                setBusy(false);
                return;
            }
            const bodyFont = '56px "Amiri Quran", "Uthmanic Hafs", serif';
            const inner = W - PAD * 2;
            const lines: string[] = [];
            measure.font = bodyFont;
            let line = '';
            for (const word of `${text}${marker}`.split(' ')) {
                const next = line ? `${line} ${word}` : word;
                if (measure.measureText(next).width > inner && line) {
                    lines.push(line);
                    line = word;
                } else {
                    line = next;
                }
            }
            if (line) lines.push(line);

            const lineHeight = 112;
            const top = 300;
            const height = Math.max(1200, top + lines.length * lineHeight + 240);
            const startY = Math.max(top, (height - lines.length * lineHeight) / 2 + 84);
            canvas.width = W;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                setBusy(false);
                return;
            }

            const bg = ctx.createLinearGradient(0, 0, W, height);
            bg.addColorStop(0, '#10312d');
            bg.addColorStop(1, '#0a211f');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, height);

            // a thin gold frame, then the surah name, the ayah, and the verse reference
            ctx.strokeStyle = 'rgba(216, 178, 106, 0.55)';
            ctx.lineWidth = 3;
            ctx.strokeRect(34, 34, W - 68, height - 68);

            ctx.textAlign = 'center';
            ctx.fillStyle = '#d8b26a';
            ctx.font = '600 34px "Noto Naskh Arabic", serif';
            ctx.fillText(name, W / 2, 132);

            ctx.fillStyle = '#f6efdd';
            ctx.font = bodyFont;
            ctx.textBaseline = 'alphabetic';
            lines.forEach((text2, i) => {
                ctx.fillText(text2, W / 2, startY + i * lineHeight);
            });

            const footY = height - 150;
            ctx.strokeStyle = 'rgba(216, 178, 106, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(W / 2 - 90, footY - 46);
            ctx.lineTo(W / 2 + 90, footY - 46);
            ctx.stroke();

            ctx.fillStyle = 'rgba(246, 239, 221, 0.72)';
            ctx.font = '400 28px "Noto Naskh Arabic", serif';
            ctx.fillText(`${name} · ${s.ayahsWord} ${arabicNumber(snapshot.ayah)}`, W / 2, footY);

            ctx.fillStyle = 'rgba(216, 178, 106, 0.85)';
            ctx.font = '600 26px "Noto Naskh Arabic", serif';
            ctx.fillText(lang === 'ar' ? 'صلاتك' : 'Salatak', W / 2, height - 82);

            if (!cancelled) {
                setSrc(canvas.toDataURL('image/png'));
                setBusy(false);
            }
        };
        // The sheet paints before the canvas work starts. The draw is one long synchronous stretch
        // - font measuring, line breaking, drawing, then a PNG encode - and starting it in the same
        // frame as the open kept the sheet off the screen for a second on a slow phone.
        let frame = 0;
        let timer = 0;
        frame = window.requestAnimationFrame(() => {
            timer = window.setTimeout(() => {
                if (!cancelled) void draw();
            }, 0);
        });
        return () => {
            cancelled = true;
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timer);
        };
    }, [open, snapshot, lang, s.ayahsWord]);

    const fileName = snapshot ? `ayah-${snapshot.surah}-${snapshot.ayah}.png` : 'ayah.png';

    // Whether this page can hand the picture to the phone's own share sheet. The frame refuses
    // it, so the answer decides which control is shown: share, or save by long press.
    useEffect(() => {
        let live = true;
        let made = '';
        if (!src) {
            setCanShare(false);
            setBlobUrl('');
            return undefined;
        }
        void (async () => {
            try {
                const blob = await (await fetch(src)).blob();
                const file = new File([blob], fileName, { type: 'image/png' });
                const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
                const ok = nativeShareReady() || Boolean(nav.canShare && nav.canShare({ files: [file] }));
                made = URL.createObjectURL(blob);
                if (live) {
                    setCanShare(ok);
                    setBlobUrl(made);
                }
            } catch {
                if (live) setCanShare(false);
            }
        })();
        return () => {
            live = false;
            if (made) URL.revokeObjectURL(made);
        };
    }, [src, fileName]);

    const ayahText = snapshot ? `${AYAHS[snapshot.surah - 1][snapshot.ayah - 1] ?? ''} (${arabicNumber(snapshot.ayah)})` : '';

    // When the clipboard is out of reach the same sheet shows the words, already selected, so a
    // long press gives him the phone's own copy. No second screen.
    const copyText = () => {
        void copyToClipboard(ayahText).then((ok) => {
            if (ok) {
                setCopied(true);
                setShowText(false);
                window.setTimeout(() => setCopied(false), 1400);
                return;
            }
            setShowText(true);
        });
    };

    useEffect(() => {
        if (!showText) return;
        const el = textRef.current;
        if (!el) return;
        const timer = window.setTimeout(() => {
            const selection = window.getSelection();
            if (!selection) return;
            const range = document.createRange();
            range.selectNodeContents(el);
            selection.removeAllRanges();
            selection.addRange(range);
        }, 60);
        return () => window.clearTimeout(timer);
    }, [showText]);

    // Inside the phone wrapper the share goes through Android itself: the page's own share cannot
    // hand a file to the other apps on the device, and the wrapper can. Anything else falls back to
    // the browser's share, and then to the download.
    const nativeShare = async (): Promise<boolean> => {
        const api = wrapperShare();
        if (!api || !src) return false;
        try {
            const blob = await (await fetch(src)).blob();
            const dataUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result ?? ''));
                reader.onerror = () => reject(new Error('read'));
                reader.readAsDataURL(blob);
            });
            const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
            if (!base64) return false;
            await api.shareImage({ base64, name: fileName, text: ayahText });
            return true;
        } catch {
            return false;
        }
    };

    const shareFile = async (): Promise<boolean> => {
        try {
            const blob = await (await fetch(src)).blob();
            const file = new File([blob], fileName, { type: 'image/png' });
            await navigator.share({ files: [file], title: s.shareImageTitle });
            return true;
        } catch {
            // he closed the sheet, or the phone refused it; the download and long-press routes stay
            return false;
        }
    };

    // Saving has to end with the picture somewhere he can find it. A real click on a blob URL
    // is the route that works in the frame; the share sheet is tried first when the phone
    // allows it, and a refused share falls straight through to the download.
    const saveImage = () => {
        const download = () => {
            const href = blobUrl || src;
            if (!href) return;
            const link = document.createElement('a');
            link.href = href;
            link.download = fileName;
            link.rel = 'noopener';
            document.body.appendChild(link);
            link.click();
            link.remove();
        };
        void (async () => {
            if (await nativeShare()) return;
            if (typeof navigator.share === 'function' && (await shareFile())) return;
            download();
        })();
    };

    return (
        <dialog
            ref={ref}
            className="sh-sheet share-sheet"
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
                <div className="share-head">
                    <span className="share-title">{s.shareImageTitle}</span>
                </div>
                {filled ? (
                <>
                <p className="sal-hint share-hint">{canShare ? s.shareImageHint : s.shareImageHold}</p>
                <div className="share-frame">
                    {src ? <img className="share-img" src={src} alt={s.shareImageTitle} /> : <p className="sal-hint">{s.shareImageBusy}</p>}
                </div>
                {showText ? (
                    <>
                        <p className="copy-text" dir="rtl" ref={textRef}>
                            {ayahText}
                        </p>
                        <p className="sal-hint">{s.copyManualHint}</p>
                    </>
                ) : null}
                {src ? (
                    <button type="button" className="share-save" onClick={saveImage}>
                        {canShare ? s.shareImageShare : s.shareImageSave}
                    </button>
                ) : (
                    <span className="share-save is-busy">{busy ? s.shareImageBusy : ''}</span>
                )}
                <button type="button" className="share-save is-plain" onClick={copyText}>
                    {copied ? s.copiedLabel : s.copyLabel}
                </button>
                <button type="button" className="ay-close" onClick={onClose}>
                    {s.dismiss}
                </button>
                </>
                ) : null}
            </div>
        </dialog>
    );
}
