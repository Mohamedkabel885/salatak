import { MUEZZINS } from './adhan';

// The phone's own alarms. Inside the APK the web build hands Android the same times it works
// out for the page, so the adhan and the reminder arrive with the app closed. In the browser
// there is no plugin, and every call here does nothing at all.

type NativeAlarm = { at: number; label: string; adhan: string; dua?: string; text?: string };

/** The dua after the adhan. It ships at this path or it does not play at all. */
// No leading slash: the service reads a bare path straight out of the APK's assets, which is the
// path it has always handled. A slash would send it looking for a file on the disk instead.
export const ADHAN_DUA_FILE = 'audio/adhan-dua.mp3';

export type AlarmSettings = {
    lat: number;
    lng: number;
    tz: string;
    fajrAngle: number;
    ishaAngle: number | null;
    ishaMinutes: number;
    asrFactor: number;
    offsets: Record<string, number>;
    remindEach: Record<string, { on: boolean; lead: number }>;
    iqamaOn: boolean;
    iqamaMin: number;
    adhanOn: boolean;
    adhan: string;
    dua: string;
    preAdhan: string;
    days: number;
};

type SalatakPlugin = {
    saveAlarmSettings?: (options: { settings: AlarmSettings }) => Promise<{ scheduled?: number; exact?: boolean; lastPlan?: number }>;
    schedule: (options: { alarms: NativeAlarm[] }) => Promise<void>;
    cancel: () => Promise<void>;
    canScheduleExact: () => Promise<{ allowed: boolean }>;
    status: () => Promise<{ ignoring: boolean; notifications: boolean; exact?: boolean; scheduled?: number; next?: number; adhanError?: string; overlay?: boolean; holdTrace?: string; lastFired?: number; lastFiredLabel?: string; lastPlan?: number; planCounts?: { adhan?: number; remind?: number; iqama?: number; perDay?: number[]; exact?: boolean } }>;
    overlayStatus: () => Promise<{ allowed: boolean }>;
    requestOverlay: () => Promise<void>;
    requestIgnoreBattery: () => Promise<void>;
    requestExact: () => Promise<void>;
    requestNotifications: () => Promise<void>;
    holdVolume: () => Promise<void>;
    releaseVolume: () => Promise<void>;
    addListener?: (event: string, callback: () => void) => Promise<{ remove: () => void }> | void;
};

export type NativePower = {
    ignoring: boolean;
    notifications: boolean;
    /** Whether the adhan screen may come up over whatever else is open. */
    overlay?: boolean;
    /** The last thing the hold went through, written by the wrapper for the next failure. */
    holdTrace?: string;
    /** False when the phone refused an exact alarm and the adhan will be late. */
    exact?: boolean;
    scheduled?: number;
    /** When the nearest alarm still ahead is due, or 0 when none is booked. */
    next?: number;
    /** When an alarm last actually arrived, and which prayer it was. */
    lastFired?: number;
    lastFiredLabel?: string;
    /** When the phone last worked the week out for itself. */
    lastPlan?: number;
    adhanError?: string;
};

function plugin(): SalatakPlugin | null {
    const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, SalatakPlugin> } }).Capacitor;
    const found = cap?.Plugins?.Salatak;
    return found ?? null;
}

