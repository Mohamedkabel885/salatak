package com.salatak.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/**
 * The bridge the web app calls: it hands over the prayer times it already works out, and this side
 * turns each one into an exact alarm that survives the app being closed.
 */
@CapacitorPlugin(name = "Salatak")
public class SalatakPlugin extends Plugin {

    public static final String ACTION_MARKED = "com.salatak.app.MARKED";
    private static final int BASE_REQUEST = 1100;
    private static final int MAX_ALARMS = 24;

    @PluginMethod
    public void schedule(PluginCall call) {
        Context context = getContext();
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) {
            call.reject("no alarm service");
            return;
        }
        cancelAll(context, manager);
        JSArray alarms = call.getArray("alarms");
        if (alarms != null) {
            for (int i = 0; i < alarms.length() && i < MAX_ALARMS; i++) {
                JSONObject item = alarms.optJSONObject(i);
                if (item == null) {
                    continue;
                }
                long at = item.optLong("at", 0L);
                if (at <= 0L) {
                    continue;
                }
                String label = item.optString("label", "");
                String adhan = item.optString("adhan", "");
                Intent intent = new Intent(context, AlarmReceiver.class);
                intent.setAction(AlarmReceiver.ACTION_ALARM);
                intent.putExtra("label", label);
                intent.putExtra("adhan", adhan);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
                PendingIntent pending = PendingIntent.getBroadcast(context, BASE_REQUEST + i, intent, flags);
                Intent show = new Intent(context, MainActivity.class);
                PendingIntent showIntent = PendingIntent.getActivity(context, BASE_REQUEST + i, show, flags);
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(at, showIntent);
                manager.setAlarmClock(info, pending);
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        Context context = getContext();
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager != null) {
            cancelAll(context, manager);
        }
        call.resolve();
    }

    /** Whether the phone lets this app set exact alarms; the web side asks before promising one. */
    @PluginMethod
    public void canScheduleExact(PluginCall call) {
        boolean allowed = true;
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S) {
            AlarmManager manager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            allowed = manager != null && manager.canScheduleExactAlarms();
        }
        call.resolve(new com.getcapacitor.JSObject().put("allowed", allowed));
    }

    private void cancelAll(Context context, AlarmManager manager) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        for (int i = 0; i < MAX_ALARMS; i++) {
            Intent intent = new Intent(context, AlarmReceiver.class);
            intent.setAction(AlarmReceiver.ACTION_ALARM);
            PendingIntent pending = PendingIntent.getBroadcast(context, BASE_REQUEST + i, intent, flags);
            if (pending != null) {
                manager.cancel(pending);
                pending.cancel();
            }
        }
    }
}
