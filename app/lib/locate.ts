// Working out where the phone is, in the order the page trusts:
// 1. the browser's own geolocation, when the viewer allows it;
// 2. an IP lookup over HTTPS (the origins declared in file.json), which is city-level at best;
// 3. nothing - the caller then keeps the place the reader picked.

export type Detected = {
    lat: number;
    lng: number;
    source: 'gps' | 'ip';
    /** The city the service named, when it named one. */
    hint?: string;
};

const IP_SERVICES = ['https://ipwho.is/', 'https://ipapi.co/json/'];

function gps(timeoutMs: number): Promise<Detected | null> {
    return new Promise((resolve) => {
        const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
        if (!geo) {
            resolve(null);
            return;
        }
        let settled = false;
        const done = (value: Detected | null) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };
        // A frame without the geolocation permission answers with an error straight away; the
        // timer covers a viewer that never answers at all.
        window.setTimeout(() => done(null), timeoutMs);
        try {
            geo.getCurrentPosition(
                (position) =>
                    done({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        source: 'gps',
                    }),
                () => done(null),
                { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 600000 },
            );
        } catch {
            done(null);
        }
    });
}

async function ipLookup(): Promise<Detected | null> {
    // With no connection there is nothing to ask, and a request that hangs would hold the
    // screen on "بنحدد مكانك" for nothing. The caller then keeps the place already saved.
    try {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    } catch {
        // a browser that will not say is treated as online
    }
    for (const url of IP_SERVICES) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? window.setTimeout(() => controller.abort(), 4500) : 0;
        try {
            const response = await fetch(url, {
                headers: { accept: 'application/json' },
                signal: controller ? controller.signal : undefined,
            });
            if (!response.ok) continue;
            const data = (await response.json()) as Record<string, unknown>;
            if (data && data.success === false) continue;
            const lat = Number(data.latitude ?? data.lat);
            const lng = Number(data.longitude ?? data.lon ?? data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
            const hint = typeof data.city === 'string' ? data.city : typeof data.region === 'string' ? data.region : undefined;
            return { lat, lng, source: 'ip', hint };
        } catch {
            // try the next service
        } finally {
            if (timer) window.clearTimeout(timer);
        }
    }
    return null;
}

/** Where the reader is, as precisely as the viewer allows. */
export async function detectLocation(timeoutMs = 7000): Promise<Detected | null> {
    const fromGps = await gps(timeoutMs);
    if (fromGps) return fromGps;
    return ipLookup();
}
