import React, { useEffect, useRef, useState } from 'react';
import { NavLink } from '@instinct/files';
import { SURAHS } from '../data/quran';
import type { Lang, Strings } from '../lib/i18n';
import { SURAH_RECITERS, surahReciterOf } from '../lib/surahReciters';
import { matchesQuery, matchesSurah } from '../lib/search';
import { formatClock } from '../lib/audioEngine';
import { RECITER_GROUPS, ayahAudioUrl, isStreamReciter, surahFileUrl, surahsOf } from '../lib/surahReciters';
import { cacheProbe, cachedUrls, countCached, downloadAll, downloadFile, hasCached, isOffline, measureBytes, removeCached } from '../lib/mediaCache';
import { arabicNumber } from '../lib/arabic';
import { useStored } from '../lib/store';
import {
    pausePlayback,
    playRange,
    pickReciter as chooseReciter,
    pickSurah as chooseSurah,
    nextSurah,
    prevSurah,
    resume,
    seekToSurah,
    stopPlayback,
    usePlayback,
} from '../lib/playback';

function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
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
            className="sh-sheet"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className="sh-in">
                <div className="sh-grip" aria-hidden="true" />
                {children}
            </div>
        </dialog>
    );
}

type Props = {
    s: Strings;
    lang: Lang;
};

