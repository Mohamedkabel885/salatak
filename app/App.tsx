import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
    Callout,
    Caption,
    ChoiceRow,
    Facts,
    FileButton,
    FileCard,
    Group,
    Header,
    NavLink,
    Route,
    Routes,
    Row,
    Rows,
    useLocation,
    useNavigate,
} from '@instinct/files';
import { ContinueReading } from './parts/ContinueReading';
// The saved list prints ayahs, so it carries the 1.5 MB of page text with it. It opens on demand,
// and the home screen should not wait for it: it arrives with the chunk when he asks for it.
const MarksSheet = lazy(() => import('./parts/AyahSheet').then((mod) => ({ default: mod.MarksSheet })));
import { SurahSheet } from './parts/SurahSheet';
import { BottomTabs, TABS, TabIcon, isTabOn } from './parts/TabBar';
import { AdhkarBar } from './parts/AdhkarBar';
import { ADHKAR, AWRAD, METHODS } from './lib/data';
import { playTestTone, readDiag } from './lib/audioEngine';
import { initSelection, watchSelection } from './lib/playback';
import { METHODS_EN, STRINGS, type Lang } from './lib/i18n';
import { EGYPT } from './lib/geo-eg';
import { WORLD } from './lib/geo-world';
import { findPath, label, nearestCity, type Selection } from './lib/geo';
import { appBack, noteRoute, registerBack } from './lib/backStack';
import { holdVolumeKeys, onVolumeKey, releaseVolumeKeys } from './lib/nativeAlarms';
import { detectLocation } from './lib/locate';
import {
    PRAYER_KEYS,
    addDays,
    dayKey,
    formatCountdown,
    instantOf,
    localDateIn,
    qiblaBearing,
    scheduleFor,
    utcLabel,
    type PrayerKey,
} from './lib/prayer';
import { clockIn, dateIn, hijriIn, weekdayShort, zoneOffsetHours } from './lib/format';
import { readStored, useStored, writeStored } from './lib/store';
import { ListenSurah, PlayBar } from './parts/Listen';
import { IQAMA_CLIPS } from './lib/iqamaClips';
import { LocationPicker } from './parts/Location';
import { Qibla } from './parts/Qibla';
import { FastTracker, Tracker } from './parts/Tracker';
import { Sheet } from './parts/Sheet';
import {
    adhanFileFor,
    ADHAN_DUA_FILE,
    nativeAvailable,
    nativePowerStatus,
    openNotificationSettings,
    requestBatteryExemption,
    requestExactAlarms,
    requestNotificationPermission,
    requestOverlayPermission,
    sendAlarmSettings,
    testNativeAlert,
    setNativeModal,
    setNativeSurface,
} from './lib/nativeAlarms';
import { PRE_ADHAN_TONE_VOLUME, preAdhanToneFile, type PreAdhanTone } from './lib/preAdhanSound';
import { checkForUpdate, installUpdate, updateAvailable, type InstallProgress } from './lib/updates';
import { progressLabel } from './lib/updateLabel';
import { Wird, type WirdCell } from './parts/Wird';
import { TASBIH_TARGETS, type TasbihState } from './parts/Tasbih';
import { Counter, type CounterState } from './parts/Counter';
import { Khatma, KhatmaDetail, KhatmaSheet, todayPortion, unitLabel, type KhatmaPlan } from './parts/Khatma';
import { WirdCard, type WirdPlan } from './parts/WirdCard';
import { MUEZZINS, muezzinOf } from './lib/adhan';
import { surahReciterOf } from './lib/surahReciters';
import { Adhkar, type DhikrCell } from './parts/Adhkar';
import { PAGE_INFO, firstPageOfSurah, pageOfAyah } from './data/pageIndex';

// The reader carries the whole mushaf text (1.5 MB). It is fetched the moment the app opens the
// Quran screen instead of holding up the first paint of the home screen.
const QuranReader = lazy(() => import('./parts/Quran').then((mod) => ({ default: mod.QuranReader })));
import { SURAHS } from './data/quran';
import { Occasions } from './parts/Occasions';
import { arabicNumber } from './lib/arabic';
import { Hero } from './parts/Hero';
import { Stats } from './parts/Stats';
import { monthSummary, upcomingOccasions } from './lib/occasions';

const COUNTRIES = [EGYPT, ...WORLD];

type Counts = { date: string; v: Record<string, number> };
type Log = Record<string, string[]>;

// One block of the page: a titled card with its own surface, so the home screen reads as
// separate sections instead of one long wall.
function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className="sal-sec">
            <header className="sal-sec-head">
                <h2 className="sal-sec-title">{title}</h2>
                {action ? <span className="sal-sec-action">{action}</span> : null}
            </header>
            <div className="sal-sec-body">{children}</div>
        </section>
    );
}

// Icons for the Quran tab's cards, kept next to the page that uses them.
// Bumped with every publish so a report of "it did not change" can be matched to a build.
const APP_VERSION = 'نسخة ١٩٨';

/** Where the About row has got to with the update it is running in place. */
type AboutUpdate = {
    stage: 'checking' | 'downloading' | 'paused' | 'restarted' | 'installing' | 'allow' | 'failed' | 'done';
    pct: number | null;
    /** What has arrived and how big the file is, when the answer said. */
    bytes?: number;
    total?: number;
};

