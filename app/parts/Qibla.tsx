import React, { useEffect, useRef, useState } from 'react';
import { FileButton } from '@instinct/files';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

type Props = { lang: Lang; s: Strings; bearing: number };

const TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

export function Qibla({ lang, s, bearing }: Props) {
    const [heading, setHeading] = useState<number | null>(null);
    const [state, setState] = useState<'idle' | 'on' | 'failed'>('idle');
    const timer = useRef<number | null>(null);
    const got = useRef(false);
    const listeners = useRef<[string, EventListener][]>([]);

    useEffect(() => {
        return () => {
            if (timer.current) window.clearTimeout(timer.current);
            listeners.current.forEach(([name, fn]) => window.removeEventListener(name, fn, true));
            listeners.current = [];
        };
    }, []);

    // The sensor only answers where the browser lets the page have it. The viewer runs this page
    // inside a frame, and a frame gets the motion sensors only when its parent allows them, so the
    // page asks first and says so plainly instead of pretending to start.
    const sensorAllowed = () => {
        const doc = document as unknown as { featurePolicy?: { allowsFeature?: (name: string) => boolean } };
        const fp = doc.featurePolicy;
        if (!fp || typeof fp.allowsFeature !== 'function') return true;
        try {
            return fp.allowsFeature('accelerometer') || fp.allowsFeature('gyroscope');
        } catch {
            return true;
        }
    };

    const stopListening = () => {
        const live = listeners.current;
        if (!live) return;
        live.forEach(([name, fn]) => window.removeEventListener(name, fn, true));
        listeners.current = [];
    };

    const start = async () => {
        const w = window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } };
        const Handler = w.DeviceOrientationEvent;
        if (!Handler || !sensorAllowed()) {
            setState('failed');
            return;
        }
        try {
            if (typeof Handler.requestPermission === 'function') {
                const answer = await Handler.requestPermission();
                if (answer !== 'granted') {
                    setState('failed');
                    return;
                }
            }
        } catch {
            setState('failed');
            return;
        }
        stopListening();
        got.current = false;
        // The absolute event is the one that knows north; the plain one is only a fallback for a
        // phone that never sends the absolute form, and it stops being used the moment the
        // absolute one arrives. The screen's own rotation is taken out so the needle points at
        // the same wall spot however the phone is held.
        let absoluteSeen = false;
        const read = (event: Event) => {
            const e = event as DeviceOrientationEvent & { webkitCompassHeading?: number; absolute?: boolean };
            const turn = typeof screen !== 'undefined' && screen.orientation ? screen.orientation.angle || 0 : 0;
            let next: number | null = null;
            if (typeof e.webkitCompassHeading === 'number') next = e.webkitCompassHeading;
            else if (typeof e.alpha === 'number') next = (360 - e.alpha + turn) % 360;
            if (next === null || !Number.isFinite(next)) return;
            if (e.absolute || event.type === 'deviceorientationabsolute') absoluteSeen = true;
            got.current = true;
            setHeading(next);
            setState('on');
        };
        const onRelative = (event: Event) => {
            if (absoluteSeen) return;
            read(event);
        };
        window.addEventListener('deviceorientationabsolute', read as EventListener, true);
        window.addEventListener('deviceorientation', onRelative as EventListener, true);
        listeners.current = [
            ['deviceorientationabsolute', read as EventListener],
            ['deviceorientation', onRelative as EventListener],
        ];
        timer.current = window.setTimeout(() => {
            if (got.current) return;
            stopListening();
            setState('failed');
        }, 3000);
    };

    const rot = heading ?? 0;
    const north = lang === 'ar' ? 'ش' : 'N';

    return (
        <div className="sal-qibla">
            <div className="sal-dial-wrap">
                <svg viewBox="0 0 200 200" className="sal-dial" role="img" aria-label={`${s.qiblaHeading} ${Math.round(bearing)}`}>
                    <circle cx="100" cy="100" r="92" className="sal-dial-ring" />
                    <circle cx="100" cy="100" r="74" className="sal-dial-inner" />
                    <g transform={`rotate(${-rot} 100 100)`}>
                        {TICKS.map((deg) => (
                            <line
                                key={deg}
                                x1="100"
                                y1={deg % 30 === 0 ? 10 : 13}
                                x2="100"
                                y2={deg % 30 === 0 ? 19 : 17}
                                className={deg % 90 === 0 ? 'sal-tick is-major' : 'sal-tick'}
                                transform={`rotate(${deg} 100 100)`}
                            />
                        ))}
                        <text x="100" y="34" className="sal-dial-north" textAnchor="middle">
                            {north}
                        </text>
                    </g>
                    <g transform={`rotate(${bearing - rot} 100 100)`}>
                        <line x1="100" y1="100" x2="100" y2="46" className="sal-needle" />
                        <rect x="93" y="26" width="14" height="14" rx="2" className="sal-kaaba" />
                    </g>
                    <circle cx="100" cy="100" r="6" className="sal-hub" />
                </svg>
            </div>
            <p className="sal-qibla-deg">
                <bdi dir="ltr">{lang === 'ar' ? arabicNumber(Math.round(bearing)) : Math.round(bearing)}°</bdi> {s.qiblaFromNorth}
            </p>
            <p className="sal-note">{s.qiblaNote}</p>
            {state === 'failed' ? <p className="sal-warn">{s.compassFailed}</p> : null}
            {state !== 'failed' ? (
                <div className="sal-center">
                    <FileButton compact variant="ghost" onClick={() => void start()} selected={state === 'on'}>
                        {state === 'on' ? s.compassOn : s.compassStart}
                    </FileButton>
                </div>
            ) : null}
        </div>
    );
}
