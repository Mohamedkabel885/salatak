package com.salatak.app;

import java.util.Calendar;
import java.util.TimeZone;

/**
 * The five prayer times, worked out on the phone itself. This is the same arithmetic the page uses
 * (the sun's declination and equation of time, three passes so the angles settle), ported line for
 * line so a time computed here and a time computed there are the same minute.
 */
public final class PrayerTimes {

    private static final double D2R = Math.PI / 180.0;

    public static final class Times {
        public double fajr;
        public double sunrise;
        public double dhuhr;
        public double asr;
        public double maghrib;
        public double isha;
    }

    private PrayerTimes() {
    }

    private static double sin(double d) {
        return Math.sin(d * D2R);
    }

    private static double cos(double d) {
        return Math.cos(d * D2R);
    }

    private static double tan(double d) {
        return Math.tan(d * D2R);
    }

    private static double arcsin(double x) {
        return Math.asin(x) / D2R;
    }

    private static double arccos(double x) {
        return Math.acos(Math.min(1, Math.max(-1, x))) / D2R;
    }

    private static double arctan2(double y, double x) {
        return Math.atan2(y, x) / D2R;
    }

    private static double arccot(double x) {
        return Math.atan(1 / x) / D2R;
    }

    private static double fix(double a, double b) {
        double v = a - b * Math.floor(a / b);
        return v < 0 ? v + b : v;
    }

    private static double fixAngle(double a) {
        return fix(a, 360);
    }

    private static double fixHour(double a) {
        return fix(a, 24);
    }

    private static double julian(int y, int m, int d) {
        double year = y;
        double month = m;
        if (month <= 2) {
            year -= 1;
            month += 12;
        }
        double a = Math.floor(year / 100);
        double b = 2 - a + Math.floor(a / 4);
        return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + d + b - 1524.5;
    }

    private static double[] sunPosition(double jd) {
        double d = jd - 2451545.0;
        double g = fixAngle(357.529 + 0.98560028 * d);
        double q = fixAngle(280.459 + 0.98564736 * d);
        double l = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
        double e = 23.439 - 0.00000036 * d;
        double ra = arctan2(cos(e) * sin(l), cos(l)) / 15;
        return new double[]{arcsin(sin(e) * sin(l)), q / 15 - fixHour(ra)};
    }

    /** Minutes east of UTC for a zone at an instant, daylight saving included. */
    public static int zoneOffsetMinutes(String zoneId, long instant) {
        try {
            TimeZone zone = zoneId == null || zoneId.isEmpty() ? TimeZone.getDefault() : TimeZone.getTimeZone(zoneId);
            return zone.getOffset(instant) / 60000;
        } catch (Exception broken) {
            return TimeZone.getDefault().getOffset(instant) / 60000;
        }
    }

    /** The instant of a wall-clock hour in a zone on a date. */
    public static long instantOf(int y, int m, int d, double hours, int offsetMin) {
        Calendar calendar = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        calendar.clear();
        calendar.set(y, m - 1, d, 0, 0, 0);
        // Rounded to the minute: the page prints the same times by rounding the same hours, and an
        // alarm that fires at 11:49:59 would show as 11:49 on one screen and 11:50 on the other.
        return calendar.getTimeInMillis() + Math.round(hours * 60.0) * 60000L - offsetMin * 60000L;
    }