export function adhanFileFor(muezzinId: string): string {
    const file = MUEZZINS.find((item) => item.id === muezzinId)?.file ?? MUEZZINS[0]?.file ?? '';
    // The path stays relative on purpose: the file ships inside the APK and the service reads it
    // from there. An absolute URL here would point at the page's own scheme (https://localhost),
    // which the phone's media player cannot open, and the adhan would arrive silent.
    return file.replace(/^\.\//, '');
}

/**
 * Hands the phone the settings and lets it work the week out itself: the place, the method, the
 * offsets and the lead times. From here the alarms do not depend on this page being opened again.
 */
export function sendAlarmSettings(settings: AlarmSettings): void {
    const api = plugin();
    if (!api || typeof api.saveAlarmSettings !== 'function') return;
    void api.saveAlarmSettings({ settings }).catch(() => undefined);
}

/** Hands the next alarms to Android. A no-op in the browser, and never throws. */
export function scheduleNativeAlarms(alarms: NativeAlarm[]): void {
    const api = plugin();
    if (!api) return;
    const soon = alarms.filter((item) => item.at > Date.now() - 60000).sort((a, b) => a.at - b.at);
    void api.schedule({ alarms: soon.slice(0, 70) }).catch(() => undefined);
}

export type NativeTest = { at: number; exact: boolean; notifications: boolean };

/**
 * The settings button: one alarm thirty seconds out, through the same receiver, service and sound
 * as a real prayer. It comes back with what the phone allowed, so the row can name the reason when
 * nothing arrives instead of leaving him guessing.
 */
export async function testNativeAlert(options: { label: string; adhan: string; dua: string }): Promise<NativeTest | null> {
    const api = plugin() as (SalatakPlugin & { testAlert?: (input: { label: string; adhan: string; dua: string; seconds?: number }) => Promise<{ at?: number; exact?: boolean; notifications?: boolean }> }) | null;
    if (!api || typeof api.testAlert !== 'function') return null;
    try {
        const state = await api.testAlert({ ...options, seconds: 30 });
        return { at: Number(state?.at ?? 0), exact: Boolean(state?.exact), notifications: Boolean(state?.notifications) };
    } catch {
        return null;
    }
}

export function cancelNativeAlarms(): void {
    const api = plugin();
    if (!api) return;
    void api.cancel().catch(() => undefined);
}

/** Whether this build is running inside the phone wrapper at all. */
export function nativeAvailable(): boolean {
    return plugin() !== null;
}

/** What the phone allows right now: the battery exemption and notifications. */
export async function nativePowerStatus(): Promise<NativePower | null> {
    const api = plugin();
    if (!api) return null;
    try {
        const state = await api.status();
        // Every field the service writes comes through: an exact alarm the phone refused, how many
        // alarms are held, and the last reason the adhan could not play. Dropping them here is what
        // would leave the screen saying nothing while the phone was telling it something.
        return {
            ignoring: Boolean(state?.ignoring),
            notifications: Boolean(state?.notifications),
            exact: typeof state?.exact === 'boolean' ? state.exact : undefined,
            scheduled: typeof state?.scheduled === 'number' ? state.scheduled : undefined,
            lastFired: typeof state?.lastFired === 'number' && state.lastFired > 0 ? state.lastFired : undefined,
            lastFiredLabel: typeof state?.lastFiredLabel === 'string' ? state.lastFiredLabel : undefined,
            lastPlan: typeof state?.lastPlan === 'number' && state.lastPlan > 0 ? state.lastPlan : undefined,
            planCounts: state?.planCounts && typeof state.planCounts === 'object' ? state.planCounts : undefined,
            next: typeof state?.next === 'number' ? state.next : undefined,
            adhanError: typeof state?.adhanError === 'string' && state.adhanError ? state.adhanError : undefined,
            overlay: typeof state?.overlay === 'boolean' ? state.overlay : undefined,
            holdTrace: typeof state?.holdTrace === 'string' && state.holdTrace ? state.holdTrace : undefined,
        };
    } catch {
        return null;
    }
}

/** Opens the screen that allows exact alarms; without it every alarm can be hours late. */
export function requestExactAlarms(): void {
    const api = plugin();
    if (!api || typeof api.requestExact !== 'function') return;
    void api.requestExact().catch(() => undefined);
}

/** Opens the system screen that exempts the app from battery optimisation. */
export function requestBatteryExemption(): void {
    const api = plugin();
    if (!api) return;
    void api.requestIgnoreBattery().catch(() => undefined);
}

/** Sends him to the row that lets the adhan screen come up over other apps. */
export function requestOverlayPermission(): void {
    const api = plugin();
    if (!api) return;
    void api.requestOverlay().catch(() => undefined);
}

/** Opens the system screen where this app's notifications are switched on. */
export function openNotificationSettings(): void {
    const api = plugin() as (SalatakPlugin & { openNotificationSettings?: () => Promise<void> }) | null;
    if (!api || typeof api.openNotificationSettings !== 'function') return;
    void api.openNotificationSettings().catch(() => undefined);
}

/** Asks for notifications on Android 13 and later. */
export function requestNotificationPermission(): void {
    const api = plugin();
    if (!api || typeof api.requestNotifications !== 'function') return;
    void api.requestNotifications().catch(() => undefined);
}

// The volume keys stop the adhan. The alarm plays in the Android service, which holds the keys
// itself; the sound the app plays in the page needs the same keys, so the page takes them while
// it is playing and gives them back when it stops.
export function holdVolumeKeys(): void {
    const api = plugin();
    if (!api) return;
    void api.holdVolume().catch(() => undefined);
}

export function releaseVolumeKeys(): void {
    const api = plugin();
    if (!api) return;
    void api.releaseVolume().catch(() => undefined);
}

/** Fires when a volume key is pressed while the app is playing the adhan. Returns an unsubscribe. */
export function onVolumeKey(handler: () => void): () => void {
    const api = plugin();
    if (!api || !api.addListener) return () => undefined;
    const started = api.addListener('volumeKey', handler);
    if (started && typeof started.then === 'function') {
        started.then((handle) => {
            if (handle && typeof handle.remove === 'function') handle.remove();
        }).catch(() => undefined);
    }
    return () => undefined;
}

// The colour behind the page, inside the phone wrapper. A frame the WebView has not painted yet
// shows this instead of the black window it would otherwise show, and it follows the app's theme.
export function setNativeSurface(color: string): void {
    const api = plugin() as (SalatakPlugin & { setSurface?: (options: { color: string }) => Promise<void> }) | null;
    if (!api || typeof api.setSurface !== 'function') return;
    void api.setSurface({ color }).catch(() => undefined);
}

/**
 * Tells the wrapper that a sheet is open. The page's own dialog stops the page underneath, but the
 * wrapper measures touches itself and would still turn pages and open the panel behind it.
 */
export function setNativeModal(open: boolean): void {
    const api = plugin() as (SalatakPlugin & { setModal?: (options: { open: boolean }) => Promise<void> }) | null;
    if (!api || typeof api.setModal !== 'function') return;
    void api.setModal({ open }).catch(() => undefined);
}
