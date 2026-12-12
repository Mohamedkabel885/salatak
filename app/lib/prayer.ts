export type Coords = { lat: number; lng: number };

export type Method = {
    id: string;
    label?: string;
    fajrAngle: number;
    ishaAngle: number | null;
    ishaMinutes?: number;
};

export type DayTimes = {
    fajr: number;
    sunrise: number;
    dhuhr: number;
    asr: number;
    maghrib: number;
    isha: number;
};

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const D2R = Math.PI / 180;
const sin = (d: number) => Math.sin(d * D2R);
const cos = (d: number) => Math.cos(d * D2R);
const tan = (d: number) => Math.tan(d * D2R);
const arcsin = (x: number) => Math.asin(x) / D2R;
const arccos = (x: number) => Math.acos(Math.min(1, Math.max(-1, x))) / D2R;
const arctan2 = (y: number, x: number) => Math.atan2(y, x) / D2R;
const arccot = (x: number) => Math.atan(1 / x) / D2R;

function fix(a: number, b: number) {
    const v = a - b * Math.floor(a / b);
    return v < 0 ? v + b : v;
}
const fixAngle = (a: number) => fix(a, 360);
const fixHour = (a: number) => fix(a, 24);

function julian(y: number, m: number, d: number) {
    let year = y;
    let month = m;
    if (month <= 2) {
        year -= 1;
        month += 12;
    }
    const a = Math.floor(year / 100);
    const b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + d + b - 1524.5;
}

function sunPosition(jd: number) {
    const d = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * d);
    const q = fixAngle(280.459 + 0.98564736 * d);
    const l = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
    const e = 23.439 - 0.00000036 * d;
    const ra = arctan2(cos(e) * sin(l), cos(l)) / 15;
    return { declination: arcsin(sin(e) * sin(l)), equation: q / 15 - fixHour(ra) };
}

/** Minutes east of UTC for an IANA zone at a given instant, DST included. */
export function zoneOffsetMinutes(timeZone: string, instant: number) {
    try {
        const fmt = new Intl.DateTimeFormat('en-US', {
            timeZone,
            hourCycle: 'h23',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
        const parts: Record<string, string> = {};
        for (const part of fmt.formatToParts(new Date(instant))) {
            if (part.type !== 'literal') parts[part.type] = part.value;
        }
        const asUtc = Date.UTC(
            Number(parts.year),
            Number(parts.month) - 1,
            Number(parts.day),
            Number(parts.hour),
            Number(parts.minute),
            Number(parts.second),
        );
        return Math.round((asUtc - instant) / 60000);
    } catch {
        return -new Date(instant).getTimezoneOffset();
    }
}

export type LocalDate = { y: number; m: number; d: number };

/** The calendar date a zone is on at a given instant. */
export function localDateIn(timeZone: string, instant: number): LocalDate {
    try {
        const fmt = new Intl.DateTimeFormat('en-US', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        });
        const parts: Record<string, string> = {};
        for (const part of fmt.formatToParts(new Date(instant))) {
            if (part.type !== 'literal') parts[part.type] = part.value;
        }
        return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day) };
    } catch {
        const now = new Date(instant);
        return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
    }
}

export function addDays(date: LocalDate, days: number): LocalDate {
    const next = new Date(Date.UTC(date.y, date.m - 1, date.d + days));
    return { y: next.getUTCFullYear(), m: next.getUTCMonth() + 1, d: next.getUTCDate() };
}