// The player screen: one progress line for the sound, the surah and the sheikh large and
// centred, and a transport row. The sound itself lives in the app shell (lib/playback), so
// this screen only reads it and asks it to move.
export function ListenSurah({ s, lang }: Props) {
    const pb = usePlayback();
    const [pickReciter, setPickReciter] = useState(false);
    const [pickSurah, setPickSurah] = useState(false);
    const [surahQuery, setSurahQuery] = useState('');
    // The surah list is two lists behind one switch: what is on the device and what is online.
    const [shelfTab, setShelfTab] = useState<'online' | 'offline'>('online');
    const [reciterQuery, setReciterQuery] = useState('');
    // The sheikhs with more than one style open in place, so the list stays one row per sheikh.
    const [openReciterGroup, setOpenReciterGroup] = useState<string | null>(null);
    // A run of up to five ayahs, played over and over a chosen number of times and then stopped.
    // It starts on the ayah he is standing on, and follows the surah when he changes it.
    const [repFrom, setRepFrom] = useState(() => Math.max(1, pb.ayah || 1));
    const [repTo, setRepTo] = useState(() => Math.max(1, pb.ayah || 1));
    const [repCount, setRepCount] = useState(1);
    const [showRep, setShowRep] = useState(false);
    // The run starts where he is standing when the screen opens, and only resets when he moves to
    // another surah: an ayah that advances on its own during playback must not move his choice.
    const repSurah = useRef(pb.surah);
    const repSpan = Math.max(1, repTo - repFrom + 1);
    useEffect(() => {
        if (repSurah.current === pb.surah) return;
        repSurah.current = pb.surah;
        setRepFrom(1);
        setRepTo(1);
    }, [pb.surah]);
    const [favReciters, setFavReciters] = useStored('fav.reciters.v1', [] as string[]);
    const favs = favReciters || [];
    const reciter = surahReciterOf(pb.reciterId);
    const meta = SURAHS[pb.surah - 1];
    const isFav = favs.indexOf(reciter.id) >= 0;
    // One line for the whole surah: where he is across the entire recitation, not inside the
    // ayah. While the surah's length is still being measured the line still moves, the total
    // stays blank instead of showing a wrong number, and the bar keeps the widest span it has
    // seen so the thumb never slides backwards when a longer estimate arrives.
    const elapsed = pb.offset + pb.pos;
    const span = pb.total > 0 ? pb.total : pb.offset + pb.length;
    const widest = useRef(1);
    const spanKey = useRef(`${pb.surah}:${pb.reciterId}`);
    const nowKey = `${pb.surah}:${pb.reciterId}`;
    if (spanKey.current !== nowKey) {
        spanKey.current = nowKey;
        widest.current = 1;
    }
    if (span > widest.current) widest.current = span;
    const barSpan = pb.total > 0 ? pb.total : widest.current;
    // Is the repeating run the thing currently sounding? It is when the player is inside the run
    // and the run is one he asked to repeat.
    const repAyahNow = Math.min(Math.max(1, pb.ayah || 1), SURAHS[pb.surah - 1]?.count ?? 1);
    const repOn = Boolean(pb.playing && pb.repeatTotal > 1 && pb.ayah >= repFrom && pb.ayah <= repTo);

    // What is on the device for this surah, and the download that puts it there. The shelf only
    // exists in the installed app, so this whole block stays out of the way in the File viewer.
    const surahKey = `${pb.surah}:${reciter.id}`;
    // إسلام صبحي arrives as one long file, streamed; there is nothing to put on a shelf.
    const streamMode = isStreamReciter(reciter.id);
    const hasSurah = (n: number) => surahsOf(reciter.id).includes(n);
    // null until the probe answers: a row that flickers from the hint to the button would read
    // as a broken control.
    const [shelfOk, setShelfOk] = useState<boolean | null>(null);
    // Which recordings are already on the device for this sheikh: the surah list shows them under
    // أوفلاين, and playing one of them reads those bytes instead of the network.
    const [onDevice, setOnDevice] = useState<Set<string>>(new Set());
    const [saved, setSaved] = useState({ cached: 0, total: 0, estimate: 0, bytes: 0, done: 0, running: false });
    const stopDl = useRef(false);
    useEffect(() => {
        let live = true;
        void (async () => {
            const ok = await cacheProbe();
            if (!live) return;
            setShelfOk(ok);
            if (!ok) return;
            if (streamMode) {
                // One file for the whole surah: the shelf either has it or it does not.
                const file = surahFileUrl(reciter, pb.surah);
                const here = await hasCached(file);
                const estimate = here ? 0 : await measureBytes(file);
                const shelf = await cachedUrls();
                if (!live) return;
                setOnDevice(shelf);
                setSaved({ cached: here ? 1 : 0, total: 1, estimate, bytes: 0, done: here ? 1 : 0, running: false });
                return;
            }
            const count = SURAHS[pb.surah - 1]?.count ?? 0;
            const urls = Array.from({ length: count }, (_, i) => ayahAudioUrl(reciter, pb.surah, i + 1));
            const cached = await countCached(urls);
            const estimate = cached < count ? (await measureBytes(urls[0])) * count : 0;
            const shelf = await cachedUrls();
            if (!live) return;
            setOnDevice(shelf);
            setSaved({ cached, total: count, estimate, bytes: 0, done: 0, running: false });
        })();
        return () => {
            live = false;
            stopDl.current = true;
        };
    }, [surahKey]);

    const startDownload = () => {
        if (streamMode) {
            const file = surahFileUrl(reciter, pb.surah);
            stopDl.current = false;
            setSaved((now) => ({ ...now, running: true, bytes: 0 }));
            void downloadFile(
                file,
                (bytes) => setSaved((now) => ({ ...now, running: true, bytes })),
                () => stopDl.current,
            ).then(async (result) => {
                const shelf = await cachedUrls();
                setOnDevice(shelf);
                setSaved((now) => ({
                    ...now,
                    running: false,
                    cached: result.ok ? 1 : 0,
                    done: result.ok ? 1 : 0,
                    bytes: result.bytes,
                }));
            });
            return;
        }
        const count = SURAHS[pb.surah - 1]?.count ?? 0;
        const urls = Array.from({ length: count }, (_, i) => ayahAudioUrl(reciter, pb.surah, i + 1));
        stopDl.current = false;
        setSaved((now) => ({ ...now, running: true, done: now.cached, bytes: 0 }));
        void downloadAll(
            urls,
            (progress) =>
                setSaved((now) => ({
                    ...now,
                    running: true,
                    done: progress.done,
                    bytes: progress.bytes,
                    cached: progress.done,
                })),
            () => stopDl.current,
        ).then((progress) => {
            setSaved((now) => ({
                ...now,
                running: false,
                cached: progress.done,
                done: progress.done,
                bytes: progress.bytes,
            }));
            void cachedUrls().then(setOnDevice);
        });
    };

    const isOnDevice = (n: number) => {
        if (streamMode) return onDevice.has(surahFileUrl(reciter, n));
        const count = SURAHS[n - 1]?.count ?? 0;
        if (!count || onDevice.size === 0) return false;
        for (let i = 1; i <= count; i += 1) {
            if (!onDevice.has(ayahAudioUrl(reciter, n, i))) return false;
        }
        return true;
    };

    // Every recording on the device, whichever sheikh he has open. The shelf is one flat list of
    // cached URLs, so the folder inside each URL says which sheikh a file belongs to; a surah
    // counts as downloaded once every one of its ayahs is there.
    const [shelfItems, setShelfItems] = useState<{ reciterId: string; surah: number }[]>([]);
    const loadShelf = async () => {
        const urls = Array.from(await cachedUrls());
        const perAyah = new Map<string, number>();
        const whole = new Set<string>();
        for (const url of urls) {
            const m = /\/data\/([^/]+)\/(\d{3})(\d{3})\.mp3$/.exec(url);
            if (m) {
                const key = `${m[1]}:${Number(m[2])}`;
                perAyah.set(key, (perAyah.get(key) ?? 0) + 1);
                continue;
            }
            const t = /^(.*\/)(\d{3})\.mp3$/.exec(url);
            if (t) whole.add(`${t[1]}|${Number(t[2])}`);
        }
        const items: { reciterId: string; surah: number }[] = [];
        for (const sheikh of SURAH_RECITERS) {
            for (const n of surahsOf(sheikh.id)) {
                const count = SURAHS[n - 1]?.count ?? 0;
                if (!count) continue;
                if (isStreamReciter(sheikh.id)) {
                    const prefix = surahFileUrl(sheikh, n).slice(0, -7);
                    if (whole.has(`${prefix}|${n}`)) items.push({ reciterId: sheikh.id, surah: n });
                } else if ((perAyah.get(`${sheikh.folder}:${n}`) ?? 0) >= count) {
                    items.push({ reciterId: sheikh.id, surah: n });
                }
            }
        }
        setShelfItems(items);
    };
    useEffect(() => {
        if (!pickSurah) return;
        void loadShelf();
    }, [pickSurah, shelfTab]);

    const deleteShelfItem = (item: { reciterId: string; surah: number }) => {
        const sheikh = surahReciterOf(item.reciterId);
        const urls = isStreamReciter(item.reciterId)
            ? [surahFileUrl(sheikh, item.surah)]
            : Array.from({ length: SURAHS[item.surah - 1]?.count ?? 0 }, (_, i) => ayahAudioUrl(sheikh, item.surah, i + 1));
        void Promise.all(urls.map((url) => removeCached(url))).then(async () => {
            await loadShelf();
            const shelf = await cachedUrls();
            setOnDevice(shelf);
            if (item.reciterId === reciter.id && item.surah === pb.surah) {
                setSaved((now) => ({ ...now, cached: 0, done: 0, bytes: 0, running: false }));
            }
        });
    };

    // Taking a surah off the device: only the local copy goes, the surah stays in the list.
    const deleteSurah = (n: number) => {
        if (streamMode) {
            void removeCached(surahFileUrl(reciter, n)).then(async () => {
                const shelf = await cachedUrls();
                setOnDevice(shelf);
                if (n === pb.surah) setSaved((now) => ({ ...now, cached: 0, done: 0, bytes: 0, running: false }));
            });
            return;
        }
        const count = SURAHS[n - 1]?.count ?? 0;
        const urls = Array.from({ length: count }, (_, i) => ayahAudioUrl(reciter, n, i + 1));
        void Promise.all(urls.map((url) => removeCached(url))).then(async () => {
            const shelf = await cachedUrls();
            setOnDevice(shelf);
            if (n === pb.surah) {
                const cached = await countCached(urls);
                setSaved((now) => ({ ...now, cached, done: cached, bytes: 0, running: false }));
            }
        });
    };

    const mb = (bytes: number) => (lang === 'ar' ? arabicNumber((bytes / (1024 * 1024)).toFixed(1)) : (bytes / (1024 * 1024)).toFixed(1));
    const ar = (n: number) => (lang === 'ar' ? arabicNumber(n) : String(n));
    const savedAll = saved.total > 0 && saved.cached >= saved.total;

    return (
        <div className="ls-wrap">
            <div className="np-head">
                <span className="np-head-kicker">{lang === 'ar' ? 'سورة' : 'Surah'}</span>
                <h2 className="np-head-name">{meta.name}</h2>
                <span className="np-orn" aria-hidden="true" />
                <span className="np-head-reciter">{reciter.name}</span>
                <p className="np-meta">
                    {lang === 'ar' ? (meta.place === 'makkah' ? s.makkah : s.madinah) : meta.en}
                    <span className="qur-dot" aria-hidden="true">·</span>
                    {lang === 'ar' ? arabicNumber(meta.count) : meta.count} {s.ayahsWord}
                </p>
            </div>

            {shelfOk === false ? (
                <div className="dl-row">
                    <button type="button" className="file-button is-compact" data-variant="secondary" disabled>
                        {s.dlSurah}
                    </button>
                    <p className="dl-line">{s.dlNeedsApp}</p>
                </div>
            ) : null}

            {shelfOk ? (
                <div className="dl-row">
                    {savedAll ? (
                        <button type="button" className="file-button is-compact dl-btn is-done" data-variant="secondary" disabled aria-label={s.dlDone}>
                            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                                <path d="M4.2 10.4 8 14.1 15.8 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    ) : saved.running ? (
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
                                {streamMode
                                    ? `${mb(saved.bytes)} / ${mb(saved.estimate)} ${lang === 'ar' ? 'ميجا' : 'MB'}`
                                    : `${s.dlSaving} ${ar(saved.done)} / ${ar(saved.total)} · ${mb(saved.bytes)} ${lang === 'ar' ? 'ميجا' : 'MB'}`}
                            </p>
                        </>
                    ) : isOffline() ? (
                        <p className="dl-line is-off">{s.dlOffline}</p>
                    ) : (
                        <>
                            <button type="button" className="file-button is-compact" data-variant="secondary" onClick={startDownload}>
                                {s.dlSurah}
                            </button>
                            <p className="dl-line">
                                {s.dlEstimate} {mb(saved.estimate)} {lang === 'ar' ? 'ميجا' : 'MB'}
                            </p>
                        </>
                    )}
                </div>
            ) : null}

            <SeekBar
                s={s}
                lang={lang}
                span={barSpan}
                elapsed={elapsed}
                total={pb.total}
                ready={pb.total > 0}
                onSeek={(seconds) => void seekToSurah(seconds)}
            />
            {pb.loading ? <p className="np-load">{s.listenLoading}</p> : null}

            <div className="np-actions">
                <button
                    type="button"
                    className={isFav ? 'np-act is-on' : 'np-act'}
                    aria-pressed={isFav}
                    aria-label={isFav ? s.favRemove : s.favAdd}
                    onClick={() =>
                        setFavReciters(isFav ? favs.filter((id) => id !== reciter.id) : favs.concat(reciter.id))
                    }
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path
                            d="M12 20.2c-1.6-1-7.2-4.6-7.2-9.4A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7.2 3.3c0 4.8-5.6 8.4-7.2 9.4Z"
                            fill={isFav ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                        />
                    </svg>
                </button>
                <button
                    type="button"
                    className="np-act"
                    aria-label={s.surahList}
                    onClick={() => {
                        // Every open starts on the online list, so a box tapped last time is
                        // never what he lands on without choosing it.
                        setShelfTab('online');
                        setPickSurah(true);
                    }}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                            <path d="M4 7h11M4 12h11M4 17h7" />
                        </g>
                        <path d="M17.4 13.4v6.2l5-3.1z" fill="currentColor" />
                    </svg>
                </button>
                <button type="button" className="np-act" aria-label={s.reciterLabel} onClick={() => setPickReciter(true)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                            <rect x="9" y="3" width="6" height="11" rx="3" />
                            <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" />
                        </g>
                    </svg>
                </button>
            </div>

            <div className="np-transport">
                <button
                    type="button"
                    className="np-tbtn"
                    onClick={() => void prevSurah()}
                    disabled={pb.surah <= 1}
                    aria-label={s.listenPrevSurah}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M18.4 6.2v11.6L9 12z" fill="currentColor" />
                        <rect x="4.6" y="6" width="2.5" height="12" rx="1.2" fill="currentColor" />
                    </svg>
                </button>
                <button
                    type="button"
                    className="np-big"
                    onClick={() => (pb.playing ? stopPlayback() : void resume())}
                    aria-label={pb.playing ? s.pauseListen : s.listenPlay}
                >
                    {pb.playing ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <rect x="7" y="5.5" width="3.6" height="13" rx="1.4" fill="currentColor" />
                            <rect x="13.4" y="5.5" width="3.6" height="13" rx="1.4" fill="currentColor" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <path d="M8.4 5.4v13.2L19.2 12z" fill="currentColor" />
                        </svg>
                    )}
                </button>
                <button
                    type="button"
                    className="np-tbtn"
                    onClick={() => void nextSurah()}
                    disabled={pb.surah >= 114}
                    aria-label={s.listenNextSurah}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M5.6 6.2v11.6L15 12z" fill="currentColor" />
                        <rect x="16.9" y="6" width="2.5" height="12" rx="1.2" fill="currentColor" />
                    </svg>
                </button>
            </div>

            <button
                type="button"
                className={showRep ? 'ay-repeat-open is-on' : 'ay-repeat-open'}
                aria-expanded={showRep}
                onClick={() => {
                    if (showRep) {
                        setShowRep(false);
                        setRepCount(1);
                        setRepFrom(repAyahNow);
                        setRepTo(repAyahNow);
                    } else {
                        setShowRep(true);
                    }
                }}
            >
                <span aria-hidden="true">↻</span>
                <span>{s.repeatLabel}</span>
                {repCount > 1 ? <bdi className="ay-repeat-open-n">{lang === 'ar' ? arabicNumber(repCount) : repCount}</bdi> : null}
            </button>

            {showRep ? (
            <div className="np-repeat">
                <div className="ay-range">
                    <div className="ay-range-side">
                        <span className="ay-range-label">{s.rangeFrom}</span>
                        <div className="ay-range-ctl">
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeFrom}
                                onClick={() => {
                                    const next = Math.max(1, repFrom - 1);
                                    setRepFrom(next);
                                    setRepTo(Math.max(repTo, next));
                                }}
                                disabled={repFrom <= 1 || repSpan >= 5}
                            >
                                −
                            </button>
                            <bdi className="ay-range-value">{lang === 'ar' ? arabicNumber(repFrom) : repFrom}</bdi>
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeFrom}
                                onClick={() => setRepFrom(repFrom + 1)}
                                disabled={repFrom >= repTo}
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
                                onClick={() => setRepTo(Math.max(repFrom, repTo - 1))}
                                disabled={repTo <= repFrom}
                            >
                                −
                            </button>
                            <bdi className="ay-range-value">{lang === 'ar' ? arabicNumber(repTo) : repTo}</bdi>
                            <button
                                type="button"
                                className="ay-range-step"
                                aria-label={s.rangeTo}
                                onClick={() => setRepTo(repTo + 1)}
                                disabled={repTo >= (SURAHS[pb.surah - 1]?.count ?? 1) || repSpan >= 5}
                            >
                                +
                            </button>
                        </div>
                    </div>
                </div>
                <div className="ay-repeat">
                    <span className="ay-range-label">{s.repeatLabel}</span>
                    <div className="ay-repeat-counts">
                        {[1, 2, 3, 5, 7, 10].map((n) => (
                            <button
                                key={n}
                                type="button"
                                className={repCount === n ? 'ay-repeat-count is-on' : 'ay-repeat-count'}
                                onClick={() => setRepCount(n)}
                            >
                                {lang === 'ar' ? arabicNumber(n) : n}
                            </button>
                        ))}
                    </div>
                    {repOn && pb.repeatTotal > 1 ? (
                        <bdi className="ay-repeat-progress">
                            {lang === 'ar' ? arabicNumber(pb.repeatDone + 1) : pb.repeatDone + 1} {s.ofWord}{' '}
                            {lang === 'ar' ? arabicNumber(pb.repeatTotal) : pb.repeatTotal}
                        </bdi>
                    ) : null}
                </div>
                <button
                    type="button"
                    className={repOn ? 'np-rep-btn is-on' : 'np-rep-btn'}
                    onClick={() => {
                        if (repOn) stopPlayback();
                        else void playRange(pb.surah, repFrom, repTo, pb.reciterId, repCount);
                    }}
                >
                    {repOn ? s.stopAyah : s.listenAyah}
                </button>
            </div>
            ) : null}

            {pb.error ? <p className="sal-hint is-warn">{s.audioFailed}</p> : null}

            <Sheet open={pickReciter} onClose={() => setPickReciter(false)}>
                <p className="rc-head">{s.reciterLabel}</p>
                <input
                    className="sh-search"
                    type="search"
                    value={reciterQuery}
                    onChange={(event) => setReciterQuery(event.target.value)}
                    placeholder={s.searchReciter}
                    aria-label={s.searchReciter}
                />
                <div className="sh-list">
                    {RECITER_GROUPS.filter(
                        (group) =>
                            matchesQuery(reciterQuery, [group.name]) ||
                            group.variants.some((variant) => matchesQuery(reciterQuery, [variant.style])),
                    ).map((group) => {
                        const current = group.variants.find((variant) => variant.id === reciter.id);
                        const open = openReciterGroup === group.key;
                        return (
                            <React.Fragment key={group.key}>
                                <div className={current ? 'sh-row is-here' : 'sh-row'}>
                                    <span className="rc-photo" aria-hidden="true">
                                        {group.photo ? (
                                            <img src={group.photo} alt="" loading="lazy" decoding="async" />
                                        ) : (
                                            <svg viewBox="0 0 24 24" focusable="false">
                                                <circle cx="12" cy="8.6" r="3.6" fill="currentColor" />
                                                <path d="M4.6 20c0-3.6 3.3-6 7.4-6s7.4 2.4 7.4 6z" fill="currentColor" />
                                            </svg>
                                        )}
                                    </span>
                                    <button
                                        type="button"
                                        className="sh-main"
                                        onClick={() => {
                                            if (group.variants.length === 1) {
                                                setPickReciter(false);
                                                void chooseReciter(group.variants[0].id);
                                                return;
                                            }
                                            setOpenReciterGroup(open ? null : group.key);
                                        }}
                                    >
                                        <span className="sh-name">{group.name}</span>
                                        <span className="sh-meta">
                                            {current ? current.style : group.variants.map((variant) => variant.style).join(' · ')}
                                            {favs.indexOf(group.variants[0].id) >= 0 ? ' ♥' : ''}
                                        </span>
                                    </button>
                                    {group.variants.length > 1 ? (
                                        <span className={open ? 'sh-chev is-open' : 'sh-chev'} aria-hidden="true">
                                            <svg viewBox="0 0 16 16" focusable="false">
                                                <path d="M4 6.5 8 10.5l4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </span>
                                    ) : null}
                                </div>
                                {open ? (
                                    <div className="rc-styles">
                                        {group.variants.map((variant) => (
                                            <button
                                                key={variant.id}
                                                type="button"
                                                className={variant.id === reciter.id ? 'rc-style is-on' : 'rc-style'}
                                                onClick={() => {
                                                    setPickReciter(false);
                                                    setOpenReciterGroup(null);
                                                    void chooseReciter(variant.id);
                                                }}
                                            >
                                                {variant.style}
                                            </button>
                                        ))}
                                    </div>
                                ) : null}
                            </React.Fragment>
                        );
                    })}
                </div>
                <button type="button" className="ay-close" onClick={() => setPickReciter(false)}>
                    {s.dismiss}
                </button>
            </Sheet>

            <Sheet open={pickSurah} onClose={() => setPickSurah(false)}>
                <p className="rc-head">{s.surahList}</p>
                <div className="sh-tabs" role="group" aria-label={s.surahList}>
                    <button
                        type="button"
                        className={shelfTab === 'online' ? 'sh-tab is-on' : 'sh-tab'}
                        aria-pressed={shelfTab === 'online'}
                        onClick={() => setShelfTab('online')}
                    >
                        {s.shelfOnline}
                    </button>
                    <button
                        type="button"
                        className={shelfTab === 'offline' ? 'sh-tab is-on' : 'sh-tab'}
                        aria-pressed={shelfTab === 'offline'}
                        onClick={() => setShelfTab('offline')}
                    >
                        {s.shelfOffline}
                    </button>
                </div>
                <input
                    className="sh-search"
                    type="search"
                    value={surahQuery}
                    onChange={(event) => setSurahQuery(event.target.value)}
                    placeholder={s.searchSurah}
                    aria-label={s.searchSurah}
                />
                <div className="sh-list">
                    {(() => {
                        const shown = SURAHS.filter((item) => hasSurah(item.n) && matchesSurah(surahQuery, item.name, item.en, item.n));
                        const here = shown.filter((item) => isOnDevice(item.n));
                        const there = shown.filter((item) => !isOnDevice(item.n));
                        const row = (item: (typeof SURAHS)[number], downloaded: boolean) => (
                            <div key={item.n} className={item.n === pb.surah ? 'sh-row is-here' : 'sh-row'}>
                                <span className="sh-badge">{arabicNumber(item.n)}</span>
                                <button
                                    type="button"
                                    className="sh-main"
                                    onClick={() => {
                                        setPickSurah(false);
                                        void chooseSurah(item.n);
                                    }}
                                >
                                    <span className="sh-name">{item.name}</span>
                                    <span className="sh-meta">
                                        {arabicNumber(item.count)} {s.ayahsWord}
                                    </span>
                                </button>
                                {downloaded ? (
                                    <button type="button" className="sh-del" aria-label={s.shelfDelete} onClick={() => deleteSurah(item.n)}>
                                        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                                            <path d="M4.6 6.2h10.8M8.2 6.2V4.6h3.6v1.6M6 6.2l.7 9.2h6.6l.7-9.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </button>
                                ) : null}
                            </div>
                        );
                        // The offline box lists every recording on the device, from every sheikh,
                        // with the sheikh under the surah name. Nothing downloaded still says so in
                        // one line instead of opening an empty list.
                        if (shelfTab === 'offline') {
                            const mine = shelfItems.filter(
                                (item) =>
                                    matchesSurah(surahQuery, SURAHS[item.surah - 1].name, SURAHS[item.surah - 1].en, item.surah) ||
                                    matchesQuery(surahQuery, [surahReciterOf(item.reciterId).name]),
                            );
                            if (mine.length === 0) return <p className="sh-empty">{s.shelfEmpty}</p>;
                            return (
                                <>
                                    {mine.map((item) => {
                                        const meta = SURAHS[item.surah - 1];
                                        const sheikh = surahReciterOf(item.reciterId);
                                        const on = item.reciterId === reciter.id && item.surah === pb.surah;
                                        return (
                                            <div key={`${item.reciterId}:${item.surah}`} className={on ? 'sh-row is-here' : 'sh-row'}>
                                                <span className="sh-badge">{arabicNumber(item.surah)}</span>
                                                <button
                                                    type="button"
                                                    className="sh-main"
                                                    onClick={() => {
                                                        setPickSurah(false);
                                                        void (async () => {
                                                            await chooseReciter(item.reciterId);
                                                            await chooseSurah(item.surah);
                                                        })();
                                                    }}
                                                >
                                                    <span className="sh-name">{meta.name}</span>
                                                    <span className="sh-meta">{sheikh.name}</span>
                                                </button>
                                                <button type="button" className="sh-del" aria-label={s.shelfDelete} onClick={() => deleteShelfItem(item)}>
                                                    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                                                        <path d="M4.6 6.2h10.8M8.2 6.2V4.6h3.6v1.6M6 6.2l.7 9.2h6.6l.7-9.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                </button>
                                            </div>
                                        );
                                    })}
                                </>
                            );
                        }
                        return <>{there.map((item) => row(item, false))}</>;
                    })()}
                </div>
                <button type="button" className="ay-close" onClick={() => setPickSurah(false)}>
                    {s.dismiss}
                </button>
            </Sheet>
        </div>
    );
}

