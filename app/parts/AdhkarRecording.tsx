import React from 'react';
import { arabicNumber } from '../lib/arabic';
import { stopCollection } from '../lib/adhkarPlayer';
import { recordingOf, seekSection, toggleSection, useSectionAudio, endOfSection } from '../lib/sectionAudio';
import { formatClock } from '../lib/audioEngine';
import type { Lang, Strings } from '../lib/i18n';
import { cacheProbe, downloadFile, hasCached } from '../lib/mediaCache';
import { useStored } from '../lib/store';
import type { SectionId } from '../lib/adhkarRecordings';

type Props = {
    s: Strings;
    lang: Lang;
    section: SectionId;
};

// The whole-section recording: one card at the top of أذكار الصباح or أذكار المساء. The sound
// itself lives in sectionAudio, so the bar on every other screen can drive the same recording
// and the card being recited is the one that lights up.
export function AdhkarRecording({ s, lang, section }: Props) {
    const rec = recordingOf(section);
    const audio = useSectionAudio();
    const mine = audio.section === section;
    const playing = mine && audio.playing;
    const pos = mine ? audio.pos : 0;
    const span = endOfSection(section);
    const [shelfOk, setShelfOk] = React.useState<boolean | null>(null);
    const [saved, setSaved] = React.useState(false);
    const [down, setDown] = React.useState({ running: false, bytes: 0 });
    const stopDl = React.useRef(false);
    // the choice of source is remembered per section, for when a section carries more than one
    const [picked, setPicked] = useStored<string>(`salatak:adhkar-rec-${section}.v1`, rec.id);
    void setPicked;
    void picked;

    const clock = (value: number) => (lang === 'ar' ? arabicNumber(formatClock(value)) : formatClock(value));

    React.useEffect(() => {
        let live = true;
        void (async () => {
            const ok = await cacheProbe();
            if (!live) return;
            setShelfOk(ok);
            if (!ok) return;
            const here = await hasCached(rec.url);
            if (live) setSaved(here);
        })();
        return () => {
            live = false;
        };
    }, [rec.url]);

    const startDownload = () => {
        stopDl.current = false;
        setDown({ running: true, bytes: 0 });
        void downloadFile(
            rec.url,
            (bytes) => setDown({ running: true, bytes }),
            () => stopDl.current,
        ).then((result) => {
            setDown({ running: false, bytes: result.bytes });
            if (result.ok) setSaved(true);
        });
    };

    const seekTo = (clientX: number, track: HTMLElement) => {
        const rect = track.getBoundingClientRect();
        if (span <= 0 || rect.width <= 0) return;
        const fromStart = (rect.right - clientX) / rect.width;
        seekSection(section, Math.max(0, Math.min(1, fromStart)) * span);
    };

    const pct = span > 0 ? Math.max(0, Math.min(100, (pos / span) * 100)) : 0;
    const mb = (bytes: number) => (bytes / 1048576).toFixed(bytes >= 10485760 ? 0 : 1);

    return (
        <div className="adh-rec">
            <div className="adh-rec-row">
                <button
                    type="button"
                    className="file-button is-compact"
                    data-variant="secondary"
                    onClick={() => {
                        stopCollection();
                        toggleSection(section);
                    }}
                >
                    {playing ? s.recStop : s.recListen}
                </button>
                {shelfOk === false ? (
                    <p className="dl-line">{s.dlNeedsApp}</p>
                ) : saved ? (
                    <span className="dl-line is-done">{s.recSaved}</span>
                ) : down.running ? (
                    <>
                        <button
                            type="button"
                            className="file-button is-compact"
                            data-variant="secondary"
                            onClick={() => {
                                stopDl.current = true;
                            }}
                        >
                            {s.dlStop}
                        </button>
                        <p className="dl-line">
                            {mb(down.bytes)} / {mb(rec.bytes)} {lang === 'ar' ? 'ميجا' : 'MB'}
                        </p>
                    </>
                ) : (
                    <button type="button" className="file-button is-compact" data-variant="secondary" onClick={startDownload}>
                        {s.recDownload}
                    </button>
                )}
                <span className="adh-rec-clock">
                    <bdi dir="ltr">{clock(pos)}</bdi>
                    <span aria-hidden="true">/</span>
                    <bdi dir="ltr">{clock(span)}</bdi>
                </span>
            </div>
            <div
                className="adh-rec-rail"
                role="slider"
                tabIndex={0}
                aria-label={s.recListen}
                aria-valuemin={0}
                aria-valuemax={Math.round(span)}
                aria-valuenow={Math.round(pos)}
                onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    seekTo(event.clientX, event.currentTarget);
                }}
                onPointerMove={(event) => {
                    if (event.buttons !== 1) return;
                    seekTo(event.clientX, event.currentTarget);
                }}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowRight') {
                        event.preventDefault();
                        seekSection(section, pos - 10);
                    }
                    if (event.key === 'ArrowLeft') {
                        event.preventDefault();
                        seekSection(section, pos + 10);
                    }
                }}
            >
                <span style={{ width: `${pct}%` }} />
            </div>
            {audio.failed && mine ? <p className="sal-warn">{s.recFailed}</p> : null}
            <p className="sal-hint adh-rec-src">
                <a href={rec.item} target="_blank" rel="noreferrer">
                    {s.recSource}
                </a>
            </p>
        </div>
    );
}
