package com.salatak.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/**
 * Works out the next week of prayer alarms on the phone itself and sets them, so the adhan, the
 * reminder before it and the iqama arrive whether or not the app has been opened. The page sends
 * the settings it already has (place, method, offsets, lead times); the arithmetic and the
 * scheduling are both done here.
 */
public final class AlarmPlanner {

    private static final String PREFS = "salatak_alarms";
    private static final String KEY_SETTINGS = "settings";
    private static final String KEY_LAST_PLAN = "last_plan";
    private static final String KEY_COUNTS = "plan_counts";
    private static final String[] PRAYERS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    private static final String[] LABELS = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};
    /** One slot a day, well outside the range the weekly list uses. */
    private static final int PLAN_REQUEST = 1850;
    /** The iqama's own clip, read straight out of the APK's assets. */
    private static final String IQAMA_CLIP = "audio/iqama/qad-qamat.mp3";

    private AlarmPlanner() {
    }

    public static void saveSettings(Context context, JSONObject settings) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_SETTINGS, settings == null ? "{}" : settings.toString())
                .apply();
    }

    public static JSONObject settings(Context context) {
        try {
            return new JSONObject(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_SETTINGS, "{}"));
        } catch (Exception broken) {
            return new JSONObject();
        }
    }

    /** How many of each kind went in, and how many per day: the settings row says where the week is short. */
    public static JSONObject counts(Context context) {
        try {
            return new JSONObject(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_COUNTS, "{}"));
        } catch (Exception broken) {
            return new JSONObject();
        }
    }

    public static long lastPlanAt(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(KEY_LAST_PLAN, 0L);
    }

    /** Recomputes the week and hands it to AlarmManager. Safe to call from anywhere, any number of times. */
    public static int plan(Context context) {
        JSONObject config = settings(context);
        double lat = config.optDouble("lat", Double.NaN);
        double lng = config.optDouble("lng", Double.NaN);
        if (Double.isNaN(lat) || Double.isNaN(lng)) {
            // No place yet: nothing can be computed, and pretending otherwise would set alarms at
            // the wrong minute. The page sends the place the moment it has one.
            // Nothing can be computed without a place, and an old list left on the phone would go
            // on firing alarms that no longer match anything. It is cleared rather than replayed.
            AlarmStore.save(context, new JSONArray());
            AlarmStore.noteError(context, "لا يوجد مكان محفوظ");
            return 0;
        }
        String zone = config.optString("tz", "");
        double fajrAngle = config.optDouble("fajrAngle", 19.5);
        double ishaAngleValue = config.optDouble("ishaAngle", Double.NaN);
        Double ishaAngle = Double.isNaN(ishaAngleValue) ? null : ishaAngleValue;
        int ishaMinutes = config.optInt("ishaMinutes", 90);
        double asrFactor = config.optDouble("asrFactor", 1.0);
        boolean adhanOn = config.optBoolean("adhanOn", true);
        String adhanFile = config.optString("adhan", "");
        String duaFile = config.optString("dua", "");
        String preFile = config.optString("preAdhan", "");
        boolean iqamaOn = config.optBoolean("iqamaOn", false);
        JSONObject offsets = config.optJSONObject("offsets");
        JSONObject remindEach = config.optJSONObject("remindEach");
        JSONObject iqamaMin = config.optJSONObject("iqamaMin");
        int days = Math.max(1, Math.min(7, config.optInt("days", 7)));

        JSONArray list = new JSONArray();
        int[] counts = new int[3]; // adhan, reminder, iqama
        JSONArray perDay = new JSONArray();
        Calendar day = Calendar.getInstance();
        for (int i = 0; i < days; i += 1) {
            int y = day.get(Calendar.YEAR);
            int m = day.get(Calendar.MONTH) + 1;
            int d = day.get(Calendar.DAY_OF_MONTH);
            long[] at = PrayerTimes.instants(y, m, d, lat, lng, zone, fajrAngle, ishaAngle, ishaMinutes, asrFactor);
            int before = list.length();
            for (int k = 0; k < PRAYERS.length; k += 1) {
                String key = PRAYERS[k];
                long time = at[k == 0 ? 0 : k == 1 ? 2 : k == 2 ? 3 : k == 3 ? 4 : 5];
                int offset = offsets == null ? 0 : offsets.optInt(key, 0);
                time += offset * 60000L;
                if (adhanOn) {
                    if (put(list, time, LABELS[k], adhanFile, duaFile, "")) counts[0] += 1;
                }
                JSONObject remind = remindEach == null ? null : remindEach.optJSONObject(key);
                boolean remindOn = remind != null && remind.optBoolean("on", false);
                int lead = remind == null ? 0 : remind.optInt("lead", 0);
                if (remindOn && lead > 0) {
                    String text = "باقي " + lead + " دقيقة على " + LABELS[k];
                    if (put(list, time - lead * 60000L, LABELS[k], preFile, "", text)) counts[1] += 1;
                }
                if (iqamaOn) {
                    int minutes = iqamaMin == null ? 0 : iqamaMin.optInt(key, 0);
                    if (minutes > 0) {
                        // The iqama is a sound, not a line of text: قد قامت الصلاة ships in the APK.
                        if (put(list, time + minutes * 60000L, LABELS[k], IQAMA_CLIP, "", "")) counts[2] += 1;
                    }
                }
            }
            perDay.put(list.length() - before);
            day.add(Calendar.DAY_OF_MONTH, 1);
        }
        AlarmStore.save(context, list);
        boolean exact = AlarmStore.apply(context, list);
        AlarmStore.noteError(context, exact ? "" : "المنبهات غير دقيقة");
        try {
            JSONObject countsJson = new JSONObject();
            countsJson.put("adhan", counts[0]);
            countsJson.put("remind", counts[1]);
            countsJson.put("iqama", counts[2]);
            countsJson.put("perDay", perDay);
            countsJson.put("exact", exact);
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_COUNTS, countsJson.toString())
                    .putLong(KEY_LAST_PLAN, System.currentTimeMillis())
                    .apply();
        } catch (Exception ignored) {
            // the count is a diagnostic; losing it changes no alarm
        }
        scheduleNextPlan(context);
        return list.length();
    }

    private static boolean put(JSONArray list, long at, String label, String adhan, String dua, String text) {
        if (at <= System.currentTimeMillis()) return false;
        try {
            JSONObject item = new JSONObject();
            item.put("at", at);
            item.put("label", label);
            item.put("adhan", adhan == null ? "" : adhan);
            item.put("dua", dua == null ? "" : dua);
            item.put("text", text == null ? "" : text);
            list.put(item);
            return true;
        } catch (Exception ignored) {
            // an alarm that cannot be written is one alarm missing, not a crash
            return false;
        }
    }

    /** Plans again at five past midnight, so the far end of the week is always filled. */
    public static void scheduleNextPlan(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) return;
        Intent intent = new Intent(context, PlanReceiver.class);
        intent.setAction(PlanReceiver.ACTION_PLAN);
        PendingIntent pending = PendingIntent.getBroadcast(context, PLAN_REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Calendar next = Calendar.getInstance();
        next.add(Calendar.DAY_OF_MONTH, 1);
        next.set(Calendar.HOUR_OF_DAY, 0);
        next.set(Calendar.MINUTE, 5);
        next.set(Calendar.SECOND, 0);
        try {
            manager.setAlarmClock(new AlarmManager.AlarmClockInfo(next.getTimeInMillis(), null), pending);
        } catch (SecurityException refused) {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pending);
        }
    }
}
