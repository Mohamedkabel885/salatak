// In-app updates for the phone build. The site writes version.json next to itself after every
// build; the app compares it with its own versionCode and offers the new APK. In a browser there
// is no plugin, so none of this runs.

import { downloadApk, sha256, toBase64 } from './apkDownload';

const VERSION_URL = 'https://mohamedkabel885.github.io/salatak/version.json';

export type UpdateInfo = { versionCode: number; versionName: string; apk: string; sha256?: string; size?: number };

type InstallResult = { started?: boolean; needsPermission?: boolean; failed?: boolean };

type SalatakUpdatePlugin = {
    getVersionCode: () => Promise<{ versionCode: number; versionName: string }>;
    /** Bytes of a half-finished download already on the device. */
    partialSize?: () => Promise<{ bytes: number }>;
    /** Adds one piece to that file. */
    appendPartial?: (options: { data: string }) => Promise<void>;
    /** Throws the half-finished file away. */
    resetPartial?: () => Promise<void>;
    /** Hands the finished file to the installer. */
    installPartial?: () => Promise<InstallResult>;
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
            sha256: typeof data.sha256 === 'string' ? data.sha256.toLowerCase() : undefined,
            size: Number(data.size) > 0 ? Number(data.size) : undefined,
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

export type { UpdateProgress as InstallProgress } from './updateLabel';

/**
 * Downloads the APK ourselves, resuming from whatever the last attempt left on the device, checks
 * it is whole (and matches the published checksum when the site gives one), then hands it to the
 * installer. A cut connection pauses it instead of starting over.
 */
import type { UpdateProgress } from './updateLabel';

export async function installUpdate(
    url: string,
    onProgress?: (progress: UpdateProgress) => void,
    expectedSha256?: string,
    knownSize?: number,
): Promise<InstallResult> {
    const api = plugin();
    if (!api) return { failed: true };
    if (!api.partialSize || !api.appendPartial || !api.resetPartial || !api.installPartial) {
        return { failed: true };
    }
    const hash = sha256();
    try {
        const result = await downloadApk(url, {
            store: {
                size: async () => {
                    try {
                        const answer = await api.partialSize!();
                        return Math.max(0, Number(answer?.bytes) || 0);
                    } catch {
                        return 0;
                    }
                },
                append: async (bytes) => {
                    await api.appendPartial!({ data: toBase64(bytes) });
                },
                reset: async () => {
                    await api.resetPartial!();
                },
            },
            onChunk: (chunk) => hash.update(chunk),
            knownTotal: Number(knownSize) > 0 ? Number(knownSize) : undefined,
            onReport: (report) => {
                const total = Number(report.total) || 0;
                const bytes = Number(report.bytes) || 0;
                onProgress?.({
                    stage: report.stage,
                    fraction: total > 0 ? Math.min(1, bytes / total) : null,
                    bytes,
                    total,
                });
            },
        });
        onProgress?.({ stage: 'checking', fraction: 1, bytes: 0, total: 0 });
        if (result.total > 0 && result.bytes !== result.total) {
            await api.resetPartial();
            return { failed: true };
        }
        if (expectedSha256 && hash.hex() !== expectedSha256) {
            // The file arrived but is not the file that was published: nothing is installed, and
            // what came down is thrown away so the next try starts clean.
            await api.resetPartial();
            return { failed: true };
        }
        onProgress?.({ stage: 'installing', fraction: 1, bytes: 0, total: 0 });
        const installed = await api.installPartial();
        if (installed && installed.failed) {
            await api.resetPartial();
        }
        return installed ?? {};
    } catch (error) {
        console.error('update failed', error);
        return { failed: true };
    }
}
