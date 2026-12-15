package com.salatak.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Where the prayer alarms live. The web side works out the times and hands them over; this keeps a
 * copy on the phone so they can be set again after a restart or an update, when no page is running
 * to ask.
 */
public final class AlarmStore {

    private static final String PREFS = "salatak_alarms";
    private static final String KEY_LIST = "list";
    private static final String KEY_EXACT = "exact";
    private static final String KEY_ERROR = "adhan_error";
    private static final String KEY_TRACE = "holdTrace";
    private static final String KEY_LAST_FIRED = "lastFired";
    private static final String KEY_LAST_FIRED_LABEL = "lastFiredLabel";
    private static final int BASE_REQUEST = 1100;
    public static final int MAX_ALARMS = 80;

    private AlarmStore() {
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void save(Context context, JSONArray alarms) {
        prefs(context).edit().putString(KEY_LIST, alarms == null ? "[]" : alarms.toString()).apply();
    }

    public static JSONArray load(Context context) {
        try {
            return new JSONArray(prefs(context).getString(KEY_LIST, "[]"));
        } catch (Exception broken) {
            return new JSONArray();
        }
    }

    public static int count(Context context) {
        return load(context).length();
    }

    /** True when the last set of alarms went in as exact alarms; false means the phone refused. */
    public static boolean exactAllowed(Context context) {
        return prefs(context).getBoolean(KEY_EXACT, true);
    }

    /** Why the adhan could not be played the last time it was tried, or an empty string. */
    public static String lastError(Context context) {
        return prefs(context).getString(KEY_ERROR, "");
    }

    public static void noteError(Context context, String message) {
        prefs(context).edit().putString(KEY_ERROR, message == null ? "" : message).apply();
    }

    /** The last thing the hold went through, so the next failure is located and not guessed. */
    public static void noteTrace(Context context, String message) {
        prefs(context).edit().putString(KEY_TRACE, message == null ? "" : message).apply();
    }

    public static String trace(Context context) {
        return prefs(context).getString(KEY_TRACE, "");
    }

    /** When an alarm actually arrived, and which prayer it was. The settings row shows it. */
    public static void noteFired(Context context, String label) {
        prefs(context).edit()
                .putLong(KEY_LAST_FIRED, System.currentTimeMillis())
                .putString(KEY_LAST_FIRED_LABEL, label == null ? "" : label)
                .apply();
    }

    public static long lastFiredAt(Context context) {
        return prefs(context).getLong(KEY_LAST_FIRED, 0L);
    }

    public static String lastFiredLabel(Context context) {
        return prefs(context).getString(KEY_LAST_FIRED_LABEL, "");
    }

    /** The adhan played after all: the old reason is not true any more, so it goes away. */
    public static void clearError(Context context) {
        prefs(context).edit().remove(KEY_ERROR).apply();
    }

    /** Sets every alarm in the list, dropping the ones already past. Returns true when exact. */
    public static boolean apply(Context context, JSONArray alarms) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) {
            return false;
        }
        cancelAll(context, manager);
        boolean exact = true;
        long now = System.currentTimeMillis();
        int slot = 0;
        for (int i = 0; i < alarms.length() && slot < MAX_ALARMS; i += 1) {
            JSONObject item = alarms.optJSONObject(i);
            if (item == null) {
                continue;
            }
            long at = item.optLong("at", 0L);
            if (at <= now + 1000L) {
                continue;
            }
            PendingIntent pending = pendingFor(context, slot, item);
            Intent show = new Intent(context, MainActivity.class);
            PendingIntent showIntent = PendingIntent.getActivity(
                    context, BASE_REQUEST + slot, show, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            try {
                manager.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showIntent), pending);
            } catch (SecurityException refused) {
                // The phone will not give us an exact alarm. The adhan still comes, a little late,
                // and the app says so on the settings row instead of failing without a word.
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
                exact = false;
            }
            slot += 1;
        }
        prefs(context).edit().putBoolean(KEY_EXACT, exact).apply();
        return exact;
    }

    public static void cancelAll(Context context, AlarmManager manager) {
        for (int i = 0; i < MAX_ALARMS; i += 1) {
            Intent intent = new Intent(context, AlarmReceiver.class);
            intent.setAction(AlarmReceiver.ACTION_ALARM);
            PendingIntent pending = PendingIntent.getBroadcast(
                    context, BASE_REQUEST + i, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (pending != null) {
                manager.cancel(pending);
                pending.cancel();
            }
        }
    }

    /** The nearest alarm still ahead, or 0 when nothing is set. The settings row shows it. */
    public static long next(Context context) {
        JSONArray alarms = load(context);
        long now = System.currentTimeMillis();
        long best = 0L;
        for (int i = 0; i < alarms.length(); i += 1) {
            JSONObject item = alarms.optJSONObject(i);
            if (item == null) continue;
            long at = item.optLong("at", 0L);
            if (at > now && (best == 0L || at < best)) best = at;
        }
        return best;
    }

    private static PendingIntent pendingFor(Context context, int slot, JSONObject item) {
        Intent intent = new Intent(context, AlarmReceiver.class);
        intent.setAction(AlarmReceiver.ACTION_ALARM);
        intent.putExtra("label", item.optString("label", ""));
        intent.putExtra("adhan", item.optString("adhan", ""));
        // The dua after the adhan and the reminder's own words travel with the alarm. Without them
        // the service reads every alarm as an adhan and the reminder arrives with nothing to say.
        intent.putExtra("dua", item.optString("dua", ""));
        intent.putExtra("text", item.optString("text", ""));
        long at = item.optLong("at", 0L);
        // The time it was meant for, so a sound that arrives late can say so.
        intent.putExtra("at", at);
        return PendingIntent.getBroadcast(
                context, BASE_REQUEST + slot, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