    private static Times solarTimes(int y, int m, int d, double lat, double lng, double fajrAngle,
                                    Double ishaAngle, int ishaMinutes, double asrFactor, int offsetMin) {
        double tz = offsetMin / 60.0;
        double jDate = julian(y, m, d) - lng / (15 * 24);

        double[] guess = {5, 6, 12, 13, 18, 18};
        double[] out = {5, 6, 12, 13, 18, 18};

        for (int i = 0; i < 3; i += 1) {
            double[] p = new double[6];
            for (int k = 0; k < 6; k += 1) p[k] = guess[k] / 24.0;
            double[] next = new double[6];
            next[0] = angleTime(fajrAngle, p[0], true, jDate, lat);
            next[1] = angleTime(0.833, p[1], true, jDate, lat);
            next[2] = midDay(p[2], jDate);
            next[3] = asrTime(asrFactor, p[3], jDate, lat);
            next[4] = angleTime(0.833, p[4], false, jDate, lat);
            next[5] = ishaAngle == null
                    ? next[4] + ishaMinutes / 60.0
                    : angleTime(ishaAngle, p[5], false, jDate, lat);
            out = next;
            guess = next.clone();
        }

        double shift = tz - lng / 15;
        Times times = new Times();
        times.fajr = fixHour(out[0] + shift);
        times.sunrise = fixHour(out[1] + shift);
        times.dhuhr = fixHour(out[2] + shift);
        times.asr = fixHour(out[3] + shift);
        times.maghrib = fixHour(out[4] + shift);
        times.isha = fixHour(out[5] + shift);
        return times;
    }

    private static double midDay(double t, double jDate) {
        return fixHour(12 - sunPosition(jDate + t / 24)[1]);
    }

    private static double angleTime(double angle, double t, boolean beforeNoon, double jDate, double lat) {
        double declination = sunPosition(jDate + t / 24)[0];
        double noon = midDay(t, jDate);
        double ratio = (-sin(angle) - sin(declination) * sin(lat)) / (cos(declination) * cos(lat));
        double hours = arccos(ratio) / 15;
        return noon + (beforeNoon ? -hours : hours);
    }

    private static double asrTime(double asrFactor, double t, double jDate, double lat) {
        double declination = sunPosition(jDate + t / 24)[0];
        return angleTime(-arccot(asrFactor + tan(Math.abs(lat - declination))), t, false, jDate, lat);
    }

    /** The day's times as wall-clock hours in the place's own zone. */
    public static Times forDate(int y, int m, int d, double lat, double lng, String zoneId,
                                double fajrAngle, Double ishaAngle, int ishaMinutes, double asrFactor) {
        long noonInstant = instantOf(y, m, d, 12, 0);
        int offsetMin = zoneOffsetMinutes(zoneId, noonInstant);
        Times hours = solarTimes(y, m, d, lat, lng, fajrAngle, ishaAngle, ishaMinutes, asrFactor, offsetMin);
        long probe = instantOf(y, m, d, hours.fajr, offsetMin);
        int probeOffset = zoneOffsetMinutes(zoneId, probe);
        if (probeOffset != offsetMin) {
            hours = solarTimes(y, m, d, lat, lng, fajrAngle, ishaAngle, ishaMinutes, asrFactor, probeOffset);
        }
        return hours;
    }

    /** The same times as absolute instants. */
    public static long[] instants(int y, int m, int d, double lat, double lng, String zoneId,
                                  double fajrAngle, Double ishaAngle, int ishaMinutes, double asrFactor) {
        long noonInstant = instantOf(y, m, d, 12, 0);
        int offsetMin = zoneOffsetMinutes(zoneId, noonInstant);
        Times hours = solarTimes(y, m, d, lat, lng, fajrAngle, ishaAngle, ishaMinutes, asrFactor, offsetMin);
        long probe = instantOf(y, m, d, hours.fajr, offsetMin);
        int probeOffset = zoneOffsetMinutes(zoneId, probe);
        if (probeOffset != offsetMin) {
            offsetMin = probeOffset;
            hours = solarTimes(y, m, d, lat, lng, fajrAngle, ishaAngle, ishaMinutes, asrFactor, offsetMin);
        }
        return new long[]{
                instantOf(y, m, d, hours.fajr, offsetMin),
                instantOf(y, m, d, hours.sunrise, offsetMin),
                instantOf(y, m, d, hours.dhuhr, offsetMin),
                instantOf(y, m, d, hours.asr, offsetMin),
                instantOf(y, m, d, hours.maghrib, offsetMin),
                instantOf(y, m, d, hours.isha, offsetMin),
        };
    }
}