function quranCardIcon(kind: string) {
    if (kind === 'listen') {
        return (
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
                <path d="M4.5 14h2.6v5H5.6a1.1 1.1 0 0 1-1.1-1.1Z" />
                <path d="M19.5 14h-2.6v5h1.5a1.1 1.1 0 0 0 1.1-1.1Z" />
            </svg>
        );
    }
    if (kind === 'index') {
        return (
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 5.5h14M5 12h14M5 18.5h9" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 6.6C10 5.2 7.7 4.6 4.6 4.6v11c3.1 0 5.4.6 7.4 2 2-1.4 4.3-2 7.4-2v-11c-3.1 0-5.4.6-7.4 2Z" />
            <path d="M12 6.6v11" />
        </svg>
    );
}

// A bar along the bottom is only worth having if it stays out of the way while he reads.
// It leaves on the way down, and comes back on the way up or as soon as he stops.
function useTabsHidden(enabled: boolean) {
    const [hidden, setHidden] = useState(false);
    useEffect(() => {
        if (!enabled) return undefined;
        let last = window.scrollY;
        let quiet = 0;
        const onScroll = () => {
            const y = window.scrollY;
            const moved = y - last;
            if (y < 40) setHidden(false);
            else if (moved > 6) setHidden(true);
            else if (moved < -6) setHidden(false);
            last = y;
            window.clearTimeout(quiet);
            quiet = window.setTimeout(() => setHidden(false), 500);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.clearTimeout(quiet);
        };
    }, [enabled]);
    return hidden;
}

export function App() {
    const [lang, setLang] = useStored('lang.v1', 'ar' as Lang);
    // The document itself follows the chosen language: without this the page stays lang="ar"
    // dir="rtl" in English, so the title hangs on the right and the whole screen reads backwards.
    useEffect(() => {
        const root = document.documentElement;
        root.lang = lang;
        root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }, [lang]);
    const [theme, setTheme] = useStored('theme.v1', 'auto');
    const [sel, setSel] = useStored('place.v1', {
        countryId: 'مصر',
        cityId: 'القاهرة',
        areaId: 'القاهرة',
    } as Selection);
    const [methodId, setMethodId] = useStored('method.v1', 'egypt');
    const [asrId, setAsrId] = useStored('asr.v1', 'standard');
    const [chimeOn, setChimeOn] = useStored('chime.v1', false);
    const [counts, setCounts, countsSaved] = useStored('adhkar.v1', { date: '', v: {} } as Counts);
    const [log, setLog, logSaved] = useStored('salah.v1', {} as Log);
    // Fasting is tracked by day, the way the prayers are: one key per day, present when fasted.
    const [fast, setFast, fastSaved] = useStored('fast.v1', {} as Record<string, boolean>);
    const [wird, setWird, wirdSaved] = useStored('wird.v1', {} as Log);
    const [wirdPlan, setWirdPlan, wirdPlanSaved] = useStored('wird.plan.v1', {
        mode: 'pages',
        minutes: 10,
        time: '20:00',
    } as WirdPlan);
    const [wirdMin, setWirdMin] = useStored('wird.min.v1', { date: '', minutes: 0 } as { date: string; minutes: number });
    const [counter, setCounter, counterSaved] = useStored('counter.v1', {
        phrase: 'subhan',
        count: 0,
        target: 33,
        total: 0,
    } as CounterState);
    // Several khatmas can run at once, so the store holds a list and the id of the one he is on.
    // The old single plan is adopted as the first entry the moment it is seen, so nothing is lost.
    const [khatmaList, setKhatmaList, khatmaSaved] = useStored('khatma.list.v1', [] as KhatmaPlan[]);
    const [khatmaCurrent, setKhatmaCurrent] = useStored('khatma.cur.v1', '');
    const [legacyKhatma] = useStored('khatma.v1', { start: '', days: 30, done: [] } as KhatmaPlan);
    // The creation sheet is a screen of its own held in state: the hosted frame does not fire a
    // route change back to '/', so leaving it through history would strand him on the sheet.
    const [sheetOpen, setSheetOpen] = useState(false);
    const [logSheetOpen, setLogSheetOpen] = useState(false);
    // The phone wrapper's own permissions: the battery exemption that keeps a background alarm
    // alive, and notifications. Both are asked once, on the first launch inside the app.
    const [powerState, setPowerState] = useState<{
        ignoring: boolean;
        notifications: boolean;
        exact?: boolean;
        scheduled?: number;
        adhanError?: string;
    } | null>(null);
    const [powerAsked, setPowerAsked] = useStored('power.asked.v1', false);
    const [powerSheet, setPowerSheet] = useState(false);
    // In-app updates: the site publishes version.json, the phone compares it with what is
    // installed. Only inside the APK; in a browser every call here returns nothing.
    const [update, setUpdate] = useState<{ versionCode: number; versionName: string; apk: string } | null>(null);
    const [updateSheet, setUpdateSheet] = useState(false);
    const [aboutUpdate, setAboutUpdate] = useState<AboutUpdate | null>(null);
    const [updateSeen, setUpdateSeen] = useStored('update.seen.v1', {} as Record<string, string>);
    const [updateProgress, setUpdateProgress] = useState<InstallProgress | null>(null);
    const [updateChecked, setUpdateChecked] = useState(false);
    const [detailOpen, setDetailOpen] = useState(false);
    const [adhanOn, setAdhanOn, adhanSaved] = useStored('adhan.on.v1', true);
    // The adhan screen over other apps is asked for at the moment he turns the adhan on, never on
    // the first launch: that is the only moment the permission means anything to him.
    const [overlayAsked, setOverlayAsked] = useStored('overlay.asked.v1', false);
    const toggleAdhan = () => {
        const next = !adhanOn;
        setAdhanOn(next);
        if (next && powerState && powerState.overlay === false && !overlayAsked) {
            setOverlayAsked(true);
            requestOverlayPermission();
        }
    };
    const [muezzinId, setMuezzinId, muezzinSaved] = useStored('adhan.voice.v1', 'mishary');
    // The dua after the adhan is its own sound and its own switch: it plays only when a real clip
    // ships with the build, and only if he wants it.
    const [adhanDua, setAdhanDua] = useStored('adhan.dua.v1', true);
    const [adhanVol, setAdhanVol] = useStored('adhan.vol.v1', 0.8);
    const [alertMode, setAlertMode] = useStored('alert.mode.v1', 'adhan' as 'adhan' | 'tone');
    const [iqama, setIqama, iqamaSaved] = useStored('iqama.v1', { on: false, min: 5 });
    // The iqama countdown carries the same two actions as the preparation: silence it for the day
    // (which also keeps its sound from landing) or take it off the page only.
    const [mutedIqama, setMutedIqama] = useState<string | null>(null);
    const [hiddenIqama, setHiddenIqama] = useState<string | null>(null);
    // Fifteen was the old default; five is what he settled on: the iqama follows the adhan by five
    // minutes unless he moves it himself.
    const iqamaMoved = useRef(false);
    useEffect(() => {
        if (!iqamaSaved || !iqamaSaved.ready || iqamaMoved.current) return;
        iqamaMoved.current = true;
        if (iqama.min === 15) setIqama({ ...iqama, min: 5 });
    }, [iqamaSaved, iqama, setIqama]);

    // The reader's page text is one 1.5 MB chunk that no other screen needs. It is warmed once the
    // first screen is up, so opening the mushaf does not make him wait for it to be parsed.
    useEffect(() => {
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
            .requestIdleCallback;
        const load = () => {
            void import('./lib/ayahs');
        };
        const handle = idle ? idle(load, { timeout: 4000 }) : window.setTimeout(load, 2500);
        return () => {
            const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
            if (cancel) cancel(handle);
            else window.clearTimeout(handle);
        };
    }, []);

    const [offsets, setOffsets] = useStored('offset.v1', {} as Record<string, number>);
    const [adhanBlocked, setAdhanBlocked] = useState(false);
    const [adhanPlaying, setAdhanPlaying] = useState(false);
    const [remindOn, setRemindOn] = useStored('remind.on.v1', true);
    const [remindEach, setRemindEach] = useStored('remind.each.v1', {} as Record<string, { on: boolean; lead: number }>);
    // Reminders that are not one of the five prayers: adhkar, Duha, the night prayer.
    const [extraRem, setExtraRem] = useStored('extra.rem.v1', {
        morning: { on: false, time: '06:30' },
        evening: { on: false, time: '18:00' },
        duha: { on: false, time: '08:00' },
        night: { on: false, time: '21:30' },
        khatma: { on: false, time: '20:00' },
    } as Record<string, { on: boolean; time: string }>);
    // The full times open and close on the home screen itself, so the two tiles never go missing.
    const [timesOpen, setTimesOpen] = useState(false);
    const [salawat, setSalawat] = useStored('salawat.v1', { day: '', count: 0 });
    const [wirdNudge, setWirdNudge] = useState(false);
    const [reciterId, setReciterId] = useStored('reciter.v1', 'afasy');
    const [focusAyah, setFocusAyah] = useState<{ surah: number; ayah: number } | null>(null);
    // The ayah he is holding in the mushaf, and his last reading, kept on the device.
    const [holdAyah, setHoldAyah] = useState<{ surah: number; ayah: number } | null>(null);
    const [lastRead, setLastRead] = useStored<{ s: number; a: number } | null>('lastRead.v1', null);
    const adhanRef = useRef<HTMLAudioElement | null>(null);
    // The dua the reader sent, played by itself the moment the adhan ends. The adhan's own end
    // handler hands over to this one, so stopping the adhan never starts the dua.
    const duaRef = useRef<HTMLAudioElement | null>(null);
    const duaPlaying = useRef(false);

    const [catId, setCatId] = useState('sabah');
    const [soundTest, setSoundTest] = useState<'idle' | 'trying' | 'ok' | 'no'>('idle');
    const [page, setPage] = useStored('quran.page.v1', 1);
    const [quranMode, setQuranMode] = useStored('quran.mode.v1', 'page' as 'page' | 'ayah');
    const [marks, setMarks] = useStored('quran.marks.v1', [] as string[]);
    // The one box on the Quran screen opens these three: where he stopped, what he kept, and the
    // surahs. They are sheets here because the box lives outside the reader.
    const [continueSheet, setContinueSheet] = useState(false);
    const [savedSheet, setSavedSheet] = useState(false);
    const [indexSheet, setIndexSheet] = useState(false);
    const [surahReciterId, setSurahReciterId, surahReciterSaved] = useStored('surahReciter.v1', 'maher-muaiqly-r1');
    const [surahListen, setSurahListen, surahListenSaved] = useStored('surahListen.v1', 1);

    // The recitation engine lives outside this component tree so it keeps playing when he
    // leaves the player screen. It starts from the saved pick, and reports its own surah and
    // reciter back here so the saved settings follow whatever he is listening to.
    // The engine is seeded from his saved pick once the platform store has actually answered.
    // Seeding it from the default before that put الفاتحة back every time he opened the screen,
    // because the watcher then wrote that default over what he had chosen.
    const seededListen = useRef(false);
    const listenStoredReady = Boolean(surahListenSaved && surahListenSaved.loaded && surahReciterSaved && surahReciterSaved.loaded);
    React.useEffect(() => {
        if (!listenStoredReady || seededListen.current) return;
        seededListen.current = true;
        // A saved id that no longer exists resolves to a real sheikh instead of being handed to the
        // engine, which would have kept showing the first one while storing the dead id back.
        initSelection(Number(surahListen) || 1, surahReciterOf(String(surahReciterId)).id);
        watchSelection((surah, reciterId) => {
            setSurahListen(surah);
            setSurahReciterId(reciterId);
        });
    }, [listenStoredReady, surahListen, surahReciterId, setSurahListen, setSurahReciterId]);
    const [tafsir, setTafsir] = useState<string[][] | null>(null);
    const [tafsirBusy, setTafsirBusy] = useState(false);
    const [gps, setGps] = useState<{ lat: number; lng: number; name: string } | null>(null);
    const [geo, setGeo] = useState<'idle' | 'asking' | 'failed'>('idle');
    // Why the last attempt failed: a refused permission, a slow fix, or no support at all.
    const [geoReason, setGeoReason] = useState<'denied' | 'timeout' | 'unavailable' | 'unsupported' | null>(null);
    // How the place was worked out: kept on the device so the reader's own pick wins next time.
    const [auto, setAuto, autoSaved] = useStored('place.auto.v1', {
        manual: false,
        source: '' as '' | 'gps' | 'ip',
        city: '',
    });
    const [detect, setDetect] = useState<'idle' | 'checking' | 'gps' | 'ip' | 'failed'>('idle');
    const autoRan = useRef(false);
    const [now, setNow] = useState(() => Date.now());
    const [alert, setAlert] = useState<{ key: PrayerKey; at: number } | null>(null);

    const t = STRINGS[lang];
    const countsReady = Boolean(countsSaved && countsSaved.ready);
    const logReady = Boolean(logSaved && logSaved.ready);
    const wirdReady = Boolean(wirdSaved && wirdSaved.ready);
    const counterReady = Boolean(counterSaved && counterSaved.ready);
    // The after-prayer counter used to keep its own tally. It is one counter now, so whatever he
    // had counted there is carried into the total once, on the first run of this build.
    const carried = useRef(false);
    useEffect(() => {
        if (carried.current || !counterReady) return;
        carried.current = true;
        const legacy = readStored<TasbihState>('tasbih.v1');
        const already = readStored<boolean>('tasbih.merged.v1');
        if (!legacy || already) return;
        const steps = Math.min(TASBIH_TARGETS.length, Math.max(0, legacy.step));
        const done = TASBIH_TARGETS.slice(0, steps).reduce((sum, value) => sum + value, 0);
        const added = done + Math.max(0, legacy.count);
        if (added > 0) setCounter((prev) => ({ ...prev, total: prev.total + added }));
        writeStored('tasbih.merged.v1', true);
    }, [counterReady, setCounter]);
    const khatmaReady = Boolean(khatmaSaved && khatmaSaved.ready);
    // Each khatma screen starts at its top, whatever the screen before it was scrolled to.
    useEffect(() => {
        if (sheetOpen || detailOpen) window.scrollTo(0, 0);
    }, [sheetOpen, detailOpen]);
    const adhanReady = Boolean(adhanSaved && adhanSaved.ready && muezzinSaved && muezzinSaved.ready);


    const location = useLocation() as { pathname?: string };
    const navigate = useNavigate();
    const path = (location && location.pathname) || '/';

    // The bar always wins. A screen pushed over the routes (the khatma sheet, the khatma
    // screen) used to stay on top after a tab was tapped, so the tab looked dead. Any change
    // of route closes them, which is also what the back arrow does.
    const routeSeen = useRef(false);
    useEffect(() => {
        // The first screen is the bottom of the stack; every later one is a step back.
        if (routeSeen.current) noteRoute();
        routeSeen.current = true;
        setSheetOpen(false);
        setDetailOpen(false);
        setHoldAyah(null);
        setTimesOpen(false);
    }, [path]);

    // The back press closes what is open on this screen before it goes anywhere: the bar over a
    // held ayah, the times list, the khatma screens. Only when none of them is open does the
    // press become a step back to the screen before.
    useEffect(
        () =>
            registerBack(() => {
                if (holdAyah) {
                    setHoldAyah(null);
                    return true;
                }
                if (timesOpen) {
                    setTimesOpen(false);
                    return true;
                }
                if (sheetOpen) {
                    setSheetOpen(false);
                    return true;
                }
                if (detailOpen) {
                    setDetailOpen(false);
                    return true;
                }
                return false;
            }),
        [holdAyah, timesOpen, sheetOpen, detailOpen],
    );

    // Tapping the tab of the screen he is already on changes nothing, so the bar closes what is
    // open on the tap itself as well, not only when the address changes.
    const closeOverlays = () => {
        setSheetOpen(false);
        setDetailOpen(false);
        setHoldAyah(null);
        setTimesOpen(false);
    };

    const place = findPath(COUNTRIES, sel);
    const coords = gps ? { lat: gps.lat, lng: gps.lng } : { lat: place.area.lat, lng: place.area.lng };
    const tz = place.city.tz;
    const method = METHODS.find((m) => m.id === methodId) ?? METHODS[0];
    const asrFactor = asrId === 'hanafi' ? 2 : 1;

    // A saved city in another time zone gives wrong prayer times, and the stored value can be
    // stale (it once kept saying Washington on a phone in Cairo). When the phone's own zone is
    // two hours or more away, the app moves to the city that matches the phone, once per open.
    const healedFor = useRef('');
    useEffect(() => {
        const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (!deviceTz) return;
        const stamp = `${deviceTz}|${tz}`;
        if (healedFor.current === stamp) return;
        const deviceOffset = -new Date().getTimezoneOffset() / 60;
        if (Math.abs(deviceOffset - zoneOffsetHours(tz, Date.now())) < 2) return;
        healedFor.current = stamp;
        for (const country of COUNTRIES) {
            const city = country.cities.find((item) => item.tz === deviceTz);
            if (city) {
                setSel({ countryId: country.ar, cityId: city.ar, areaId: city.ar });
                return;
            }
        }
    }, [tz, setSel]);

    const today = localDateIn(tz, now);
    const nextDay = addDays(today, 1);
    const todayKey = dayKey(today);

    // الأذكار is a sitting, not a record: the moment he leaves it (another tab, another screen, or
    // closing the app, which reopens on the home screen) every dhikr count goes back to zero and he
    // starts the next sitting from the first dhikr. Nothing outside this screen reads these counts,
    // and the separate tasbih counter keeps its own total.
    useEffect(() => {
        if (path.indexOf('/adhkar') === 0) return;
        if (!countsSaved || countsSaved.ready === false) return;
        if (counts.date === todayKey && Object.keys(counts.v || {}).length === 0) return;
        setCounts({ date: todayKey, v: {} });
    }, [path, todayKey, counts, countsSaved, setCounts]);

    const weekday = new Date(Date.UTC(today.y, today.m - 1, today.d)).getUTCDay();
    const isFriday = weekday === 5;
    // On Friday the Dhuhr row is the jumu'ah prayer.
    const prayerLabel = (key: PrayerKey) => (key === 'dhuhr' && isFriday ? t.jumuah : t[key]);
    // The correction he sets per prayer moves every time the app shows, reminds and counts from,
    // so one number can never disagree with another.
    const withOffsets = (base: ReturnType<typeof scheduleFor>) => {
        const instants = { ...base.instants };
        PRAYER_KEYS.forEach((key) => {
            const minutes = offsets[key] ?? 0;
            if (minutes) instants[key] = instants[key] + minutes * 60000;
        });
        return { ...base, instants };
    };
    const schedule = useMemo(
        () => withOffsets(scheduleFor(today, coords, tz, method, asrFactor)),
        [today.y, today.m, today.d, coords.lat, coords.lng, tz, method.id, asrFactor, offsets],
    );
    const tomorrowSchedule = useMemo(
        () => withOffsets(scheduleFor(nextDay, coords, tz, method, asrFactor)),
        [nextDay.y, nextDay.m, nextDay.d, coords.lat, coords.lng, tz, method.id, asrFactor, offsets],
    );

    // The phone's alarms are set once and then have to carry the days the app is not opened. A
    // week of times is worked out here from the same numbers the page uses, so a closed app still
    // gets the reminder and the adhan tomorrow morning instead of waiting for a launch.
    const ALARM_DAYS = 7;
    // The window is handed over again every hour, so the alarm that has just gone is dropped and
    // the far end of the week stays filled without waiting for the next launch.
    const alarmHour = Math.floor(now / 3600000);
    const alarmDays = useMemo(() => {
        const base = Date.UTC(today.y, today.m - 1, today.d);
        const list: ReturnType<typeof scheduleFor>[] = [];
        for (let i = 0; i < ALARM_DAYS; i += 1) {
            const day = new Date(base + i * 86400000);
            list.push(
                withOffsets(
                    scheduleFor(
                        { y: day.getUTCFullYear(), m: day.getUTCMonth() + 1, d: day.getUTCDate() },
                        coords,
                        tz,
                        method,
                        asrFactor,
                    ),
                ),
            );
        }
        return list;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [today.y, today.m, today.d, coords.lat, coords.lng, tz, method.id, asrFactor, offsets]);

    const occasions = useMemo(
        () => upcomingOccasions(today, tz),
        [today.y, today.m, today.d, tz],
    );
    const month = useMemo(() => monthSummary(today, tz, lang), [today.y, today.m, today.d, tz, lang]);

    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, []);

    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const apply = () => {
            const dark = theme === 'dark' || (theme === 'auto' && media.matches);
            document.documentElement.dataset.theme = dark ? 'dark' : 'light';
            // The window behind the WebView takes the same paper, so a frame it has not painted
            // yet is the app's own colour and never a black flash.
            window.requestAnimationFrame(() => setNativeSurface(dark ? '#171310' : '#fbf6ea'));
        };
        apply();
        if (theme === 'auto' && typeof media.addEventListener === 'function') {
            media.addEventListener('change', apply);
            return () => media.removeEventListener('change', apply);
        }
        return undefined;
    }, [theme]);

    // Any sheet that opens takes the wrapper's gestures away with it: the native side measures
    // touches itself and would keep turning pages and opening the panel behind the sheet.
    useEffect(() => {
        let last = false;
        const read = () => {
            const open = Boolean(document.querySelector('dialog[open]'));
            // Only a change crosses to the wrapper: a call on every DOM mutation would flood it.
            if (open === last) return;
            last = open;
            setNativeModal(open);
        };
        const observer = new MutationObserver(read);
        observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
        read();
        return () => observer.disconnect();
    }, []);

    const audioRef = useRef<AudioContext | null>(null);

    const ensureAudio = () => {
        if (!audioRef.current) {
            const Ctor =
                (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
                (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (Ctor) audioRef.current = new Ctor();
        }
        return audioRef.current;
    };

    // The iqama clip for the prayer that just came in. Until he sends his own clips there is no
    // file for a prayer, and the same short chime the reminders use stands in for it.
    const iqamaRef = useRef<HTMLAudioElement | null>(null);
    const playIqama = (key: PrayerKey) => {
        const clip = IQAMA_CLIPS[key];
        const el = iqamaRef.current;
        if (clip && el) {
            el.src = clip.file;
            el.volume = Math.max(0, Math.min(1, adhanVol));
            const started = el.play();
            if (started && typeof started.catch === 'function') started.catch(() => playChime());
            return;
        }
        playChime();
    };

    // The reminder's own sound: the dua he chose. It is the sound of the one reminder; the
    // notification that comes with it is silent.
    const wavesRef = useRef<HTMLAudioElement | null>(null);
    // Which dua the reminder plays: the one he chose, and nothing else. No file takes over on its
    // own, whatever is sitting in the assets.
    const [preAdhanTone, setPreAdhanTone] = useStored('preAdhanTone.v1', 'wudu' as PreAdhanTone);
    const preAdhanSrc = preAdhanToneFile(preAdhanTone);
    const playWaves = () => {
        const el = wavesRef.current;
        if (!el) return;
        try {
            el.currentTime = 0;
            el.volume = PRE_ADHAN_TONE_VOLUME;
            const started = el.play();
            if (started && typeof started.catch === 'function') started.catch(() => undefined);
        } catch {
            // a browser that refuses the sound still shows the callout and the notification
        }
    };

    const playChime = () => {
        const ctx = audioRef.current;
        if (!ctx) return;
        [523.25, 659.25, 783.99].forEach((frequency, index) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = frequency;
            const start = ctx.currentTime + index * 0.42;
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.16, start + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 1.6);
        });
    };

    const toggleChime = () => {
        const next = !chimeOn;
        if (next) {
            const ctx = ensureAudio();
            if (!ctx) return;
            void ctx.resume();
        }
        setChimeOn(next);
    };

    const fired = useRef<Set<string>>(new Set());
    useEffect(() => {
        PRAYER_KEYS.forEach((key) => {
            const at = schedule.instants[key];
            const id = `${todayKey}-${key}`;
            if (now >= at && now < at + 120000 && !fired.current.has(id)) {
                fired.current.add(id);
                setAlert({ key, at });
                if (adhanOn) {
                    if (alertMode === 'tone') playChime();
                    else playAdhan();
                }
            }
        });
    }, [now, schedule, todayKey, adhanOn, alertMode, muezzinId, adhanReady]);

    // The one reminder before each prayer: its own sound, the callout on the page, and a quiet
    // notification with the same words. Each prayer carries its own switch and lead time; a prayer
    // he never touched follows the one-switch setting.
    const firedRemind = useRef<Set<string>>(new Set());
    useEffect(() => {
        PRAYER_KEYS.forEach((key) => {
            const cfg = remindEach[key] ?? { on: remindOn, lead: 15 };
            if (!cfg.on) return;
            const at = schedule.instants[key] - cfg.lead * 60000;
            const id = `r-${todayKey}-${key}`;
            if (now >= at && now < at + 120000 && !firedRemind.current.has(id)) {
                firedRemind.current.add(id);
                showRemindNote(key, cfg.lead);
                playWaves();
            }
        });
    }, [now, schedule, todayKey, remindOn, remindEach]);

    // Inside the APK: read what the phone allows, and on the first launch ask for the exemption
    // that keeps the adhan alive while the app is closed. In the browser none of this runs.
    useEffect(() => {
        let live = true;
        const read = async () => {
            const state = await nativePowerStatus();
            if (!live || !state) return;
            setPowerState(state);
            return state;
        };
        void read().then((state) => {
            if (!live || !state) return;
            // Notifications are asked for on their own: the battery sheet may already have been
            // dismissed, and without notifications the adhan service cannot start at all.
            if (!state.notifications && !notifyAsked.current) {
                notifyAsked.current = true;
                requestNotificationPermission();
            }
            if (!state.ignoring && !powerAsked) {
                setPowerSheet(true);
                setPowerAsked(true);
            }
        });
        const onShow = () => {
            void read();
        };
        document.addEventListener('visibilitychange', onShow);
        return () => {
            live = false;
            document.removeEventListener('visibilitychange', onShow);
        };
    }, [powerAsked, setPowerAsked]);

    // Once a day at most: ask the site whether it has a newer build, and offer it. A version he
    // said «بعدين» to is not offered again the same day.
    useEffect(() => {
        if (!updateAvailable()) return;
        let live = true;
        void checkForUpdate().then((found) => {
            if (!live || !found) return;
            setUpdate(found.info);
            const seenAt = updateSeen[String(found.info.versionCode)];
            if (seenAt !== todayKey) {
                setUpdateSheet(true);
                setUpdateSeen({ ...updateSeen, [String(found.info.versionCode)]: todayKey });
            }
        });
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [todayKey]);

    // The phone's alarms: the page hands over the settings it already has, and the phone works the
    // week out and sets it. From here the adhan, the reminder before it and the iqama arrive with
    // the app closed, and they do not need the page to be opened again.
    useEffect(() => {
        if (!nativeAvailable()) return;
        const adhan = adhanOn && alertMode !== 'tone' ? adhanFileFor(muezzinId) : '';
        sendAlarmSettings({
            lat: coords.lat,
            lng: coords.lng,
            tz,
            fajrAngle: method.fajrAngle,
            ishaAngle: method.ishaAngle ?? null,
            ishaMinutes: method.ishaMinutes ?? 90,
            asrFactor,
            offsets: offsets ?? {},
            remindEach: Object.fromEntries(
                PRAYER_KEYS.map((key) => {
                    const cfg = remindEach[key] ?? { on: remindOn, lead: 15 };
                    return [key, { on: Boolean(cfg.on), lead: Number(cfg.lead) || 0 }];
                }),
            ),
            iqamaOn: Boolean(iqama.on),
            iqamaMin: Number(iqama.min) || 0,
            adhanOn: Boolean(adhanOn && alertMode !== 'tone'),
            adhan,
            dua: adhan && adhanDua ? ADHAN_DUA_FILE : '',
            preAdhan: preAdhanSrc.replace(/^\/+/, ''),
            days: 7,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [alarmHour, coords.lat, coords.lng, tz, method.id, asrFactor, offsets, remindOn, remindEach, iqama.on, iqama.min, adhanOn, alertMode, muezzinId, adhanDua, preAdhanSrc]);

    // The wird nudge: once a day, at the time he set, while the page is open.
    const firedWird = useRef('');
    useEffect(() => {
        const parts = wirdPlan.time.split(':').map((part) => Number(part));
        const h = parts[0];
        const m = parts[1];
        if (!Number.isFinite(h) || !Number.isFinite(m)) return;
        const at = instantOf(today, h + m / 60, schedule.offsetMin);
        const id = `w-${todayKey}`;
        if (now >= at && now < at + 120000 && firedWird.current !== id) {
            firedWird.current = id;
            setWirdNudge(true);
            playChime();
        }
    }, [now, today, schedule, wirdPlan.time, todayKey]);

    // The reminders he set for adhkar, Duha and the night prayer: once a day, at his time, while the page is open.
    const firedExtra = useRef<Set<string>>(new Set());
    useEffect(() => {
        Object.keys(extraRem).forEach((id) => {
            const cfg = extraRem[id];
            if (!cfg || !cfg.on) return;
            const parts = cfg.time.split(':').map((part) => Number(part));
            if (!Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return;
            const at = instantOf(today, parts[0] + parts[1] / 60, schedule.offsetMin);
            const stamp = `x-${todayKey}-${id}`;
            if (now >= at && !firedExtra.current.has(stamp)) {
                firedExtra.current.add(stamp);
                playChime();
            }
        });
    }, [now, today, schedule, extraRem, todayKey]);

    // The iqama lands the number of minutes he set after the adhan. It is heard, not shown: a
    // short clip for that prayer, or the app's own chime until his clips arrive.
    const firedIqama = useRef<Set<string>>(new Set());
    useEffect(() => {
        if (!iqama.on || !iqama.min) return;
        PRAYER_KEYS.forEach((key) => {
            const at = schedule.instants[key] + iqama.min * 60000;
            const id = `i-${todayKey}-${key}`;
            if (mutedIqama === `${todayKey}-${key}`) return;
            if (now >= at && now < at + 120000 && !firedIqama.current.has(id)) {
                firedIqama.current.add(id);
                playIqama(key);
            }
        });
    }, [now, schedule, todayKey, iqama, mutedIqama]);

    const iqamaLeft = useMemo(() => {
        if (!iqama.on || !iqama.min) return null;
        for (const key of PRAYER_KEYS) {
            const at = schedule.instants[key];
            const end = at + iqama.min * 60000;
            const tag = `${todayKey}-${key}`;
            if (now >= at && now < end && mutedIqama !== tag && hiddenIqama !== tag) return { key, end, left: end - now };
        }
        return null;
    }, [iqama, schedule, now, todayKey, mutedIqama, hiddenIqama]);

    // The one reminder before the prayer: the callout on the page and a quiet notification, from
    // the same per-prayer switches. Silence and hide act on this notice alone.
    const [mutedPre, setMutedPre] = useState<string | null>(null);
    // Hidden takes the notice off the page without silencing it; silenced stops it for the day.
    const [hiddenPre, setHiddenPre] = useState<string | null>(null);

    const askNotify = () => {
        try {
            if (typeof Notification === 'undefined' || Notification.permission !== 'default') return;
            const asked = Notification.requestPermission();
            if (asked && typeof asked.catch === 'function') asked.catch(() => undefined);
        } catch {
            // a browser without notifications keeps the in-app callout alone
        }
    };

    // The reminder's notification: the same words as the callout, and no sound of its own.
    const showRemindNote = (key: PrayerKey, lead: number) => {
        try {
            if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
            const body = `${t.iqamaIn} ${lang === 'ar' ? arabicNumber(lead) : lead} ${t.minWord} ${t.onWord} ${prayerLabel(key)}`;
            const options: NotificationOptions = { body, silent: true, tag: `remind-${key}`, icon: '/icons/icon-192.png' };
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.ready.then((reg) => reg.showNotification(t.remindTitle, options)).catch(() => undefined);
            } else {
                new Notification(t.remindTitle, options);
            }
        } catch {
            // no notification surface here; the callout in the app is still the reminder
        }
    };

    // On the mushaf the notice carries two actions, «إخفاء» and «إسكات»; everywhere else «إسكات»
    // alone. The same shape is used by the adhan notice itself.
    const inMushaf = path === '/quran/read';

    const remindLeft = useMemo(() => {
        for (const key of PRAYER_KEYS) {
            const cfg = remindEach[key] ?? { on: remindOn, lead: 15 };
            if (!cfg.on || !cfg.lead) continue;
            const at = schedule.instants[key] - cfg.lead * 60000;
            const end = schedule.instants[key];
            const tag = `${todayKey}-${key}`;
            if (now >= at && now < end && mutedPre !== tag && hiddenPre !== tag) return { key, end, left: end - now };
        }
        return null;
    }, [remindEach, remindOn, schedule, now, todayKey, mutedPre, hiddenPre]);

    const noticeActions = (silence: () => void, hide: () => void) => (
        <div className="sal-callout-actions">
            {inMushaf ? (
                <FileButton compact variant="secondary" onClick={hide}>
                    {t.noticeHide}
                </FileButton>
            ) : null}
            <FileButton compact variant="secondary" onClick={silence}>
                {t.preAdhanMute}
            </FileButton>
        </div>
    );

    const next = useMemo(() => {
        for (const key of PRAYER_KEYS) {
            const at = schedule.instants[key];
            if (at > now) return { key, at, tomorrow: false };
        }
        return { key: 'fajr' as PrayerKey, at: tomorrowSchedule.instants.fajr, tomorrow: true };
    }, [schedule, tomorrowSchedule, now]);

    // A callout that fired for the old place or method would keep showing the wrong prayer,
    // so a change of place, method or asr clears anything pending.
    useEffect(() => {
        setAlert(null);
    }, [methodId, asrId, sel.countryId, sel.cityId, sel.areaId]);

    const maghrib = schedule.instants.maghrib;
    const fajrNext = tomorrowSchedule.instants.fajr;
    const nightSpan = fajrNext - maghrib;
    const midnightAt = maghrib + nightSpan / 2;
    const lastThirdAt = maghrib + (nightSpan * 2) / 3;

    const span = schedule.instants.isha - schedule.instants.fajr;
    const progress = Math.max(0, Math.min(100, ((now - schedule.instants.fajr) / span) * 100));

    const times = [
        { key: 'fajr', label: t.fajr, at: schedule.instants.fajr, note: '' },
        { key: 'sunrise', label: t.sunrise, at: schedule.instants.sunrise, note: '' },
        { key: 'dhuhr', label: prayerLabel('dhuhr'), at: schedule.instants.dhuhr, note: '' },
        { key: 'asr', label: t.asr, at: schedule.instants.asr, note: '' },
        { key: 'maghrib', label: t.maghrib, at: schedule.instants.maghrib, note: '' },
        { key: 'isha', label: t.isha, at: schedule.instants.isha, note: '' },
    ];

    const renderTime = (row: (typeof times)[number]) => (
        <Row
            key={row.key}
            name={row.label}
            detail={row.key === next.key && !next.tomorrow ? t.nextTag : row.note || undefined}
            value={clockIn(row.at, tz, lang)}
            valueKnown={row.key === next.key && !next.tomorrow}
        />
    );

    const doneToday = log[todayKey] ?? [];
    // The five fard prayers are what the count and the week row measure. Sunrise is ticked in the
    // same list but stays out of both.
    const fiveDone = (list: string[]) => (PRAYER_KEYS as readonly string[]).filter((key) => list.includes(key)).length;
    const doneCount = fiveDone(doneToday);
    // The tracker lives in حصيلتي. The home screen keeps one small line: today's count, opening it.
    const logLine = {
        to: '/log',
        text: `${lang === 'ar' ? arabicNumber(doneCount) : String(doneCount)} ${t.ofFiveShort}`,
    };

    const days = useMemo(() => {
        const out: { label: string; count: number; today: boolean }[] = [];
        for (let i = 6; i >= 0; i -= 1) {
            const date = addDays(today, -i);
            const key = dayKey(date);
            out.push({
                label: weekdayShort(instantOf(date, 12, schedule.offsetMin), tz, lang),
                count: fiveDone(log[key] ?? []),
                today: i === 0,
            });
        }
        return out;
    }, [log, today.y, today.m, today.d, tz, lang, schedule.offsetMin]);

    // The same seven days, counted in fasts instead of prayers, and today's switch.
    const fastedToday = Boolean(fast[todayKey]);
    const fastDays = useMemo(() => {
        const out: { label: string; count: number; today: boolean }[] = [];
        for (let i = 6; i >= 0; i -= 1) {
            const date = addDays(today, -i);
            const key = dayKey(date);
            out.push({
                label: weekdayShort(instantOf(date, 12, schedule.offsetMin), tz, lang),
                count: fast[key] ? 1 : 0,
                today: i === 0,
            });
        }
        return out;
    }, [fast, today.y, today.m, today.d, tz, lang, schedule.offsetMin]);
    const fastCount = fastDays.reduce((sum, day) => sum + day.count, 0);
    const toggleFast = () => {
        if (!fastSaved) return;
        setFast({ ...fast, [todayKey]: !fastedToday });
    };

    const category = ADHKAR.find((c) => c.id === catId) ?? ADHKAR[0];
    const todayCounts = counts.date === todayKey ? counts.v : {};
    const dhikrCells: DhikrCell[] = category.items.map((item) => ({
        id: item.id,
        name: item.name,
        text: item.text,
        target: item.target,
        count: todayCounts[item.id] ?? 0,
        fadl: item.fadl,
        source: item.source,
        audio: item.audio,
    }));
    const complete = dhikrCells.filter((item) => item.count >= item.target).length;

    // The same cells for any category, so a row can open a section of its own.
    const cellsFor = (catId: string) => {
        const cat = ADHKAR.find((c) => c.id === catId) ?? ADHKAR[0];
        const cells: DhikrCell[] = cat.items.map((item) => ({
            id: item.id,
            name: item.name,
            text: item.text,
            target: item.target,
            count: todayCounts[item.id] ?? 0,
            fadl: item.fadl,
            source: item.source,
            audio: item.audio,
        }));
        return { cat, cells, complete: cells.filter((item) => item.count >= item.target).length };
    };
    const tapDhikr = (item: DhikrCell) => {
        if (!countsReady) return;
        const current = todayCounts[item.id] ?? 0;
        if (current >= item.target) return;
        setCounts({ date: todayKey, v: { ...todayCounts, [item.id]: current + 1 } });
    };

    const loadTafsir = () => {
        if (tafsir || tafsirBusy) return;
        setTafsirBusy(true);
        import('./data/tafsir')
            .then((mod) => setTafsir(mod.TAFSIR))
            .catch(() => undefined)
            .finally(() => setTafsirBusy(false));
    };

    // The tafsir is 2.4 MB and belongs to the mushaf page alone. It is fetched in the
    // background only there, and only after the page has painted, so it never competes with
    // the page itself or with the listener, which has no tafsir at all. Tapping «تفسير»
    // fetches it straight away, so the panel is never a dead end.
    useEffect(() => {
        if (path !== '/quran/read' || tafsir || tafsirBusy) return undefined;
        // Sooner than it used to be, and on an idle slot: the first tap on «تفسير» used to wait
        // for a two and a half megabyte chunk that had not started downloading yet.
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
            .requestIdleCallback;
        let handle = 0;
        let timer = 0;
        const go = () => loadTafsir();
        // Not before the reader is on screen: an idle slot right after mount arrives while the
        // page is still painting, and a 2.4 MB parse there is felt as a stall on the first page.
        timer = window.setTimeout(() => {
            if (idle) handle = idle(go, { timeout: 2000 });
            else go();
        }, 1200);
        return () => {
            window.clearTimeout(timer);
            const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
            if (idle && cancel) cancel(handle);
        };
    }, [path, tafsir, tafsirBusy]);

    // The prayers that came in today and are not marked: asked one at a time when the app opens,
    // in the order of the day. «لسه» leaves it unmarked, so it comes back next time.
    const [missedAsk, setMissedAsk] = useState<string[]>([]);
    const missedAsked = useRef(false);
    // The question is held back while the Quran player is open, and on every settings screen: a
    // modal over a player or over the switches he is changing is the wrong moment for it. It waits
    // there and comes the moment he leaves.
    const missedHeld = useRef<string[] | null>(null);
    useEffect(() => {
        if (!logReady || missedAsked.current) return;
        const marked = log[todayKey] ?? [];
        const passed = PRAYER_KEYS.filter((key) => now >= schedule.instants[key] && !marked.includes(key));
        if (!passed.length) {
            missedAsked.current = true;
            return;
        }
        if (path === '/quran/listen' || path.startsWith('/settings')) {
            missedHeld.current = passed;
            return;
        }
        missedAsked.current = true;
        missedHeld.current = null;
        setMissedAsk(passed);
    }, [logReady, log, todayKey, now, schedule, path]);

    const answerMissed = (prayed: boolean) => {
        const key = missedAsk[0];
        setMissedAsk((current) => current.slice(1));
        if (!prayed || !key) return;
        const marked = log[todayKey] ?? [];
        if (!marked.includes(key)) setLog({ ...log, [todayKey]: [...marked, key] });
    };

    const togglePrayer = (key: string) => {
        if (!logReady) return;
        const current = log[todayKey] ?? [];
        const updated = current.includes(key) ? current.filter((x) => x !== key) : [...current, key];
        setLog({ ...log, [todayKey]: updated });
    };

    // Work the place out on open, once: geolocation if the viewer allows it, then an IP lookup.
    // A place the reader picked themselves is never overridden.
    const autoReady = Boolean(autoSaved && autoSaved.ready);
    useEffect(() => {
        if (!autoReady || autoRan.current) return;
        autoRan.current = true;
        if (auto.manual) return;
        let alive = true;
        setDetect('checking');
        detectLocation()
            .then((hit) => {
                if (!alive) return;
                if (!hit) {
                    setDetect('failed');
                    return;
                }
                const near = nearestCity(COUNTRIES, hit.lat, hit.lng);
                setSel({ countryId: near.country.ar, cityId: near.city.ar, areaId: near.city.ar });
                if (hit.source === 'gps') {
                    setGps({ lat: hit.lat, lng: hit.lng, name: lang === 'ar' ? 'موقعي الحالي' : 'My location' });
                } else {
                    setGps(null);
                }
                setDetect(hit.source);
                setAuto({ manual: false, source: hit.source, city: near.city.ar });
            })
            .catch(() => {
                if (alive) setDetect('failed');
            });
        return () => {
            alive = false;
        };
    }, [autoReady]);

    const toggleWird = (id: string) => {
        if (!wirdReady) return;
        const current = wird[todayKey] ?? [];
        const updated = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
        setWird({ ...wird, [todayKey]: updated });
    };

    // The free counter: every tap bumps the count and the running total, a short buzz on each
    // tap where the phone supports it, and a longer pattern the moment the target is reached.
    const tapCounter = () => {
        const buzz = (pattern: number | number[]) => {
            try {
                navigator.vibrate?.(pattern);
            } catch {
                // a phone that refuses the buzz still counts
            }
        };
        const next = counter.count + 1;
        if (next === counter.target) buzz([40, 60, 40]);
        else buzz(10);
        setCounter({ ...counter, count: next, total: counter.total + 1 });
    };

    const khatmas = useMemo(() => {
        const list = Array.isArray(khatmaList) ? khatmaList : [];
        if (list.length) return list;
        if (legacyKhatma && legacyKhatma.start) return [{ ...legacyKhatma, id: 'k-legacy' }];
        return [];
    }, [khatmaList, legacyKhatma]);
    const khatma = useMemo(() => {
        const found = khatmas.find((item) => item.id && item.id === khatmaCurrent);
        return found ?? khatmas[0] ?? ({ start: '', days: 30, done: [] } as KhatmaPlan);
    }, [khatmas, khatmaCurrent]);
    const setKhatma = (next: KhatmaPlan) => {
        const id = next.id ?? khatma.id ?? 'k-1';
        const stamped = { ...next, id, remind: next.remind ?? khatma.remind };
        const rest = khatmas.filter((item) => (item.id ?? 'k-1') !== id);
        setKhatmaList([...rest, stamped]);
        setKhatmaCurrent(id);
    };
    // Each khatma keeps its own reminder time; switching to one puts its reminder back in force.
    const selectKhatma = (id: string) => {
        setKhatmaCurrent(id);
        const found = khatmas.find((item) => item.id === id);
        if (found?.remind) setExtraRem({ ...extraRem, khatma: found.remind });
    };

    // Creating a khatma writes the plan the sheet built and, in the same move, the reminder
    // that belongs to it, so the two can never disagree.
    const openKhatmaSheet = () => {
        setSheetOpen(true);
        window.scrollTo(0, 0);
    };
    const openKhatmaDetail = () => {
        setDetailOpen(true);
        window.scrollTo(0, 0);
    };
    const closeKhatmaDetail = () => {
        setDetailOpen(false);
        window.scrollTo(0, 0);
    };
    const createKhatma = (plan: KhatmaPlan, remind: { on: boolean; time: string }) => {
        if (!khatmaReady) return;
        const id = `k-${Date.now().toString(36)}`;
        setKhatmaList([...khatmas, { ...plan, id, remind }]);
        setKhatmaCurrent(id);
        setExtraRem({ ...extraRem, khatma: remind });
        setSheetOpen(false);
        openKhatmaDetail();
    };

    // Today's wird reads the khatma plan that already exists, and counts its own minutes for
    // the minute target, so there is never a second plan to keep in step.
    const hijriBits = hijriIn(now, tz, lang).split(' ');
    const khatmaDefaultName = `${t.khatmaDefault} - ${
        lang === 'ar' ? arabicNumber(Number(hijriBits[0]) || 1) : hijriBits[0] ?? ''
    } ${hijriBits[1] ?? ''}`.trim();
    const khatmaToday = khatma.start ? todayPortion(khatma, todayKey) : null;
    const wirdPortion = khatmaToday
        ? {
              text: unitLabel(t, lang, khatma.unit ?? 'page', khatmaToday.first, khatmaToday.last),
              done: khatmaToday.done,
          }
        : null;
    const wirdMinutesToday = wirdMin.date === todayKey ? wirdMin.minutes : 0;
    const addWirdMinutes = () => setWirdMin({ date: todayKey, minutes: wirdMinutesToday + 5 });

    // His place in the khatma is one ayah, written into the plan he is on so each khatma keeps
    // its own place.
    const setKhatmaPos = (surah: number, ayah: number) => {
        if (!khatmaReady) return;
        setKhatma({ ...khatma, pos: { s: surah, a: ayah } });
    };

    const tickKhatma = () => {
        if (!khatmaReady) return;
        const done = khatma.done.includes(todayKey) ? khatma.done.filter((day) => day !== todayKey) : [...khatma.done, todayKey];
        setKhatma({ ...khatma, done });
    };

    // A page cannot start audio before the reader has touched it: play() is tried first and,
    // when the browser refuses, the callout offers the tap instead of pretending it played.
    const playAdhan = () => {
        const el = adhanRef.current;
        if (!el) {
            setAdhanBlocked(true);
            return;
        }
        el.volume = Math.max(0, Math.min(1, adhanVol));
        try {
            el.currentTime = 0;
        } catch {
            // a stream that is not seekable yet
        }
        // While the sound is playing the volume keys belong to it: either one stops it, the same
        // as the adhan the alarm plays with the app closed.
        holdVolumeKeys();
        const started = el.play();
        if (started && typeof started.catch === 'function') {
            started.then(() => setAdhanBlocked(false)).catch(() => setAdhanBlocked(true));
        }
    };

    useEffect(() => {
        setAdhanPlaying(false);
    }, [muezzinId]);

    useEffect(() => {
        const el = adhanRef.current;
        if (el) el.volume = Math.max(0, Math.min(1, adhanVol));
    }, [adhanVol, muezzinId]);

    const playDuaAfterAdhan = () => {
        const el = duaRef.current;
        if (!el) {
            duaPlaying.current = false;
            setAdhanPlaying(false);
            releaseVolumeKeys();
            return;
        }
        el.volume = Math.max(0, Math.min(1, adhanVol));
        try {
            el.currentTime = 0;
        } catch {
            // a stream that is not seekable yet
        }
        duaPlaying.current = true;
        const started = el.play();
        if (started && typeof started.catch === 'function') {
            started.catch(() => {
                duaPlaying.current = false;
                setAdhanPlaying(false);
                releaseVolumeKeys();
            });
        }
    };

    const stopAdhan = () => {
        duaPlaying.current = false;
        const el = adhanRef.current;
        if (el) el.pause();
        const dua = duaRef.current;
        if (dua) dua.pause();
        setAdhanPlaying(false);
        releaseVolumeKeys();
    };

    // A volume key press while the page is playing the adhan stops it, the same as the alarm does.
    useEffect(
        () =>
            onVolumeKey(() => {
                duaPlaying.current = false;
                const el = adhanRef.current;
                if (el) el.pause();
                const dua = duaRef.current;
                if (dua) dua.pause();
                setAdhanPlaying(false);
                releaseVolumeKeys();
            }),
        [],
    );

    const askLocation = () => {
        if (!navigator.geolocation) {
            setGeo('failed');
            setGeoReason('unsupported');
            return;
        }
        setGeo('asking');
        setGeoReason(null);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const near = nearestCity(COUNTRIES, lat, lng);
                setSel({ countryId: near.country.ar, cityId: near.city.ar, areaId: near.city.ar });
                setGps({ lat, lng, name: lang === 'ar' ? 'موقعي الحالي' : 'My location' });
                setDetect('gps');
                setAuto({ manual: true, source: 'gps', city: near.city.ar });
                setGeo('idle');
                setGeoReason(null);
            },
            (error) => {
                // Say why, and keep a way to try again. A refused permission is not the same as a
                // slow fix, and the reader is told which one he is looking at.
                const code = error && typeof error.code === 'number' ? error.code : 0;
                setGeo('failed');
                setGeoReason(code === 1 ? 'denied' : code === 3 ? 'timeout' : 'unavailable');
            },
            { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 },
        );
    };

    const themeOrder = ['auto', 'light', 'dark'];
    const themeLabel = theme === 'dark' ? t.themeDark : theme === 'light' ? t.themeLight : t.themeAuto;
    const bearing = qiblaBearing(coords);
    const heroFoot =
        place.area[lang] === place.city[lang] ? place.city[lang] : `${place.area[lang]} · ${place.city[lang]}`;

    const titles: Record<string, string> = {
        '/': t.appTitle,
        '/times': t.homeTimes,
        '/quran': t.quranSectionHeading,
        '/quran/read': t.quranHeading,
        '/quran/listen': t.listenTitle,
        '/adhkar': t.adhkarHeading,
        '/qibla': t.qiblaHeading,
        '/log': t.logHeading,
        '/settings': t.settingsHeading,
        '/settings/lang': t.setLangRow,
        '/settings/place': t.setPlaceRow,
        '/settings/theme': t.setThemeRow,
        '/settings/adhan': t.setAdhanRow,
        '/settings/friday': t.setFridayRow,
        '/settings/track': t.setTrackRow,
        '/settings/night': t.setNightRow,
        '/settings/adhkar': t.setAdhkarRow,
        '/settings/about': t.setAboutRow,
        '/stats': t.statsPageTitle,
    };
    // A section page carries its own name in the header, so the row he tapped is named on the page.
    const adhkarTitle = (() => {
        if (!path.startsWith('/adhkar/')) return '';
        const id = path.slice('/adhkar/'.length);
        if (id === 'tasbih') return t.counterTitle;
        return t.cats[id] ?? '';
    })();
    const title = titles[path] ?? (adhkarTitle || t.appTitle);

    // Inside the File's viewer the page is drawn in a frame as tall as the page itself, so a bar
    // fixed to the bottom would sit at the end of the page instead of on the screen. The bar is
    // for the app running on its own (installed or hosted); in the viewer the top bar stays.
    const canPin = useMemo(() => typeof window !== 'undefined' && window.self === window.top, []);
    const tabsHidden = useTabsHidden(canPin);

    const methodLine = lang === 'ar' ? method.label ?? method.id : METHODS_EN[method.id] ?? method.id;
    // dateIn already carries the weekday, so it is not repeated here, and the two dates are
    // joined with a comma rather than the app's dot: at this size a dot straight after the Hijri
    // day reads as a zero («٣ · رجب» reads «٣٠ رجب»).
    // In English the two dates keep Latin order and a plain separator: an Arabic comma between
    // them reads as part of the date, and the Hijri part must not come first.
    const dateLine =
        lang === 'ar'
            ? `${dateIn(now, tz, lang)}، ${hijriIn(now, tz, lang)}`
            : `${dateIn(now, tz, lang)} · ${hijriIn(now, tz, lang)}`;

    // A new screen starts at its top, the way an app does, instead of inheriting the last
    // screen's scroll position.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [path]);

    const hero = (
        <Hero
            s={t}
            lang={lang}
            tz={tz}
            now={now}
            next={next}
            times={times}
            progress={progress}
            placeLine={heroFoot}
            dateLine={dateLine}
            methodLine={methodLine}
            doneKeys={doneToday}
            more={{ to: '/times', label: t.allTimes }}
        />
    );

    // On the home screen the same button opens and closes the full times in place, so the two
    // tiles it used to hide are never out of reach.
    const homeHero = (
        <Hero
            s={t}
            lang={lang}
            tz={tz}
            now={now}
            next={next}
            times={times}
            progress={progress}
            placeLine={heroFoot}
            dateLine={dateLine}
            methodLine={methodLine}
            doneKeys={doneToday}
            logLine={logLine}
            more={{ to: '/times', label: t.allTimes, open: timesOpen, onToggle: () => setTimesOpen(!timesOpen) }}
        />
    );

    // One list of the full times, used by the times screen and by the home toggle.
    // The list keeps the same 20px the screen title and the cards' text keep, so every time sits
    // fully inside the screen instead of running into the edge.
    const timesBlock = (
        <div className="sal-times-wrap">
        <Group label={t.timesHeading} heading>
            <div className="sal-times-grid">
                <Rows>{times.slice(0, 3).map(renderTime)}</Rows>
                <Rows>{times.slice(3).map(renderTime)}</Rows>
            </div>
            <Facts
                items={[
                    { label: t.midnight, value: clockIn(midnightAt, tz, lang) },
                    { label: t.lastThird, value: clockIn(lastThirdAt, tz, lang) },
                ]}
            />
            <Caption>
                {t.timesIn} {place.city[lang]} · {utcLabel(schedule.offsetMin)}
            </Caption>
        </Group>
        </div>
    );

    const timesPage = (
        <>
            {hero}
            {timesBlock}
        </>
    );

    const icon = (children: React.ReactNode) => (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {children}
        </svg>
    );

    const tiles = [
        {
            to: '/quran',
            label: t.homeQuran,
            note: t.homeQuranNote,
            icon: icon(
                <>
                    <path d="M12 6.6C10 5.2 7.7 4.6 4.6 4.6v11c3.1 0 5.4.6 7.4 2 2-1.4 4.3-2 7.4-2v-11c-3.1 0-5.4.6-7.4 2Z" />
                    <path d="M12 6.6v11" />
                </>,
            ),
        },
        {
            to: '/times',
            label: t.homeTimes,
            note: t.homeTimesNote,
            icon: icon(
                <>
                    <circle cx="12" cy="12" r="8.2" />
                    <path d="M12 7.6V12l3 1.9" />
                </>,
            ),
        },
        {
            to: '/adhkar',
            label: t.homeAdhkar,
            note: t.homeAdhkarNote,
            icon: icon(
                <>
                    <circle cx="12" cy="5" r="1.9" />
                    <circle cx="17.6" cy="9" r="1.9" />
                    <circle cx="17.6" cy="15" r="1.9" />
                    <circle cx="12" cy="19" r="1.9" />
                    <circle cx="6.4" cy="15" r="1.9" />
                    <circle cx="6.4" cy="9" r="1.9" />
                </>,
            ),
        },
        {
            to: '/qibla',
            label: t.homeQibla,
            note: t.homeQiblaNote,
            icon: icon(
                <>
                    <circle cx="12" cy="12" r="8.2" />
                    <path d="m14.9 9.1-1.6 4.2-4.2 1.6 1.6-4.2z" />
                </>,
            ),
        },
        {
            to: '/log',
            label: t.homeLog,
            note: t.homeLogNote,
            icon: icon(
                <>
                    <rect x="4" y="4" width="16" height="16" rx="4.4" />
                    <path d="m8.4 12.2 2.6 2.6 4.6-5" />
                </>,
            ),
        },
        {
            to: '/stats',
            label: t.homeStats,
            note: t.homeStatsNote,
            icon: icon(
                <>
                    <path d="M4.5 19.5V13M9.8 19.5V8.6M15.1 19.5v-8M20.4 19.5V5.2" />
                </>,
            ),
        },
        {
            to: '/settings',
            label: t.homeSettings,
            note: t.homeSettingsNote,
            icon: icon(
                <>
                    <path d="M4 7.5h16M4 16.5h16" />
                    <circle cx="9.5" cy="7.5" r="2.1" />
                    <circle cx="14.5" cy="16.5" r="2.1" />
                </>,
            ),
        },
    ];

    const placeHint =
        detect === 'ip' ? (
            <p className="sal-hint" data-loc="ip">
                {t.autoIp}: <bdi>{label(place.city, lang)}</bdi>.
            </p>
        ) : detect === 'gps' ? (
            <p className="sal-hint" data-loc="gps">
                {t.autoGps}.
            </p>
        ) : detect === 'failed' ? (
            <p className="sal-hint" data-loc="failed">
                {t.autoFailed}
            </p>
        ) : null;

    // The tracker is not repeated on the home screen: it lives in حصيلتي, and one small line
    // beside the current prayer carries today's count and opens it.
    // «أوراد وتسبيح» sits in the same row as the qibla card, the same card in the same design,
    // and opens the list it opens from the adhkar screen. Its line counts today's wird the way
    // the صلاتي line counts the prayers.
    const homeTiles = [
        ...tiles
            .filter((tile) => tile.to === '/qibla')
            .map((tile) => {
                const deg = lang === 'ar' ? arabicNumber(Math.round(bearing)) : String(Math.round(bearing));
                return { ...tile, note: `${t.homeQiblaNote} ${deg}°` };
            }),
        {
            to: '/adhkar/wird',
            label: t.homeWird,
            note: `${arabicNumber((wird[todayKey] ?? []).length)} ${t.ofWord} ${arabicNumber(AWRAD.length)}`,
            icon: icon(
                <>
                    <circle cx="12" cy="5" r="1.9" />
                    <circle cx="17.6" cy="9" r="1.9" />
                    <circle cx="17.6" cy="15" r="1.9" />
                    <circle cx="12" cy="19" r="1.9" />
                    <circle cx="6.4" cy="15" r="1.9" />
                    <circle cx="6.4" cy="9" r="1.9" />
                </>,
            ),
        },
    ];

    // A saved city that sits in another time zone is the one way the times can be silently
    // wrong: it happened once, so the home screen now says so out loud instead of trusting it.
    const zoneGap = Math.abs(-new Date(now).getTimezoneOffset() / 60 - zoneOffsetHours(tz, now));
    const placeMismatch =
        zoneGap >= 2 ? (
            <Callout title={t.placeMismatchTitle} tone="note">
                <p className="sal-callout-line">
                    {t.placeMismatchBody} <bdi>{label(place.city, lang)}</bdi>. {t.placeMismatchHint}
                </p>
            </Callout>
        ) : null;

    const khatmaEntry = (
        <div className="set-list">
            <button
                type="button"
                className="set-row is-button"
                onClick={khatma.start ? openKhatmaDetail : openKhatmaSheet}
            >
                <span className="set-row-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4.5 5.5c2.6-.9 5.2-.9 7.5.6 2.3-1.5 4.9-1.5 7.5-.6v12c-2.6-.9-5.2-.9-7.5.6-2.3-1.5-4.9-1.5-7.5-.6z" />
                        <path d="M12 6.1v12" />
                    </svg>
                </span>
                <span className="set-row-label">{t.myKhatma}</span>
                <span className="set-row-note">
                    {khatma.start && khatmaToday
                        ? unitLabel(t, lang, khatma.unit ?? 'page', khatmaToday.first, khatmaToday.last)
                        : t.khatmaCreate}
                </span>
                <span className="set-row-chev" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 6l-6 6 6 6" />
                    </svg>
                </span>
            </button>
        </div>
    );

    const homePage = (
        <>
            {homeHero}
            <Sheet open={updateSheet} onClose={() => setUpdateSheet(false)}>
                <p className="rc-head">{t.updateTitle}</p>
                <p className="sal-hint">
                    {t.updateLine} <bdi dir="ltr">{update?.versionName ?? ''}</bdi>
                </p>
                <p className="sal-hint">{t.updatePermission}</p>
                {updateProgress ? (
                    <p className="sal-hint">
                        <bdi dir="ltr">
                            {(() => {
                                const shown = progressLabel(updateProgress);
                                return `${lang === 'ar' ? arabicNumber(shown.pct) : shown.pct}%`;
                            })()}
                        </bdi>
                    </p>
                ) : null}
                <div className="sal-callout-actions">
                    <FileButton
                        compact
                        variant="primary"
                        onClick={() => {
                            if (!update) return;
                            setUpdateProgress({ stage: 'downloading', fraction: null, bytes: 0, total: 0 });
                            installUpdate(update.apk, setUpdateProgress, undefined, update.size);
                        }}
                    >
                        {t.updateNow}
                    </FileButton>
                    <FileButton compact variant="secondary" onClick={() => setUpdateSheet(false)}>
                        {t.updateLater}
                    </FileButton>
                </div>
            </Sheet>
            <Sheet open={powerSheet} onClose={() => setPowerSheet(false)}>
                <p className="rc-head">{t.powerTitle}</p>
                <p className="sal-hint">{t.powerBody}</p>
                <div className="sal-callout-actions">
                    <FileButton
                        compact
                        variant="primary"
                        onClick={() => {
                            requestBatteryExemption();
                            setPowerSheet(false);
                        }}
                    >
                        {t.powerOpen}
                    </FileButton>
                    <FileButton compact variant="secondary" onClick={() => setPowerSheet(false)}>
                        {t.powerLater}
                    </FileButton>
                </div>
            </Sheet>
            {placeMismatch}
            {placeHint}
            {timesOpen ? (
                timesBlock
            ) : (
                <div className="sal-tiles">
                    {homeTiles.map((tile) => (
                        <NavLink key={tile.to} to={tile.to} className="sal-tile">
                            <span className="sal-tile-icon">{tile.icon}</span>
                            <span className="sal-tile-text">
                                <span className="sal-tile-label">{tile.label}</span>
                                <span className="sal-tile-note">{tile.note}</span>
                            </span>
                        </NavLink>
                    ))}
                </div>
            )}
            <Section title={t.occHeading}>
                <Occasions s={t} lang={lang} items={occasions} month={month} />
            </Section>
        </>
    );

    // One way into the reader and one into listening. «كمّل قراءتك» carries the page he stopped
    // at, so it is the same card that starts him at the beginning when nothing is saved yet.
    const savedPage = Math.min(604, Math.max(1, Number(page) || 1));
    const savedSurah = SURAHS[Math.max(0, (PAGE_INFO[Math.min(603, savedPage - 1)]?.surah ?? 1) - 1)];
    const startedReading = savedPage > 1;
    const quranPage = (
        <>
            <Section title={t.quranHeading}>
                <div className="sal-tiles">
                    {[
                        {
                            to: '/quran/read',
                            label: t.continueReading,
                            note: startedReading
                                ? `${savedSurah.name} · ${t.pageWord} ${arabicNumber(savedPage)}`
                                : t.quranStartNote,
                            kind: 'read',
                        },
                        { to: '/quran/listen', label: t.quranListenCard, note: t.quranListenCardNote, kind: 'listen' },
                    ].map((card) =>
                        card.kind === 'read' ? (
                            <button
                                key={card.kind}
                                type="button"
                                className="sal-tile"
                                onClick={() => setContinueSheet(true)}
                            >
                                <span className="sal-tile-icon">{quranCardIcon(card.kind)}</span>
                                <span className="sal-tile-text">
                                    <span className="sal-tile-label">{card.label}</span>
                                    <span className="sal-tile-note">{card.note}</span>
                                </span>
                            </button>
                        ) : (
                            <NavLink key={card.kind} to={card.to} className="sal-tile">
                                <span className="sal-tile-icon">{quranCardIcon(card.kind)}</span>
                                <span className="sal-tile-text">
                                    <span className="sal-tile-label">{card.label}</span>
                                    <span className="sal-tile-note">{card.note}</span>
                                </span>
                            </NavLink>
                        ),
                    )}
                </div>
            </Section>

            <ContinueReading
                hideBox
                open={continueSheet}
                onOpenChange={setContinueSheet}
                s={t}
                lang={lang}
                lastRead={lastRead}
                savedCount={marks.length}
                onLastRead={() => {
                    if (!lastRead) return;
                    setPage(pageOfAyah(lastRead.s, lastRead.a));
                    navigate('/quran/read');
                }}
                onSaved={() => setSavedSheet(true)}
                onIndex={() => setIndexSheet(true)}
            />
            <Suspense fallback={null}>
                <MarksSheet
                    s={t}
                    lang={lang}
                    open={savedSheet}
                    keys={marks}
                    onClose={() => setSavedSheet(false)}
                    onOpenMark={(surahNumber, ayahNumber) => {
                        setPage(pageOfAyah(surahNumber, ayahNumber));
                        setSavedSheet(false);
                        navigate('/quran/read');
                    }}
                    onRemove={(key) =>
                        setMarks((current) => (current.includes(key) ? current.filter((item) => item !== key) : [key, ...current]))
                    }
                />
            </Suspense>
            <SurahSheet
                lang={lang}
                open={indexSheet}
                onClose={() => setIndexSheet(false)}
                page={savedPage}
                onGoPage={(target) => {
                    setPage(target);
                    setIndexSheet(false);
                    navigate('/quran/read');
                }}
                onGoAyah={(surah, ayah) => {
                    // A result in the text lands on the ayah itself, not only on its page.
                    setPage(pageOfAyah(surah, ayah));
                    setFocusAyah({ surah, ayah });
                    setIndexSheet(false);
                    navigate('/quran/read');
                }}
            />
            {khatmaEntry}
        </>
    );

    const quranListenPage = <ListenSurah s={t} lang={lang} />;

    // The bar that comes up when he holds an ayah: where his last reading is, where he stands
    // in his khatma, and the way to add another one. A tap on a chip writes the ayah he is
    // holding into that place; the chip then shows what is stored.
    const ayahLabel = (surah: number, ayah: number) =>
        `${SURAHS[Math.min(113, Math.max(0, surah - 1))]?.name ?? ''}: ${lang === 'ar' ? arabicNumber(ayah) : ayah}`;

    const holdBar = holdAyah ? (
        <div className="ayb" role="group" aria-label={t.lastRead}>
            <button
                type="button"
                className="ayb-chip"
                onClick={() => setLastRead({ s: holdAyah.surah, a: holdAyah.ayah })}
            >
                <span className="ayb-ico" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
                    </svg>
                </span>
                <span className="ayb-text">
                    <span className="ayb-label">{t.lastRead}</span>
                    <span className="ayb-pos">{lastRead ? ayahLabel(lastRead.s, lastRead.a) : '—'}</span>
                </span>
            </button>

            {khatma.start ? (
                <button
                    type="button"
                    className="ayb-chip is-khatma"
                    onClick={() => setKhatmaPos(holdAyah.surah, holdAyah.ayah)}
                >
                    <span className="ayb-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
                            <path d="M9 7.5h6" />
                        </svg>
                    </span>
                    <span className="ayb-text">
                        <span className="ayb-label">{khatma.name || t.myKhatma}</span>
                        <span className="ayb-pos">{khatma.pos ? ayahLabel(khatma.pos.s, khatma.pos.a) : '—'}</span>
                    </span>
                </button>
            ) : (
                <button type="button" className="ayb-chip is-khatma" onClick={openKhatmaSheet}>
                    <span className="ayb-text">
                        <span className="ayb-label">{t.myKhatma}</span>
                        <span className="ayb-pos">{t.khatmaCreate}</span>
                    </span>
                </button>
            )}

            <button type="button" className="ayb-add" onClick={openKhatmaSheet} aria-label={t.khatmaCreate}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                </svg>
            </button>
        </div>
    ) : null;

    const quranReadPage = (
        <Suspense fallback={null}>
        <QuranReader
            s={t}
            lang={lang}
            page={Math.min(604, Math.max(1, Number(page) || 1))}
            mode={quranMode === 'ayah' ? 'ayah' : 'page'}
            onPage={(n) => setPage(Math.min(604, Math.max(1, n)))}
            onMode={setQuranMode}
            tafsir={tafsir}
            tafsirBusy={tafsirBusy}
            onNeedTafsir={loadTafsir}
            focus={focusAyah}
            lastRead={lastRead}
            onSetLastRead={(surah, ayah) => setLastRead({ s: surah, a: ayah })}
            onHold={(surah, ayah) => setHoldAyah({ surah, ayah })}
            onClearHold={() => setHoldAyah(null)}
            holdBar={holdBar}
            onLeave={() => {
                // Leaving fullscreen is the back press on Android; the page leaves with it.
                if (!appBack() && window.history.length > 1) window.history.back();
            }}
            marks={marks}
            onToggleMark={(key) =>
                setMarks((current) => (current.includes(key) ? current.filter((item) => item !== key) : [key, ...current]))
            }
        />
        </Suspense>
    );

    const statsPage = (
        <>
            <Section title={t.statsHeading}>
                <Stats
                    s={t}
                    lang={lang}
                    today={today}
                    tz={tz}
                    log={log}
                    wird={wird}
                    khatma={khatma}
                    wirdTotal={AWRAD.length}
                />
            </Section>
        </>
    );

    // Morning and evening adhkar have a window of their own: after fajr, and between asr and
    // isha. The app can only speak while it is open, so it says which one is due right now and
    // when the next one starts, and never pretends to be a notification.
    const adhkarSlot: 'morning' | 'evening' | null =
        now >= schedule.instants.fajr && now < schedule.instants.fajr + 4 * 3600 * 1000
            ? 'morning'
            : now >= schedule.instants.asr && now < schedule.instants.isha
              ? 'evening'
              : null;
    const adhkarNext: 'morning' | 'evening' = now < schedule.instants.asr ? 'morning' : 'evening';
    const adhkarNextAt = adhkarNext === 'morning' ? schedule.instants.fajr : schedule.instants.asr;

    // One row per section, the same shape as the settings list, so the whole tab is read at a
    // glance instead of hunting a chip grid. Each row opens its own page; the bar stays, and a
    // tap on the tab returns here.
    const chev = (
        <span className="set-row-chev" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 6l-6 6 6 6" />
            </svg>
        </span>
    );
    const rowIcon = (kind: 'book' | 'beads' | 'count') => (
        <span className="set-row-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {kind === 'book' ? (
                    <>
                        <path d="M4.5 5.5c2.6-.9 5.2-.9 7.5.6 2.3-1.5 4.9-1.5 7.5-.6v12c-2.6-.9-5.2-.9-7.5.6-2.3-1.5-4.9-1.5-7.5-.6z" />
                        <path d="M12 6.1v12" />
                    </>
                ) : kind === 'beads' ? (
                    <>
                        <circle cx="12" cy="7" r="2.4" />
                        <circle cx="7" cy="15.5" r="2.4" />
                        <circle cx="17" cy="15.5" r="2.4" />
                    </>
                ) : (
                    <>
                        <circle cx="12" cy="12" r="8.2" />
                        <path d="M12 8.4v4.2l2.6 1.6" />
                    </>
                )}
            </svg>
        </span>
    );

    const adhkarPage = (
        <>
            <div className="adhkar-due">
                <span className="adhkar-due-text">
                    {adhkarSlot === 'morning'
                        ? t.adhkarSabahDue
                        : adhkarSlot === 'evening'
                          ? t.adhkarMasaDue
                          : `${t.adhkarAfter} ${clockIn(adhkarNextAt, tz, lang)}`}
                </span>
                <NavLink className="file-button is-compact is-ghost" to={`/adhkar/${adhkarSlot === 'evening' ? 'masaa' : 'sabah'}`}>
                    {t.adhkarOpen}
                </NavLink>
            </div>
            <div className="set-list">
                {ADHKAR.filter((item) => item.id !== 'wird').map((item) => (
                    <NavLink key={item.id} to={`/adhkar/${item.id}`} className="set-row">
                        {rowIcon('book')}
                        <span className="set-row-label">{t.cats[item.id] ?? item.label}</span>
                        {chev}
                    </NavLink>
                ))}
                <NavLink to="/adhkar/wird" className="set-row">
                    {rowIcon('beads')}
                    <span className="set-row-label">{t.cats.wird}</span>
                    {chev}
                </NavLink>
                <NavLink to="/adhkar/tasbih" className="set-row">
                    {rowIcon('count')}
                    <span className="set-row-label">{t.counterTitle}</span>
                    {chev}
                </NavLink>
            </div>
        </>
    );

    // A section page: the dhikr of that category, or the wird list, or the tasbih counter.
    const adhkarSectionPage = (adhkarSection: string) => {
        const section = cellsFor(adhkarSection);
        return adhkarSection === 'tasbih' ? (
            <Group>
                <Counter
                    s={t}
                    lang={lang}
                    state={counter}
                    ready={counterReady}
                    onTap={tapCounter}
                    onPhrase={(phrase) => setCounter({ ...counter, phrase })}
                    onTarget={(target) => setCounter({ ...counter, target, count: 0 })}
                    onPreset={(phrase, target) => setCounter({ ...counter, phrase, target, count: 0 })}
                    onReset={() => setCounter({ ...counter, count: 0 })}
                />
            </Group>
        ) : (
            <>
                <Adhkar
                    s={t}
                    cats={[]}
                    activeId={section.cat.id}
                    onPick={() => undefined}
                    items={section.cells}
                    onTap={tapDhikr}
                    ready={countsReady}
                    complete={section.complete}
                    lang={lang}
                />
                {adhkarSection === 'wird' ? (
                    <Group label={t.awradHeading} heading>
                        <Wird
                            s={t}
                            lang={lang}
                            items={AWRAD.map((item): WirdCell => ({
                                id: item.id,
                                name: lang === 'ar' ? item.ar : item.en,
                                note: lang === 'ar' ? item.noteAr : item.noteEn,
                                done: (wird[todayKey] ?? []).includes(item.id),
                            }))}
                            onToggle={toggleWird}
                            ready={wirdReady}
                            pair={[
                                {
                                    onClick: () => setLogSheetOpen(true),
                                    label: t.homeLog,
                                    value: `${arabicNumber(doneCount)} ${t.ofLabel} ${arabicNumber(5)}`,
                                    icon: (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="12" cy="12" r="8.2" />
                                            <path d="M12 7.6V12l3 1.9" />
                                        </svg>
                                    ),
                                },
                                {
                                    to: '/adhkar/tasbih',
                                    label: t.counterTitle,
                                    value: `${arabicNumber(counter.count)} / ${arabicNumber(counter.target)}`,
                                    icon: (
                                        <svg viewBox="0 0 24 24" fill="currentColor">
                                            <circle cx="12" cy="5" r="1.7" />
                                            <circle cx="17.6" cy="9" r="1.7" />
                                            <circle cx="17.6" cy="15" r="1.7" />
                                            <circle cx="12" cy="19" r="1.7" />
                                            <circle cx="6.4" cy="15" r="1.7" />
                                            <circle cx="6.4" cy="9" r="1.7" />
                                        </svg>
                                    ),
                                },
                            ]}
                        />
                        <Sheet open={logSheetOpen} onClose={() => setLogSheetOpen(false)}>
                            <div className="sal-page-pad">{prayerTracker}</div>
                            <button type="button" className="ay-close" onClick={() => setLogSheetOpen(false)}>
                                {t.dismiss}
                            </button>
                        </Sheet>
                    </Group>
                ) : null}
            </>
        );
    };

    const qiblaPage = <Qibla lang={lang} s={t} bearing={bearing} />;

    // The prayer card itself now lives on أورادي, behind its «صلاتي» box; حصيلتي keeps the
    // counter row. One card, one place to tick the five.
    const prayerTracker = (
        <Tracker
            s={t}
            lang={lang}
            prayers={(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((key) => ({
                key,
                label: key === 'sunrise' ? t.sunrise : prayerLabel(key),
                time: clockIn(schedule.instants[key], tz, lang),
                done: doneToday.includes(key),
                passed: now > schedule.instants[key],
            }))}
            doneCount={doneCount}
            onToggle={togglePrayer}
            days={days}
            ready={logReady}
        />
    );

    const logPage = (
        <div className="sal-page-pad">
        <Group label={t.tasbihHeading} heading>
            {/* One counter for the whole app: this row is the way in from the prayer screen, and
                the counter itself (with the ٣٣ / ٣٣ / ٣٤ after-prayer steps) lives in الأذكار. */}
            <NavLink to="/adhkar/tasbih" className="set-row">
                <span className="set-row-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="8.2" />
                        <path d="M12 7.6v8.8M8.4 10.4h7.2" />
                    </svg>
                </span>
                <span className="set-row-label">{t.counterTitle}</span>
                <span className="set-row-chev" aria-hidden="true">
                    <svg viewBox="0 0 16 16" focusable="false">
                        <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </span>
            </NavLink>
        </Group>
        </div>
    );

    // The settings in the order a person looks for them: where and how the times are worked out,
    // what makes a sound, how the app looks, then the small print.
    // The settings screens: one list of rows, each row a page of its own.
    const setIcon = (name: string) => (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {name === 'lang' ? (
                <>
                    <circle cx="12" cy="12" r="8" />
                    <path d="M4 12h16" />
                    <path d="M12 4c2.4 2.6 2.4 13.4 0 16-2.4-2.6-2.4-13.4 0-16z" />
                </>
            ) : null}
            {name === 'place' ? (
                <>
                    <path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10z" />
                    <circle cx="12" cy="11" r="2.2" />
                </>
            ) : null}
            {name === 'theme' ? (
                <>
                    <circle cx="12" cy="12" r="8" />
                    <path d="M12 4v16" />
                    <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" />
                </>
            ) : null}
            {name === 'adhan' ? (
                <>
                    <path d="M7 17h10l-1.4-2.2V11a3.6 3.6 0 1 0-7.2 0v3.8z" />
                    <path d="M10.4 19.6a1.8 1.8 0 0 0 3.2 0" />
                </>
            ) : null}
            {name === 'friday' ? (
                <>
                    <path d="M6 19v-5.4a6 6 0 0 1 12 0V19" />
                    <path d="M4.5 19h15" />
                    <path d="M12 4.5v2.2" />
                </>
            ) : null}
            {name === 'track' ? (
                <>
                    <path d="M6 4.5h12v15H6z" />
                    <path d="M8.8 9.2h6.4M8.8 12.4h6.4M8.8 15.6h3.6" />
                </>
            ) : null}
            {name === 'night' ? (
                <>
                    <path d="M15.5 4.6a7.4 7.4 0 1 0 4 12.9 8 8 0 0 1-4-12.9z" />
                    <path d="M18.4 5.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
                </>
            ) : null}
            {name === 'beads' ? (
                <>
                    <circle cx="12" cy="7" r="2.4" />
                    <circle cx="7" cy="15.5" r="2.4" />
                    <circle cx="17" cy="15.5" r="2.4" />
                </>
            ) : null}
            {name === 'chart' ? (
                <>
                    <path d="M5 19V9" />
                    <path d="M12 19V5" />
                    <path d="M19 19v-6" />
                </>
            ) : null}
            {name === 'about' ? (
                <>
                    <circle cx="12" cy="12" r="8" />
                    <path d="M12 11v5.4" />
                    <path d="M12 8.2h.01" />
                </>
            ) : null}
        </svg>
    );

    const settingsRows: { to: string; label: string; icon: string }[] = [
        { to: '/settings/lang', label: t.setLangRow, icon: 'lang' },
        { to: '/settings/place', label: t.setPlaceRow, icon: 'place' },
        { to: '/settings/theme', label: t.setThemeRow, icon: 'theme' },
        { to: '/settings/adhan', label: t.setAdhanRow, icon: 'adhan' },
        { to: '/settings/friday', label: t.setFridayRow, icon: 'friday' },
        { to: '/settings/track', label: t.setTrackRow, icon: 'track' },
        { to: '/settings/night', label: t.setNightRow, icon: 'night' },
        { to: '/settings/adhkar', label: t.setAdhkarRow, icon: 'beads' },
        { to: '/settings/about', label: t.setAboutRow, icon: 'about' },
    ];

    const settingsPage = (
        <div className="set-list">
            {settingsRows.map((row) => (
                <NavLink key={row.to} to={row.to} className="set-row">
                    <span className="set-row-icon">{setIcon(row.icon)}</span>
                    <span className="set-row-label">{row.label}</span>
                    <span className="set-row-chev" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 6l-6 6 6 6" />
                        </svg>
                    </span>
                </NavLink>
            ))}
        </div>
    );

    const settingsSubPage = (body: React.ReactNode) => (
        <Group>{body}</Group>
    );

    // A reminder he sets here shows on the home screen at its time, while the app is open.
    const extraRow = (id: string, label: string) => {
        const cfg = extraRem[id] ?? { on: false, time: '08:00' };
        return (
            <div className="sal-per-row" key={id}>
                <span className="sal-per-name">{label}</span>
                <input
                    type="time"
                    className="sal-time-input"
                    value={cfg.time}
                    onChange={(event) => setExtraRem({ ...extraRem, [id]: { ...cfg, time: event.target.value || cfg.time } })}
                />
                <FileButton compact variant="secondary" selected={cfg.on} onClick={() => setExtraRem({ ...extraRem, [id]: { ...cfg, on: !cfg.on } })}>
                    {cfg.on ? t.on : t.off}
                </FileButton>
            </div>
        );
    };

    const salawatToday = salawat.day === todayKey ? salawat.count : 0;

    const settingsLangPage = settingsSubPage((
        <ChoiceRow
            label={t.language}
            options={[
                { value: 'ar', label: 'العربية' },
                { value: 'en', label: 'English' },
            ]}
            value={lang}
            onChange={(value) => setLang(value as Lang)}
        />
    ));

    const settingsPlacePage = settingsSubPage(<>
            <LocationPicker
                lang={lang}
                s={t}
                countries={COUNTRIES}
                sel={sel}
                onSelect={(value) => {
                    setGps(null);
                    setSel(value);
                    setDetect('idle');
                    setAuto({ manual: true, source: '', city: '' });
                }}
                onUseLocation={askLocation}
                locating={geo === 'asking'}
                locationFailed={geo === 'failed'}
                locationReason={geoReason}
                onRetry={askLocation}
                gpsName={gps ? gps.name : null}
            />
            <ChoiceRow
                label={t.methodLabel}
                options={METHODS.map((item) => ({
                    value: item.id,
                    label: lang === 'ar' ? item.label ?? item.id : METHODS_EN[item.id] ?? item.id,
                }))}
                value={method.id}
                onChange={setMethodId}
            />
            <ChoiceRow
                label={t.asrLabel}
                options={[
                    { value: 'standard', label: t.asrStandard },
                    { value: 'hanafi', label: t.asrHanafi },
                ]}
                value={asrId}
                onChange={setAsrId}
            />
        </>,
    );

    const settingsThemePage = settingsSubPage(<ChoiceRow
            label={t.theme}
            options={[
                { value: 'auto', label: t.themeAuto },
                { value: 'light', label: t.themeLight },
                { value: 'dark', label: t.themeDark },
            ]}
            value={theme}
            onChange={setTheme}
        />,
    );

    const [testNote, setTestNote] = useState('');
    const notifyAsked = useRef(false);
    const settingsAdhanPage = settingsSubPage(<>
            {powerState && !powerState.notifications ? (
                <p className="sal-danger">
                    {lang === 'ar'
                        ? 'الإشعارات مقفولة: الأذان مش هيشتغل والتنبيهات مش هتظهر لحد ما تفتحها.'
                        : 'Notifications are off: the adhan and its reminders cannot run until they are on.'}
                </p>
            ) : null}
            {powerState && !powerState.notifications ? (
                <div className="sal-per-row">
                    <span className="sal-per-name">{lang === 'ar' ? 'إشعارات التطبيق' : 'App notifications'}</span>
                    <FileButton compact variant="primary" onClick={() => openNotificationSettings()}>
                        {lang === 'ar' ? 'اسمح بالإشعارات' : 'Allow'}
                    </FileButton>
                </div>
            ) : null}
            {powerState ? (
                <div className="sal-per-row">
                    <span className="sal-per-name">{t.powerRow}</span>
                    <FileButton compact variant="secondary" onClick={() => requestBatteryExemption()}>
                        {powerState.ignoring ? t.powerOn : t.powerOff}
                    </FileButton>
                </div>
            ) : null}
            {powerState ? (
                <div className="sal-per-row">
                    <span className="sal-per-name">{t.exactRow}</span>
                    <FileButton compact variant="secondary" onClick={() => requestExactAlarms()}>
                        {powerState.exact === false ? t.powerOff : t.powerOn}
                    </FileButton>
                </div>
            ) : null}
            {powerState && powerState.exact === false ? (
                <p className="sal-warn">{t.exactOff}</p>
            ) : null}
            {powerState && powerState.adhanError ? (
                <p className="sal-warn">{t.adhanFailedState}</p>
            ) : null}
            {/* How many alarms are actually booked, and when the next one is due. A schedule that
                came back empty shows a zero here instead of looking fine. */}
            {powerState && powerState.planCounts ? (
                <p className="sal-hint">
                    {lang === 'ar' ? 'الجدولة' : 'Plan'}: {arabicNumber(powerState.planCounts.adhan ?? 0)} {lang === 'ar' ? 'أذان' : 'adhan'} ·{' '}
                    {arabicNumber(powerState.planCounts.remind ?? 0)} {lang === 'ar' ? 'تنبيه' : 'reminder'} ·{' '}
                    {arabicNumber(powerState.planCounts.iqama ?? 0)} {lang === 'ar' ? 'إقامة' : 'iqama'}
                </p>
            ) : null}
            {powerState && powerState.lastFired ? (
                <p className="sal-hint">
                    {lang === 'ar' ? 'آخر منبه اتنفّذ' : 'Last alarm fired'}:{' '}
                    {new Date(powerState.lastFired).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: '2-digit',
                    })}
                    {powerState.lastFiredLabel ? ` · ${powerState.lastFiredLabel}` : ''}
                </p>
            ) : null}
            {powerState ? (
                <p className="sal-hint">
                    {lang === 'ar' ? 'المنبهات' : 'Alarms'}: {arabicNumber(powerState.scheduled ?? 0)}
                    {powerState.next
                        ? ` · ${lang === 'ar' ? 'الجاي' : 'next'} ${new Date(powerState.next).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                </p>
            ) : null}
            {powerState ? (
                <div className="sal-per-row">
                    <span className="sal-per-name">{lang === 'ar' ? 'جرّب التنبيه' : 'Test the alert'}</span>
                    <FileButton
                        compact
                        variant="secondary"
                        onClick={() => {
                            void (async () => {
                                const adhan = adhanOn && alertMode !== 'tone' ? adhanFileFor(muezzinId) : '';
                                const dua = adhan && adhanDua ? ADHAN_DUA_FILE : '';
                                const res = await testNativeAlert({
                                    label: lang === 'ar' ? 'تنبيه تجريبي' : 'Test alert',
                                    adhan,
                                    dua,
                                });
                                if (!res) setTestNote(lang === 'ar' ? 'المتصفح مش بيدعم' : 'not in the app');
                                else if (!res.notifications) setTestNote(lang === 'ar' ? 'الإشعارات مقفولة — ده سبب إن الأذان مش بيبان' : 'notifications are off');
                                else if (!res.exact) setTestNote(lang === 'ar' ? 'اتحدد غير دقيق — فعّل المنبهات الدقيقة' : 'not exact');
                                else setTestNote(lang === 'ar' ? 'بعد ٣٠ ثانية' : 'in 30s');
                            })();
                        }}
                    >
                        {lang === 'ar' ? 'جرّب' : 'Test'}
                    </FileButton>
                </div>
            ) : null}
            {testNote ? <p className="sal-hint">{testNote}</p> : null}
            {/* The last thing the hold went through, written by the wrapper. It is here so the next
                failure is located instead of guessed, and it goes once the gesture is settled. */}
            {powerState && powerState.holdTrace ? <p className="sal-hint">{powerState.holdTrace}</p> : null}
            {powerState && powerState.overlay !== undefined ? (
                <div className="sal-per-row">
                    <span className="sal-per-name">{t.overlayRow}</span>
                    <FileButton compact variant="secondary" selected={powerState.overlay} onClick={() => requestOverlayPermission()}>
                        {powerState.overlay ? t.powerOn : t.powerOff}
                    </FileButton>
                </div>
            ) : null}
            <div className="sal-per-row">
                <span className="sal-per-name">{t.adhanOn}</span>
                <FileButton compact variant="secondary" selected={adhanOn} onClick={toggleAdhan}>
                    {adhanOn ? t.on : t.off}
                </FileButton>
            </div>
            <ChoiceRow
                label={t.adhanVoice}
                options={MUEZZINS.map((item) => ({ value: item.id, label: lang === 'ar' ? item.ar : item.en }))}
                value={muezzinId}
                onChange={setMuezzinId}
            />
            <div className="sal-per-row">
                <span className="sal-per-name">{t.adhanDua}</span>
                <FileButton compact variant="secondary" selected={adhanDua} onClick={() => setAdhanDua((on) => !on)}>
                    {adhanDua ? t.on : t.off}
                </FileButton>
            </div>
            <div className="sal-per-row">
                <span className="sal-per-name">{t.volLabel}</span>
                <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    className="sal-vol"
                    aria-label={t.volLabel}
                    value={Math.round(adhanVol * 100)}
                    onChange={(event) => setAdhanVol(Math.max(0, Math.min(100, Number(event.target.value))) / 100)}
                />
                <bdi className="sal-per-min">
                    {lang === 'ar' ? arabicNumber(Math.round(adhanVol * 100)) : Math.round(adhanVol * 100)}%
                </bdi>
            </div>
            <div className="sal-callout-actions">
                {adhanPlaying ? (
                    <FileButton compact variant="secondary" onClick={stopAdhan}>
                        {t.adhanStop}
                    </FileButton>
                ) : (
                    <FileButton compact variant="secondary" onClick={playAdhan}>
                        {t.adhanTest}
                    </FileButton>
                )}
                <FileButton
                    compact
                    variant="secondary"
                    onClick={() => {
                        setSoundTest('trying');
                        void playTestTone(adhanVol).then((ok) => setSoundTest(ok ? 'ok' : 'no'));
                    }}
                >
                    {t.soundTest}
                </FileButton>
            </div>
            {soundTest === 'no' ? <p className="sal-hint is-warn">{t.soundTestNo}</p> : null}
            <ChoiceRow
                label={t.alertModeLabel}
                options={[
                    { value: 'adhan', label: t.alertAdhan },
                    { value: 'tone', label: t.alertTone },
                ]}
                value={alertMode}
                onChange={(next) => setAlertMode(next === 'tone' ? 'tone' : 'adhan')}
            />
            <div className="sal-per-row">
                <span className="sal-per-name">{t.remindOn}</span>
                <FileButton
                    compact
                    variant="secondary"
                    selected={remindOn}
                    onClick={() => {
                        const turningOn = !remindOn;
                        setRemindOn(turningOn);
                        if (turningOn) askNotify();
                    }}
                >
                    {remindOn ? t.on : t.off}
                </FileButton>
            </div>
            <ChoiceRow
                label={t.preAdhanSoundLabel}
                options={[
                    { value: 'wudu', label: t.preAdhanWudu },
                    { value: 'istiftah', label: t.preAdhanIstiftah },
                ]}
                value={preAdhanTone}
                onChange={(next) => setPreAdhanTone(next === 'istiftah' ? 'istiftah' : 'wudu')}
            />
            <p className="sal-sub">{t.remindEach}</p>
            <div className="sal-per">
                {PRAYER_KEYS.map((key) => {
                    const cfg = remindEach[key] ?? { on: remindOn, lead: 15 };
                    const put = (patch: { on?: boolean; lead?: number }) => setRemindEach({ ...remindEach, [key]: { ...cfg, ...patch } });
                    return (
                        <div className="sal-per-row" key={key}>
                            <span className="sal-per-name">{prayerLabel(key)}</span>
                            <FileButton compact variant="secondary" selected={cfg.on} onClick={() => put({ on: !cfg.on })}>
                                {cfg.on ? t.on : t.off}
                            </FileButton>
                            <div className="sal-per-lead">
                                <FileButton compact variant="secondary" onClick={() => put({ lead: Math.max(5, cfg.lead - 5) })}>
                                    −
                                </FileButton>
                                <bdi className="sal-per-min">
                                    {lang === 'ar' ? arabicNumber(cfg.lead) : cfg.lead} {t.minWord}
                                </bdi>
                                <FileButton compact variant="secondary" onClick={() => put({ lead: Math.min(60, cfg.lead + 5) })}>
                                    +
                                </FileButton>
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="sal-per-row">
                <span className="sal-per-name">{t.iqamaLabel}</span>
                <FileButton compact variant="secondary" selected={iqama.on} onClick={() => setIqama({ ...iqama, on: !iqama.on })}>
                    {iqama.on ? t.on : t.off}
                </FileButton>
            </div>
            <div className="sal-per-row">
                <span className="sal-per-name">{t.iqamaMinutes}</span>
                <div className="sal-per-lead">
                    <FileButton compact variant="secondary" onClick={() => setIqama({ ...iqama, min: Math.max(1, iqama.min - 1) })}>
                        −
                    </FileButton>
                    <bdi className="sal-per-min">
                        {lang === 'ar' ? arabicNumber(iqama.min) : iqama.min} {t.minWord}
                    </bdi>
                    <FileButton compact variant="secondary" onClick={() => setIqama({ ...iqama, min: Math.min(60, iqama.min + 1) })}>
                        +
                    </FileButton>
                </div>
            </div>
            <p className="sal-sub">{t.offsetLabel}</p>
            <div className="sal-per">
                {PRAYER_KEYS.map((key) => {
                    const off = offsets[key] ?? 0;
                    const put = (next: number) => setOffsets({ ...offsets, [key]: Math.max(-10, Math.min(10, next)) });
                    const shown = off === 0 ? (lang === 'ar' ? arabicNumber(0) : '0') : `${off > 0 ? '+' : '−'}${lang === 'ar' ? arabicNumber(Math.abs(off)) : Math.abs(off)}`;
                    return (
                        <div className="sal-per-row is-offset" key={key}>
                            <span className="sal-per-name">{prayerLabel(key)}</span>
                            <FileButton compact variant="secondary" onClick={() => put(off - 1)}>
                                −
                            </FileButton>
                            <bdi className="sal-per-min">{shown}</bdi>
                            <FileButton compact variant="secondary" onClick={() => put(off + 1)}>
                                +
                            </FileButton>
                        </div>
                    );
                })}
            </div>
        </>);

    const settingsFridayPage = settingsSubPage(<>
            {isFriday ? (
                <p className="sal-note">
                    {t.jumuahToday} <bdi dir="ltr">{clockIn(schedule.instants.dhuhr, tz, lang)}</bdi>
                </p>
            ) : null}
            <NavLink to="/quran/read" className="set-row" onClick={() => setPage(firstPageOfSurah(18))}>
                <span className="set-row-icon">{setIcon('beads')}</span>
                <span className="set-row-label">{t.kahfRow}</span>
                <span className="set-row-chev" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 6l-6 6 6 6" />
                    </svg>
                </span>
            </NavLink>
            <div className="sal-per-row">
                <span className="sal-per-name">{t.salawatTitle}</span>
                <bdi className="sal-per-min">{lang === 'ar' ? arabicNumber(salawatToday) : salawatToday}</bdi>
            </div>
            <div className="sal-callout-actions">
                <FileButton
                    variant="secondary"
                    onClick={() => setSalawat({ day: todayKey, count: salawatToday + 1 })}
                >
                    {t.salawatHint}
                </FileButton>
                <FileButton compact variant="ghost" onClick={() => setSalawat({ day: todayKey, count: 0 })}>
                    {t.salawatReset}
                </FileButton>
            </div>
        </>,
    );

    const settingsTrackPage = settingsSubPage(<>
        <div className="set-list">
            <NavLink to="/log" className="set-row">
                <span className="set-row-icon">{setIcon('track')}</span>
                <span className="set-row-label">{t.logHeading}</span>
                <span className="set-row-chev" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 6l-6 6 6 6" />
                    </svg>
                </span>
            </NavLink>
        </div>
        <div className="sal-page-pad">
        <Group label={t.fastHeading} heading>
            <FastTracker
                s={t}
                lang={lang}
                fasted={fastedToday}
                days={fastDays}
                count={fastCount}
                onToggle={toggleFast}
                ready={fastSaved}
            />
        </Group>
        </div>
        </>,
    );

    const settingsNightPage = settingsSubPage(<>
            <div className="sal-per-row">
                <span className="sal-per-name">{t.sunrise}</span>
                <bdi className="sal-per-min" dir="ltr">{clockIn(schedule.instants.sunrise, tz, lang)}</bdi>
            </div>
            {extraRow('duha', t.duhaLabel)}
            {extraRow('night', t.nightLabel)}
        </>,
    );

    const settingsAdhkarPage = settingsSubPage(<>
            {extraRow('morning', t.morningAdhkar)}
            {extraRow('evening', t.eveningAdhkar)}
        </>,
    );

    // The row runs the whole update where it sits: the check, the download with its percentage,
    // the installer and any error all show in this row, and no sheet opens. The sheet at launch is
    // left exactly as it was.
    const updateStageWord = (stage: AboutUpdate['stage']) => {
        if (stage === 'checking') return t.updateChecking;
        if (stage === 'downloading') return t.updateDownloading;
        if (stage === 'paused') return t.updatePaused;
        if (stage === 'restarted') return t.updateRestarted;
        if (stage === 'installing') return t.updateInstalling;
        if (stage === 'allow') return t.updateAllow;
        if (stage === 'done') return t.updateLatest;
        return t.updateFailed;
    };
    // «Started over» has to stay long enough to be read: the reset itself is instant.
    const aboutRestartAt = useRef(0);
    const runAboutUpdate = () => {
        aboutRestartAt.current = 0;
        setAboutUpdate({ stage: 'checking', pct: null });
        void checkForUpdate().then(async (found) => {
            if (!found) {
                setAboutUpdate({ stage: 'done', pct: null });
                return;
            }
            setUpdate(found.info);
            setAboutUpdate({ stage: 'downloading', pct: 0 });
            const result = await installUpdate(
                found.info.apk,
                (progress) => {
                    // The stage and the number come from the same report, so a paused download
                    // says so and keeps the bytes it already has.
                    if (progress.stage === 'restarted') aboutRestartAt.current = Date.now();
                    const keepRestart =
                        progress.stage === 'downloading' &&
                        aboutRestartAt.current > 0 &&
                        Date.now() - aboutRestartAt.current < 8000;
                    setAboutUpdate({
                        stage: keepRestart ? 'restarted' : progress.stage === 'installing' ? 'installing' : progress.stage,
                        pct: progress.fraction,
                        bytes: progress.bytes,
                        total: progress.total,
                    });
                },
                found.info.sha256,
                found.info.size,
            );
            if (result.started) setAboutUpdate({ stage: 'installing', pct: null });
            else if (result.needsPermission) setAboutUpdate({ stage: 'allow', pct: null });
            else setAboutUpdate({ stage: 'failed', pct: null });
        });
    };
    const aboutBusy =
        aboutUpdate !== null &&
        (aboutUpdate.stage === 'checking' ||
            aboutUpdate.stage === 'downloading' ||
            aboutUpdate.stage === 'paused' ||
            aboutUpdate.stage === 'restarted');
    // One number drives both the word and the bar, so they can never disagree: the percentage in
    // the text is the same integer the bar's width is built from.
    const aboutShown = aboutUpdate ? progressLabel({ stage: aboutUpdate.stage as InstallProgress['stage'], fraction: aboutUpdate.pct, bytes: aboutUpdate.bytes ?? 0, total: aboutUpdate.total ?? 0 }) : null;
    const aboutPct = aboutShown ? aboutShown.pct : null;
    const aboutReady = aboutPct !== null && aboutPct >= 100;
    const checkUpdateRow = updateAvailable() ? (
        <div className={`sal-per-row sal-per-row-update${aboutBusy ? ' is-busy' : ''}`}>
            <span className="sal-per-name">{t.updateRow}</span>
            {aboutUpdate === null || !aboutBusy ? (
                <span className="sal-upd">
                    {aboutUpdate && aboutUpdate.stage !== 'done' ? (
                        <span className="sal-upd-line">{updateStageWord(aboutUpdate.stage)}</span>
                    ) : null}
                    <FileButton compact variant="secondary" onClick={runAboutUpdate}>
                        {aboutUpdate && aboutUpdate.stage === 'done' ? t.updateLatest : t.updateNow}
                    </FileButton>
                </span>
            ) : (
                <span className="sal-upd" aria-live="polite">
                    <span className="sal-upd-line">
                        {aboutReady
                            ? t.updateReady
                            : `${updateStageWord(aboutUpdate.stage)}${
                                  ` ${lang === 'ar' ? arabicNumber(aboutShown ? aboutShown.pct : 0) : aboutShown ? aboutShown.pct : 0}%`
                              }`}
                    </span>
                    {aboutReady ? null : (
                        <span className="sal-upd-bar">
                            <i style={{ width: `${aboutPct ?? 0}%` }} />
                        </span>
                    )}
                </span>
            )}
        </div>
    ) : null;

    const settingsAboutPage = settingsSubPage(<>
            {checkUpdateRow}
            <p className="sal-note">{t.adhanCredit}</p>
            <p className="sal-version">{lang === 'ar' ? APP_VERSION : 'Version 153'}</p>
        </>,
    );

    const khatmaSheetPage = (
        <>
            <KhatmaSheet
                s={t}
                lang={lang}
                defaultName={khatmaDefaultName}
                today={todayKey}
                plan={{ start: '', days: 30, done: [] }}
                remind={extraRem.khatma ?? khatma.remind ?? { on: false, time: '20:00' }}
                onCreate={createKhatma}
            />
        </>
    );

    const khatmaDetailPage = khatma.start ? (
        <KhatmaDetail
            s={t}
            lang={lang}
            plan={khatma}
            plans={khatmas}
            today={todayKey}
            onTick={tickKhatma}
            onBack={closeKhatmaDetail}
            onAdd={openKhatmaSheet}
            onSelect={selectKhatma}
            onOpenPos={(surah, ayah) => {
                setPage(pageOfAyah(surah, ayah));
                setFocusAyah({ surah, ayah });
            }}
            ready={khatmaReady}
        />
    ) : null;

    return (
        <FileCard
            lang={lang}
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className={path === '/quran/read' ? 'file-card is-reader-card' : undefined}
        >
            <div className={`sal-shell${path === '/quran/read' ? ' is-reader' : ''}${canPin ? ' has-tabbar' : ' is-framed'}${path === '/quran/read' ? '' : ''}`}>
            {canPin ? null : (
                <nav className="sal-topnav" aria-label={lang === 'ar' ? 'أقسام التطبيق' : 'App sections'}>
                    {TABS.map((tab) => (
                        <NavLink
                            key={tab.to}
                            to={tab.to}
                            className={isTabOn(tab.to, path) ? 'sal-tab is-on' : 'sal-tab'}
                            aria-current={isTabOn(tab.to, path) ? 'page' : undefined}
                            onClick={closeOverlays}
                        >
                            <TabIcon name={tab.icon} />
                            <span>{lang === 'ar' ? tab.ar : tab.en}</span>
                        </NavLink>
                    ))}
                </nav>
            )}
            <div className="sal-top">
                <Header
                    title={title}
                    fact={dateLine}
                />
                <div className="sal-motif" aria-hidden="true" />
            </div>

            {wirdNudge ? (
                <Callout title={t.wirdNudgeTitle} tone="note">
                    <p className="sal-callout-line">{t.wirdNudgeBody}</p>
                    <FileButton compact variant="ghost" onClick={() => setWirdNudge(false)}>
                        {t.dismiss}
                    </FileButton>
                </Callout>
            ) : null}

            {missedAsk.length && !path.startsWith('/settings') ? (
                <div className="miss-overlay">
                    <div className="miss-sheet" role="dialog" aria-modal="true">
                        <p className="miss-q">{`${t.missedAsk} ${prayerLabel(missedAsk[0])}؟`}</p>
                        <div className="miss-actions">
                            <FileButton variant="primary" onClick={() => answerMissed(true)}>
                                {t.missedYes}
                            </FileButton>
                            <FileButton variant="secondary" onClick={() => answerMissed(false)}>
                                {t.missedNo}
                            </FileButton>
                        </div>
                    </div>
                </div>
            ) : null}

            {remindLeft ? (
                <Callout title={`${t.remindTitle} — ${prayerLabel(remindLeft.key)}`} tone="note">
                    <p className="sal-callout-line">
                        {t.iqamaIn}{' '}
                        <bdi dir="ltr">
                            {lang === 'ar' ? arabicNumber(Math.max(1, Math.ceil(remindLeft.left / 60000))) : Math.max(1, Math.ceil(remindLeft.left / 60000))}
                        </bdi>{' '}
                        {t.minWord} {t.onWord} {prayerLabel(remindLeft.key)}
                    </p>
                    {noticeActions(
                        () => setMutedPre(`${todayKey}-${remindLeft.key}`),
                        () => setHiddenPre(`${todayKey}-${remindLeft.key}`),
                    )}
                </Callout>
            ) : null}

            {iqamaLeft ? (
                <Callout title={`${t.iqamaNow} — ${prayerLabel(iqamaLeft.key)}`} tone="note">
                    <p className="sal-callout-line">
                        {t.iqamaIn}{' '}
                        <bdi dir="ltr">
                            {lang === 'ar' ? arabicNumber(formatCountdown(iqamaLeft.left)) : formatCountdown(iqamaLeft.left)}
                        </bdi>
                    </p>
                    {noticeActions(
                        () => {
                            const el = iqamaRef.current;
                            if (el) el.pause();
                            setMutedIqama(`${todayKey}-${iqamaLeft.key}`);
                        },
                        () => setHiddenIqama(`${todayKey}-${iqamaLeft.key}`),
                    )}
                </Callout>
            ) : null}

            {alert ? (
                <Callout title={`${t.adhanTitle} ${prayerLabel(alert.key)}`} tone="note">
                    <p className="sal-callout-line">
                        <bdi dir="ltr">{clockIn(alert.at, tz, lang)}</bdi>
                    </p>
                    {adhanOn ? (
                        <div className="sal-callout-actions">
                            {adhanPlaying ? (
                                <FileButton compact variant="secondary" onClick={stopAdhan}>
                                    {t.adhanStop}
                                </FileButton>
                            ) : (
                                <FileButton compact variant="secondary" onClick={playAdhan}>
                                    {adhanBlocked ? t.adhanAtTime : t.adhanTest}
                                </FileButton>
                            )}
                            <span className="sal-note">{muezzinOf(muezzinId)[lang === 'ar' ? 'ar' : 'en']}</span>
                        </div>
                    ) : null}
                    {noticeActions(
                        () => {
                            stopAdhan();
                            setAlert(null);
                        },
                        () => setAlert(null),
                    )}
                </Callout>
            ) : null}


            <audio ref={iqamaRef} preload="auto" />

            <audio ref={wavesRef} src={preAdhanSrc} preload="none" />

            <audio ref={duaRef} src="/audio/adhan-dua.mp3" preload="none" onEnded={() => {
                duaPlaying.current = false;
                setAdhanPlaying(false);
                releaseVolumeKeys();
            }} onPause={() => {
                if (!duaPlaying.current) return;
                duaPlaying.current = false;
                setAdhanPlaying(false);
                releaseVolumeKeys();
            }} />

            <audio
                ref={adhanRef}
                src={muezzinOf(muezzinId).file}
                preload="none"
                onPlay={() => {
                    holdVolumeKeys();
                    setAdhanPlaying(true);
                }}
                onEnded={() => {
                    // The adhan ran to its end: the dua follows on its own, on the same volume and
                    // with the same stop button still up.
                    if (adhanDua) {
                        playDuaAfterAdhan();
                        return;
                    }
                    setAdhanPlaying(false);
                    releaseVolumeKeys();
                }}
                onPause={() => {
                    if (duaPlaying.current) return;
                    setAdhanPlaying(false);
                    releaseVolumeKeys();
                }}
            />

            {sheetOpen ? khatmaSheetPage : detailOpen && khatmaDetailPage ? khatmaDetailPage : <Routes>
                <Route path="/" element={homePage} />
                <Route path="/times" element={timesPage} />
                <Route path="/quran" element={quranPage} />
                <Route path="/quran/read" element={quranReadPage} />
                <Route path="/quran/listen" element={quranListenPage} />
                <Route path="/adhkar" element={adhkarPage} />
                {ADHKAR.map((item) => (
                    <Route key={item.id} path={`/adhkar/${item.id}`} element={adhkarSectionPage(item.id)} />
                ))}
                <Route path="/adhkar/tasbih" element={adhkarSectionPage('tasbih')} />
                <Route path="/qibla" element={qiblaPage} />
                <Route path="/log" element={logPage} />
                <Route path="/stats" element={statsPage} />
                <Route path="/settings" element={settingsPage} />
                <Route path="/settings/lang" element={settingsLangPage} />
                <Route path="/settings/place" element={settingsPlacePage} />
                <Route path="/settings/theme" element={settingsThemePage} />
                <Route path="/settings/adhan" element={settingsAdhanPage} />
                <Route path="/settings/friday" element={settingsFridayPage} />
                <Route path="/settings/track" element={settingsTrackPage} />
                <Route path="/settings/night" element={settingsNightPage} />
                <Route path="/settings/adhkar" element={settingsAdhkarPage} />
                <Route path="/settings/about" element={settingsAboutPage} />
            </Routes>}

            {path === '/quran/read' || path === '/quran/listen' ? null : <PlayBar s={t} lang={lang} />}

            <AdhkarBar
                s={t}
                lang={lang}
                ready={path.indexOf('/adhkar') === 0}
                section={path.startsWith('/adhkar/') && (path.slice('/adhkar/'.length) === 'sabah' || path.slice('/adhkar/'.length) === 'masaa') ? (path.slice('/adhkar/'.length) as 'sabah' | 'masaa') : null}
            />

            {canPin ? <BottomTabs path={path} lang={lang} hidden={tabsHidden} onTab={closeOverlays} /> : null}

            </div>
        </FileCard>
    );
}