// The small bar over the tab strip: the handle back into the player from any other screen, and
// the only place the sound is stopped. It reads the same engine, so leaving the player screen
// changes nothing about what is playing.
export function PlayBar({ s, lang }: Props) {
    const pb = usePlayback();
    const reciter = surahReciterOf(pb.reciterId);
    const meta = SURAHS[pb.surah - 1];
    if (!pb.playing && !pb.loading && pb.length === 0) return null;
    return (
        <div className="pb-bar">
            <NavLink to="/quran/listen" className="pb-open">
                <span className="pb-name">{meta.name}</span>
                <span className="pb-sub">
                    {pb.repeatTotal > 1
                        ? `${s.repeatLabel} ${lang === 'ar' ? arabicNumber(pb.repeatDone + 1) : pb.repeatDone + 1} ${s.ofWord} ${lang === 'ar' ? arabicNumber(pb.repeatTotal) : pb.repeatTotal}`
                        : reciter.name}
                </span>
            </NavLink>
            <button
                type="button"
                className={pb.playing ? 'pb-btn is-main' : 'pb-btn'}
                onClick={() => (pb.playing ? stopPlayback() : void resume())}
                aria-label={pb.playing ? s.pauseListen : s.listenPlay}
            >
                {pb.playing ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <rect x="7" y="5.5" width="3.6" height="13" rx="1.4" fill="currentColor" />
                        <rect x="13.4" y="5.5" width="3.6" height="13" rx="1.4" fill="currentColor" />
                    </svg>
                ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M8.4 5.4v13.2L19.2 12z" fill="currentColor" />
                    </svg>
                )}
            </button>
            <button type="button" className="pb-btn" onClick={stopPlayback} aria-label={s.pauseListen}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />
                </svg>
            </button>
        </div>
    );
}