/** Prayer times as decimal hours on the wall clock of the place's own zone. */
function solarTimes(date: LocalDate, coords: Coords, method: Method, asrFactor: number, offsetMin: number): DayTimes {
    const tz = offsetMin / 60;
    const jDate = julian(date.y, date.m, date.d) - coords.lng / (15 * 24);
    const lat = coords.lat;

    const decl = (t: number) => sunPosition(jDate + t / 24).declination;
    const midDay = (t: number) => fixHour(12 - sunPosition(jDate + t / 24).equation);
    const angleTime = (angle: number, t: number, beforeNoon: boolean) => {
        const d = decl(t);
        const noon = midDay(t);
        const ratio = (-sin(angle) - sin(d) * sin(lat)) / (cos(d) * cos(lat));
        const hours = arccos(ratio) / 15;
        return noon + (beforeNoon ? -hours : hours);
    };
    const asrTime = (t: number) => {
        const d = decl(t);
        return angleTime(-arccot(asrFactor + tan(Math.abs(lat - d))), t, false);
    };

    let guess = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
    let out = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };

    for (let i = 0; i < 3; i += 1) {
        const p = {
            fajr: guess.fajr / 24,
            sunrise: guess.sunrise / 24,
            dhuhr: guess.dhuhr / 24,
            asr: guess.asr / 24,
            sunset: guess.sunset / 24,
            isha: guess.isha / 24,
        };
        out = {
            fajr: angleTime(method.fajrAngle, p.fajr, true),
            sunrise: angleTime(0.833, p.sunrise, true),
            dhuhr: midDay(p.dhuhr),
            asr: asrTime(p.asr),
            sunset: angleTime(0.833, p.sunset, false),
            isha: 0,
        };
        out.isha =
            method.ishaAngle === null
                ? out.sunset + (method.ishaMinutes ?? 90) / 60
                : angleTime(method.ishaAngle, p.isha, false);
        guess = { ...out };
    }

    const shift = tz - coords.lng / 15;
    return {
        fajr: fixHour(out.fajr + shift),
        sunrise: fixHour(out.sunrise + shift),
        dhuhr: fixHour(out.dhuhr + shift),
        asr: fixHour(out.asr + shift),
        maghrib: fixHour(out.sunset + shift),
        isha: fixHour(out.isha + shift),
    };
}

export type DaySchedule = {
    date: LocalDate;
    offsetMin: number;
    hours: DayTimes;
    instants: DayTimes;
};

/** Absolute instant of a wall-clock hour in a zone on a date. */
export function instantOf(date: LocalDate, hours: number, offsetMin: number) {
    return Date.UTC(date.y, date.m - 1, date.d, 0, 0, 0, 0) + hours * 3600000 - offsetMin * 60000;
}

export function scheduleFor(
    date: LocalDate,
    coords: Coords,
    timeZone: string,
    method: Method,
    asrFactor: number,
): DaySchedule {
    let offsetMin = zoneOffsetMinutes(timeZone, Date.UTC(date.y, date.m - 1, date.d, 12, 0, 0));
    let hours = solarTimes(date, coords, method, asrFactor, offsetMin);
    // A clock change can land between noon and a prayer: settle on the offset
    // that the prayers themselves fall under, then recompute once.
    const probe = instantOf(date, hours.fajr, offsetMin);
    const probeOffset = zoneOffsetMinutes(timeZone, probe);
    if (probeOffset !== offsetMin) {
        offsetMin = probeOffset;
        hours = solarTimes(date, coords, method, asrFactor, offsetMin);
    }
    const instants = {
        fajr: instantOf(date, hours.fajr, offsetMin),
        sunrise: instantOf(date, hours.sunrise, offsetMin),
        dhuhr: instantOf(date, hours.dhuhr, offsetMin),
        asr: instantOf(date, hours.asr, offsetMin),
        maghrib: instantOf(date, hours.maghrib, offsetMin),
        isha: instantOf(date, hours.isha, offsetMin),
    };
    return { date, offsetMin, hours, instants };
}

const KAABA: Coords = { lat: 21.4225, lng: 39.8262 };

/** Bearing to the Kaaba in degrees from true north, clockwise. */
export function qiblaBearing(coords: Coords) {
    const dLng = (KAABA.lng - coords.lng) * D2R;
    const y = Math.sin(dLng);
    const x = cos(coords.lat) * tan(KAABA.lat) - sin(coords.lat) * Math.cos(dLng);
    return fixAngle(arctan2(y, x));
}

export function formatCountdown(ms: number) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function utcLabel(offsetMin: number) {
    const sign = offsetMin < 0 ? '-' : '+';
    const abs = Math.abs(offsetMin);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}

export function dayKey(date: LocalDate) {
    return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
}
