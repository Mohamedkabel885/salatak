// In-app updates for the phone build. The site writes version.json next to itself after every
// build; the app compares it with its own versionCode and offers the new APK. In a browser there
// is no plugin, so none of this runs.

const VERSION_URL = 'https://mohamedkabel885.github.io/salatak/version.json';

export type UpdateInfo = { versionCode: number; versionName: string; apk: string };

type InstallResult = { started?: boolean; needsPermission?: boolean; failed?: boolean };

type SalatakUpdatePlugin = {
    getVersionCode: () => Promise<{ versionCode: number; versionName: string }>;
    downloadAndInstall: (options: { url: string }) => Promise<InstallResult>;
    addListener?: (event: string, callback: (data: { received: number; total: number }) => void) => void;
};

function plugin(): SalatakUpdatePlugin | null {
    const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, SalatakUpdatePlugin> } }).Capacitor;
    return cap?.Plugins?.Salatak ?? null;
}

export function updateAvailable(): boolean {
    return plugin() !== null;
}

/** The version installed on the phone, or null in a browser. */
export async function installedVersion(): Promise<{ versionCode: number; versionName: string } | null> {
    const api = plugin();
    if (!api) return null;
    try {
        return await api.getVersionCode();
    } catch {
        return null;
    }
}

/** The version published on the site, or null when it cannot be read. */
export async function publishedVersion(): Promise<UpdateInfo | null> {
    try {
        const response = await fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) return null;
        const data = (await response.json()) as Partial<UpdateInfo>;
        if (typeof data.versionCode !== 'number' || typeof data.apk !== 'string') return null;
        return {
            versionCode: data.versionCode,
            versionName: typeof data.versionName === 'string' ? data.versionName : String(data.versionCode),
            apk: data.apk,
        };
    } catch {
        return null;
    }
}

/** The newer build, when the site has one; null when the phone is current or this is a browser. */
export async function checkForUpdate(): Promise<{ info: UpdateInfo; installed: number } | null> {
    if (!updateAvailable()) return null;
    const [mine, theirs] = await Promise.all([installedVersion(), publishedVersion()]);
    if (!mine || !theirs) return null;
    if (theirs.versionCode <= mine.versionCode) return null;
    return { info: theirs, installed: mine.versionCode };
}

/** Starts the download and the installer, reporting 0..1 while it runs. */
export async function installUpdate(url: string, onProgress?: (fraction: number) => void): Promise<InstallResult> {
    const api = plugin();
    if (!api) return { failed: true };
    if (api.addListener && onProgress) {
        void api.addListener('updateProgress', (data) => {
            if (data && data.total > 0) onProgress(Math.min(1, data.received / data.total));
        });
    }
    try {
        const result = await api.downloadAndInstall({ url });
        return result ?? {};
    } catch {
        return { failed: true };
    }
}