type SeekProps = {
    s: Strings;
    lang: Lang;
    span: number;
    elapsed: number;
    total: number;
    ready: boolean;
    onSeek: (seconds: number) => void;
};

// The surah's own line. The start of the recitation sits at the right edge, the way the rest of
// the page reads, and the gold fill grows leftwards from it. A press anywhere on the track jumps
// there at once, dragging keeps the clock with the thumb, and the sound is moved once on release
// so it never stutters mid-drag. Until the surah's length is known the track shows a quiet
// loading shimmer and the thumb stays away, so nothing looks stuck at zero.
function SeekBar({ s, lang, span, elapsed, total, ready, onSeek }: SeekProps) {
    const track = useRef<HTMLDivElement | null>(null);
    const [scrub, setScrub] = useState<number | null>(null);
    const spanSafe = span > 0 ? span : 0;
    // Before the length is known there is no honest position to draw, and a dash in the corner
    // reads as a fault. The bar sits at zero and both labels read ٠:٠٠ until the length arrives.
    // The clock runs from the first second even before the length is known; only the share of
    // the bar waits for it.
    const shown = scrub !== null ? scrub : elapsed;
    const pct = spanSafe > 0 ? Math.max(0, Math.min(100, (shown / spanSafe) * 100)) : 0;
    const clock = (value: number) => (lang === 'ar' ? arabicNumber(formatClock(value)) : formatClock(value));
    const at = (clientX: number) => {
        const el = track.current;
        if (!el || spanSafe <= 0) return 0;
        const rect = el.getBoundingClientRect();
        const fromStart = (rect.right - clientX) / Math.max(1, rect.width);
        return Math.max(0, Math.min(1, fromStart)) * spanSafe;
    };
    const nudge = (seconds: number) => onSeek(Math.max(0, Math.min(spanSafe, seconds)));
    return (
        <div className={`np-seek${ready ? '' : ' is-loading'}${scrub !== null ? ' is-scrubbing' : ''}`}>
            <div
                ref={track}
                className="np-track"
                role="slider"
                tabIndex={ready ? 0 : -1}
                aria-label={s.listenSeek}
                aria-valuemin={0}
                aria-valuemax={Math.max(0, Math.round(spanSafe))}
                aria-valuenow={Math.round(shown)}
                aria-valuetext={`${clock(shown)} / ${clock(total)}`}
                aria-disabled={!ready}
                onPointerDown={(event) => {
                    if (!ready) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setScrub(at(event.clientX));
                }}
                onPointerMove={(event) => {
                    if (scrub === null) return;
                    setScrub(at(event.clientX));
                }}
                onPointerUp={(event) => {
                    if (scrub === null) return;
                    const target = at(event.clientX);
                    setScrub(null);
                    onSeek(target);
                }}
                onPointerCancel={() => setScrub(null)}
                onKeyDown={(event) => {
                    if (!ready) return;
                    const step = event.shiftKey ? 30 : 5;
                    if (event.key === 'ArrowRight') {
                        event.preventDefault();
                        nudge(elapsed - step);
                    }
                    if (event.key === 'ArrowLeft') {
                        event.preventDefault();
                        nudge(elapsed + step);
                    }
                }}
            >
                <span className="np-track-rail" aria-hidden="true" />
                <span className="np-track-fill" aria-hidden="true" style={{ width: `${pct}%` }} />
                <span className="np-thumb" aria-hidden="true" style={{ insetInlineStart: `${pct}%` }} />
            </div>
            <div className="np-clock">
                <bdi dir="ltr">{clock(shown)}</bdi>
                <bdi dir="ltr">{clock(total)}</bdi>
            </div>
        </div>
    );
}
