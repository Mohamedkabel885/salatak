import { MUEZZINS } from './adhan';

// The phone's own alarms. Inside the APK the web build hands Android the same times it works
// out for the page, so the adhan and the reminder arrive with the app closed. In the browser
// there is no plugin, and every call here does nothing at all.

type NativeAlarm = { at: number; label: string; adhan: string };

type SalatakPlugin = {
    schedule: (options: { alarms: NativeAlarm[] }) => Promise<void>;
    cancel: () => Promise<void>;
    canScheduleExact: () => Promise<{ allowed: boolean }>;
};

function plugin(): SalatakPlugin | null {
    const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, SalatakPlugin> } }).Capacitor;
    const found = cap?.Plugins?.Salatak;
    return found ?? null;
}

export function adhanFileFor(muezzinId: string): string {
    const file = MUEZZINS.find((item) => item.id === muezzinId)?.file ?? MUEZZINS[0]?.file ?? '';
    // The service reads a URL, so the app-relative path becomes an absolute one.
    return file ? `${window.location.origin}${file.replace(/^\.\//, '')}` : '';
}

/** Hands the next alarms to Android. A no-op in the browser, and never throws. */
export function scheduleNativeAlarms(alarms: NativeAlarm[]): void {
    const api = plugin();
    if (!api) return;
    const soon = alarms.filter((item) => item.at > Date.now() - 60000).sort((a, b) => a.at - b.at);
    void api.schedule({ alarms: soon.slice(0, 20) }).catch(() => undefined);
}

export function cancelNativeAlarms(): void {
    const api = plugin();
    if (!api) return;
    void api.cancel().catch(() => undefined);
}
